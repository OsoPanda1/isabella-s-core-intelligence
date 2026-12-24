import { createFileRoute } from "@tanstack/react-router";
import { streamChatCompletion, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { createDefaultContext, assessIntent, evaluatePolicy, buildSystemPrompt, selectModules, resolveAllowedMemoryScopes, resolveAllowedTools, responseModeFor, buildAuditEvents, type RoutingDecision } from "@/lib/crown";
import { authenticateRequest } from "@/lib/request-auth.server";
import type { Json } from "@/integrations/supabase/types";

const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(12000) })).min(1).max(40),
  locale: z.string().min(2).max(10).default("es-MX"),
  conversationId: z.string().uuid().optional(),
});
const jsonError = (error: string, status: number) => Response.json({ error }, { status, headers: { "cache-control": "no-store" } });
const asJson = (value: unknown): Json => JSON.parse(JSON.stringify(value)) as Json;

export const Route = createFileRoute("/api/isabella")({
  server: { handlers: { POST: async ({ request }) => {
    const auth = await authenticateRequest(request);
    if (!auth.ok) return jsonError(auth.error, auth.status);
    const raw = await request.text();
    if (raw.length > 200000) return jsonError("Conversación demasiado extensa.", 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return jsonError("JSON inválido.", 400); }
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return jsonError("Percepción inválida.", 400);
    const { messages, locale } = parsed.data;
    const input = messages[messages.length - 1];
    if (!input || input.role !== "user") return jsonError("La última entrada debe ser del usuario.", 400);
    const context = createDefaultContext(input.content, { locale, source: "user" });
    const intent = assessIntent(input.content);
    const policy = evaluatePolicy(context, intent);
    const route = selectModules(intent);
    const identity = { authenticated: true, actorId: auth.userId, roles: [], permissions: [], dataScopes: ["turn" as const, "session" as const] };
    const decision: RoutingDecision = {
      requestId: context.requestId, traceId: crypto.randomUUID(), crownVersion: "2.0.0", primary: route.primary, supporting: route.supporting,
      policy, identity, intent, evidence: { level: "none", sources: [], verified: false, limitations: ["Sin fuentes externas verificadas en esta solicitud."] },
      memoryScopes: resolveAllowedMemoryScopes(intent, identity), allowedTools: resolveAllowedTools(policy, intent), responseMode: responseModeFor(policy), createdAt: new Date().toISOString(),
    };
    const auditEvents = buildAuditEvents(context, decision);
    const audit = await auth.client.rpc("ledger_append", { _event_type: "crown.policy", _module: decision.primary, _risk: policy.risk, _status: policy.status, _payload: asJson({ decision, auditEvents }) });
    if (audit.error || !audit.data) return jsonError("No se pudo guardar la auditoría; no se ejecutará inferencia.", 503);
    if (policy.status !== "allowed") return jsonError(policy.status === "denied" ? "Solicitud denegada por política constitucional." : "La solicitud requiere aprobación humana. No se ha ejecutado.", 403);

    let conversationId = parsed.data.conversationId;
    if (conversationId) {
      const owned = await auth.client.from("conversations").select("id").eq("id", conversationId).eq("user_id", auth.userId).maybeSingle();
      if (owned.error) return jsonError("No se pudo consultar la conversación.", 503);
      if (!owned.data) return jsonError("Conversación no disponible para esta identidad.", 404);
    } else {
      const created = await auth.client.from("conversations").insert({ user_id: auth.userId, preset_id: "prime", title: input.content.slice(0, 120) }).select("id").single();
      if (created.error || !created.data) return jsonError("No se pudo guardar la conversación.", 503);
      conversationId = created.data.id;
    }
    const savedInput = await auth.client.from("messages").insert({ conversation_id: conversationId, user_id: auth.userId, role: "user", content: input.content, decision: asJson(decision) });
    if (savedInput.error) return jsonError("No se pudo guardar tu mensaje.", 503);
    // Use stored, owner-scoped history, never an assistant history supplied by the caller.
    const stored = await auth.client.from("messages").select("role,content").eq("conversation_id", conversationId).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(32);
    if (stored.error) return jsonError("No se pudo recuperar la memoria de conversación.", 503);
    const history = (stored.data ?? []).reverse().filter((item) => item.role === "user" || item.role === "isabella").map((item) => ({ role: item.role === "user" ? "user" as const : "assistant" as const, content: item.content }));
    try {
      const gateway = await streamChatCompletion({ model: "google/gemini-3.8-flash", temperature: 0.7, messages: [{ role: "system", content: buildSystemPrompt(decision) }, ...history] }, { signal: request.signal, runId: decision.traceId });
      const encoder = new TextEncoder();
      const started = Date.now();
      const stream = new ReadableStream<Uint8Array>({ async start(controller) {
        let answer = ""; let completed = false;
        const emit = (event: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        try {
          for await (const event of gateway) {
            if ("error" in event) throw new Error("La inferencia informó un error de servicio.");
            if ("choices" in event) {
              for (const choice of event.choices) {
                if (choice.finish_reason === "content_filter" || choice.finish_reason === "error") throw new Error("Respuesta bloqueada o incompleta; no se guardó como respuesta válida.");
                if (choice.finish_reason === "stop" || choice.finish_reason === "length") completed = true;
                answer += choice.delta.content ?? "";
              }
            }
            emit(event);
          }
          if (!completed || !answer.trim()) throw new Error("La inferencia no confirmó una respuesta completa.");
          const saved = await auth.client.from("messages").insert({ conversation_id: conversationId, user_id: auth.userId, role: "isabella", content: answer, decision: asJson(decision), latency_ms: Date.now() - started });
          if (saved.error) throw new Error("La respuesta llegó, pero no pudo guardarse. No se confirma persistencia.");
          const updated = await auth.client.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
          if (updated.error) throw new Error("No se pudo actualizar la conversación guardada.");
          emit({ persisted: true, conversationId });
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (failure) { emit({ error: failure instanceof GatewayError ? "El servicio de inferencia no completó la respuesta." : failure instanceof Error ? failure.message : "Operación incompleta." }); }
        finally { controller.close(); }
      } });
      return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store", "x-isabella-conversation-id": conversationId, "x-crown-trace-id": decision.traceId, "x-crown-status": policy.status, "x-crown-risk": policy.risk, "x-crown-module": decision.primary } });
    } catch (failure) {
      return jsonError(failure instanceof GatewayError ? (failure.httpStatus === 402 ? "Créditos de IA agotados." : failure.httpStatus === 429 ? "Límite de inferencia alcanzado. Reintenta más tarde." : "El servicio de inferencia no está disponible.") : "No se pudo iniciar la inferencia.", failure instanceof GatewayError && (failure.httpStatus === 402 || failure.httpStatus === 429) ? failure.httpStatus : 503);
    }
  } } },
});

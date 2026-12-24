import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { decide } from "@/core/abx";
import { ABX_ALLOWED_CAPABILITIES } from "@/core/abx/policy";
import { authenticateRequest } from "@/lib/request-auth.server";
import type { Json } from "@/integrations/supabase/types";

const schema = z.object({
  input: z.string().trim().min(1).max(12000),
  requestedCapabilities: z.array(z.enum(ABX_ALLOWED_CAPABILITIES)).min(1).max(11),
  locale: z.string().min(2).max(10).default("es-MX"),
}).strict();
const headers = { "cache-control": "no-store" };

export const Route = createFileRoute("/api/abx")({
  server: { handlers: { POST: async ({ request }) => {
    const identity = await authenticateRequest(request);
    if (!identity.ok) return Response.json({ error: identity.error }, { status: identity.status, headers });
    const text = await request.text();
    if (text.length > 16000) return Response.json({ error: "Solicitud demasiado extensa." }, { status: 413, headers });
    let body: unknown;
    try { body = JSON.parse(text); } catch { return Response.json({ error: "JSON inválido." }, { status: 400, headers }); }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: "Entrada o capacidades inválidas." }, { status: 400, headers });
    const result = await decide({ ...parsed.data, principal: identity.userId, tenantId: identity.userId });
    const { data, error } = await identity.client.rpc("ledger_append", {
      _event_type: "abx.decision", _module: "CROWN", _risk: "derived", _status: result.decision,
      _payload: JSON.parse(JSON.stringify(result)) as Json,
    });
    if (error || !data) return Response.json({ error: "No se pudo guardar la auditoría; la decisión no se ha comprometido." }, { status: 503, headers });
    return Response.json({ result, audit: data, mode: "policy-analysis", executedTools: false }, { headers });
  } } },
});
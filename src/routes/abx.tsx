import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import type { AbxResult } from "@/core/abx/types";

const title = "ABX · Isabella Villaseñor AI";
export const Route = createFileRoute("/abx")({
  head: () => ({ meta: [{ title }, { name: "description", content: "Evaluación de política Alpha/Beta con identidad y auditoría persistente de Isabella." }, { property: "og:title", content: title }, { property: "og:description", content: "Consola de análisis C.R.O.W.N. y decisiones trazables." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: AbxConsole,
});
function AbxConsole() {
  const { user, loading } = useAuth();
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AbxResult | null>(null);
  const [auditHash, setAuditHash] = useState("");
  async function submit() {
    setPending(true); setError(""); setResult(null); setAuditHash("");
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Inicia sesión desde el terminal para evaluar y guardar decisiones.");
      const response = await fetch("/api/abx", { method: "POST", headers: { "content-type": "application/json", Authorization: `Bearer ${data.session.access_token}` }, body: JSON.stringify({ input, requestedCapabilities: ["sophia:analyze", "argus:audit"] }) });
      const dataResult = await response.json() as { error?: string; result?: AbxResult; audit?: { hash: string } };
      if (!response.ok || !dataResult.result || !dataResult.audit) throw new Error(dataResult.error ?? "No se obtuvo una decisión auditada.");
      setResult(dataResult.result); setAuditHash(dataResult.audit.hash);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "No se pudo evaluar."); }
    finally { setPending(false); }
  }
  return <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
    <nav className="flex gap-5 text-primary"><Link to="/">Terminal Isabella</Link><Link to="/catalog">Catálogo API</Link></nav>
    <h1 className="font-display text-4xl text-foreground">Consola ABX</h1>
    <p className="text-muted-foreground">Alpha propone y Beta evalúa las reglas C.R.O.W.N. El análisis no ejecuta herramientas ni sustituye una respuesta del modelo. Los puntajes son indicadores heurísticos de política, no precisión científica medida.</p>
    <form className="glass space-y-4 rounded-2xl p-6" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <label className="block text-foreground" htmlFor="abx-input">Solicitud a evaluar</label>
      <textarea id="abx-input" className="min-h-40 w-full rounded-xl border border-border bg-background p-4 text-foreground" value={input} maxLength={12000} onChange={(event) => setInput(event.target.value)} required />
      {!loading && !user && <p role="status" className="text-muted-foreground">Inicia sesión desde el terminal para evaluar y guardar decisiones.</p>}
      <button className="rounded-xl bg-primary px-5 py-3 text-primary-foreground disabled:opacity-50" type="submit" disabled={!user || loading || pending || !input.trim()}>{pending ? "Evaluando y auditando…" : "Evaluar con ABX"}</button>
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </form>
    {result && <section aria-label="Decisión ABX" className="glass space-y-4 rounded-2xl p-6">
      <h2 className="text-2xl text-primary">{result.decision}</h2><p>{result.response}</p>
      <p className="text-muted-foreground">Evaluaciones: {result.iterations} · Consenso heurístico: {result.consensusScore.toFixed(3)} · Tiempo medido: {result.elapsedMs} ms</p>
      <p className="break-all font-mono text-xs">Trace: {result.traceId}<br />Hash de auditoría: {auditHash}</p>
      {result.requiresHuman && <p className="text-primary">Requiere decisión humana. Ninguna acción se ha ejecutado.</p>}
      {result.warnings.map((warning) => <p key={warning}>{warning}</p>)}
      {result.assessments.map((assessment) => <article key={assessment.proposalId} className="rounded-xl border border-border p-4"><h3>{assessment.head}</h3><p>{assessment.reason}</p><p>Evidencia pendiente: {assessment.requiredEvidence.join(", ") || "ninguna declarada"}</p></article>)}
    </section>}
  </main>;
}

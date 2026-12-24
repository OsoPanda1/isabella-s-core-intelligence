import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { catalogSchema, filterCatalog, type ApiCatalog } from "@/lib/api-catalog";
const title = "Catálogo de contratos · Isabella Villaseñor AI";
export const Route = createFileRoute("/catalog")({
  validateSearch: (search: Record<string, unknown>): { q?: string; page?: number } => ({ ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}), ...(typeof search["page"] === "number" && Number.isFinite(search["page"]) ? { page: search["page"] } : {}) }),
  head: () => ({ meta: [{ title }, { name: "description", content: "Registro original de contratos API de Isabella; no representa servicios implementados." }, { property: "og:title", content: title }, { property: "og:description", content: "Consulta y filtra el catálogo original por identificador, método o ruta." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Catalog,
});
function Catalog() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const [catalog, setCatalog] = useState<ApiCatalog | null>(null); const [error, setError] = useState("");
  useEffect(() => { const controller = new AbortController();
    void fetch("/isabella-api-catalog.json", { signal: controller.signal }).then(async (response) => { if (!response.ok) throw new Error("No se pudo cargar el catálogo original."); return catalogSchema.parse(await response.json()); }).then(setCatalog).catch((failure: unknown) => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Catálogo no disponible."); });
    return () => controller.abort();
  }, []);
  const entries = filterCatalog(catalog?.entries ?? [], search.q ?? ""); const pages = Math.max(1, Math.ceil(entries.length / 30)); const page = Math.max(1, Math.min(pages, Math.floor(search.page ?? 1))); const visible = entries.slice((page - 1) * 30, page * 30);
  return <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
    <nav className="flex gap-5 text-primary"><Link to="/">Terminal Isabella</Link><Link to="/abx">Consola ABX</Link></nav>
    <h1 className="font-display text-4xl">Catálogo API Isabella</h1>
    <p className="text-muted-foreground">Este registro contiene contratos de diseño, no endpoints operativos. Cada servicio requiere implementación, autorización y pruebas antes de considerarse disponible.</p>
    <section className="glass rounded-xl p-5"><h2 className="text-primary">Operaciones conectadas en este proyecto</h2><p>POST /api/isabella · Inferencia con política. POST /api/abx · Análisis con auditoría. La presencia de una ruta no certifica su disponibilidad cuando Lovable Cloud está inaccesible.</p></section>
    <label htmlFor="catalog-query" className="block">Buscar contratos</label><input id="catalog-query" className="w-full rounded-xl border border-border bg-background p-4" value={search.q ?? ""} onChange={(event) => { void navigate({ to: ".", search: { ...(event.target.value ? { q: event.target.value } : {}) } , replace: true }); }} />
    {!catalog && !error && <p role="status">Cargando catálogo original…</p>}{error && <p role="alert">{error}</p>}
    {catalog && <><p role="status">{entries.length} contratos · {catalog.entries.length} en el registro · Página {page} de {pages}</p>
      <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full text-left text-sm"><thead><tr className="bg-muted"><th className="p-3">Método</th><th>Contrato y ruta</th><th>Estado</th></tr></thead><tbody>{visible.map((entry) => <tr key={entry.id} className="border-t border-border"><td className="p-3 font-mono text-primary">{entry.method}</td><td className="py-3"><p>{entry.id}</p><code className="text-xs text-muted-foreground">{entry.path}</code><p className="text-xs text-muted-foreground">{entry.auth} · Auditoría: {entry.audit ? "requerida" : "no declarada"} · Idempotencia: {entry.idempotency ? "requerida" : "no declarada"}</p></td><td className="pr-3">Contrato pendiente</td></tr>)}</tbody></table></div>
      {entries.length === 0 && <p>No hay contratos coincidentes.</p>}
      <div className="flex gap-4"><button disabled={page === 1} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40" onClick={() => { void navigate({ to: ".", search: { ...search, page: page - 1 } }); }}>Anterior</button><button disabled={page === pages} className="rounded-lg border border-border px-4 py-2 disabled:opacity-40" onClick={() => { void navigate({ to: ".", search: { ...search, page: page + 1 } }); }}>Siguiente</button></div></>}
  </main>;
}

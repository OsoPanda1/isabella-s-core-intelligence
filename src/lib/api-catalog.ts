import { z } from "zod";
export const catalogSchema = z.object({ schema: z.literal("isabella.api.catalog.v1"), version: z.string(), status: z.literal("contract-draft"), entries: z.array(z.object({ id: z.string(), method: z.enum(["GET", "POST", "PATCH", "DELETE", "PUT"]), path: z.string(), auth: z.string(), idempotency: z.boolean(), audit: z.boolean(), status: z.literal("contract") })), notes: z.array(z.string()) });
export type ApiCatalog = z.infer<typeof catalogSchema>;
export function filterCatalog(entries: ApiCatalog["entries"], query: string) {
  const term = query.trim().toLowerCase();
  return entries.filter((entry) => `${entry.id} ${entry.path} ${entry.method}`.toLowerCase().includes(term));
}

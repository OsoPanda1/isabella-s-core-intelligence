import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Verify the bearer with Auth, then use only this caller's RLS client. */
export async function authenticateRequest(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return { ok: false as const, status: 401, error: "Inicia sesión para operar con Isabella." };
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return { ok: false as const, status: 503, error: "La conexión con Lovable Cloud no está disponible." };
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  try {
    const { data, error } = await client.auth.getUser(token);
    if (error || !data.user) return { ok: false as const, status: error?.status && error.status >= 500 ? 503 : 401, error: "No se pudo validar la identidad con Lovable Cloud." };
    return { ok: true as const, client, userId: data.user.id };
  } catch {
    return { ok: false as const, status: 503, error: "Lovable Cloud no está disponible para validar la identidad." };
  }
}
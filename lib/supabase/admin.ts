import "server-only";
import { createClient } from "@supabase/supabase-js";

// Client server-only com a service-role key: ignora RLS, nunca deve ser importado
// de um Client Component. O pacote "server-only" quebra o build se isso acontecer.
export function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

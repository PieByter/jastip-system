import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";

let client: ReturnType<typeof createClient> | undefined;

/**
 * Service-role client. HANYA untuk server: signed upload/download URL,
 * verifikasi objek storage, dan operasi administratif lain.
 *
 * Jangan pernah mengirim key ini ke browser.
 */
export function createSupabaseAdminClient() {
  if (!client) {
    const env = getServerEnv();

    client = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false,
        },
      },
    );
  }

  return client;
}

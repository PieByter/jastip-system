"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/env";

let client: ReturnType<typeof createBrowserClient> | undefined;

/**
 * Supabase client untuk browser (Auth & Storage). Data aplikasi tetap lewat
 * server action/DAL; jangan query tabel langsung dari client.
 */
export function createSupabaseBrowserClient() {
  if (!client) {
    const { url, anonKey } = getSupabasePublicConfig();
    client = createBrowserClient(url, anonKey);
  }

  return client;
}

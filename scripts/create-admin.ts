/**
 * Bootstrap admin pertama.
 *
 * 1. Isi ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME di `.env.local`.
 * 2. Jalankan `npm run db:admin` setelah migration.
 *
 * Script ini memakai service role, jadi hanya dijalankan dari mesin lokal/CI
 * tepercaya. Jangan expose key ke browser.
 */
import { existsSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/db/client";
import { profiles } from "../src/db/schema";

for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

async function findUserByEmail(admin: SupabaseClient, email: string) {
  let page = 1;

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });

    if (error) {
      throw error;
    }

    const match = data.users.find(
      (user) => user.email?.toLowerCase() === email.toLowerCase(),
    );

    if (match) {
      return match;
    }

    if (data.users.length < 200) {
      return null;
    }

    page += 1;
  }

  return null;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Admin TitipGo";

  if (!url || !serviceKey || !email || !password) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, dan ADMIN_PASSWORD wajib diisi.",
    );
  }

  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD minimal 12 karakter.");
  }

  const admin = createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, phone: null },
  });

  let userId = data.user?.id;
  let created = Boolean(userId);

  if (error) {
    const existing = await findUserByEmail(admin, email);

    if (!existing) {
      throw error;
    }

    userId = existing.id;
    created = false;
  }

  if (!userId) {
    throw new Error("Gagal mendapatkan user id admin.");
  }

  const db = getDb();

  await db
    .insert(profiles)
    .values({
      id: userId,
      name,
      email,
      role: "admin",
    })
    .onConflictDoUpdate({
      target: profiles.id,
      set: {
        name,
        email,
        role: "admin",
        updatedAt: new Date(),
      },
    });

  const [profile] = await db
    .select({ id: profiles.id, role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);

  console.log(
    created
      ? `Admin dibuat: ${email} (${profile?.id}, role=${profile?.role})`
      : `User sudah ada; role admin dipastikan: ${email} (${profile?.id})`,
  );
}

main()
  .catch((error) => {
    console.error("Gagal membuat admin:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });

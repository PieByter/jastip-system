import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// Drizzle Kit tidak selalu membaca `.env.local`. Muat manual agar perintah
// `npm run db:*` konsisten dengan `next dev`.
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}

const databaseUrl =
  process.env.DIRECT_URL ??
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@127.0.0.1:5432/postgres";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: databaseUrl },
  // Hanya kelola schema `public`. Tabel `auth.*` milik Supabase.
  schemaFilter: ["public"],
  strict: true,
  verbose: true,
});

import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

let sqlClient: ReturnType<typeof postgres> | undefined;
let database: Database | undefined;

function createClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL belum diset. Salin `.env.example` ke `.env.local` dan isi connection string Supabase (Supavisor port 6543).",
    );
  }

  const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);

  return postgres(connectionString, {
    // Supavisor transaction mode tidak mendukung prepared statements.
    prepare: false,
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: isLocal ? false : "require",
  });
}

/**
 * Lazy singleton. Dibuat saat query pertama supaya `next build` tetap bisa
 * berjalan tanpa environment Supabase (mis. di CI lint/typecheck).
 */
export function getDb(): Database {
  if (!database) {
    sqlClient ??= createClient();
    database = drizzle(sqlClient, { schema });
  }

  return database;
}

export function getSqlClient(): ReturnType<typeof postgres> {
  if (!sqlClient) {
    sqlClient = createClient();
  }

  return sqlClient;
}

export async function closeDb(): Promise<void> {
  if (sqlClient) {
    await sqlClient.end({ timeout: 5 });
    sqlClient = undefined;
    database = undefined;
  }
}

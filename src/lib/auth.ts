import "server-only";

import { eq } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "@/db/client";
import { profiles, type Profile } from "@/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export class AuthError extends Error {
  constructor(
    public readonly code: "UNAUTHENTICATED" | "FORBIDDEN",
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

/**
 * Profil aplikasi untuk sesi saat ini. `cache` membuat pemanggilan berulang
 * dalam satu request hanya menghasilkan satu query.
 */
export const getSessionUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const db = getDb();
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);

  return profile ?? null;
});

export async function requireUser(): Promise<Profile> {
  const user = await getSessionUser();

  if (!user) {
    throw new AuthError(
      "UNAUTHENTICATED",
      "Sesi tidak ditemukan. Silakan login ulang.",
    );
  }

  return user;
}

export async function requireRole(
  ...roles: Array<Profile["role"]>
): Promise<Profile> {
  const user = await requireUser();

  if (!roles.includes(user.role)) {
    throw new AuthError(
      "FORBIDDEN",
      "Akun ini tidak memiliki akses untuk aksi tersebut.",
    );
  }

  return user;
}

/** Admin dan staff boleh mengakses Ops Console. */
export function requireAdmin(): Promise<Profile> {
  return requireRole("admin", "staff");
}

export function isAdmin(user: Pick<Profile, "role"> | null): boolean {
  return user?.role === "admin" || user?.role === "staff";
}

/**
 * Guard ownership untuk data buyer. Jangan pernah memakai kode order saja
 * sebagai kontrol akses (rawan IDOR).
 */
export function assertOwnership(
  user: Pick<Profile, "id" | "role">,
  ownerId: string,
): void {
  if (user.id !== ownerId && !isAdmin(user)) {
    throw new AuthError("FORBIDDEN", "Anda tidak berhak mengakses data ini.");
  }
}

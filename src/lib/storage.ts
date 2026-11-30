import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const STORAGE_BUCKETS = {
  itemImages: "item-images",
  paymentProofs: "payment-proofs",
  claimEvidence: "claim-evidence",
  refundProofs: "refund-proofs",
} as const;

export type StorageBucket =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export const STORAGE_LIMITS = {
  "item-images": {
    maxBytes: 5 * 1024 * 1024,
    allowedMime: ["image/jpeg", "image/png", "image/webp", "image/avif"],
  },
  "payment-proofs": {
    maxBytes: 5 * 1024 * 1024,
    allowedMime: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  },
  "claim-evidence": {
    maxBytes: 50 * 1024 * 1024,
    allowedMime: [
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/quicktime",
      "video/webm",
    ],
  },
  "refund-proofs": {
    maxBytes: 5 * 1024 * 1024,
    allowedMime: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  },
} as const satisfies Record<
  StorageBucket,
  { maxBytes: number; allowedMime: readonly string[] }
>;

function safeScope(scope: string): string {
  return scope
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("/");
}

/**
 * Path dibuat server, tidak pernah memakai nama file dari client.
 * Contoh: `orders/<orderId>/2026-11-30/<uuid>.jpg`
 */
export function buildStoragePath(
  scope: string,
  originalName: string,
): string {
  const extension =
    originalName
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 8) || "bin";

  const date = new Date().toISOString().slice(0, 10);
  return `${safeScope(scope)}/${date}/${crypto.randomUUID()}.${extension}`;
}

export async function createSignedUploadUrl(input: {
  bucket: StorageBucket;
  path: string;
  upsert?: boolean;
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(input.bucket)
    .createSignedUploadUrl(input.path, { upsert: input.upsert ?? false });

  if (error) {
    throw new Error(`Gagal membuat signed upload URL: ${error.message}`);
  }

  return data;
}

export async function createSignedDownloadUrl(input: {
  bucket: StorageBucket;
  path: string;
  expiresInSeconds?: number;
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(input.bucket)
    .createSignedUrl(input.path, input.expiresInSeconds ?? 60 * 5);

  if (error) {
    throw new Error(`Gagal membuat signed download URL: ${error.message}`);
  }

  return data.signedUrl;
}

/**
 * Verifikasi ukuran dan MIME setelah upload selesai. Jangan percaya ekstensi
 * atau header dari client. Jika tidak valid, objek langsung dihapus.
 */
export async function verifyUploadedObject(input: {
  bucket: StorageBucket;
  path: string;
}) {
  const limits = STORAGE_LIMITS[input.bucket];
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage.from(input.bucket).info(input.path);

  if (error) {
    throw new Error(`Objek storage tidak ditemukan: ${error.message}`);
  }

  const size = data.size ?? data.metadata?.size ?? 0;
  const mime =
    data.metadata?.mimetype ??
    (data as { contentType?: string }).contentType ??
    "application/octet-stream";

  const allowedMime: readonly string[] = limits.allowedMime;
  const tooLarge = size > limits.maxBytes;
  const wrongType = !allowedMime.includes(mime);

  if (tooLarge || wrongType) {
    await admin.storage.from(input.bucket).remove([input.path]);
    throw new Error(
      tooLarge
        ? "Ukuran file melebihi batas."
        : "Tipe file tidak diizinkan.",
    );
  }

  return { size, mime };
}

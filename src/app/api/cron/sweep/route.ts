import { runSweep } from "@/lib/jobs/sweep";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Vercel Cron mengirim:
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Set `CRON_SECRET` di environment Vercel dan di `.env.local`.
 * Endpoint ini idempoten, jadi aman dipanggil ulang.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    return Response.json(
      { ok: false, error: "CRON_SECRET belum diset." },
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization");

  if (authorization !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runSweep();
    return Response.json({ ok: true, result });
  } catch (error) {
    console.error("[cron/sweep] gagal", error);
    return Response.json(
      { ok: false, error: "Sweep gagal dijalankan." },
      { status: 500 },
    );
  }
}

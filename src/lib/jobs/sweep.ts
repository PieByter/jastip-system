import "server-only";

import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { settings } from "@/db/schema";

type SweepResult = {
  expired: number;
  completed: number;
  ranAt: string;
};

/**
 * Job idempoten:
 * 1. Expire order PENDING_PAYMENT yang melewati `expires_at`, kembalikan kuota.
 * 2. Complete order DELIVERED yang melewati jendela klaim tanpa klaim open.
 *
 * Jalankan dari `GET /api/cron/sweep` (Vercel Cron / pg_cron).
 */
export async function runSweep(): Promise<SweepResult> {
  const db = getDb();

  const expired = await db.transaction(async (tx) => {
    const result = await tx.execute(sql`
      with expired as (
        update orders
        set status = 'EXPIRED', updated_at = now()
        where status = 'PENDING_PAYMENT'
          and expires_at < now()
        returning id
      ),
      lines as (
        select
          oi.item_id,
          oi.variant_id,
          sum(oi.qty)::int as qty
        from order_items oi
        join expired e on e.id = oi.order_id
        group by oi.item_id, oi.variant_id
      ),
      item_release as (
        update items i
        set
          reserved_qty = greatest(i.reserved_qty - l.qty, 0),
          updated_at = now()
        from (
          select item_id, sum(qty)::int as qty
          from lines
          group by item_id
        ) l
        where i.id = l.item_id
        returning i.id
      ),
      variant_release as (
        update item_variants v
        set
          reserved_qty = greatest(v.reserved_qty - l.qty, 0),
          updated_at = now()
        from (
          select variant_id, sum(qty)::int as qty
          from lines
          where variant_id is not null
          group by variant_id
        ) l
        where v.id = l.variant_id
        returning v.id
      ),
      inserted_events as (
        insert into order_events (order_id, type, title, description)
        select
          e.id,
          'expired',
          'Order kedaluwarsa',
          'Batas pembayaran terlewat. Reservasi kuota telah dikembalikan.'
        from expired e
        returning order_id
      )
      select count(*)::int as expired_count from expired
    `);

    return Number(
      (result[0] as { expired_count?: number } | undefined)?.expired_count ?? 0,
    );
  });

  const completed = await db.transaction(async (tx) => {
    const [claimSetting] = await tx
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, "claim_window_hours"))
      .limit(1);

    const claimWindowHours = Math.max(0, Number(claimSetting?.value ?? 48));

    const result = await tx.execute(sql`
      with candidates as (
        select o.id
        from orders o
        left join shipments s on s.order_id = o.id
        where o.status = 'DELIVERED'
          and o.completed_at is null
          and coalesce(s.delivered_at, o.updated_at) < now() - (${claimWindowHours}::int * interval '1 hour')
          and not exists (
            select 1
            from order_requests r
            where r.order_id = o.id
              and r.status = 'open'
          )
      ),
      updated as (
        update orders o
        set
          status = 'COMPLETED',
          completed_at = now(),
          updated_at = now()
        from candidates c
        where o.id = c.id
        returning o.id
      ),
      inserted_events as (
        insert into order_events (order_id, type, title, description)
        select
          u.id,
          'completed',
          'Order selesai',
          'Jendela klaim berakhir tanpa klaim aktif.'
        from updated u
        returning order_id
      )
      select count(*)::int as completed_count from updated
    `);

    return Number(
      (result[0] as { completed_count?: number } | undefined)
        ?.completed_count ?? 0,
    );
  });

  return {
    expired,
    completed,
    ranAt: new Date().toISOString(),
  };
}

import { Suspense } from "react";
import { OrdersList } from "@/components/orders-list";

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1100px] px-4 py-6">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-high/70" />
        </div>
      }
    >
      <OrdersList />
    </Suspense>
  );
}

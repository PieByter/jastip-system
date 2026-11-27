import { Suspense } from "react";
import { AdminOrdersView } from "@/components/admin/admin-orders";

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-6">
          <div className="h-40 animate-pulse rounded-2xl bg-surface-high/70" />
        </div>
      }
    >
      <AdminOrdersView />
    </Suspense>
  );
}

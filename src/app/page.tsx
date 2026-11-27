import { Suspense } from "react";
import { Storefront, StorefrontSkeleton } from "@/components/storefront";

export default function HomePage() {
  return (
    <Suspense fallback={<StorefrontSkeleton />}>
      <Storefront />
    </Suspense>
  );
}

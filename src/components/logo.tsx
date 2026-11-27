import Link from "next/link";
import { PackageCheck } from "lucide-react";

export function Logo({ compact = false, href = "/" }: { compact?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 group">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white shadow-sm transition-transform group-hover:-rotate-3">
        <PackageCheck className="h-5 w-5" strokeWidth={2.2} />
        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
      </span>
      <span className={compact ? "flex flex-col" : "flex flex-col"}>
        <span className="text-[19px] font-extrabold leading-none tracking-tight text-brand">
          Titip<span className="text-ink">Go</span>
        </span>
        {!compact && (
          <span className="mt-1 text-[9.5px] font-bold uppercase leading-none tracking-[0.18em] text-ink-faint">
            Sistem Jastip &amp; Pre-Order
          </span>
        )}
      </span>
    </Link>
  );
}

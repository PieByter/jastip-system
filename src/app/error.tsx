"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-card p-6 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <h1 className="mt-3 text-lg font-extrabold text-ink">Ada yang tidak berjalan mulus</h1>
        <p className="mt-1 text-[10.5px] leading-relaxed text-ink-faint">
          Halaman gagal dirender. Coba muat ulang; state demo di localStorage tetap tersimpan. Detail error juga
          dicatat di console.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-[10px] font-bold text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Coba Lagi
          </button>
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2.5 text-[10px] font-bold text-ink-soft">
            <Home className="h-3.5 w-3.5" /> Ke Etalase
          </Link>
        </div>
      </div>
    </div>
  );
}

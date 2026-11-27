"use client";

import { CheckCircle2 } from "lucide-react";
import { useJastip } from "@/lib/store";

export function ToastViewport() {
  const { toast } = useJastip();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed left-4 right-4 top-[84px] z-[100] sm:left-auto sm:right-5 sm:w-[360px]">
      <div className="animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-modal">
        <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-400" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold">{toast.message}</p>
          {toast.description && <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-300">{toast.description}</p>}
        </div>
        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
      </div>
    </div>
  );
}

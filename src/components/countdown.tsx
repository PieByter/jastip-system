"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, Hourglass } from "lucide-react";
import { cn } from "./ui";

type Remaining = { days: number; hours: number; minutes: number; seconds: number; total: number };

function diff(target: string): Remaining {
  const total = Math.max(0, new Date(target).getTime() - Date.now());
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total % 86_400_000) / 3_600_000),
    minutes: Math.floor((total % 3_600_000) / 60_000),
    seconds: Math.floor((total % 60_000) / 1000),
    total,
  };
}

const pad = (value: number) => String(value).padStart(2, "0");

export function Countdown({
  target,
  variant = "hero",
  className,
}: {
  target: string;
  variant?: "hero" | "payment" | "inline" | "compact";
  className?: string;
}) {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    setRemaining(diff(target));
    const timer = setInterval(() => setRemaining(diff(target)), 1000);
    return () => clearInterval(timer);
  }, [target]);

  const values = useMemo(
    () =>
      remaining
        ? {
            days: pad(remaining.days),
            hours: pad(remaining.hours),
            minutes: pad(remaining.minutes),
            seconds: pad(remaining.seconds),
          }
        : { days: "--", hours: "--", minutes: "--", seconds: "--" },
    [remaining],
  );

  if (variant === "compact") {
    return (
      <span className={cn("tnum inline-flex items-center gap-1 font-semibold", className)}>
        <Clock3 className="h-3.5 w-3.5" />
        {values.days}h : {values.hours}j : {values.minutes}m
      </span>
    );
  }

  if (variant === "inline") {
    return (
      <span className={cn("tnum inline-flex items-center gap-1.5 font-bold", className)}>
        <Clock3 className="h-3.5 w-3.5" />
        {remaining && remaining.days > 0 ? `${values.days} hari ` : ""}
        {values.hours} jam {values.minutes} mnt {values.seconds} dtk
      </span>
    );
  }

  if (variant === "payment") {
    return (
      <div className={cn("flex items-center justify-center gap-2", className)}>
        {[
          { value: values.hours, label: "Jam" },
          { value: values.minutes, label: "Menit" },
          { value: values.seconds, label: "Detik" },
        ].map((unit, index) => (
          <div key={unit.label} className="flex items-center gap-2">
            {index > 0 && <span className="pb-4 text-lg font-bold text-slate-300">:</span>}
            <div className="flex min-w-[58px] flex-col items-center rounded-xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-900/5">
              <span className="tnum text-2xl font-extrabold leading-tight text-ink">{unit.value}</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">{unit.label}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("w-full max-w-sm rounded-2xl bg-card p-5 text-ink shadow-2xl ring-1 ring-slate-900/5", className)}>
      <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-600">
        <Hourglass className="h-3.5 w-3.5" />
        Sisa Waktu Pemesanan
      </div>
      <div className="flex items-center justify-center gap-1.5">
        {[
          { value: values.days, label: "Hari", accent: false },
          { value: values.hours, label: "Jam", accent: false },
          { value: values.minutes, label: "Menit", accent: false },
          { value: values.seconds, label: "Detik", accent: true },
        ].map((unit, index) => (
          <div key={unit.label} className="flex items-center gap-1.5">
            {index > 0 && <span className="pb-4 text-sm font-bold text-slate-300">:</span>}
            <div className="flex min-w-[52px] flex-col items-center rounded-lg bg-surface-low px-2 py-1.5">
              <span className={cn("tnum text-xl font-extrabold leading-tight", unit.accent ? "text-amber-600" : "text-ink")}>
                {unit.value}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-ink-muted">{unit.label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

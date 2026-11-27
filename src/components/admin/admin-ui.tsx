"use client";

import { cn } from "@/components/ui";

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-muted">{eyebrow}</p>
        <h1 className="mt-0.5 text-[22px] font-extrabold tracking-[-0.03em] text-ink">{title}</h1>
        <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-ink-faint">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminStat({
  label,
  value,
  note,
  tone = "default",
  icon: Icon,
}: {
  label: string;
  value: string;
  note: string;
  tone?: "default" | "amber" | "brand" | "rose";
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-3.5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
        {Icon && (
          <span
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-md",
              tone === "amber"
                ? "bg-amber-50 text-amber-600"
                : tone === "rose"
                  ? "bg-rose-50 text-rose-600"
                  : "bg-brand-soft text-brand",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <p
        className={cn(
          "tnum mt-1.5 text-[18px] font-extrabold leading-none tracking-tight",
          tone === "amber" ? "text-amber-600" : tone === "rose" ? "text-rose-600" : "text-ink",
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-[8.5px] leading-relaxed text-ink-faint">{note}</p>
    </div>
  );
}

export function AdminField({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-[9px] font-bold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[8px] leading-relaxed text-ink-muted">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "h-9 w-full rounded-lg border border-line bg-card px-2.5 text-[10px] text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-teal-50";

export const selectClass = `${inputClass} appearance-none`;

export const selectInlineClass =
  "h-9 rounded-lg border border-line bg-card px-2.5 text-[10px] text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-teal-50 appearance-none";

export function AdminButton({
  children,
  onClick,
  variant = "primary",
  size = "md",
  type = "button",
  disabled,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "amber";
  size?: "sm" | "md";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-bold transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "h-8 px-2.5 text-[9px]" : "h-9 px-3.5 text-[10px]",
        variant === "primary" && "bg-brand text-white hover:bg-brand-deep",
        variant === "secondary" && "border border-line bg-card text-ink-soft hover:border-brand/40 hover:text-brand",
        variant === "ghost" && "text-ink-soft hover:bg-surface-low hover:text-ink",
        variant === "danger" && "bg-rose-600 text-white hover:bg-rose-700",
        variant === "amber" && "bg-amber-600 text-white hover:bg-amber-700",
        className,
      )}
    >
      {children}
    </button>
  );
}

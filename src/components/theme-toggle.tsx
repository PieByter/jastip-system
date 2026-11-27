"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "./ui";

export function ThemeToggle({ className, size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const toggle = () => {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    root.classList.toggle("dark", next);
    root.style.colorScheme = next ? "dark" : "light";
    try {
      window.localStorage.setItem("titipgo-theme", next ? "dark" : "light");
    } catch {
      // Theme still applies for this session if storage is unavailable.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Ganti mode terang / gelap"
      title="Ganti mode terang / gelap"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full text-ink-soft transition hover:bg-surface-low hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        size === "sm" ? "h-8 w-8" : "h-9 w-9",
        className,
      )}
    >
      <Sun className="hidden h-4 w-4 dark:block" strokeWidth={2} />
      <Moon className="h-4 w-4 dark:hidden" strokeWidth={2} />
    </button>
  );
}

"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { CloudUpload, FileText, ImageIcon, X } from "lucide-react";
import { cn } from "./ui";

export type ProofFile = {
  url?: string;
  name: string;
  size: number;
  type: string;
};

const MAX_BYTES = 5 * 1024 * 1024;

export function ProofUpload({
  value,
  onChange,
  compact = false,
  label = "Tarik & lepas tangkapan layar m-banking",
}: {
  value: ProofFile | null;
  onChange: (value: ProofFile | null) => void;
  compact?: boolean;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accept = "image/jpeg,image/png,image/webp,application/pdf";

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!accept.split(",").includes(file.type)) {
      setError("Format harus JPG, PNG, WebP, atau PDF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Ukuran maksimal 5 MB.");
      return;
    }
    if (file.type === "application/pdf") {
      onChange({ name: file.name, size: file.size, type: file.type });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onChange({ url: String(reader.result), name: file.name, size: file.size, type: file.type });
    };
    reader.readAsDataURL(file);
  };

  if (value) {
    return (
      <div className="rounded-xl border border-line bg-card p-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-mid text-brand">
            {value.url ? (
              <Image src={value.url} alt={value.name} fill sizes="48px" className="object-cover" unoptimized />
            ) : (
              <FileText className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold text-ink">{value.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink-faint">
              <ImageIcon className="h-2.5 w-2.5" />
              {(value.size / 1024 / 1024).toFixed(2)} MB · Tersimpan di private storage
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange(null);
              setError(null);
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-mid text-ink-faint transition hover:bg-rose-50 hover:text-rose-600"
            aria-label="Hapus bukti"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFile(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed bg-surface-low/50 text-center transition",
          compact ? "px-3 py-4" : "px-4 py-6",
          dragging ? "border-brand bg-brand-soft" : "border-line-strong hover:border-brand/50 hover:bg-brand-soft/50",
        )}
      >
        <span className={cn("flex items-center justify-center rounded-full bg-teal-50 text-brand", compact ? "h-8 w-8" : "h-10 w-10")}>
          <CloudUpload className={compact ? "h-4 w-4" : "h-5 w-5"} />
        </span>
        <span className={cn("mt-1.5 font-bold text-ink", compact ? "text-[10px]" : "text-[11px]")}>{label}</span>
        <span className="mt-0.5 text-[9px] text-ink-muted">JPG, PNG, WebP, atau PDF · maksimal 5 MB</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      {error && <p className="mt-1.5 text-[10px] font-medium text-rose-600">{error}</p>}
    </div>
  );
}

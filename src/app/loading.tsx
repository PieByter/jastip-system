export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="flex flex-col items-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
        </div>
        <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Memuat TitipGo...</p>
      </div>
    </div>
  );
}

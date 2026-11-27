"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, LockKeyhole, Mail, Sparkles, UserRound } from "lucide-react";
import { useJastip } from "@/lib/store";
import { Avatar, ErrorText, Modal, cn } from "./ui";

export function AuthModal() {
  const { authOpen, closeAuth, authMode, setAuthMode, signIn, signUp, notify } = useJastip();
  const router = useRouter();
  const [email, setEmail] = useState("adinda@titipgo.id");
  const [password, setPassword] = useState("demo123");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleLogin = (event: React.FormEvent) => {
    event.preventDefault();
    const result = signIn(email, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(undefined);
    if (email.toLowerCase() === "nadya@titipgo.id") router.push("/admin");
  };

  const handleRegister = (event: React.FormEvent) => {
    event.preventDefault();
    const result = signUp({ name, email, phone });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(undefined);
  };

  const quickLogin = (role: "buyer" | "admin") => {
    const account = role === "buyer" ? "adinda@titipgo.id" : "nadya@titipgo.id";
    setEmail(account);
    setPassword("demo123");
    const result = signIn(account, "demo123");
    if (result.ok && role === "admin") router.push("/admin");
  };

  return (
    <Modal open={authOpen} onClose={closeAuth} className="sm:max-w-3xl" labelledBy="auth-title">
      <div className="grid sm:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden overflow-hidden rounded-l-2xl bg-gradient-to-br from-brand-deep via-brand to-teal-900 p-7 text-white sm:flex sm:flex-col sm:justify-between">
          <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-amber-400/20 blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] backdrop-blur">
              <Sparkles className="h-3 w-3" /> Sesi Demo
            </span>
            <h2 className="mt-8 text-2xl font-extrabold leading-tight tracking-tight">
              Titip belanjaan favoritmu, lacak semuanya dalam satu tempat.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-teal-50/90">
              Semua alur PRD bisa dicoba: keranjang, checkout multi-trip, pembayaran manual, checklist shopper,
              hingga kuitansi digital.
            </p>
          </div>
          <ul className="relative mt-10 space-y-3 text-xs text-teal-50/90">
            {[
              "Escrow & verifikasi bukti transfer manual",
              "Reservasi kuota atomik, anti-overselling",
              "Tracking 7 tahap + kuitansi terverifikasi",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" />
                {item}
              </li>
            ))}
          </ul>
          <div className="relative mt-8 rounded-xl border border-white/15 bg-white/10 p-3 text-[11px] leading-relaxed text-teal-50/90 backdrop-blur">
            <p className="font-bold text-white">Akun demo</p>
            <p className="mt-1">Pembeli: adinda@titipgo.id · Admin: nadya@titipgo.id</p>
            <p>Kata sandi bebas, minimal 1 karakter.</p>
          </div>
        </div>

        <div className="p-6 pt-12 sm:p-8 sm:pt-10">
          <div className="mb-6 flex rounded-xl bg-surface-mid p-1">
            {(["login", "register"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setAuthMode(mode);
                  setError(undefined);
                }}
                className={cn(
                  "flex-1 rounded-lg py-2 text-xs font-bold transition",
                  authMode === mode ? "bg-card text-ink shadow-sm" : "text-ink-faint hover:text-ink",
                )}
              >
                {mode === "login" ? "Masuk" : "Daftar Akun"}
              </button>
            ))}
          </div>

          {authMode === "login" ? (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">Email</label>
                <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-teal-50">
                  <Mail className="h-4 w-4 text-ink-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-ink-muted"
                    placeholder="nama@email.com"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">Kata Sandi</label>
                <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-teal-50">
                  <LockKeyhole className="h-4 w-4 text-ink-muted" />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="h-11 w-full bg-transparent text-sm outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>
              <ErrorText>{error}</ErrorText>
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm transition hover:bg-brand-deep active:scale-[0.99]"
              >
                Masuk ke TitipGo <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">Nama Lengkap</label>
                <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-teal-50">
                  <UserRound className="h-4 w-4 text-ink-muted" />
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-ink-muted"
                    placeholder="Nama sesuai identitas"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-teal-50"
                  placeholder="nama@email.com"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-ink">Nomor WhatsApp</label>
                <input
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-card px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-teal-50"
                  placeholder="0812xxxxxxx"
                />
              </div>
              <ErrorText>{error}</ErrorText>
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm transition hover:bg-brand-deep"
              >
                Buat Akun Demo <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
            <span className="h-px flex-1 bg-line" /> Coba cepat <span className="h-px flex-1 bg-line" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickLogin("buyer")}
              className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 text-left transition hover:border-brand/40 hover:bg-brand-soft"
            >
              <Avatar name="Adinda Maharani" size="sm" />
              <span>
                <span className="block text-[11px] font-bold text-ink">Masuk Pembeli</span>
                <span className="block text-[9px] text-ink-faint">Adinda · 2 order</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => quickLogin("admin")}
              className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2.5 text-left transition hover:border-amber-300 hover:bg-amber-50"
            >
              <Avatar name="Nadya Pratiwi" tone="from-amber-500 to-orange-700" size="sm" />
              <span>
                <span className="block text-[11px] font-bold text-ink">Masuk Admin</span>
                <span className="block text-[9px] text-ink-faint">Nadya · Ops</span>
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => notify("Google OAuth belum diaktifkan di demo.", "Di produksi memakai Supabase Auth + Google provider.")}
            className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-line bg-card text-xs font-semibold text-ink-soft transition hover:bg-surface-low"
          >
            <span className="text-sm font-black text-[#4285F4]">G</span> Lanjutkan dengan Google
          </button>
          <p className="mt-4 text-center text-[10px] leading-relaxed text-ink-muted">
            Dengan masuk, kamu menyetujui Syarat &amp; Ketentuan serta Kebijakan Privasi TitipGo.
          </p>
        </div>
      </div>
    </Modal>
  );
}

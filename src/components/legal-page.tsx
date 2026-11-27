import Link from "next/link";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";

type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

export function LegalPage({
  eyebrow,
  title,
  updatedAt,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  updatedAt: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1100px] px-4 pb-8 pt-5 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-line bg-card px-5 py-6 shadow-card sm:px-8">
          <p className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-brand">
            <FileText className="h-3.5 w-3.5" /> {eyebrow}
          </p>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-ink">{title}</h1>
          <p className="mt-1.5 text-[10px] text-ink-faint">Berlaku sejak {updatedAt} · Bahasa Indonesia</p>
          <p className="mt-3 max-w-3xl text-[11px] leading-relaxed text-ink-soft">{intro}</p>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="sticky top-[92px] rounded-2xl border border-line bg-card p-3 shadow-card">
              <p className="px-1 text-[8.5px] font-bold uppercase tracking-[0.14em] text-ink-muted">Daftar isi</p>
              <nav className="mt-1.5 space-y-0.5">
                {sections.map((section, index) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="flex gap-2 rounded-lg px-2 py-1.5 text-[9.5px] font-medium text-ink-soft hover:bg-surface-low hover:text-brand"
                  >
                    <span className="tnum text-ink-muted">{String(index + 1).padStart(2, "0")}</span>
                    {section.title}
                  </a>
                ))}
              </nav>
              <div className="mt-2 rounded-lg bg-surface-low p-2.5 text-[8px] leading-relaxed text-ink-muted">
                <ShieldCheck className="mb-1 h-3.5 w-3.5 text-brand" />
                Dokumen ini bagian dari transparansi layanan TitipGo.
              </div>
            </div>
          </aside>

          <article className="space-y-3">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 rounded-2xl border border-line bg-card p-4 shadow-card sm:p-5">
                <h2 className="flex items-baseline gap-2 text-[13px] font-extrabold text-ink">
                  <span className="tnum text-[10px] font-black text-brand">{String(index + 1).padStart(2, "0")}</span>
                  {section.title}
                </h2>
                <div className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-ink-faint">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.bullets && (
                    <ul className="mt-1 space-y-1">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-1.5">
                          <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-brand" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-card px-4 py-3">
              <Link href="/faq" className="inline-flex items-center gap-1.5 text-[9.5px] font-bold text-brand">
                <ArrowLeft className="h-3.5 w-3.5" /> Pusat bantuan
              </Link>
              <p className="text-[8.5px] text-ink-muted">Ada pertanyaan? care@titipgo.id · wa.me/628110001111</p>
            </div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

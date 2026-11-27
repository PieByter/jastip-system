import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { JastipProvider } from "@/lib/store";
import { AuthModal } from "@/components/auth-modal";
import { CartDrawer } from "@/components/cart-drawer";
import { ToastViewport } from "@/components/toast";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "TitipGo — Sistem Jastip & Pre-Order",
  description:
    "Titip barang favorit dari Jepang, Thailand, dan Korea. Etalase pre-order, pembayaran escrow, checklist shopper, dan tracking 7 tahap dengan kuitansi digital.",
  openGraph: {
    title: "TitipGo — Sistem Jastip & Pre-Order",
    description:
      "Etalase pre-order lintas negara dengan escrow, checklist shopper, tracking 7 tahap, dan kuitansi digital.",
    type: "website",
    locale: "id_ID",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${jakarta.variable} antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('titipgo-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var e=document.documentElement;e.classList.toggle('dark',d);e.style.colorScheme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen bg-canvas text-ink">
        <JastipProvider>
          {children}
          <CartDrawer />
          <AuthModal />
          <ToastViewport />
        </JastipProvider>
      </body>
    </html>
  );
}

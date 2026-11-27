import { LegalPage } from "@/components/legal-page";

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privasi"
      title="Kebijakan Privasi"
      updatedAt="26 November 2026"
      intro="TitipGo memproses data pribadi untuk menjalankan layanan jasa titip, termasuk pembayaran escrow, pengiriman, klaim, dan dukungan pelanggan. Kebijakan ini mengacu pada UU PDP Indonesia."
      sections={[
        {
          id: "data",
          title: "Data yang kami kumpulkan",
          paragraphs: ["Kami mengumpulkan data yang diperlukan untuk memproses order dan memenuhi kewajiban hukum."],
          bullets: [
            "Identitas: nama, email, nomor WhatsApp, role akun.",
            "Alamat: label, penerima, nomor telepon, alamat lengkap, kota, provinsi, kode pos.",
            "Transaksi: item, varian, qty, harga snapshot, kurs, fee, kode unik, status order, kuitansi.",
            "Pembayaran: bukti transfer, bank asal, nama pengirim, waktu transfer, status verifikasi.",
            "Klaim: barang terkait, alasan, deskripsi, foto/video bukti, keputusan admin.",
            "Teknis: tema tampilan dan state demo di localStorage browser.",
          ],
        },
        {
          id: "tujuan",
          title: "Tujuan pemrosesan",
          paragraphs: ["Data digunakan untuk:"],
          bullets: [
            "Membuat, memverifikasi, dan memproses order serta pembayaran.",
            "Mengatur kuota bagasi, checklist shopper, pengiriman, dan serah terima.",
            "Menangani klaim, refund, kuitansi, dan audit operasional.",
            "Mengirim notifikasi status order melalui WhatsApp atau email (P1).",
            "Mencegah penipuan, penyalahgunaan akun, dan memenuhi kewajiban hukum.",
          ],
        },
        {
          id: "dasar",
          title: "Dasar pemrosesan",
          paragraphs: [
            "Pemrosesan dilakukan berdasarkan pelaksanaan kontrak (order), persetujuan (notifikasi pemasaran bila ada), kewajiban hukum (pajak/Bea Cukai), dan kepentingan sah untuk keamanan serta pencegahan penipuan.",
          ],
        },
        {
          id: "berbagi",
          title: "Berbagi data",
          paragraphs: [
            "Data hanya dibagikan seperlunya kepada pihak yang membantu layanan: shopper/traveler untuk belanja, kurir untuk pengiriman, penyedia pembayaran/escrow, dan otoritas jika diwajibkan hukum.",
            "Bukti pembayaran dan alamat tidak dijual atau digunakan untuk iklan pihak ketiga.",
          ],
        },
        {
          id: "retensi",
          title: "Penyimpanan dan retensi",
          paragraphs: [
            "Data order dan kuitansi disimpan selama diperlukan untuk operasional, audit, klaim, dan kewajiban hukum. Bukti pembayaran disimpan terbatas dan dihapus/diarsipkan setelah periode rekonsiliasi.",
            "Data rekening refund diminta saat refund diproses, disimpan terenkripsi, dan dihapus setelah refund selesai.",
          ],
        },
        {
          id: "keamanan",
          title: "Keamanan",
          paragraphs: [
            "Akses ke bukti bayar, alamat, dan data klaim dibatasi untuk admin dan pemilik order. Di produksi, file disimpan di bucket private dengan signed URL berumur pendek.",
            "Semua aksi admin dicatat di audit log. Akses admin ke bukti transaksi juga dicatat untuk mendukung investigasi.",
          ],
        },
        {
          id: "hak",
          title: "Hak kamu",
          paragraphs: ["Kamu berhak untuk:"],
          bullets: [
            "Mengakses dan memperbarui profil serta alamat melalui halaman Akun.",
            "Meminta salinan data pribadi yang kami simpan.",
            "Meminta koreksi data yang tidak akurat.",
            "Meminta penghapusan akun/data sepanjang tidak bertentangan dengan kewajiban hukum.",
            "Menolak atau mengatur notifikasi non-esensial.",
          ],
        },
        {
          id: "cookie",
          title: "Cookie dan localStorage",
          paragraphs: [
            "Prototype ini menggunakan localStorage untuk menyimpan state demo dan preferensi tema. Di produksi, cookie sesi Supabase Auth akan dipakai untuk autentikasi dan preferensi.",
            "Kamu dapat menghapus data demo kapan saja dari menu avatar atau pengaturan admin.",
          ],
        },
        {
          id: "anak",
          title: "Anak-anak",
          paragraphs: [
            "Layanan ini ditujukan untuk pengguna berusia 18 tahun ke atas atau yang memiliki izin orang tua/wali. Kami tidak dengan sengaja mengumpulkan data anak di bawah umur.",
          ],
        },
        {
          id: "kontak",
          title: "Kontak",
          paragraphs: [
            "Pertanyaan atau permintaan terkait data pribadi dapat dikirim ke care@titipgo.id atau WhatsApp CS di wa.me/628110001111.",
            "Kami akan merespons dalam waktu yang wajar sesuai ketentuan yang berlaku.",
          ],
        },
      ]}
    />
  );
}

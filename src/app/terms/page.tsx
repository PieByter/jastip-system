import { LegalPage } from "@/components/legal-page";

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Syarat & Ketentuan"
      updatedAt="26 November 2026"
      intro="Dokumen ini mengatur penggunaan layanan TitipGo sebagai platform jasa titip pre-order lintas negara. Dengan membuat akun atau order, kamu menyetujui ketentuan di bawah ini."
      sections={[
        {
          id: "peran",
          title: "Peran TitipGo",
          paragraphs: [
            "TitipGo memfasilitasi pemesanan dan pembelian barang melalui shopper/traveler, termasuk penampungan dana (escrow), verifikasi bukti pembayaran, checklist belanja, dan pengiriman domestik.",
            "TitipGo bukan pemilik merek atau penjual resmi barang. Barang dibeli dari official store/flagship store di negara tujuan dan disertai struk sebagai bukti pembelian.",
          ],
        },
        {
          id: "akun",
          title: "Akun dan verifikasi",
          paragraphs: [
            "Buyer wajib memberikan data yang benar dan menjaga kerahasiaan akses akun. Email harus terverifikasi sebelum checkout pada versi produksi.",
            "Admin dapat menolak atau menangguhkan akun yang terindikasi menyalahgunakan layanan, melakukan klaim palsu, atau melanggar ketentuan.",
          ],
        },
        {
          id: "order",
          title: "Order, kuota, dan harga",
          paragraphs: [
            "Semua item di MVP adalah pre-order dan terikat pada satu trip/batch. Satu order hanya boleh berisi item dari satu trip; keranjang multi-trip akan dipecah menjadi beberapa order.",
            "Harga dihitung server-side menggunakan harga asal, kurs trip yang dikunci, dan handling fee jastip. Nilai yang sudah dikonfirmasi di-snapshot ke order dan tidak berubah jika harga atau kurs berubah setelahnya.",
            "Kuota bagasi dikunci saat order dibuat dan dilepas kembali jika order expired atau dibatalkan sesuai kebijakan.",
          ],
        },
        {
          id: "pembayaran",
          title: "Pembayaran manual & escrow",
          paragraphs: [
            "Buyer wajib mentransfer nominal tepat termasuk kode unik 3 digit ke rekening escrow yang tertera. Bukti pembayaran diunggah melalui halaman order.",
            "Admin berhak menolak bukti yang tidak sesuai, buram, atau bukan rekening escrow, dengan alasan yang terlihat oleh buyer. Batas pembayaran default 24 jam.",
            "Dana tidak diteruskan ke traveler sebelum barang diverifikasi dan lolos sortir di Jakarta.",
          ],
        },
        {
          id: "pembatalan",
          title: "Pembatalan dan refund",
          paragraphs: [
            "Sebelum membayar, buyer dapat membatalkan order secara langsung. Setelah pembayaran lunas, pembatalan harus diajukan ke admin dan diputuskan berdasarkan status pembelian barang.",
            "Untuk pembatalan yang disetujui sebelum barang dibeli, refund dipotong komisi 5% dari nilai baris di atas Rp100.000. Di bawah ambang tersebut tidak ada potongan secara default.",
            "Jika barang sudah dibeli, permintaan pembatalan umumnya ditolak kecuali ada kebijakan lain dari admin. Baris barang yang tidak tersedia dikembalikan penuh.",
          ],
        },
        {
          id: "pengiriman",
          title: "Pengiriman dan ongkir",
          paragraphs: [
            "Total checkout hanya mencakup barang dan handling fee. Ongkir domestik dihitung terpisah setelah barang tiba dan ditimbang ulang di sortir hub Jakarta.",
            "Buyer memilih preferensi serah terima saat checkout: kurir reguler, local courier (Gojek/Grab), atau pickup hub. Admin dapat menyesuaikan berdasarkan kondisi operasional.",
            "Barang tidak dikirim sebelum seluruh pembayaran (barang dan ongkir) lunas, kecuali pickup dengan biaya ongkir nol.",
          ],
        },
        {
          id: "klaim",
          title: "Klaim dan garansi",
          paragraphs: [
            "Klaim kondisi barang (rusak, tertukar, kurang, atau tidak sesuai) hanya dapat diajukan setelah order berstatus DELIVERED dan sebelum jendela klaim berakhir (default 2x24 jam).",
            "Klaim diajukan per baris barang dengan foto detail dan video unboxing tanpa cut. Satu baris hanya boleh memiliki satu klaim aktif.",
            "Admin memutuskan refund penuh, refund sebagian, atau penolakan dengan alasan. Nilai refund tidak boleh melebihi nilai baris yang diklaim.",
          ],
          bullets: [
            "Klaim tanpa bukti memadai dapat ditolak.",
            "Refund dieksekusi manual ke rekening buyer dengan bukti transfer.",
            "Order otomatis COMPLETED setelah jendela klaim berakhir tanpa klaim aktif.",
          ],
        },
        {
          id: "kuitansi",
          title: "Kuitansi digital",
          paragraphs: [
            "Setiap pembayaran yang dikonfirmasi menerbitkan kuitansi digital bernomor urut dengan hash verifikasi. Kuitansi tidak dapat diedit setelah terbit; koreksi dilakukan dengan void dan penerbitan kuitansi pengganti.",
            "Tautan verifikasi publik memiliki token acak, masa berlaku, dan dapat dicabut admin. Kode order tidak boleh menjadi satu-satunya kunci akses kuitansi.",
          ],
        },
        {
          id: "larangan",
          title: "Larangan dan pembatasan",
          paragraphs: [
            "Buyer dilarang memesan barang ilegal, berbahaya, melanggar Bea Cukai, atau barang yang dilarang oleh maskapai/kurir. TitipGo dapat membatalkan order tersebut tanpa refund biaya yang sudah timbul.",
            "Manipulasi bukti bayar, klaim palsu, atau penyalahgunaan akun dapat menyebabkan pemblokiran dan tindakan hukum.",
          ],
        },
        {
          id: "perubahan",
          title: "Perubahan ketentuan",
          paragraphs: [
            "TitipGo dapat memperbarui syarat ini sewaktu-waktu. Versi yang disetujui saat checkout disimpan pada snapshot order.",
            "Jika ada perbedaan interpretasi, versi Bahasa Indonesia yang berlaku. Pertanyaan dapat dikirim ke care@titipgo.id.",
          ],
        },
      ]}
    />
  );
}

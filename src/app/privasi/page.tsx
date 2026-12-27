import React from "react";
import { LegalDocPageLayout } from "@/components/LegalDocPageLayout";

export default function PrivasiPage() {
  return (
    <LegalDocPageLayout
      breadcrumb="Kebijakan Privasi"
      eyebrow="Pelindungan Data Pribadi"
      title="Kebijakan Privasi & Pelindungan Data Pribadi"
      subtitle="Komitmen PT Digital Nusantara dalam menjaga kerahasiaan data pribadi pengguna sesuai UU No. 27 Tahun 2022 dan PP No. 33 Tahun 2026."
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          1. Penyamaran Data Pribadi Otomatis
        </h2>
        <p>
          Sebelum teks dokumen, kronologi, atau pertanyaan diproses lebih
          lanjut, fitur Perlindungan Data Pribadi pada LexaNusa secara otomatis
          menyamarkan data sensitif meliputi NIK, NPWP, nomor telepon, alamat
          email, nomor rekening, alamat, serta nama pihak tertentu yang
          ditambahkan oleh pengguna.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          2. Pemrosesan Sementara Tanpa Penyimpanan Jangka Panjang
        </h2>
        <p>
          Berkas dokumen dan rekaman suara yang diunggah diproses secara
          sementara untuk menghasilkan analisis atau draf yang diminta dan tidak
          disimpan secara permanen di penyimpanan eksternal. Riwayat kerja,
          standar internal, dan catatan tenggat disimpan secara lokal pada
          perangkat Anda dan dapat dihapus kapan saja melalui menu Riwayat &amp;
          Audit.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          3. Hak Subjek Data Pribadi
        </h2>
        <p>
          Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, pengguna
          berhak mengetahui tujuan pemrosesan data, mengendalikan penyamaran
          data, serta menghapus seluruh riwayat lokal kapan pun dibutuhkan.
        </p>
      </section>
    </LegalDocPageLayout>
  );
}

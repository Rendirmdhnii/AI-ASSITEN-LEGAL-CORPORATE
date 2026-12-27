import React from "react";
import { LegalDocPageLayout } from "@/components/LegalDocPageLayout";

export default function DisclaimerPage() {
  return (
    <LegalDocPageLayout
      breadcrumb="Sangkalan Hukum"
      eyebrow="Batasan Profesional"
      title="Sangkalan Hukum (Disclaimer)"
      subtitle="Penegasan batas kewenangan layanan LexaNusa sesuai UU No. 18 Tahun 2003 tentang Advokat dan UU No. 16 Tahun 2011 tentang Bantuan Hukum."
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          1. Bukan Pengganti Nasihat Advokat Berlisensi
        </h2>
        <p>
          LexaNusa adalah alat bantu kerja hukum berbasis teknologi dengan
          prinsip tinjauan akhir oleh pengguna (Human-in-the-Loop). Seluruh
          draf, ringkasan, memo, maupun jawaban yang dihasilkan bukan merupakan
          nasihat hukum resmi, pendapat hukum mengikat, atau hubungan
          advokat-klien sebagaimana dimaksud dalam UU No. 18 Tahun 2003 tentang
          Advokat.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          2. Kewajiban Verifikasi Keberlakuan Peraturan
        </h2>
        <p>
          Peraturan perundang-undangan dapat mengalami perubahan, pencabutan,
          atau uji materiil sewaktu-waktu. Pengguna wajib memastikan status
          keberlakuan peraturan melalui portal JDIH resmi pemerintah sebelum
          mengambil keputusan hukum atau bisnis.
        </p>
      </section>
    </LegalDocPageLayout>
  );
}

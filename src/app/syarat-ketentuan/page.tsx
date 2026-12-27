import React from "react";
import { LegalDocPageLayout } from "@/components/LegalDocPageLayout";

export default function SyaratKetentuanPage() {
  return (
    <LegalDocPageLayout
      breadcrumb="Syarat & Ketentuan"
      eyebrow="Ketentuan Layanan"
      title="Syarat & Ketentuan Penggunaan LexaNusa"
      subtitle="Ketentuan penggunaan layanan platform kerja hukum LexaNusa yang dikelola oleh PT Digital Nusantara."
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          1. Ruang Lingkup Layanan
        </h2>
        <p>
          LexaNusa menyediakan perangkat bantu penyusunan draf dokumen,
          pemeriksaan risiko, perbandingan dokumen, pengelolaan kelengkapan
          berkas, penyusunan laporan rapat, serta penelusuran pustaka peraturan
          Republik Indonesia. Layanan ini ditujukan untuk membantu produktivitas
          kerja hukum dan administrasi legal.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          2. Tanggung Jawab Pengguna
        </h2>
        <p>
          Pengguna bertanggung jawab penuh untuk memeriksa kembali, menyunting,
          dan memverifikasi kebenaran faktual serta keberlakuan dasar hukum pada
          setiap keluaran dokumen sebelum digunakan, ditandatangani, atau
          diajukan kepada pihak ketiga maupun instansi berwenang.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          3. Batasan Dokumen Resmi Instansi
        </h2>
        <p>
          LexaNusa tidak menerbitkan atau menggantikan dokumen resmi yang hanya
          dapat diterbitkan oleh pejabat atau instansi berwenang (seperti Akta
          Notaris, SK Kemenkum, NIB/OSS, Sertifikat Tanah, atau KTP/SKTM).
          Dokumen tersebut dikelola khusus untuk pencatatan kelengkapan dan
          pemeriksaan risiko.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          4. Hukum yang Berlaku
        </h2>
        <p>
          Syarat dan Ketentuan ini tunduk pada dan ditafsirkan berdasarkan hukum
          positif Negara Republik Indonesia.
        </p>
      </section>
    </LegalDocPageLayout>
  );
}

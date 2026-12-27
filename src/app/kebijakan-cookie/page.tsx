import React from "react";
import { LegalDocPageLayout } from "@/components/LegalDocPageLayout";

export default function KebijakanCookiePage() {
  return (
    <LegalDocPageLayout
      breadcrumb="Kebijakan Penyimpanan Lokal"
      eyebrow="Transparansi Perangkat"
      title="Kebijakan Penyimpanan Lokal & Cookie"
      subtitle="Penjelasan mengenai bagaimana LexaNusa menyimpan preferensi ruang kerja secara lokal pada browser Anda."
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          1. Tujuan Penyimpanan Lokal
        </h2>
        <p>
          LexaNusa menggunakan penyimpanan lokal pada browser perangkat Anda
          hanya untuk menjaga kenyamanan kerja, meliputi pilihan profil
          instansi, mode tampilan Simpel atau Pro, daftar standar perusahaan
          (Playbook), kalender tenggat, pustaka internal yang Anda unggah, serta
          riwayat sesi kerja terakhir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-[#0B2545]">
          2. Kendali Penuh Pengguna
        </h2>
        <p>
          LexaNusa tidak menggunakan cookie pelacakan iklan pihak ketiga. Anda
          dapat menghapus seluruh data lokal kapan saja melalui menu{" "}
          <strong>Riwayat &amp; Audit</strong> di Ruang Kerja maupun melalui
          pengaturan pembersihan data pada browser Anda.
        </p>
      </section>
    </LegalDocPageLayout>
  );
}

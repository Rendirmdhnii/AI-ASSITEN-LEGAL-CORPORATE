# Lexara — Asisten Legal Korporat

Aplikasi web LegalTech korporasi berbasis Next.js 15 (App Router) dan Google Gemini API untuk peninjauan kontrak otomatis, perbandingan revisi (*redlining* dengan kendali manusia), pemeriksaan kepatuhan terhadap hukum positif Indonesia & Standar Perusahaan, penyusunan draf kontrak, serta tanya jawab isi dokumen.

## Fitur Utama

1. **Periksa Kontrak (Ruang Kerja Terpadu)**
   - Unggah dokumen `.pdf`, `.docx`, `.txt`, `.jpg`, `.png` (maksimal 4 MB) atau uji langsung dengan 2 contoh kontrak korporasi Indonesia (*Perjanjian Vendor IT* dan *NDA Kerja Sama*).
   - **Temuan & Revisi:** Daftar temuan risiko dengan perbandingan teks (*Teks Saat Ini* vs *Usulan Perbaikan*) dalam tipografi serif editorial serta aksi `Setujui Revisi`, `Edit Sendiri`, dan `Abaikan`.
   - **Ringkasan & Kepatuhan:** Ringkasan eksekutif, kewajiban utama, tanggal kritis, dan tabel kepatuhan terhadap KUHPerdata, UU PT No. 40/2007, UU Cipta Kerja, UU PDP No. 27/2022, UU ITE, dan Standar Perusahaan.
   - **Tanya Dokumen:** Konsultasi kontekstual berbasis kontrak aktif dengan 4 pertanyaan pemantik.
2. **Buat Kontrak (Live Document Studio)**
   - Formulir parameter terstruktur untuk NDA, MOU, Perjanjian Vendor / MSA, PKWT, dan Perjanjian Kerja Sama dengan pratinjau kertas A4 yang dapat disunting langsung dan diekspor ke `.docx` atau `.pdf`.
3. **Standar Legal (Corporate Playbook)**
   - Kelola aturan klausul internal perusahaan (*aktifkan/nonaktifkan, tambah, hapus*) yang otomatis diterapkan pada pemeriksaan dan penyusunan kontrak.
4. **Riwayat & Audit**
   - Tabel riwayat dokumen yang pernah diperiksa lengkap dengan tombol **Buka Lagi**, log aktivitas audit berstempel waktu, serta pernyataan privasi *zero-retention*.

## Menjalankan Secara Lokal

1. Salin berkas lingkungan:
   ```bash
   cp .env.example .env.local
   ```
2. Isi `GEMINI_API_KEY` dari Google AI Studio di `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. Pasang dependensi dan jalankan:
   ```bash
   npm install
   npm run dev
   ```
4. Buka `http://localhost:3000`.

## Deployment ke Vercel

1. Push repositori ke GitHub/GitLab/Bitbucket.
2. Import proyek di dashboard [Vercel](https://vercel.com) dengan Framework Preset **Next.js**.
3. Tambahkan *Environment Variables*:
   - `GEMINI_API_KEY`: API key Google Gemini Anda.
   - `GEMINI_MODEL`: `gemini-3.5-flash-lite` (opsional, default `gemini-3.5-flash-lite`).
4. Klik **Deploy**. Seluruh API route (`/api/analyze`, `/api/draft`, `/api/chat`, `/api/health`) berjalan sebagai Vercel Serverless Functions tanpa ketergantungan native binary.

# Co-Care — CSR Collaboration Platform

> **Kolaborasi Nyata, Dampak Berkelanjutan.**

**Co-Care** adalah platform kolaborasi digital yang mempertemukan perusahaan penyedia dana CSR (*Corporate Social Responsibility*) dengan organisasi dan mitra pelaksana terverifikasi untuk menciptakan program sosial dan lingkungan yang terukur, transparan, dan berkelanjutan.

---

## 🌟 Karakteristik Desain & Estetika (Sesuai Referensi Visual)

Platform ini mengadopsi gaya visual **Minimalist Editorial Website** yang terinspirasi dari gambar referensi:
1. **Palet Warna Hangat & Elegan**:
   - Primary Background: Warm Beige / Off-White (`#F1EAE2`)
   - Surface / Card: Warm Cream (`#FAF7F2` & `#FFFFFF`)
   - Dark Surface: Deep Charcoal (`#10171B`) khusus untuk **Program Pilihanmu (Shortlist Hub)**
   - Text Utama: Deep Charcoal (`#171B1E`) & Muted Sand-Gray (`#77736D`)
   - Aksen Terbatas: Forest / Olive Green (`#536B50`) untuk indikator keberhasilan, verifikasi, dan status program.
2. **Tipografi Editorial**: Menggunakan *Plus Jakarta Sans* & *Inter* dengan heading besar, tegas, dan hierarki visual yang luas (*generous whitespace*).
3. **Hero Asimetris (Referensi 1)**: Kolom kiri berisi teks editorial tebal & navigasi minimalis; kolom kanan menampilkan fotografi lanskap beresolusi tinggi dengan floating information card (*120+ Program Berdampak & 35.000+ Penerima Manfaat*).
4. **Pencarian & Galeri Horizontal (Referensi 2)**: *Search bar* berukuran besar terpusat dengan tipografi *"Temukan program yang tepat"*, diikuti *horizontal scroll carousel* untuk program populer lengkap dengan foto melengkung (*border-radius 20px*) dan deskripsi di bawahnya.
5. **Halaman Saved / Shortlist (Referensi 3 - Dark Mode `#10171B`)**: Sesuai referensi visual ketiga dengan tipografi menu besar vertikal di tengah, thumbnail foto mengapit di kiri dan kanan, serta kartu program tersimpan.
6. **Sudut Membulat Halus (Border Radius 14–24px)** dan tombol bergaya *pill badge*.

---

## 🧭 Peningkatan Struktur UX (User Experience)

Untuk mengatasi masalah tata kelola antarmuka yang sebelumnya kurang terstruktur, Co-Care menghadirkan arsitektur UX yang rapi:

1. **Struktur Navigasi Bertingkat (Navigation Hub)**:
   - **Kluster Eksplorasi**: *Beranda*, *Jelajahi Program*, *Mitra CSR*.
   - **Kluster Kolaborasi**: *Shortlist*, *Ruang Kolaborasi*.
   - **Kluster Portal & Hak Akses**: *Dashboard Perusahaan*, *Admin*.
   - **Contextual Breadcrumb Bar**: Penunjuk jalur halaman yang memberi orientasi jelas kepada pengguna di mana posisi mereka saat ini.
2. **Pencarian & Filter Terstruktur (Explore Program)**:
   - Pencarian instan dan filter kategori, lokasi, status, dan pengurutan (*sorting*).
   - Baris **Active Filter Chips** yang menampilkan filter aktif dan tombol *"Reset Semua"* dalam satu klik.
   - Transisi mulus: Mengklik chip kategori atau mengetik pencarian di Beranda langsung membawa pengguna ke halaman Explore dengan filter yang sudah terpasang.
3. **Modal Rincian Program Berbasis Sub-Tab**:
   - Memecah informasi padat menjadi 3 tab intuitif:
     - *Ikhtisar & Masalah* (Deskripsi, Latar Belakang Masalah, Sasaran SDGs).
     - *Penerima Manfaat & KPI* (Target Sasaran, Timeline 12 Bulan, Indikator Keberhasilan).
     - *Anggaran & Proposal* (Rincian Anggaran, Match Score, Unduh Dokumen PDF).
4. **Ruang Kolaborasi Terorganisir (3 Modul Kerja, 11 Tab Lengkap)**:
   - **Modul 1: Manajemen Proyek**: Ringkasan, Milestone & Tugas, Anggota & Peran, Jadwal Pertemuan.
   - **Modul 2: Komunikasi & Legalitas**: Pesan & Lampiran, Dokumen & MoU, Laporan Progres.
   - **Modul 3: Anggaran & Dampak ESG**: Pos Anggaran, Termin Pencairan Dana, Bukti Pengeluaran Dana, Indikator Dampak ESG.
   - *Interactive Task Checklist*: Mengklik tugas langsung memberikan umpan balik visual, menaikkan persentase progress bar proyek, dan tersimpan di `localStorage`.
5. **Drawer Panduan 28 PBI Terkategori**:
   - Dilengkapi *live search bar* untuk mencari PBI (misalnya: "MoU", "Anggaran", "Mitra").
   - Dikelompokkan ke dalam 5 fase siklus program dengan tombol *"Uji Fitur"* yang langsung membuka tampilan dan tab terkait.

---

## 🚀 Panduan Menjalankan Proyek Secara Lokal

Proyek ini berupa **monolith Next.js + Express.js**: satu proses Node, satu port, satu codebase. Express menangani REST API di `/api/*`, sisanya (halaman, aset `/_next`, file `public/`) diteruskan ke Next.js.

```mermaid
flowchart LR
  B[Browser] --> E["Express (server.js) :3000"]
  E -- "/api/*" --> A["server/api (REST)"]
  A --> D[("data/db.json")]
  E -- "selain /api" --> N["Next.js (src/app + public)"]
```

### Struktur Proyek (Monolith Fullstack)
```text
PPL WEB/ (Root Proyek)
├── server.js              # Entry point: Express + Next.js custom server
├── server/                # === BAGIAN BACKEND (Express.js) ===
│   ├── api/index.js       # Semua endpoint REST API (dipetakan ke 28 PBI)
│   ├── lib/crud.js        # Generator rute CRUD reusable
│   ├── db.js              # Data layer JSON (baca/tulis atomik)
│   └── data/seed.json     # Data awal (seed)
├── data/db.json           # Database runtime (dibuat otomatis, di-gitignore)
├── public/                # === BAGIAN ASSET & STATIC UI ===
│   ├── co-care-static.html
│   ├── styles.css
│   └── app.js             # Client logic; hydrate dari /api/state & sinkron balik
├── src/app/               # === BAGIAN FRONTEND (Next.js App Router) ===
├── next.config.mjs
└── package.json
```

### Jalankan di lokal
Cukup buka terminal di folder root proyek:
```bash
npm install
npm run dev        # development (auto-restart saat file server/ berubah)
```
Buka `http://localhost:3000`. API ada di `http://localhost:3000/api`.

---
///
## 🔐 Portal Akses & Autentikasi Pengguna

Sistem Co-Care memisahkan antarmuka login publik dan portal tata kelola keamanan untuk menjaga integritas akses:

| Akses Pengguna | URL Halaman | Keterangan & Akun Uji Coba |
|---|---|---|
| **Beranda Publik** | `http://localhost:3000/` | Akses katalog program CSR & direktori mitra pelaksana |
| **Login Pengguna** | `http://localhost:3000/login` | Khusus role **Perusahaan CSR** (`bambang@pertiwi.co.id`) & **Mitra Pelaksana** (`siti@hutanlestari.org`) |
| **Daftar Akun Baru** | `http://localhost:3000/register` | Pendaftaran mandiri entitas baru (Perusahaan / Mitra Pelaksana) |
| **Portal Super Admin** | **`http://localhost:3000/admin/login`** | **Portal Khusus Tata Kelola & Audit Keamanan Platform**<br>• Akun Admin: `admin@cocare.id`<br>• Password default: `password123`<br>• Dipisahkan dari login publik demi privasi dan keamanan sistem |

---

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development (Next HMR + restart otomatis backend) |
| `npm run build` | Build produksi Next.js |
| `npm start` | Jalankan server produksi (setelah `build`) |
| `npm run db:reset` | Kembalikan `data/db.json` ke isi `seed.json` |

Variabel lingkungan opsional: `PORT` (default `3000`), `DB_FILE` (lokasi file database).

### Endpoint API

| Method | Endpoint | PBI |
|---|---|---|
| GET | `/api/health` | – |
| GET / PUT | `/api/state` — snapshot seluruh data (dipakai UI) | – |
| POST | `/api/state/reset` | PBI-28 |
| CRUD | `/api/programs` (`?q=&category=&location=&status=&sort=match\|budget-asc\|budget-desc\|beneficiaries`) | PBI-05, 06, 07 |
| CRUD | `/api/partners` | PBI-01, 02, 04 |
| GET / POST / DELETE | `/api/shortlist`, `/api/shortlist/:programId` | PBI-08 |
| CRUD | `/api/interests` | PBI-09 |
| GET / PATCH | `/api/workspace` | PBI-10 |
| CRUD | `/api/workspace/{members,documents,meetings,messages,tasks,budgetItems,disbursements,proofs,progressReports,impactMetrics}` | PBI-11 – 20 |
| CRUD | `/api/admin/{verifications,abuseReports,auditLogs}` | PBI-23, 24, 26, 27 |
| GET / PATCH | `/api/admin/config` | PBI-28 |
| GET | `/api/admin/backup` — unduh seluruh database | PBI-28 |

"CRUD" = `GET /`, `GET /:id`, `POST /`, `PUT|PATCH /:id`, `DELETE /:id`.

---

## 📋 Pemetaan 28 Product Backlog Item (PBI)

| PBI ID | Nama Fitur / Item Backlog | Representasi UI di Co-Care |
|---|---|---|
| **PBI-01** | CRUD Profil Organisasi | Halaman Mitra & Modal Detail Profil Mitra |
| **PBI-02** | CRUD Dokumen Legalitas Organisasi | Status Verifikasi NPWP & SK Kemenkumham pada Profil & Tab Admin |
| **PBI-03** | CRUD Profil & Prioritas CSR Perusahaan | Header Dashboard Perusahaan & Pengaturan Prioritas |
| **PBI-04** | CRUD Profil Mitra Pelaksana Program | Direktori Mitra CSR & Aksi Daftarkan Mitra Baru |
| **PBI-05** | CRUD Program CSR dan Proposal | Modal Terbitkan Program CSR Baru & Detail Program |
| **PBI-06** | CRUD Target Penerima Manfaat | Input Target Sasaran & Kartu Ringkasan Metrik Program |
| **PBI-07** | CRUD Kriteria Matching, Pencarian & Filter | Search Bar Utama & Filter Panel di Halaman Jelajahi |
| **PBI-08** | CRUD Shortlist dan Rekomendasi Mitra CSR | Tab Tersimpan (Shortlist) & Rekomendasi di Dashboard Perusahaan |
| **PBI-09** | CRUD Ketertarikan dan Mutual Match CSR | Modal Ajukan Ketertarikan & Tab Mutual Match di Saved Page |
| **PBI-10** | CRUD Ruang Proyek Kolaborasi | Halaman Ruang Kolaborasi (Workspace Bersama) |
| **PBI-11** | CRUD Anggota dan Peran Proyek | Tab Anggota & Peran pada Ruang Kolaborasi |
| **PBI-12** | CRUD Dokumen Kerja Sama dan MoU | Tab Dokumen & MoU dengan Status E-Signed Legal |
| **PBI-13** | CRUD Data Jadwal Pertemuan Kolaborasi | Tab Jadwal Pertemuan Kolaborasi & Integrasi Link Rapat |
| **PBI-14** | CRUD Pesan dan Lampiran Kolaborasi | Tab Pesan & Lampiran (Chat UI Interaktif) |
| **PBI-15** | CRUD Milestone dan Tugas Proyek | Tab Milestone & Checklist Tugas yang Dapat Dicentang |
| **PBI-16** | CRUD Rencana dan Realisasi Anggaran | Tab Anggaran (Rencana Biaya vs Realisasi Terpakai) |
| **PBI-17** | CRUD Termin Pencairan Dana | Tab Termin Dana (Termin 1, 2, 3 dengan Unduh Bukti Transfer) |
| **PBI-18** | CRUD Bukti Penggunaan Dana | Tab Bukti Dana (Daftar Nota/Invoice & Unggah Bukti Baru) |
| **PBI-19** | CRUD Laporan Progres Program | Tab Laporan Progres (Triwulan I & II beserta Status Review) |
| **PBI-20** | CRUD Indikator Dampak Program | Tab Indikator Dampak (Pohon Tertanam, Karbon, Nelayan Terbina) |
| **PBI-21** | CRUD Data Review Laporan Program | Tab Admin "Review Laporan Program" & Status Persetujuan |
| **PBI-22** | CRUD Data Pelaporan dan Ringkasan CSR/ESG | Tombol Ekspor Laporan ESG di Dashboard & Tab Dampak |
| **PBI-23** | CRUD Data Laporan Penyalahgunaan | Tab Admin "Moderasi & Pelaporan" (Tiket Pengaduan Kasus) |
| **PBI-24** | CRUD Tindak Lanjut Moderasi | Aksi Moderasi (Peringatan & Penyelidikan pada Tiket Admin) |
| **PBI-25** | CRUD Akun dan Status Pengguna | Tab Admin "Akun & Status Pengguna" (Kelola Status Aktif/Review) |
| **PBI-26** | CRUD Data Verifikasi Organisasi | Tab Admin "Verifikasi Organisasi" (Aksi Setujui / Tolak Permohonan) |
| **PBI-27** | Pencatatan dan Penelusuran Audit Aktivitas | Tab Admin "Audit Trail Aktivitas" dengan Timestamp & IP Log |
| **PBI-28** | CRUD Konfigurasi Operasional dan Backup | Tab Admin "Konfigurasi" & Tombol Unduh Backup JSON |

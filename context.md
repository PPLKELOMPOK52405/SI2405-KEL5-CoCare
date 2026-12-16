# Project Context: CoCare — PBI-05 & PBI-06 Implementation

## 1. Gambaran Umum Proyek & Tech Stack
- **Nama Proyek:** CoCare (Platform CSR Matching & Management)
- **Repositori / Kelompok:** `SI2405-KEL5-CoCare` (Kelompok 5 — PPLKELOMPOK52405)
- **Epic Jira:** `COCARE-43`
- **Tech Stack:**
  - **Frontend:** Next.js, React, TypeScript (berjalan di `http://localhost:3000`)
  - **Backend:** Node.js, Express.js (folder `server/`)
  - **Database:** MySQL (`DB_NAME=cocare_db`, port `3306`, konfigurasi mengacu pada `.env.example`)
  - **Testing:** Python `unittest` / `pytest` + Selenium WebDriver (folder `test/` atau `src/test/`)
- **Aturan Wajib Workspace:**
  - Wajib mematuhi seluruh konvensi struktur kode, naming, dan arsitektur di `AGENTS.md`.
  - Wajib mematuhi seluruh aturan tampilan, warna, tipografi, dan komponen UI di `DESIGNSYSTEM.md`.
  - Jangan mengubah atau merusak fitur PBI lain yang sudah stabil di branch utama.

---

## 2. Ruang Lingkup Fitur (Sesuai Spesifikasi Jira)

### A. PBI-05 (`COCARE-23`): Manajemen Program CSR & Proposal
- **User Story:** *"Sebagai mitra pelaksana program, saya ingin membuat, melihat, mengubah, dan menghapus program CSR beserta tujuan, lokasi, kebutuhan dana, timeline, dan proposal agar program siap ditawarkan kepada perusahaan."*
- **Kebutuhan Fungsional & Aturan Bisnis:**
  1. **Tambah Program:** Mitra Pelaksana Program dapat menambahkan program dengan field lengkap:
     - `title` (judul program, wajib diisi)
     - `objectives` / `description` (tujuan program, wajib diisi)
     - `location` (lokasi pelaksanaan, wajib diisi)
     - `budget` / rentang anggaran (kebutuhan dana, numerik positif `> 0`)
     - `timeline` (jadwal/durasi pelaksanaan program, wajib diisi)
     - `proposal_url` / dokumen proposal
     - `sdgs` (tujuan SDGs terkait, misal: SDG 4, SDG 8)
     - `category` (kategori fokus CSR yang valid, misal: Pendidikan, Lingkungan, UMKM)
     - `status` (misal: `DRAFT`, `PUBLISHED` / `ACTIVE`, `INACTIVE`)
  2. **Tampil di Katalog (`/explore`):** Program yang memenuhi syarat tampil di katalog dengan detail yang benar, termasuk SDGs, fokus CSR, lokasi, dan anggaran.
  3. **Ubah Program:** Mitra pemilik dapat memperbarui data program/proposal dengan validasi input yang ketat.
  4. **Hapus / Nonaktifkan Program:** Mitra dapat menghapus *draft* atau menonaktifkan program yang belum terikat kolaborasi aktif. **Aturan penting:** Program yang sudah memiliki proyek/kolaborasi aktif **tidak dapat dihapus permanen**.
  5. **Syarat Publikasi:** Program hanya dapat dipublikasikan (`PUBLISHED`) jika seluruh data wajib untuk pencarian/matching sudah lengkap dan organisasi pemilik berstatus **`Verified`**.

### B. PBI-06 (`COCARE-28`): Target Penerima Manfaat (Target Beneficiaries)
- **User Story:** *"Sebagai mitra pelaksana program, saya ingin mengelola data target penerima manfaat pada program agar sasaran dan skala dampak program terdokumentasi."*
- **Relasi Data:** `1 Program (programs.id)` memiliki `1..N Target Beneficiaries (program_beneficiaries.program_id)`.
- **Endpoint API Utama:**
  - `GET /api/programs/:id/beneficiaries` — Melihat daftar target dan kategori penerima manfaat pada program tertentu (oleh Mitra maupun pihak berwenang).
  - `POST /api/programs/:id/beneficiaries` — Menambahkan target penerima manfaat pada program tertentu.
  - `PUT /api/programs/:id/beneficiaries/:beneficiaryId` — Mengubah jumlah/kategori target penerima manfaat.
  - `DELETE /api/programs/:id/beneficiaries/:beneficiaryId` — Menghapus target penerima manfaat.
- **Kebutuhan Fungsional & Aturan Bisnis:**
  1. **Field Utama:** `category` (kategori penerima manfaat, wajib diisi), `target_count` (jumlah target, numerik bulat **wajib `> 0`**), dan `unit` (satuan penerima manfaat, **wajib non-empty** seperti *Siswa*, *KK*, *Pelaku UMKM*).
  2. **Validasi Angka & Satuan:** Sistem wajib menolak penyimpanan/pembaruan jika `target_count <= 0` atau `unit` kosong.
  3. **Aturan Penghapusan & Riwayat:** Target penerima manfaat hanya dapat dihapus jika **belum dipakai dalam laporan final** (`is_final_reported = false`). Data historis yang sudah dilaporkan harus dipertahankan atau dikoreksi melalui riwayat (tidak boleh dihapus langsung).

---

## 3. Standar Selektor untuk Otomasi Pengujian (Selenium)
Agar skrip pengujian fungsional Selenium (`unittest`) sinkron 100% tanpa XPath rapuh:
- Setiap elemen `<input>`, `<select>`, `<textarea>`, dan `<button>` pada form PBI-05 & PBI-06 wajib memiliki atribut `id`, `name`, dan `data-testid` yang konsisten dan deskriptif.
- Pesan error validasi wajib dirender menggunakan elemen dengan atribut `role="alert"` atau `data-testid="error-message"`.

---

## 4. Target Luaran Setelah Planning Selesai
1. Audit branch Git saat ini (`staging` vs branch kerja) dan struktur folder existing (`server/`, `src/`, `shared/`).
2. Penyusunan `prd.md` setelah seluruh pertanyaan klarifikasi disepakati.
3. Implementasi bertahap: **Database Schema $\rightarrow$ Backend Express API $\rightarrow$ Frontend Next.js UI $\rightarrow$ Selenium Automated Test (`test_pbi5_pbi6.py`)**.
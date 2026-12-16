# Product Requirement Document (PRD)
## Co-Care: PBI-05 (Manajemen Program CSR & Proposal) & PBI-06 (Target Penerima Manfaat)

- **Proyek:** Co-Care (CSR Collaboration & Impact Management Platform)
- **Repositori:** `SI2405-KEL5-CoCare` (Kelompok 5 — PPLKELOMPOK52405)
- **Epic Jira:** `COCARE-43`
- **User Stories:**
  - **PBI-05 (`COCARE-23`):** *"Sebagai mitra pelaksana program, saya ingin membuat, melihat, mengubah, dan menghapus program CSR beserta tujuan, lokasi, kebutuhan dana, timeline, dan proposal agar program siap ditawarkan kepada perusahaan."*
  - **PBI-06 (`COCARE-28`):** *"Sebagai mitra pelaksana program, saya ingin mengelola data target penerima manfaat pada program agar sasaran dan skala dampak program terdokumentasi."*
- **Status Dokumen:** Approved Specification / Ready for Implementation

---

## 1. Arsitektur & Lingkungan Sistem

### 1.1 Tech Stack
* **Frontend:** Next.js 16 (App Router), React 19, TypeScript/JavaScript, CSS Variables berbasis `DESIGNSYSTEM.md`.
* **Backend:** Node.js, Express.js (mounted di `/api` dalam `server.js`).
* **Database:** MySQL (`DB_NAME=cocare_db`, port `3306`), pool connection `mysql2/promise` dengan **in-memory fallback** (`server/db.js` / Lowdb).
* **Automated Testing:** Python `pytest` / `unittest` + Selenium WebDriver (`test/selenium/pbi05/` dan `test/selenium/pbi06/`).

### 1.2 Database Mode & Fallback Strategy
* **Primary:** Koneksi ke MySQL aktif (`cocare_db`).
* **Fallback:** Jika server MySQL lokal tidak merespons (`ECONNREFUSED`, `ER_NO_SUCH_TABLE`, dll.), sistem otomatis menggunakan data in-memory di `server/db.js` tanpa menghasilkan *fatal crash*, sehingga skrip pengujian tetap dapat berjalan andal di berbagai *environment*.

---

## 2. Skema & Relasi Database

### 2.1 Entity Relationship Diagram (ERD) Ringkas

```mermaid
erDiagram
    PARTNERS ||--o{ PROGRAMS : "creates / owns"
    PROGRAMS ||--o{ PROGRAM_BENEFICIARIES : "has targets"

    PARTNERS {
        int id PK
        string name
        string verification_status
        boolean verified
    }

    PROGRAMS {
        int id PK
        int partner_id FK
        string title
        string category
        string location
        bigint budget
        string timeline
        string status
        text objectives
        json sdgs
        string proposal_file
        string proposal_url
        boolean has_active_project
        boolean is_deleted
    }

    PROGRAM_BENEFICIARIES {
        int id PK
        int program_id FK
        string category
        int target_count
        string unit
        text description
        boolean is_reported
    }
```

### 2.2 Spesifikasi Kolom Tabel

#### A. Tabel `programs` (PBI-05)
| Kolom | Tipe Data | Wajib | Keterangan & Validasi |
|---|---|---|---|
| `id` | INT AUTO_INCREMENT | Ya | Primary Key |
| `partner_id` | INT | Ya | Foreign Key ke `partners(id)` |
| `title` | VARCHAR(255) | Ya | Judul program, non-empty |
| `category` | VARCHAR(100) | Ya | Kategori fokus CSR (Lingkungan, Pendidikan, Air Bersih, Kesehatan, UMKM) |
| `location` | VARCHAR(255) | Ya | Lokasi pelaksanaan program, non-empty |
| `budget` | BIGINT | Ya | Nilai anggaran numerik, wajib `> 0` |
| `budget_formatted`| VARCHAR(100) | Tidak | Format representasi Rupiah (cth: "Rp 750.000.000") |
| `timeline` | VARCHAR(255) | Ya | Estimasi durasi/jadwal, non-empty |
| `status` | ENUM | Ya | 'Draft', 'Membuka Mitra', 'Sedang Berjalan', 'Selesai', 'Nonaktif' |
| `objectives` | TEXT | Ya | Tujuan dan deskripsi program, non-empty |
| `background` | TEXT | Tidak | Latar belakang masalah |
| `kpi` | TEXT | Tidak | Indikator capaian program |
| `sdgs` | JSON | Tidak | Array string daftar SDGs terkait |
| `proposal_file` | VARCHAR(255) | Tidak | Nama berkas proposal (cth: "Proposal_CSR_2026.pdf") |
| `proposal_url` | VARCHAR(500) | Tidak | URL tautan dokumen proposal |
| `img` | VARCHAR(500) | Tidak | Cover image program |
| `has_active_project` | BOOLEAN | Ya | Default `FALSE`. Jika `TRUE`, proteksi hapus aktif |
| `is_deleted` | BOOLEAN | Ya | Default `FALSE`. Penanda soft delete |

#### B. Tabel `program_beneficiaries` (PBI-06)
| Kolom | Tipe Data | Wajib | Keterangan & Validasi |
|---|---|---|---|
| `id` | INT AUTO_INCREMENT | Ya | Primary Key |
| `program_id` | INT | Ya | Foreign Key ke `programs(id)` (`ON DELETE CASCADE`) |
| `category` | VARCHAR(150) | Ya | Kategori sasaran (cth: "Siswa SD", "Petani"), non-empty |
| `target_count` | INT | Ya | Jumlah sasaran, wajib bulat `> 0` (BVA batas bawah valid = 1) |
| `unit` | VARCHAR(50) | Ya | Satuan sasaran (cth: "Orang", "KK", "Siswa"), non-empty |
| `description` | TEXT | Tidak | Keterangan detail dampak |
| `is_reported` | BOOLEAN | Ya | Default `FALSE`. Jika `TRUE`, dilarang dihapus |

---

## 3. Spesifikasi API & Kontrak Rute

Seluruh response error menggunakan format `{ "error": "Pesan error deskriptif" }`.

### 3.1 PBI-05: Program CSR

| Method | Endpoint | Deskripsi & Aturan Bisnis |
|---|---|---|
| `GET` | `/api/programs` | Filter `category`, `location`, `status`, `partner_id`, `q`, `sort`. Publik hanya melihat program dari mitra `Verified` dan non-`Draft`. |
| `GET` | `/api/programs/:id` | Mengambil detail lengkap program beserta relasi partner dan array `beneficiariesList`. |
| `POST` | `/api/programs` | Menambahkan program CSR baru. Wajib validasi: `title`, `location`, `timeline`, `objectives`, `budget > 0`. Jika status diajukan `Membuka Mitra`, partner wajib `Verified`. |
| `PUT` | `/api/programs/:id` | Mengubah program CSR. Validasi input yang sama dengan POST. |
| `DELETE` | `/api/programs/:id` | Jika `has_active_project == true` atau `status == 'Sedang Berjalan'`, tolak dengan HTTP 400/403. Jika aman, lakukan *soft delete* (`is_deleted = true`). |

### 3.2 PBI-06: Target Penerima Manfaat (Beneficiaries)
*Mendukung nested route standar Jira/context.md dan alias flat route.*

| Method | Endpoint Standar (Nested) | Endpoint Alias | Deskripsi & Aturan Bisnis |
|---|---|---|---|
| `GET` | `/api/programs/:id/beneficiaries` | — | Mengambil daftar target sasaran untuk program tertentu. |
| `POST` | `/api/programs/:id/beneficiaries` | — | Menambah target baru. Validasi: `target_count > 0`, `unit` non-empty, `category` non-empty. Menolak jika `target_count <= 0` dengan HTTP 400. |
| `PUT` | `/api/programs/:id/beneficiaries/:beneficiaryId` | `/api/beneficiaries/:id` | Mengubah target sasaran. Validasi ketat angka `> 0` dan satuan non-empty. |
| `DELETE` | `/api/programs/:id/beneficiaries/:beneficiaryId` | `/api/beneficiaries/:id` | Hapus target sasaran. Ditolak HTTP 400 jika target sudah dilaporkan (`is_reported == true`). |

---

## 4. Alur & Antarmuka Pengguna (`/explore`)

Sesuai panduan editorial `DESIGNSYSTEM.md`:
* **Warna:** Palette primer `--color-primary-green` (`#536F50`), `--color-deep-green` (`#354B36`), latar `--color-warm-cream` (`#F1E9E0`), dan kartu `--color-white` (`#FFFFFF`).
* **Tipografi:** *Plus Jakarta Sans* dengan heading kompak ber-letter-spacing negatif.
* **Role-Based Access Control (RBAC):**
  * Tombol **"Tambah Program"** / **"Usulkan Program"** (`data-testid="btn-add-program"`) di halaman `/explore` hanya aktif jika user aktif adalah **Mitra** dengan organisasi berstatus **Verified**.
  * Jika user bukan Mitra atau belum Verified, tombol berstatus *disabled* atau memunculkan alert informatif.
* **Aksi Kartu Program:**
  * Setiap kartu program di katalog menyediakan tombol aksi cepat bertuliskan **"Detail & Sasaran"** (`data-testid="btn-detail-sasaran"`).
  * Menekan tombol ini langsung membuka `ProgramDetailModal` dan mengaktifkan subtab **"Sasaran & Penerima Manfaat"** (`#modalTabBeneficiaries`).
  * Di dalam modal, tersedia tombol **"Tabel Manajemen"** untuk beralih atau menampilkan tabel kelola target penerima manfaat.

---

## 5. Standarisasi Selektor Otomasi Selenium (`data-testid`)

Untuk menjamin pengujian Selenium WebDriver (`pytest`/`unittest`) berjalan stabil tanpa XPath rapuh:

### 5.1 Program Form (`CreateProgramModal.jsx`)
* Tombol Pemicu Modal: `data-testid="btn-add-program"` (juga mendukung teks `"Tambah Program"` / `"Usulkan Program"`)
* Input Judul: `data-testid="input-program-title"`, `id="programTitle"`, `name="title"`
* Dropdown Kategori: `data-testid="input-program-category"`, `id="programCategory"`, `name="category"`
* Input Lokasi: `data-testid="input-program-location"`, `id="programLocation"`, `name="location"`
* Input Anggaran: `data-testid="input-program-budget"`, `id="programBudget"`, `name="budget"`
* Input Timeline: `data-testid="input-program-timeline"`, `id="programTimeline"`, `name="timeline"`
* Textarea Tujuan: `data-testid="input-program-objectives"`, `id="programObjectives"`, `name="objectives"`
* Input SDGs: `data-testid="input-program-sdgs"`, `name="sdgs"`
* Input Dokumen Proposal: `data-testid="input-program-proposal"`, `id="programProposal"`, `name="proposal"`
* Tombol Submit Form: `data-testid="btn-submit-program"`, teks `"Terbitkan"` / `"Simpan"`

### 5.2 Beneficiary Target Form & Table (`ProgramDetailModal.jsx`)
* Tombol Aksi di Kartu: `data-testid="btn-detail-sasaran"`, teks `"Detail & Sasaran"`
* Tombol Manajemen: tombol dengan teks `"Tabel Manajemen"`
* Input Kategori Sasaran: `data-testid="input-beneficiary-category"`, `id="beneficiaryCategory"`, `name="category"`
* Input Jumlah Target: `data-testid="input-beneficiary-count"`, `id="beneficiaryTargetCount"`, `name="target_count"`
* Input Satuan Target: `data-testid="input-beneficiary-unit"`, `id="beneficiaryUnit"`, `name="unit"`
* Textarea Keterangan: `data-testid="input-beneficiary-description"`, `name="description"`
* Tombol Tambah/Simpan Target: `data-testid="btn-submit-beneficiary"`, teks `"Simpan Target"` / `"Tambah Sasaran"`
* Tombol Hapus Baris Target: `data-testid="btn-delete-beneficiary-{id}"`

### 5.3 Feedback, Validasi, & Notifikasi
* Pesan Error Form: `<div role="alert" data-testid="error-message" class="text-red ...">`
* Toast Sukses: `data-testid="toast-success"`

---

## 6. Kasus Uji & Acceptance Criteria (Sesuai Test Suite)

### 6.1 Test Suite PBI-05 (`test_pbi05_program.py`)
1. **TC.PBI05.001:** Membuat program CSR lengkap dengan data valid (`title`, `location`, `budget=50000000`, `objectives`) berhasil disimpan.
2. **TC.PBI05.002:** Validasi form menolak submit jika field wajib kosong (form tetap terbuka, tombol submit tetap tampil).
3. **TC.PBI05.003:** Katalog menampilkan daftar program CSR dengan data terformat dan filter berfungsi.
4. **TC.PBI05.004:** Memperbarui data program CSR melalui tombol Edit.
5. **TC.PBI05.005:** Pembatasan publikasi program jika organisasi mitra berstatus `Pending`.
6. **TC.PBI05.006:** Pembatasan penghapusan program yang terikat kolaborasi aktif (`has_active_project = true`).
7. **TC.PBI05.007:** Equivalence Partitioning (EP) input program CSR.
8. **TC.PBI05.008:** Boundary Value Analysis (BVA) batas anggaran program (`budget = 0` ditolak, `budget = 1` diterima).

### 6.2 Test Suite PBI-06 (`test_pbi06_beneficiaries.py`)
1. **TS.PBI06.001:** Menambahkan target penerima manfaat pada program tertentu melalui modal.
2. **TS.PBI06.002:** Menampilkan daftar target dan akumulasi total penerima manfaat pada program.
3. **TS.PBI06.003:** Validasi API menolak jumlah target `<= 0` atau satuan kosong dengan HTTP 400.
4. **TS.PBI06.004:** Mengubah jumlah dan kategori target melalui antarmuka tabel.
5. **TS.PBI06.005:** Integritas proteksi penghapusan target yang sudah masuk laporan final (`is_reported = true`).
6. **TS.PBI06.006:** Equivalence Partitioning (EP) kelas jumlah & kategori target (angka negatif ditolak).
7. **TS.PBI06.007:** Boundary Value Analysis (BVA) batas nilai jumlah target (`target_count = 0` ditolak).

---

## 7. Rencana Tahapan Eksekusi

1. **Tahap 1: Backend API Refinement & Routing Alignment**
   * Perbarui [server/api/programs-mysql.js](file:///c:/Users/hp/Documents/GitHub/SI2405-KEL5-CoCare/server/api/programs-mysql.js) untuk mendukung rute nested `/programs/:id/beneficiaries/:beneficiaryId` dan alias `/beneficiaries/:id`.
   * Pastikan validasi ketat `budget > 0`, `target_count > 0`, `unit != ""`, proteksi `has_active_project`, dan `is_reported`.
2. **Tahap 2: Frontend Components & Design System Alignment**
   * Perbarui [src/components/modals/CreateProgramModal.jsx](file:///c:/Users/hp/Documents/GitHub/SI2405-KEL5-CoCare/src/components/modals/CreateProgramModal.jsx) dengan atribut `data-testid`, validasi visual, dan pesan error `role="alert"`.
   * Perbarui [src/components/modals/ProgramDetailModal.jsx](file:///c:/Users/hp/Documents/GitHub/SI2405-KEL5-CoCare/src/components/modals/ProgramDetailModal.jsx) dengan tombol "Tabel Manajemen", form sasaran ber-`data-testid`, dan kalkulasi akumulasi sasaran.
   * Perbarui [src/components/views/ExploreView.jsx](file:///c:/Users/hp/Documents/GitHub/SI2405-KEL5-CoCare/src/components/views/ExploreView.jsx) dengan tombol "Detail & Sasaran" (`data-testid="btn-detail-sasaran"`) pada kartu program dan kontrol hak akses tombol "Tambah Program".
3. **Tahap 3: Verifikasi Pengujian**
   * Jalankan unit test JavaScript: `npm test`.
   * Jalankan otomasi Selenium: `pytest test/selenium/pbi05/` dan `pytest test/selenium/pbi06/`.

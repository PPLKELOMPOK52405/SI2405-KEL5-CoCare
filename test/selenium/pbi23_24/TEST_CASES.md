# Test Case PBI-23 & PBI-24

**Project:** CSR Platform  
**Epic:** Pengaduan Penyalahgunaan dan Tindak Lanjut Moderasi  
**Author:** Haikal Apriandi  
**Environment:** Windows 11, `http://localhost:3000`, Google Chrome 158  
**Tools:** Python 3.13.3, pytest 9.2.0, Selenium 4.52.0  
**Execution Date:** 30 November 2026

## PBI-23 — Data Laporan Penyalahgunaan

| Scenario ID | Case ID | Type | Test Case | Automated Function |
|---|---|---|---|---|
| TS.PBI23.001 | TC.PBI23.001.001 | Positive | Membuat laporan valid dengan bukti privat dan audit awal | `test_tc_pbi23_001_001_buat_laporan_dengan_bukti` |
| TS.PBI23.002 | TC.PBI23.002.001 | Positive / Decision Table / RBAC | Pemilik dan Admin dapat membaca laporan/bukti; pengguna lain ditolak | `test_tc_pbi23_002_001_hak_akses_dan_bukti_privat` |
| TS.PBI23.003 | TC.PBI23.003.001 | Positive | Menambah informasi dan bukti tanpa mengubah laporan awal | `test_tc_pbi23_003_001_tambah_informasi_dan_bukti` |
| TS.PBI23.004 | TC.PBI23.004.001 | Negative / EP | Menolak field wajib kosong dan format bukti tidak didukung | `test_tc_pbi23_004_001_validasi_field_wajib_dan_format_bukti` |
| TS.PBI23.005 | TC.PBI23.005.001 | Positive / State Transition | Menarik laporan tanpa hard delete dan mempertahankan riwayat | `test_tc_pbi23_005_001_tarik_laporan_tanpa_hard_delete` |
| TS.PBI23.006 | TC.PBI23.006.001 | Negative / EP | Menerima objek akun valid dan menolak akun sendiri/Admin/objek tidak dikenal | `test_tc_pbi23_006_001_equivalence_partition_objek_laporan` |
| TS.PBI23.007 | TC.PBI23.007.001 | Negative / BVA | Batas uraian: 19/2001 ditolak, 20/2000 diterima | `test_tc_pbi23_007_001_bva_panjang_uraian_19_20_2000_2001` |

## PBI-24 — Tindak Lanjut Moderasi

| Scenario ID | Case ID | Type | Test Case | Automated Function |
|---|---|---|---|---|
| TS.PBI24.001 | TC.PBI24.001.001 | Positive | Admin membuat kasus dari laporan dan menyimpan aktor/waktu | `test_tc_pbi24_001_001_buat_kasus_dari_laporan` |
| TS.PBI24.002 | TC.PBI24.002.001 | Positive | Admin melihat pelapor, objek, bukti privat, dan riwayat kasus | `test_tc_pbi24_002_001_detail_bukti_dan_riwayat_kasus` |
| TS.PBI24.003 | TC.PBI24.003.001 | Positive / State Transition | Menambah tindak lanjut dan mengubah IN_REVIEW ke ACTION_REQUIRED | `test_tc_pbi24_003_001_tindak_lanjut_dan_status_action_required` |
| TS.PBI24.004 | TC.PBI24.004.001 | Negative / RBAC | UI dan API menolak akses serta perubahan kasus oleh nonadmin | `test_tc_pbi24_004_001_nonadmin_tidak_dapat_mengakses_moderasi` |
| TS.PBI24.005 | TC.PBI24.005.001 | Positive / State Transition | Menggabungkan kasus duplikat tanpa menghapus sumber | `test_tc_pbi24_005_001_gabung_kasus_duplikat_tanpa_hapus` |
| TS.PBI24.006 | TC.PBI24.006.001 | Decision Table | Membatasi transisi dan menyembunyikan catatan/keputusan internal | `test_tc_pbi24_006_001_decision_table_transisi_dan_catatan_internal` |
| TS.PBI24.007 | TC.PBI24.007.001 | State Transition | Transisi IN_REVIEW → RESOLVED → CLOSED dan masuk arsip | `test_tc_pbi24_007_001_state_transition_resolved_ke_closed` |

Semua langkah, expected result, actual result, status, dan teknik pengujian
per test case tersedia dalam workbook Excel pada folder yang sama.

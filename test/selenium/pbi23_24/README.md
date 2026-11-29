# Selenium E2E PBI-23 & PBI-24

Suite ini mengotomasi alur **Data Laporan Penyalahgunaan (PBI-23)** dan
**Tindak Lanjut Moderasi (PBI-24)** menggunakan Python, `pytest`, Selenium,
dan Google Chrome.

## Cakupan

- 7 test case PBI-23: Positive, Negative, EP, BVA, RBAC, privasi bukti,
  state transition penarikan, dan proteksi hard delete.
- 7 test case PBI-24: pembuatan kasus, bukti/riwayat, tindak lanjut,
  keputusan, RBAC, catatan internal, merge, hard delete, decision table,
  dan state transition.
- Screenshot otomatis untuk setiap test case disimpan ke
  `test/selenium/screenshots/bukti_test_tc_pbi23_*.png` dan
  `test/selenium/screenshots/bukti_test_tc_pbi24_*.png`.

Daftar test case lengkap tersedia di
`test/selenium/pbi23_24/TEST_CASES.md` dan workbook
`test/selenium/pbi23_24/CSRPlatform_Test_Case_PBI23_PBI24_Haikal.xlsx`.

## Prasyarat

1. Jalankan aplikasi lokal:

   ```powershell
   npm run dev
   ```

2. Pasang dependency Python:

   ```powershell
   python -m pip install -r test/selenium/requirements.txt
   ```

3. Pastikan Google Chrome dan Selenium Manager dapat dijalankan.

## Menjalankan di Chrome yang terlihat

Semua PBI-23 dan PBI-24:

```powershell
python -m pytest -c test/selenium/pytest.ini test/selenium/pbi23_24 -v --headed --browser chrome
```

PBI-23 saja:

```powershell
python -m pytest -c test/selenium/pytest.ini test/selenium/pbi23_24/test_pbi23_reports.py -v --headed --browser chrome
```

PBI-24 saja:

```powershell
python -m pytest -c test/selenium/pytest.ini test/selenium/pbi23_24/test_pbi24_moderation.py -v --headed --browser chrome
```

Untuk CI/headless, hapus opsi `--headed`.

## Catatan isolasi data

- Suite ditujukan untuk environment lokal pengujian.
- Fixture memanggil `POST /api/state/reset` sebelum dan sesudah setiap test
  agar setiap test dimulai dari seed yang sama.
- Sesi login dan data buatan test dibersihkan saat teardown.
- Berkas bukti yang dibuat Selenium juga dihapus dari
  `data/uploads/trust-safety` setelah test selesai.

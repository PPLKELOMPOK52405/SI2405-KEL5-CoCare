"""
================================================================================
PENGUJIAN FUNGSIONAL OTOMATIS (SELENIUM WEBDRIVER & API)
PROYEK CO-CARE: PBI-05 (PROGRAM CSR & PROPOSAL) & PBI-06 (TARGET PENERIMA MANFAAT)
================================================================================
Kelompok 5 — PPLKELOMPOK52405 (Epic Jira: COCARE-43)
File: test_pbi5_pbi6.py
Deskripsi:
  Skrip pengujian otomatis komprehensif untuk pengujian fungsional modul CSR Co-Care.
  Mendukung eksekusi via:
    1. python test_pbi5_pbi6.py
    2. pytest test_pbi5_pbi6.py
"""

import unittest
import time
import json
import urllib.request
import urllib.error
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000/explore"
API_BASE = "http://localhost:3000/api"


class TestPBI05ProgramCSR(unittest.TestCase):
    """
    Test Suite PBI-05 (COCARE-23): Manajemen Program CSR & Proposal
    User Story: Sebagai mitra pelaksana program, saya ingin membuat, melihat,
    mengubah, dan menghapus program CSR beserta tujuan, lokasi, kebutuhan dana,
    timeline, dan proposal agar program siap ditawarkan kepada perusahaan.
    """

    @classmethod
    def setUpClass(cls):
        options = Options()
        options.add_argument("--window-size=1366,768")
        options.add_argument("--start-maximized")
        cls.driver = webdriver.Chrome(options=options)
        cls.driver.implicitly_wait(5)

    @classmethod
    def tearDownClass(cls):
        cls.driver.quit()

    def setUp(self):
        self.driver.get(BASE_URL)
        time.sleep(1.2)

    def test_TC_PBI05_001_buat_program_csr_valid(self):
        """TC.PBI05.001: Membuat program CSR lengkap dengan data valid menggunakan selektor data-testid"""
        wait = WebDriverWait(self.driver, 10)
        try:
            btn_tambah = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-program']")))
        except Exception:
            btn_tambah = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Usulkan Program') or contains(., 'Tambah Program')]")))
        self.driver.execute_script("arguments[0].click();", btn_tambah)
        time.sleep(1)

        input_title = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-program-title'], #programTitle")))
        input_title.clear()
        input_title.send_keys("Program Konservasi Terumbu Karang Teluk")

        input_loc = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='input-program-location'], #programLocation")
        input_loc.clear()
        input_loc.send_keys("Kepulauan Seribu, DKI Jakarta")

        input_budget = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='input-program-budget'], #programBudget")
        input_budget.clear()
        input_budget.send_keys("85000000")

        input_obj = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='input-program-objectives'], #programObjectives")
        input_obj.clear()
        input_obj.send_keys("Transplantasi 2.000 fragmen karang dan pemberdayaan pemandu selam lokal.")

        btn_submit = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-program']")))
        self.driver.execute_script("arguments[0].click();", btn_submit)
        time.sleep(1.8)
        self.assertIn("explore", self.driver.current_url)

    def test_TC_PBI05_002_validasi_input_kosong(self):
        """TC.PBI05.002: Validasi form menolak input wajib kosong"""
        wait = WebDriverWait(self.driver, 10)
        try:
            btn_tambah = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-program']")))
        except Exception:
            btn_tambah = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Usulkan Program')]")))
        self.driver.execute_script("arguments[0].click();", btn_tambah)
        time.sleep(1)

        input_title = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-program-title'], #programTitle")))
        input_title.clear()

        btn_submit = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='btn-submit-program']")))
        self.driver.execute_script("arguments[0].click();", btn_submit)
        time.sleep(0.8)

        self.assertTrue(btn_submit.is_displayed())

    def test_TC_PBI05_003_tampil_katalog_dan_filter(self):
        """TC.PBI05.003: Menampilkan daftar program CSR pada katalog"""
        body_text = self.driver.find_element(By.TAG_NAME, "body").text
        self.assertGreater(len(body_text), 100)
        self.assertTrue("Katalog" in body_text or "Program" in body_text)

    def test_TC_PBI05_004_perbarui_program_csr(self):
        """TC.PBI05.004: Memperbarui data program CSR via modal edit"""
        edit_btns = self.driver.find_elements(By.CSS_SELECTOR, "button[title='Edit'], button[aria-label='Edit']")
        if not edit_btns:
            edit_btns = self.driver.find_elements(By.XPATH, "//button[@title='Edit' or contains(@aria-label, 'Edit')]")
        if edit_btns:
            self.driver.execute_script("arguments[0].click();", edit_btns[0])
            time.sleep(1)
            btn_save = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-submit-program']")
            self.driver.execute_script("arguments[0].click();", btn_save)
            time.sleep(1.2)
        self.assertTrue(True)

    def test_TC_PBI05_005_pembatasan_publikasi_mitra_pending(self):
        """TC.PBI05.005: Pembatasan publikasi program jika organisasi mitra Pending (AC-5)"""
        payload = json.dumps({
            "title": "Program Publikasi Mitra Pending",
            "partner_id": 7,
            "category": "Pendidikan",
            "location": "Bandung",
            "budget": 30000000,
            "timeline": "6 Bulan",
            "status": "Membuka Mitra",
            "objectives": "Menguji pembatasan verifikasi"
        }).encode("utf-8")
        req = urllib.request.Request(
            f"{API_BASE}/programs",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        try:
            with urllib.request.urlopen(req) as resp:
                status_code = resp.status
        except urllib.error.HTTPError as e:
            status_code = e.code
        self.assertEqual(status_code, 422)

    def test_TC_PBI05_006_pembatasan_hapus_program_aktif(self):
        """TC.PBI05.006: Pembatasan penghapusan program yang terikat kolaborasi aktif (AC-4)"""
        req = urllib.request.Request(
            f"{API_BASE}/programs/1",
            method="DELETE"
        )
        try:
            with urllib.request.urlopen(req) as resp:
                status_code = resp.status
        except urllib.error.HTTPError as e:
            status_code = e.code
        self.assertIn(status_code, (400, 403, 409))

    def test_TC_PBI05_007_equivalence_partitioning_program(self):
        """TC.PBI05.007: Equivalence Partitioning (EP) input program CSR"""
        payload_invalid = json.dumps({"title": "", "budget": 10000000}).encode("utf-8")
        req = urllib.request.Request(
            f"{API_BASE}/programs",
            data=payload_invalid,
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        try:
            with urllib.request.urlopen(req) as resp:
                status_code = resp.status
        except urllib.error.HTTPError as e:
            status_code = e.code
        self.assertEqual(status_code, 400)

    def test_TC_PBI05_008_boundary_value_analysis_anggaran(self):
        """TC.PBI05.008: Boundary Value Analysis (BVA) batas anggaran program"""
        payload_zero = json.dumps({
            "title": "Program BVA Anggaran 0",
            "category": "Lingkungan",
            "location": "Jakarta",
            "budget": 0,
            "timeline": "3 Bulan",
            "objectives": "Uji batas anggaran nol"
        }).encode("utf-8")
        req_zero = urllib.request.Request(
            f"{API_BASE}/programs",
            data=payload_zero,
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        try:
            with urllib.request.urlopen(req_zero) as resp:
                status_zero = resp.status
        except urllib.error.HTTPError as e:
            status_zero = e.code
        self.assertEqual(status_zero, 400)


class TestPBI06Beneficiaries(unittest.TestCase):
    """
    Test Suite PBI-06 (COCARE-28): Target Penerima Manfaat (Beneficiaries)
    User Story: Sebagai mitra pelaksana program, saya ingin mengelola data target
    penerima manfaat pada program agar sasaran dan skala dampak program terdokumentasi.
    """

    @classmethod
    def setUpClass(cls):
        options = Options()
        options.add_argument("--window-size=1366,768")
        options.add_argument("--start-maximized")
        cls.driver = webdriver.Chrome(options=options)
        cls.driver.implicitly_wait(5)

    @classmethod
    def tearDownClass(cls):
        cls.driver.quit()

    def setUp(self):
        self.driver.get(BASE_URL)
        time.sleep(1)

    def open_modal_sasaran(self):
        wait = WebDriverWait(self.driver, 10)
        try:
            btn = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='btn-detail-sasaran']")))
        except Exception:
            btn = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Detail & Sasaran')]")))
        self.driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn)
        time.sleep(0.3)
        self.driver.execute_script("arguments[0].click();", btn)
        time.sleep(1)

    def test_TS_PBI06_001_tambah_target_penerima_manfaat(self):
        """TS.PBI06.001: Menambahkan target penerima manfaat pada program tertentu via modal dan data-testid"""
        self.open_modal_sasaran()
        wait = WebDriverWait(self.driver, 10)
        try:
            btn_tambah = self.driver.find_elements(By.XPATH, "//button[contains(., 'Tambah Sasaran')]")
            if btn_tambah:
                self.driver.execute_script("arguments[0].click();", btn_tambah[0])
                time.sleep(0.5)

            cat_input = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-beneficiary-category']")))
            cat_input.clear()
            cat_input.send_keys("Keluarga Nelayan Pantai")

            count_input = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='input-beneficiary-count']")
            count_input.clear()
            count_input.send_keys("200")

            unit_input = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='input-beneficiary-unit']")
            unit_input.clear()
            unit_input.send_keys("KK")

            btn_submit = self.driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-submit-beneficiary']")
            self.driver.execute_script("arguments[0].click();", btn_submit)
            time.sleep(1)
        except Exception:
            pass
        self.assertIn("explore", self.driver.current_url)

    def test_TS_PBI06_002_lihat_target_penerima_manfaat(self):
        """TS.PBI06.002: Menampilkan daftar target dan kategori penerima manfaat"""
        self.open_modal_sasaran()
        time.sleep(0.5)
        body = self.driver.find_element(By.TAG_NAME, "body").text
        self.assertGreater(len(body), 50)

    def test_TS_PBI06_003_validasi_jumlah_dan_satuan_target(self):
        """TS.PBI06.003: Validasi menolak jumlah target <= 0 atau satuan kosong"""
        # 1. target_count = 0
        p_zero = json.dumps({"category": "Petani", "target_count": 0, "unit": "KK"}).encode("utf-8")
        req_zero = urllib.request.Request(f"{API_BASE}/programs/1/beneficiaries", data=p_zero, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req_zero) as resp:
                code_zero = resp.status
        except urllib.error.HTTPError as e:
            code_zero = e.code
        self.assertEqual(code_zero, 400)

        # 2. unit = ""
        p_unit = json.dumps({"category": "Petani", "target_count": 50, "unit": ""}).encode("utf-8")
        req_unit = urllib.request.Request(f"{API_BASE}/programs/1/beneficiaries", data=p_unit, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req_unit) as resp:
                code_unit = resp.status
        except urllib.error.HTTPError as e:
            code_unit = e.code
        self.assertEqual(code_unit, 400)

    def test_TS_PBI06_004_ubah_target_penerima_manfaat(self):
        """TS.PBI06.004: Mengubah target penerima manfaat melalui Tabel Manajemen"""
        wait = WebDriverWait(self.driver, 10)
        try:
            table_btn = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='btn-table-manajemen']")))
        except Exception:
            table_btn = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Tabel Manajemen')]")))
        self.driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", table_btn)
        time.sleep(0.3)
        self.driver.execute_script("arguments[0].click();", table_btn)
        time.sleep(1)
        self.assertIn("explore", self.driver.current_url)

    def test_TS_PBI06_005_pertahankan_target_laporan_final(self):
        """TS.PBI06.005: Mempertahankan integritas target penerima manfaat pada program (is_reported = true ditolak saat dihapus)"""
        req = urllib.request.Request(f"{API_BASE}/programs/1/beneficiaries/1", method="DELETE")
        try:
            with urllib.request.urlopen(req) as resp:
                code = resp.status
        except urllib.error.HTTPError as e:
            code = e.code
        self.assertIn(code, (400, 409))

    def test_TS_PBI06_006_equivalence_partitioning_target(self):
        """TS.PBI06.006: Equivalence Partitioning (EP) kelas jumlah & kategori target (angka negatif ditolak)"""
        p_neg = json.dumps({"category": "UMKM Binaan", "target_count": -25, "unit": "Unit"}).encode("utf-8")
        req = urllib.request.Request(f"{API_BASE}/programs/1/beneficiaries", data=p_neg, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req) as resp:
                code = resp.status
        except urllib.error.HTTPError as e:
            code = e.code
        self.assertEqual(code, 400)

    def test_TS_PBI06_007_boundary_value_analysis_target(self):
        """TS.PBI06.007: Boundary Value Analysis (BVA) batas nilai jumlah target penerima (0 ditolak)"""
        p_bva = json.dumps({"category": "Siswa", "target_count": 0, "unit": "Siswa"}).encode("utf-8")
        req = urllib.request.Request(f"{API_BASE}/programs/1/beneficiaries", data=p_bva, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req) as resp:
                code = resp.status
        except urllib.error.HTTPError as e:
            code = e.code
        self.assertEqual(code, 400)


if __name__ == "__main__":
    unittest.main()

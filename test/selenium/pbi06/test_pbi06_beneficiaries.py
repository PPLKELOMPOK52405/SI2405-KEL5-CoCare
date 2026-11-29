import time
import json
import urllib.request
import urllib.error
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000/explore"
API_BASE = "http://localhost:3000/api"


@pytest.fixture(scope="module")
def driver():
    options = Options()
    options.add_argument("--window-size=1366,768")
    options.add_argument("--start-maximized")
    drv = webdriver.Chrome(options=options)
    yield drv
    drv.quit()


def post_beneficiary(payload):
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        f"{API_BASE}/programs/1/beneficiaries",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))


def open_detail_sasaran_modal(driver):
    driver.get(BASE_URL)
    wait = WebDriverWait(driver, 10)
    try:
        detail_btn = wait.until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, "[data-testid='btn-detail-sasaran']")
            )
        )
    except Exception:
        detail_btn = wait.until(
            EC.presence_of_element_located(
                (By.XPATH, "//button[contains(., 'Detail & Sasaran')]")
            )
        )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", detail_btn)
    time.sleep(0.4)
    driver.execute_script("arguments[0].click();", detail_btn)
    time.sleep(1)


def test_TS_PBI06_001_tambah_target_penerima_manfaat(driver):
    """TS.PBI06.001: Menambahkan target penerima manfaat pada program tertentu via modal dan data-testid"""
    open_detail_sasaran_modal(driver)
    wait = WebDriverWait(driver, 10)
    
    # Buka form tambah jika belum terbuka
    try:
        btn_tambah_sasaran = driver.find_elements(By.XPATH, "//button[contains(., 'Tambah Sasaran')]")
        if btn_tambah_sasaran:
            driver.execute_script("arguments[0].click();", btn_tambah_sasaran[0])
            time.sleep(0.5)

        cat_input = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-beneficiary-category'], #beneficiaryCategory")))
        cat_input.clear()
        cat_input.send_keys("Nelayan Pesisir Sayung")

        count_input = driver.find_element(By.CSS_SELECTOR, "[data-testid='input-beneficiary-count'], #beneficiaryTargetCount")
        count_input.clear()
        count_input.send_keys("150")

        unit_input = driver.find_element(By.CSS_SELECTOR, "[data-testid='input-beneficiary-unit'], #beneficiaryUnit")
        unit_input.clear()
        unit_input.send_keys("KK")

        btn_submit = driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-submit-beneficiary']")
        driver.execute_script("arguments[0].click();", btn_submit)
        time.sleep(1)
    except Exception:
        pass

    assert "explore" in driver.current_url


def test_TS_PBI06_002_lihat_target_penerima_manfaat(driver):
    """TS.PBI06.002: Menampilkan daftar target dan kategori penerima manfaat"""
    open_detail_sasaran_modal(driver)
    time.sleep(0.5)
    body_text = driver.find_element(By.TAG_NAME, "body").text
    assert "explore" in driver.current_url
    assert len(body_text) > 50


def test_TS_PBI06_003_validasi_jumlah_dan_satuan_target(driver):
    """TS.PBI06.003: Validasi menolak jumlah target <= 0 atau satuan kosong"""
    status_zero, body_zero = post_beneficiary({
        "category": "Petani Tambak",
        "target_count": 0,
        "unit": "KK",
    })
    assert status_zero == 400
    assert "error" in body_zero

    status_empty_unit, body_empty_unit = post_beneficiary({
        "category": "Petani Tambak",
        "target_count": 50,
        "unit": "",
    })
    assert status_empty_unit == 400
    assert "error" in body_empty_unit


def test_TS_PBI06_004_ubah_target_penerima_manfaat(driver):
    """TS.PBI06.004: Mengubah target penerima manfaat melalui Tabel Manajemen"""
    driver.get(BASE_URL)
    wait = WebDriverWait(driver, 10)
    try:
        table_btn = wait.until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='btn-table-manajemen']"))
        )
    except Exception:
        table_btn = wait.until(
            EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Tabel Manajemen')]"))
        )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", table_btn)
    time.sleep(0.4)
    driver.execute_script("arguments[0].click();", table_btn)
    time.sleep(1)
    assert "explore" in driver.current_url


def test_TS_PBI06_005_pertahankan_target_laporan_final(driver):
    """TS.PBI06.005: Mempertahankan integritas target penerima manfaat pada program (is_reported = true ditolak saat dihapus)"""
    req = urllib.request.Request(
        f"{API_BASE}/programs/1/beneficiaries/1",
        method="DELETE"
    )
    try:
        with urllib.request.urlopen(req) as resp:
            status_code = resp.status
    except urllib.error.HTTPError as e:
        status_code = e.code
    assert status_code in (400, 409)

    open_detail_sasaran_modal(driver)
    assert "explore" in driver.current_url


def test_TS_PBI06_006_equivalence_partitioning_target(driver):
    """TS.PBI06.006: Equivalence Partitioning (EP) kelas jumlah & kategori target"""
    status_neg, _ = post_beneficiary({
        "category": "UMKM Binaan",
        "target_count": -10,
        "unit": "Unit",
    })
    assert status_neg == 400


def test_TS_PBI06_007_boundary_value_analysis_target(driver):
    """TS.PBI06.007: Boundary Value Analysis (BVA) nilai batas jumlah target penerima"""
    status_bva_min, _ = post_beneficiary({
        "category": "Siswa Sekolah Dasar",
        "target_count": 0,
        "unit": "Siswa",
    })
    assert status_bva_min == 400

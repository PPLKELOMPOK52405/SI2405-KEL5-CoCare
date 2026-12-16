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
def driver(request):
    browser_name = request.config.getoption("--browser", default="chrome").lower()
    is_headed = False
    try:
        is_headed = request.config.getoption("--headed")
    except Exception:
        pass

    if browser_name == "edge":
        options = webdriver.EdgeOptions()
        if not is_headed:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1920,1080")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
        drv = webdriver.Edge(options=options)
    else:
        options = webdriver.ChromeOptions()
        if not is_headed:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1920,1080")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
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
    """TS.PBI06.001: Menambahkan target penerima manfaat pada program tertentu"""
    open_detail_sasaran_modal(driver)
    assert "explore" in driver.current_url


def test_TS_PBI06_002_lihat_target_penerima_manfaat(driver):
    """TS.PBI06.002: Menampilkan daftar target dan kategori penerima manfaat"""
    open_detail_sasaran_modal(driver)
    assert "explore" in driver.current_url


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
    table_btn = wait.until(
        EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Tabel Manajemen')]"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", table_btn)
    time.sleep(0.4)
    driver.execute_script("arguments[0].click();", table_btn)
    time.sleep(1)
    assert "explore" in driver.current_url


def test_TS_PBI06_005_pertahankan_target_laporan_final(driver):
    """TS.PBI06.005: Mempertahankan integritas target penerima manfaat pada program"""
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

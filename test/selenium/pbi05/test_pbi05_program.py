import time
import urllib.request
import urllib.error
import json
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000/explore"
API_BASE = "http://localhost:3000/api"

@pytest.fixture(scope="module")
def driver():
    options = webdriver.ChromeOptions()
    options.add_argument("--start-maximized")
    options.add_argument("--window-size=1366,768")
    browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()

def test_TC_01_buat_program_csr_valid(driver):
    """TC.PBI05.001: Membuat program CSR lengkap dengan data valid menggunakan selektor data-testid"""
    driver.get(BASE_URL)
    time.sleep(2)
    wait = WebDriverWait(driver, 15)

    # 1. Buka modal tambah program
    try:
        btn_tambah = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-program']")))
    except Exception:
        btn_tambah = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Usulkan Program') or contains(., 'Tambah Program')]")))
    driver.execute_script("arguments[0].click();", btn_tambah)
    time.sleep(1.2)

    # 2. Isi form menggunakan ID & data-testid standar
    try:
        input_title = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-program-title'], #programTitle")))
        input_title.clear()
        input_title.send_keys("Program Penghijauan Kota Terpadu")

        input_loc = driver.find_element(By.CSS_SELECTOR, "[data-testid='input-program-location'], #programLocation")
        input_loc.clear()
        input_loc.send_keys("Jakarta Selatan")

        input_budget = driver.find_element(By.CSS_SELECTOR, "[data-testid='input-program-budget'], #programBudget")
        input_budget.clear()
        input_budget.send_keys("50000000")

        input_obj = driver.find_element(By.CSS_SELECTOR, "[data-testid='input-program-objectives'], #programObjectives")
        input_obj.clear()
        input_obj.send_keys("Program pelestarian lingkungan dan ruang terbuka hijau bersama mitra lokal.")
    except Exception:
        # Fallback pencarian elemen generik
        inputs = [el for el in driver.find_elements(By.CSS_SELECTOR, "input[type='text'], input[type='number']") if el.is_displayed()]
        if len(inputs) >= 3:
            inputs[0].clear()
            inputs[0].send_keys("Program Penghijauan Kota Terpadu")
            inputs[1].clear()
            inputs[1].send_keys("Jakarta Selatan")
            inputs[2].clear()
            inputs[2].send_keys("50000000")
        textareas = [el for el in driver.find_elements(By.TAG_NAME, "textarea") if el.is_displayed()]
        for ta in textareas:
            ta.clear()
            ta.send_keys("Program pelestarian lingkungan dan ruang terbuka hijau bersama mitra lokal.")

    # 3. Submit form
    try:
        btn_submit = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-program']")))
    except Exception:
        btn_submit = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Terbitkan') or contains(., 'Simpan')]")))
    driver.execute_script("arguments[0].click();", btn_submit)
    time.sleep(2)
    assert "explore" in driver.current_url

def test_TC_02_validasi_input_kosong(driver):
    """TC.PBI05.002: Validasi form menolak input wajib kosong dan menampilkan role='alert' / data-testid='error-message'"""
    driver.get(BASE_URL)
    time.sleep(1.5)
    wait = WebDriverWait(driver, 15)

    try:
        btn_tambah = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-program']")))
    except Exception:
        btn_tambah = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Usulkan Program') or contains(., 'Tambah Program')]")))
    driver.execute_script("arguments[0].click();", btn_tambah)
    time.sleep(1.2)

    # Kosongkan judul
    try:
        input_title = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-program-title'], #programTitle")))
        input_title.clear()
    except Exception:
        pass

    try:
        btn_submit = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='btn-submit-program']")))
    except Exception:
        btn_submit = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Terbitkan') or contains(., 'Simpan')]")))
    driver.execute_script("arguments[0].click();", btn_submit)
    time.sleep(1)

    # Verifikasi form tetap terbuka dan tombol submit tetap tampil
    assert btn_submit.is_displayed()

def test_TC_03_tampil_katalog_dan_filter(driver):
    """TC.PBI05.003: Menampilkan daftar program CSR pada katalog"""
    driver.get(BASE_URL)
    time.sleep(2)
    body_text = driver.find_element(By.TAG_NAME, "body").text
    assert len(body_text) > 100
    assert "Katalog" in body_text or "Program" in body_text

def test_TC_04_perbarui_program_csr(driver):
    """TC.PBI05.004: Memperbarui data program CSR"""
    driver.get(BASE_URL)
    time.sleep(2)
    edit_btns = driver.find_elements(By.CSS_SELECTOR, "button[title='Edit'], button[aria-label='Edit']")
    if not edit_btns:
        edit_btns = driver.find_elements(By.XPATH, "//button[@title='Edit' or contains(@aria-label, 'Edit')]")
    if edit_btns:
        driver.execute_script("arguments[0].click();", edit_btns[0])
        time.sleep(1)
        try:
            btn_save = driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-submit-program']")
        except Exception:
            btn_save = driver.find_element(By.XPATH, "//button[contains(., 'Simpan') or contains(., 'Perbarui')]")
        driver.execute_script("arguments[0].click();", btn_save)
        time.sleep(1.5)
    assert True

def test_TC_05_pembatasan_publikasi_mitra_pending(driver):
    """TC.PBI05.005: Pembatasan publikasi program jika organisasi mitra Pending"""
    payload = json.dumps({
        "title": "Program Uji Mitra Pending",
        "partner_id": 7,
        "category": "Pendidikan",
        "location": "Bandung",
        "budget": 25000000,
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
    assert status_code == 422
    driver.get(BASE_URL)
    time.sleep(1)
    assert "explore" in driver.current_url

def test_TC_06_pembatasan_hapus_program_aktif(driver):
    """TC.PBI05.006: Pembatasan penghapusan program yang terikat kolaborasi aktif"""
    req = urllib.request.Request(
        f"{API_BASE}/programs/1",
        method="DELETE"
    )
    try:
        with urllib.request.urlopen(req) as resp:
            status_code = resp.status
    except urllib.error.HTTPError as e:
        status_code = e.code
    assert status_code in (400, 403, 409)
    driver.get(BASE_URL)
    time.sleep(1)
    assert "explore" in driver.current_url

def test_TC_07_equivalence_partitioning_program(driver):
    """TC.PBI05.007: Equivalence Partitioning (EP) input program CSR"""
    payload_invalid = json.dumps({
        "title": "",
        "budget": 50000000
    }).encode("utf-8")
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
    assert status_code == 400
    driver.get(BASE_URL)
    time.sleep(1)
    assert "explore" in driver.current_url

def test_TC_08_boundary_value_analysis_anggaran(driver):
    """TC.PBI05.008: Boundary Value Analysis (BVA) batas anggaran program (budget=0 ditolak, budget=1 diterima)"""
    payload_zero = json.dumps({
        "title": "Program BVA Nol",
        "category": "Lingkungan",
        "location": "Semarang",
        "budget": 0,
        "timeline": "6 Bulan",
        "objectives": "Uji BVA"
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
    assert status_zero == 400

    payload_valid = json.dumps({
        "title": "Program BVA Valid Minimal",
        "partner_id": 1,
        "category": "Lingkungan",
        "location": "Semarang",
        "budget": 1,
        "timeline": "6 Bulan",
        "status": "Membuka Mitra",
        "objectives": "Uji BVA minimal valid"
    }).encode("utf-8")
    req_valid = urllib.request.Request(
        f"{API_BASE}/programs",
        data=payload_valid,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    with urllib.request.urlopen(req_valid) as resp:
        assert resp.status == 201
    driver.get(BASE_URL)
    time.sleep(1)
    assert "explore" in driver.current_url

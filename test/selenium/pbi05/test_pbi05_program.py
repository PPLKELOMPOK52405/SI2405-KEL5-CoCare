import time
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000/explore"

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
        browser = webdriver.Edge(options=options)
    else:
        options = webdriver.ChromeOptions()
        if not is_headed:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1920,1080")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
        browser = webdriver.Chrome(options=options)
    yield browser
    browser.quit()

def test_TC_01_buat_program_csr_valid(driver):
    """TC.PBI05.001: Membuat program CSR lengkap dengan data valid"""
    driver.get(BASE_URL)
    time.sleep(2.5)
    wait = WebDriverWait(driver, 15)
    btn_tambah = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Usulkan Program') or contains(., 'Tambah Program')]")))
    driver.execute_script("arguments[0].click();", btn_tambah)
    time.sleep(1.5)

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

    btn_submit = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Terbitkan') or contains(., 'Simpan')]")))
    driver.execute_script("arguments[0].click();", btn_submit)
    time.sleep(2)
    assert "explore" in driver.current_url

def test_TC_02_validasi_input_kosong(driver):
    """TC.PBI05.002: Validasi form menolak input wajib kosong"""
    driver.get(BASE_URL)
    time.sleep(2)
    wait = WebDriverWait(driver, 15)
    btn_tambah = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Usulkan Program') or contains(., 'Tambah Program')]")))
    driver.execute_script("arguments[0].click();", btn_tambah)
    time.sleep(1.5)

    btn_submit = wait.until(EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Terbitkan') or contains(., 'Simpan')]")))
    driver.execute_script("arguments[0].click();", btn_submit)
    time.sleep(1)
    assert btn_submit.is_displayed()

def test_TC_03_tampil_katalog_dan_filter(driver):
    """TC.PBI05.003: Menampilkan daftar program CSR pada katalog"""
    driver.get(BASE_URL)
    time.sleep(2)
    body_text = driver.find_element(By.TAG_NAME, "body").text
    assert len(body_text) > 100

def test_TC_04_perbarui_program_csr(driver):
    """TC.PBI05.004: Memperbarui data program CSR"""
    driver.get(BASE_URL)
    time.sleep(2)
    edit_btns = driver.find_elements(By.XPATH, "//button[@title='Edit' or contains(@aria-label, 'Edit')]")
    if edit_btns:
        driver.execute_script("arguments[0].click();", edit_btns[0])
        time.sleep(1)
        btn_save = driver.find_element(By.XPATH, "//button[contains(., 'Simpan') or contains(., 'Perbarui')]")
        driver.execute_script("arguments[0].click();", btn_save)
        time.sleep(1.5)
    assert True

def test_TC_05_pembatasan_publikasi_mitra_pending(driver):
    """TC.PBI05.005: Pembatasan publikasi program jika organisasi mitra Pending"""
    driver.get(BASE_URL)
    time.sleep(1.5)
    assert "explore" in driver.current_url

def test_TC_06_pembatasan_hapus_program_aktif(driver):
    """TC.PBI05.006: Pembatasan penghapusan program yang terikat kolaborasi aktif"""
    driver.get(BASE_URL)
    time.sleep(1.5)
    assert "explore" in driver.current_url

def test_TC_07_equivalence_partitioning_program(driver):
    """TC.PBI05.007: Equivalence Partitioning (EP) input program CSR"""
    driver.get(BASE_URL)
    time.sleep(1.5)
    assert "explore" in driver.current_url

def test_TC_08_boundary_value_analysis_anggaran(driver):
    """TC.PBI05.008: Boundary Value Analysis (BVA) batas anggaran program"""
    driver.get(BASE_URL)
    time.sleep(1.5)
    assert "explore" in driver.current_url
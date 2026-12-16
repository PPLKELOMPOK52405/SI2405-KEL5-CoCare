import os
import shutil
import tempfile
import time
import urllib.request
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

# URL lokal aplikasi Co-Care
BASE_URL = "http://localhost:3000"


def reset_db():
    """Reset db.json ke kondisi seed awal melalui API agar test selalu deterministik."""
    try:
        req = urllib.request.Request(f"{BASE_URL}/api/state/reset", method="POST")
        with urllib.request.urlopen(req, timeout=5):
            pass
    except Exception:
        pass


@pytest.fixture(scope="module", autouse=True)
def reset_database_around_suite():
    reset_db()
    yield
    reset_db()


@pytest.fixture
def driver():
    """Setup & teardown Chrome WebDriver."""
    user_data_dir = tempfile.mkdtemp(prefix="chrome_pbi2_")
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--window-size=1920,1080")
    options.add_argument("--disable-search-engine-choice-screen")
    options.add_argument(f"--user-data-dir={user_data_dir}")

    d = webdriver.Chrome(options=options)
    d.get(f"{BASE_URL}/explore")
    try:
        yield d
    finally:
        d.quit()
        shutil.rmtree(user_data_dir, ignore_errors=True)


def clear_and_type(element, value):
    """Menghapus isi input React dan mengetikkan teks baru."""
    element.send_keys(Keys.CONTROL + "a")
    element.send_keys(Keys.BACKSPACE)
    if value is not None and str(value) != "":
        element.send_keys(str(value))


def safe_click(driver, element):
    """Scroll ke elemen dan lakukan klik JavaScript agar tidak terhalang floating element."""
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    time.sleep(0.25)
    driver.execute_script("arguments[0].click();", element)


def wait_for_modal_closed(driver, modal_id, timeout=15):
    """Menunggu hingga modal dengan ID tertentu tertutup sepenuhnya."""
    WebDriverWait(driver, timeout).until(
        EC.invisibility_of_element_located((By.ID, modal_id))
    )


# ==============================================================================
# PBI-06 / PBI-2 TEST SUITE: TARGET PENERIMA MANFAAT PROGRAM CSR
# ==============================================================================

def test_01_read_beneficiaries_on_program_cards(driver):
    """
    TC-01: Verifikasi pembacaan target penerima manfaat pada kartu program (READ).
    Setiap kartu program pada halaman Explore harus menampilkan metrik sasaran penerima manfaat.
    """
    wait = WebDriverWait(driver, 15)

    # 1. Pastikan grid program termuat
    grid = wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, ".programs-grid")))
    program_cards = grid.find_elements(By.CLASS_NAME, "program-card")
    assert len(program_cards) > 0, "Daftar program CSR tidak boleh kosong"

    # 2. Verifikasi kartu pertama menampilkan target penerima manfaat (Sasaran PBI-06)
    first_card = program_cards[0]
    beneficiaries_val = first_card.find_element(
        By.XPATH,
        ".//div[contains(@class,'meta-info-item')][.//span[contains(.,'Sasaran')]]//span[contains(@class,'meta-info-val')]",
    )
    text_val = beneficiaries_val.text.strip()
    assert len(text_val) > 0, "Target sasaran penerima manfaat harus tertera pada kartu program"


def test_02_read_beneficiaries_in_program_detail_modal(driver):
    """
    TC-02: Verifikasi detail target penerima manfaat di modal rincian program (READ).
    Sub-tab '2. Target Penerima Manfaat (PBI-06)' harus memuat rincian sasaran terukur.
    """
    wait = WebDriverWait(driver, 15)

    # 1. Klik tombol 'Detail & Sasaran' pada program pertama
    first_detail_btn = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, "[id^='btn-detail-']"))
    )
    safe_click(driver, first_detail_btn)

    # 2. Modal detail program terbuka
    modal = wait.until(EC.visibility_of_element_located((By.ID, "programDetailModal")))
    assert modal.is_displayed(), "Modal detail program CSR harus muncul"

    # 3. Klik sub-tab '2. Target Penerima Manfaat (PBI-06)'
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class,'modal-tab-pill') and contains(.,'Target Penerima Manfaat')]")
        )
    )
    safe_click(driver, tab_btn)

    # 4. Verifikasi panel sub-tab Penerima Manfaat aktif & memuat ringkasan sasaran
    pane = wait.until(EC.visibility_of_element_located((By.ID, "modalTabBeneficiaries")))
    assert pane.is_displayed(), "Sub-tab Target Penerima Manfaat (PBI-06) harus aktif"
    assert "TOTAL ESTIMASI SASARAN" in pane.text, "Ringkasan Total Estimasi Sasaran harus tampil"
    assert "JUMLAH KELOMPOK TARGET" in pane.text, "Ringkasan Jumlah Kelompok Target harus tampil"

    # 5. Tutup modal
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "programDetailModal")


def test_03_sort_programs_by_beneficiaries(driver):
    """
    TC-03: Mengurutkan program berdasarkan Penerima Manfaat Terbanyak (SORT / FILTER).
    """
    wait = WebDriverWait(driver, 15)

    sort_select_el = wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//div[contains(@class,'filter-group')][.//label[contains(.,'Urutan')]]//select")
        )
    )
    select = Select(sort_select_el)
    select.select_by_value("beneficiaries")

    time.sleep(0.5)

    cards = driver.find_elements(By.CLASS_NAME, "program-card")
    assert len(cards) > 0, "Program harus tetap tampil setelah diurutkan"


def test_04_create_program_beneficiaries_validation(driver):
    """
    TC-04: Validasi field wajib saat membuat program CSR baru (VALIDATION).
    Form pembuatan program harus menolak submit jika field wajib kosong.
    """
    wait = WebDriverWait(driver, 15)

    # 1. Buka modal pendaftaran program CSR baru
    open_btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(.,'Usulkan Program')]"))
    )
    safe_click(driver, open_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "createProgramModal")))

    # 2. Kosongkan field wajib Judul Program CSR
    title_input = modal.find_element(
        By.XPATH, ".//input[contains(@placeholder,'Restorasi Ekosistem')]"
    )
    clear_and_type(title_input, "")

    # 3. Klik tombol Terbitkan Program
    submit_btn = modal.find_element(By.XPATH, ".//button[@type='submit']")
    submit_btn.click()

    # 4. Verifikasi modal tetap terbuka karena validasi field wajib
    time.sleep(0.5)
    assert modal.is_displayed(), "Modal tidak boleh tertutup jika field wajib masih kosong"
    validation_msg = driver.execute_script("return arguments[0].validationMessage;", title_input)
    assert len(validation_msg) > 0, "Pesan validasi browser harus muncul pada field wajib kosong"

    # 5. Tutup modal
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "createProgramModal")


def test_05_create_program_with_target_beneficiaries_success(driver):
    """
    TC-05: Menerbitkan program CSR baru dengan data lengkap valid (CREATE).
    """
    wait = WebDriverWait(driver, 15)

    # 1. Buka modal pendaftaran program
    open_btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(.,'Usulkan Program')]"))
    )
    safe_click(driver, open_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "createProgramModal")))

    # 2. Isi formulir program lengkap
    test_title = "Elektrifikasi Surya & Literasi Digital 10 Desa Mentawai"

    clear_and_type(
        modal.find_element(By.XPATH, ".//input[contains(@placeholder,'Restorasi Ekosistem')]"),
        test_title,
    )
    clear_and_type(
        modal.find_element(By.XPATH, ".//input[contains(@placeholder,'Sayung, Demak')]"),
        "Kepulauan Mentawai, Sumatera Barat",
    )
    clear_and_type(
        modal.find_element(By.XPATH, ".//input[@type='number']"),
        "450000000",
    )
    clear_and_type(
        modal.find_element(By.XPATH, ".//input[contains(@placeholder,'Januari 2026')]"),
        "Januari 2026 - Desember 2026 (12 Bulan)",
    )
    clear_and_type(
        modal.find_element(By.XPATH, ".//textarea[contains(@placeholder,'Jelaskan tujuan terukur')]"),
        "Pengadaan PLTS atap sekolah terpencil dan sentra pembelajaran komputer tenaga surya.",
    )
    clear_and_type(
        modal.find_element(By.XPATH, ".//input[contains(@placeholder,'bibit mangrove')]"),
        "2.500 Siswa & 600 Keluarga Pelosok teraliri listrik surya.",
    )

    # 3. Klik tombol Terbitkan Program
    submit_btn = modal.find_element(By.XPATH, ".//button[@type='submit']")
    safe_click(driver, submit_btn)

    # 4. Verifikasi modal tertutup
    wait_for_modal_closed(driver, "createProgramModal")

    # 5. Cari program yang baru dibuat
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "exploreSearchInput")))
    clear_and_type(search_input, "Mentawai")
    time.sleep(0.8)

    cards = driver.find_elements(By.CLASS_NAME, "program-card")
    assert len(cards) > 0, f"Program '{test_title}' harus ditemukan di halaman Explore"
    assert "Mentawai" in cards[0].text


def test_06_update_beneficiaries_target_in_program_detail(driver):
    """
    TC-06: Menambahkan / memperbarui Target Penerima Manfaat di modal rincian program (CREATE/UPDATE PBI-06).
    """
    wait = WebDriverWait(driver, 15)

    # 1. Buka detail program pertama (atau program Mentawai jika tersedia)
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "exploreSearchInput")))
    clear_and_type(search_input, "Mentawai")
    time.sleep(0.6)

    cards = driver.find_elements(By.CLASS_NAME, "program-card")
    if not cards:
        clear_and_type(search_input, "")
        time.sleep(0.6)
        cards = driver.find_elements(By.CLASS_NAME, "program-card")
    assert len(cards) > 0, "Minimal satu kartu program harus tersedia"

    # 2. Buka modal detail program
    detail_btn = cards[0].find_element(By.CSS_SELECTOR, "[id^='btn-detail-']")
    safe_click(driver, detail_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "programDetailModal")))

    # 3. Masuk ke sub-tab Target Penerima Manfaat (PBI-06)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class,'modal-tab-pill') and contains(.,'Target Penerima Manfaat')]")
        )
    )
    safe_click(driver, tab_btn)

    pane = wait.until(EC.visibility_of_element_located((By.ID, "modalTabBeneficiaries")))

    # 4. Klik tombol 'Tambah Sasaran'
    add_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//div[@id='modalTabBeneficiaries']//button[contains(.,'Tambah Sasaran')]")
        )
    )
    safe_click(driver, add_btn)

    # 5. Isi form sasaran penerima manfaat baru
    new_category = "Keluarga Pelosok Mentawai"
    new_count = "1500"

    category_input = wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//div[@id='modalTabBeneficiaries']//input[contains(@placeholder,'Nelayan Tradisional')]")
        )
    )
    count_input = pane.find_element(By.XPATH, ".//input[@type='number']")
    desc_input = pane.find_element(
        By.XPATH, ".//input[contains(@placeholder,'bibit kepiting')]"
    )

    clear_and_type(category_input, new_category)
    clear_and_type(count_input, new_count)
    clear_and_type(desc_input, "Penerima manfaat instalasi listrik tenaga surya desa")

    # 6. Klik tombol Simpan Sasaran
    save_btn = pane.find_element(By.XPATH, ".//button[@type='submit']")
    safe_click(driver, save_btn)

    # 7. Verifikasi data sasaran baru muncul di tabel dalam modal
    wait.until(
        lambda d: new_category in d.find_element(By.ID, "modalTabBeneficiaries").text
    )
    assert new_category in pane.text, "Kategori sasaran baru harus muncul di sub-tab Penerima Manfaat"

    # 8. Tutup modal detail
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "programDetailModal")

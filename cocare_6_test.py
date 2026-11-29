import time
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

# URL lokal aplikasi Co-Care
BASE_URL = "http://localhost:3000"

@pytest.fixture
def driver():
    """Setup & teardown Chrome WebDriver."""
    options = webdriver.ChromeOptions()
    # options.add_argument("--headless=new")
    options.add_argument("--start-maximized")
    options.add_argument("--disable-search-engine-choice-screen")

    d = webdriver.Chrome(options=options)
    d.get(f"{BASE_URL}/explore")
    yield d
    d.quit()

def clear_and_type(element, value):
    """Menghapus isi input React dan mengetikkan teks baru."""
    element.send_keys(Keys.CONTROL + "a")
    element.send_keys(Keys.BACKSPACE)
    if value:
        element.send_keys(str(value))

def safe_click(driver, element):
    """Scroll ke elemen dan lakukan klik JavaScript agar tidak terhalang floating element."""
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    time.sleep(0.3)
    driver.execute_script("arguments[0].click();", element)

def wait_for_modal_closed(driver, modal_id, timeout=15):
    """Menunggu hingga modal dengan ID tertentu tertutup sepenuhnya."""
    WebDriverWait(driver, timeout).until(
        EC.invisibility_of_element_located((By.ID, modal_id))
    )

# ==============================================================================
# COCARE-6 / PBI-06: CRUD TARGET PENERIMA MANFAAT PROGRAM CSR
# "Sebagai perwakilan perusahaan / mitra / publik, saya ingin melihat,
# menentukan, memperbarui, dan mengelola target penerima manfaat serta metrik
# sasaran pada program CSR agar dampak sosial program terukur dengan jelas."
# ==============================================================================

def test_01_read_beneficiaries_on_program_cards(driver):
    """
    TC-01: Verifikasi pembacaan target penerima manfaat pada kartu program (READ).
    Setiap kartu program pada halaman Explore harus menampilkan metrik sasaran penerima manfaat.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Pastikan grid program termuat
    grid = wait.until(EC.visibility_of_element_located((By.ID, "programsGridContainer")))
    program_cards = grid.find_elements(By.CLASS_NAME, "program-card")
    assert len(program_cards) > 0, "Daftar program CSR tidak boleh kosong"

    # 2. Verifikasi kartu pertama menampilkan target penerima manfaat
    first_card = program_cards[0]
    beneficiaries_val = first_card.find_element(By.CLASS_NAME, "program-beneficiaries-val")
    text_val = beneficiaries_val.text.strip()
    assert len(text_val) > 0, "Target sasaran penerima manfaat harus tertera pada kartu program"


def test_02_read_beneficiaries_in_program_detail_modal(driver):
    """
    TC-02: Verifikasi detail target penerima manfaat & KPI di modal rincian program (READ).
    Sub-tab 'Penerima Manfaat & KPI (PBI-06 & 20)' harus memuat sasaran terukur dan indikator keberhasilan.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Klik tombol 'Lihat Rincian & Kemitraan' pada program pertama
    first_detail_btn = wait.until(
        EC.element_to_be_clickable((By.CLASS_NAME, "btn-program-detail"))
    )
    safe_click(driver, first_detail_btn)

    # 2. Modal detail program terbuka
    modal = wait.until(EC.visibility_of_element_located((By.ID, "programDetailModal")))
    assert modal.is_displayed(), "Modal detail program CSR harus muncul"

    # 3. Klik sub-tab 'Penerima Manfaat & KPI (PBI-06 & 20)'
    tab_btn = wait.until(EC.element_to_be_clickable((By.ID, "tabBeneficiariesBtn")))
    safe_click(driver, tab_btn)

    # 4. Verifikasi panel sub-tab Penerima Manfaat aktif
    pane = wait.until(EC.visibility_of_element_located((By.ID, "modalTabBeneficiaries")))
    assert pane.is_displayed(), "Sub-tab Penerima Manfaat & KPI harus aktif"

    target_val = pane.find_element(By.ID, "detailBeneficiariesVal").text.strip()
    assert len(target_val) > 0, "Target sasaran penerima manfaat harus ditampilkan pada sub-tab"

    kpi_val = pane.find_element(By.ID, "detailKpiVal").text.strip()
    assert len(kpi_val) > 0, "Indikator Keberhasilan (KPI) harus ditampilkan pada sub-tab"

    # 5. Tutup modal
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "programDetailModal")


def test_03_sort_programs_by_beneficiaries(driver):
    """
    TC-03: Mengurutkan program berdasarkan Target Penerima Manfaat Terbanyak (SORT / FILTER).
    """
    wait = WebDriverWait(driver, 10)

    sort_select_el = wait.until(EC.visibility_of_element_located((By.ID, "sortProgramsSelect")))
    select = Select(sort_select_el)
    select.select_by_value("beneficiaries")

    time.sleep(1)

    cards = driver.find_elements(By.CLASS_NAME, "program-card")
    assert len(cards) > 0, "Program harus tetap tampil setelah diurutkan"


def test_04_create_program_beneficiaries_validation(driver):
    """
    TC-04: Validasi field target penerima manfaat saat membuat program CSR baru (VALIDATION).
    Field target penerima manfaat (PBI-06) wajib diisi sebelum program diterbitkan.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal pendaftaran program CSR baru
    open_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreateProgramModal")))
    safe_click(driver, open_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "createProgramModal")))

    # 2. Isi field lainnya, tetapi KOSONGKAN target penerima manfaat
    clear_and_type(driver.find_element(By.ID, "newProgTitle"), "Program Uji Validasi Sasaran")
    clear_and_type(driver.find_element(By.ID, "newProgLocation"), "Jakarta Utara")
    clear_and_type(driver.find_element(By.ID, "newProgBudget"), "100000000")
    clear_and_type(driver.find_element(By.ID, "newProgBeneficiaries"), "")

    # 3. Klik tombol terbitkan program
    submit_btn = driver.find_element(By.ID, "btnSubmitNewProgram")
    safe_click(driver, submit_btn)

    # 4. Verifikasi muncul error validasi target penerima manfaat
    wait.until(
        lambda d: d.find_element(By.ID, "err-newProgBeneficiaries").is_displayed()
        or "is-invalid" in d.find_element(By.ID, "newProgBeneficiaries").get_attribute("class")
        or len(d.find_elements(By.CLASS_NAME, "toast")) > 0
    )

    err_el = driver.find_element(By.ID, "err-newProgBeneficiaries")
    assert err_el.is_displayed(), "Pesan error target penerima manfaat harus muncul saat kosong"

    # 5. Tutup modal
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "createProgramModal")


def test_05_create_program_with_target_beneficiaries_success(driver):
    """
    TC-05: Menerbitkan program CSR baru dengan target penerima manfaat valid (CREATE).
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal pendaftaran program
    open_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreateProgramModal")))
    safe_click(driver, open_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "createProgramModal")))

    # 2. Isi formulir program lengkap termasuk Target Penerima Manfaat PBI-06
    test_title = "Elektrifikasi Surya & Literasi Digital 10 Desa Mentawai"
    test_beneficiaries = "2.500 Siswa & 600 Keluarga Pelosok"

    clear_and_type(driver.find_element(By.ID, "newProgTitle"), test_title)
    clear_and_type(driver.find_element(By.ID, "newProgLocation"), "Kepulauan Mentawai, Sumatera Barat")
    clear_and_type(driver.find_element(By.ID, "newProgBudget"), "450000000")
    clear_and_type(driver.find_element(By.ID, "newProgBeneficiaries"), test_beneficiaries)
    clear_and_type(
        driver.find_element(By.ID, "newProgDesc"),
        "Pengadaan PLTS atap sekolah terpencil dan sentra pembelajaran komputer tenaga surya.",
    )

    # 3. Klik tombol simpan
    submit_btn = driver.find_element(By.ID, "btnSubmitNewProgram")
    safe_click(driver, submit_btn)

    # 4. Verifikasi modal tertutup
    wait_for_modal_closed(driver, "createProgramModal")

    # 5. Cari program yang baru dibuat
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "exploreSearchInput")))
    clear_and_type(search_input, "Mentawai")
    time.sleep(1)

    cards = driver.find_elements(By.CLASS_NAME, "program-card")
    assert len(cards) > 0, f"Program '{test_title}' harus ditemukan di halaman Explore"

    created_card = cards[0]
    beneficiaries_text = created_card.find_element(By.CLASS_NAME, "program-beneficiaries-val").text
    assert test_beneficiaries in beneficiaries_text, (
        f"Target penerima manfaat '{test_beneficiaries}' harus tertera pada kartu program"
    )


def test_06_update_beneficiaries_target_in_program_detail(driver):
    """
    TC-06: Mengubah dan memperbarui Target Penerima Manfaat & KPI program yang ada (UPDATE).
    """
    wait = WebDriverWait(driver, 10)

    # 1. Cari program target
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "exploreSearchInput")))
    clear_and_type(search_input, "Mentawai")
    time.sleep(1)

    cards = driver.find_elements(By.CLASS_NAME, "program-card")
    assert len(cards) > 0, "Program Mentawai harus ditemukan"
    card = cards[0]

    # 2. Buka modal detail program
    detail_btn = card.find_element(By.CLASS_NAME, "btn-program-detail")
    safe_click(driver, detail_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "programDetailModal")))

    # 3. Masuk ke sub-tab Penerima Manfaat & KPI
    tab_btn = wait.until(EC.element_to_be_clickable((By.ID, "tabBeneficiariesBtn")))
    safe_click(driver, tab_btn)

    pane = wait.until(EC.visibility_of_element_located((By.ID, "modalTabBeneficiaries")))

    # 4. Klik tombol 'Perbarui Target Sasaran (PBI-06)'
    edit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenEditBeneficiaries")))
    safe_click(driver, edit_btn)

    # 5. Isi target sasaran penerima manfaat baru
    new_beneficiaries = "4.000 Siswa & 1.000 Keluarga Pelosok"
    new_kpi = "100% sekolah pelosok teraliri listrik surya stabil dan 20 guru tersertifikasi."

    beneficiaries_input = wait.until(EC.visibility_of_element_located((By.ID, "inputEditBeneficiaries")))
    kpi_input = driver.find_element(By.ID, "inputEditKpi")

    clear_and_type(beneficiaries_input, new_beneficiaries)
    clear_and_type(kpi_input, new_kpi)

    # 6. Klik tombol Simpan Target
    save_btn = driver.find_element(By.ID, "btnSaveBeneficiaries")
    safe_click(driver, save_btn)

    # 7. Verifikasi nilai target terupdate di tampilan detail
    wait.until(
        lambda d: new_beneficiaries in d.find_element(By.ID, "detailBeneficiariesVal").text
    )
    updated_val = pane.find_element(By.ID, "detailBeneficiariesVal").text
    assert new_beneficiaries in updated_val, "Target penerima manfaat di modal detail harus terupdate"

    # 8. Tutup modal detail dan verifikasi pada kartu di halaman explore
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "programDetailModal")

    time.sleep(1)
    card_after = driver.find_elements(By.CLASS_NAME, "program-card")[0]
    card_beneficiaries_text = card_after.find_element(By.CLASS_NAME, "program-beneficiaries-val").text
    assert new_beneficiaries in card_beneficiaries_text, (
        f"Target penerima manfaat baru '{new_beneficiaries}' harus terupdate di kartu halaman Explore"
    )

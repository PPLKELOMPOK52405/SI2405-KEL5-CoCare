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
    """Setup & teardown Chrome WebDriver dan login sebagai pengelola proyek berwenang (Mitra)."""
    options = webdriver.ChromeOptions()
    # options.add_argument("--headless=new")
    options.add_argument("--start-maximized")
    options.add_argument("--disable-search-engine-choice-screen")

    d = webdriver.Chrome(options=options)
    login_as_authorized_member(d, "Mitra Pelaksana")
    open_budget_tab(d)
    yield d
    d.quit()


def clear_and_type(element, value):
    """Menghapus isi input React dan mengetikkan teks baru."""
    element.send_keys(Keys.CONTROL + "a")
    element.send_keys(Keys.BACKSPACE)
    if value is not None and str(value) != "":
        element.send_keys(str(value))


def safe_click(driver, element):
    """Scroll ke elemen dan lakukan klik JavaScript agar tidak terhalang floating element."""
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    time.sleep(0.2)
    driver.execute_script("arguments[0].click();", element)


def wait_for_modal_closed(driver, modal_id="budgetModal", timeout=15):
    """Menunggu hingga modal dengan ID tertentu tertutup sepenuhnya."""
    WebDriverWait(driver, timeout).until(
        EC.invisibility_of_element_located((By.ID, modal_id))
    )


def login_as_authorized_member(driver, role_label="Mitra Pelaksana"):
    """Login menggunakan role switcher & tombol Login Cepat agar langsung masuk ke /workspace."""
    wait = WebDriverWait(driver, 10)
    driver.get(f"{BASE_URL}/login")

    role_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, f"//button[contains(., '{role_label}')]")
        )
    )
    safe_click(driver, role_btn)

    quick_login_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(., 'Login Cepat')]")
        )
    )
    safe_click(driver, quick_login_btn)

    wait.until(EC.url_contains("/workspace"))


def open_budget_tab(driver):
    """Membuka tab 'Alokasi Anggaran (PBI-16)' pada halaman Workspace."""
    wait = WebDriverWait(driver, 10)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Alokasi Anggaran')]")
        )
    )
    safe_click(driver, tab_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "ws-anggaran")))


def open_termin_tab(driver):
    """Membuka tab 'Termin Dana (PBI-17)' pada halaman Workspace."""
    wait = WebDriverWait(driver, 10)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Termin Dana')]")
        )
    )
    safe_click(driver, tab_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "ws-termin")))


def find_budget_row(driver, pos_name):
    """Mencari baris tabel pos anggaran berdasarkan nama pos."""
    wait = WebDriverWait(driver, 10)
    return wait.until(
        EC.presence_of_element_located(
            (By.XPATH, f"//div[@id='ws-anggaran']//table//tbody/tr[contains(., '{pos_name}')]")
        )
    )


# ==============================================================================
# PBI-16: MANAJEMEN RENCANA DAN REALISASI ANGGARAN PROYEK CSR
# ==============================================================================

NEW_POS_NAME = "Publikasi & Dokumentasi Dampak Selenium"
DRAFT_POS_NAME = "Draft Cadangan Logistik Selenium"


def test_01_read_budget_realization_remaining_and_period(driver):
    """
    TC-01: Pihak proyek berwenang dapat melihat anggaran, realisasi, sisa dana,
    total termin rencana, dan periode yang berlaku.
    """
    panel = driver.find_element(By.ID, "ws-anggaran")
    text = panel.text

    assert "Total Anggaran Disepakati" in text
    assert "Total Realisasi Terpakai" in text
    assert "Sisa Dana Anggaran" in text
    assert "Total Termin Rencana" in text
    assert "Periode berlaku:" in text
    assert "Rp 750.000.000" in text
    assert "Rp 600.000.000" in text
    assert "Rp 150.000.000" in text

    row = find_budget_row(driver, "Pelatihan Nelayan & Bibit Kepiting Bakau")
    assert "Apr - Okt 2026" in row.text
    assert "Pemberdayaan Masyarakat" in row.text
    assert "Disetujui" in row.text


def test_02_create_approved_budget_with_category_and_period(driver):
    """
    TC-02: Pengelola dapat menetapkan anggaran proyek yang disetujui beserta kategori dan periode.
    """
    wait = WebDriverWait(driver, 10)

    add_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//div[@id='ws-anggaran']//button[contains(., 'Tetapkan Pos Anggaran')]")
        )
    )
    safe_click(driver, add_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder*='Pengadaan Bibit']"), NEW_POS_NAME)
    Select(modal.find_elements(By.TAG_NAME, "select")[0]).select_by_visible_text("Monitoring & Pelaporan ESG")
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder*='Jul - Des 2026']"), "Okt - Des 2026")
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='100000000']"), "50000000")
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='0']"), "10000000")
    Select(modal.find_elements(By.TAG_NAME, "select")[1]).select_by_value("Disetujui")
    clear_and_type(modal.find_element(By.TAG_NAME, "textarea"), "Penambahan pos dokumentasi dampak CSR")

    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))
    wait_for_modal_closed(driver, "budgetModal")

    row = find_budget_row(driver, NEW_POS_NAME)
    assert "Okt - Des 2026" in row.text
    assert "Rp 50.000.000" in row.text
    assert "Rp 10.000.000" in row.text
    assert "Rp 40.000.000" in row.text
    assert "Disetujui" in row.text


def test_03_reject_negative_realization_and_missing_reason(driver):
    """
    TC-03: Validasi menolak perubahan tanpa alasan dan menolak nilai realisasi negatif.
    """
    wait = WebDriverWait(driver, 10)
    row = find_budget_row(driver, "Pelatihan Nelayan & Bibit Kepiting Bakau")
    safe_click(driver, row.find_element(By.XPATH, ".//button[contains(., 'Ubah')]"))

    modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))

    # 1. Alasan dikosongkan -> modal tetap terbuka
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='0']"), "90000000")
    clear_and_type(modal.find_element(By.TAG_NAME, "textarea"), "")
    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))
    time.sleep(0.4)
    assert modal.is_displayed(), "Modal harus tetap terbuka saat alasan perubahan kosong"

    # 2. Realisasi negatif dengan alasan -> ditolak, modal tetap terbuka
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='0']"), "-500000")
    clear_and_type(modal.find_element(By.TAG_NAME, "textarea"), "Uji coba realisasi negatif")
    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))
    time.sleep(0.4)
    assert modal.is_displayed(), "Modal harus tetap terbuka saat realisasi bernilai negatif"

    safe_click(driver, modal.find_element(By.CLASS_NAME, "modal-close"))
    wait_for_modal_closed(driver, "budgetModal")


def test_04_update_realization_with_reason_and_view_history(driver):
    """
    TC-04: Pengelola berwenang dapat mengubah realisasi dengan alasan dan melihat riwayat perubahannya.
    """
    wait = WebDriverWait(driver, 10)
    row = find_budget_row(driver, "Pelatihan Nelayan & Bibit Kepiting Bakau")
    safe_click(driver, row.find_element(By.XPATH, ".//button[contains(., 'Ubah')]"))

    modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='0']"), "100000000")
    reason_text = "Pencairan pelatihan tahap 2 kelompok nelayan"
    clear_and_type(modal.find_element(By.TAG_NAME, "textarea"), reason_text)
    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))
    wait_for_modal_closed(driver, "budgetModal")

    updated_row = find_budget_row(driver, "Pelatihan Nelayan & Bibit Kepiting Bakau")
    assert "Rp 100.000.000" in updated_row.text
    assert "Rp 50.000.000" in updated_row.text

    # Buka riwayat perubahan
    safe_click(driver, updated_row.find_element(By.XPATH, ".//button[contains(., 'Riwayat')]"))
    history_modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    assert reason_text in history_modal.text
    safe_click(driver, history_modal.find_element(By.CLASS_NAME, "modal-close"))
    wait_for_modal_closed(driver, "budgetModal")


def test_05_reject_budget_reduction_below_termin_until_termin_adjusted(driver):
    """
    TC-05: Jika anggaran diturunkan hingga total termin rencana melebihinya, perubahan ditolak
    sampai termin disesuaikan.
    """
    wait = WebDriverWait(driver, 10)

    # Saat ini total plan = 800jt (750jt seed + 50jt TC-02), total termin = 750jt.
    # Menurunkan pos Monitoring (100jt) menjadi 20jt -> total plan 720jt < 750jt -> DITOLAK.
    row = find_budget_row(driver, "Monitoring Ilmiah & Laporan ESG")
    safe_click(driver, row.find_element(By.XPATH, ".//button[contains(., 'Ubah')]"))

    modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='100000000']"), "20000000")
    clear_and_type(modal.find_element(By.TAG_NAME, "textarea"), "Efisiensi anggaran monitoring")
    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))

    time.sleep(0.6)
    assert modal.is_displayed(), "Penurunan anggaran di bawah total termin rencana harus ditolak"

    safe_click(driver, modal.find_element(By.CLASS_NAME, "modal-close"))
    wait_for_modal_closed(driver, "budgetModal")

    # Sesuaikan Termin 3 dari 150jt menjadi 50jt (total termin menjadi 650jt)
    open_termin_tab(driver)
    termin_row = wait.until(
        EC.presence_of_element_located(
            (By.XPATH, "//tbody[@id='wsDisbursementList']/tr[contains(., 'Termin 3')]")
        )
    )
    safe_click(driver, termin_row.find_element(By.XPATH, ".//button[contains(., 'Sesuaikan')]"))
    alert = wait.until(EC.alert_is_present())
    alert.send_keys("50000000")
    alert.accept()
    time.sleep(0.5)

    # Kembali ke Alokasi Anggaran dan turunkan Monitoring ke 20jt -> total >= 650jt -> BERHASIL
    open_budget_tab(driver)
    row = find_budget_row(driver, "Monitoring Ilmiah & Laporan ESG")
    safe_click(driver, row.find_element(By.XPATH, ".//button[contains(., 'Ubah')]"))
    modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='100000000']"), "20000000")
    clear_and_type(modal.find_element(By.TAG_NAME, "textarea"), "Efisiensi setelah penyesuaian termin")
    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))
    wait_for_modal_closed(driver, "budgetModal")

    updated_row = find_budget_row(driver, "Monitoring Ilmiah & Laporan ESG")
    assert "Rp 20.000.000" in updated_row.text


def test_06_delete_draft_permanently_vs_revise_approved_with_audit(driver):
    """
    TC-06: Draft anggaran belum disetujui dapat dihapus permanen;
    anggaran disetujui atau tereferensi transaksi tidak dihapus permanen melainkan direvisi dengan jejak audit.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buat Draft anggaran baru
    add_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//div[@id='ws-anggaran']//button[contains(., 'Tetapkan Pos Anggaran')]")
        )
    )
    safe_click(driver, add_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder*='Pengadaan Bibit']"), DRAFT_POS_NAME)
    Select(modal.find_elements(By.TAG_NAME, "select")[0]).select_by_visible_text("Operasional Lapangan")
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder*='Jul - Des 2026']"), "Nov - Des 2026")
    clear_and_type(modal.find_element(By.CSS_SELECTOR, "input[placeholder='100000000']"), "25000000")
    Select(modal.find_elements(By.TAG_NAME, "select")[1]).select_by_value("Draft")
    safe_click(driver, modal.find_element(By.CSS_SELECTOR, "button[type='submit']"))
    wait_for_modal_closed(driver, "budgetModal")

    # Hapus permanen draft
    draft_row = find_budget_row(driver, DRAFT_POS_NAME)
    safe_click(driver, draft_row.find_element(By.XPATH, ".//button[contains(., 'Hapus Draft')]"))
    wait.until(
        EC.invisibility_of_element_located(
            (By.XPATH, f"//div[@id='ws-anggaran']//table//tbody/tr[contains(., '{DRAFT_POS_NAME}')]")
        )
    )

    # 2. Anggaran yang sudah disetujui & tereferensi transaksi tidak dihapus permanen, melainkan direvisi dengan jejak audit
    approved_row = find_budget_row(driver, "Pengadaan Bibit Rhizophora (15.000 pohon)")
    assert "Tereferensi Transaksi" in approved_row.text
    safe_click(driver, approved_row.find_element(By.XPATH, ".//button[contains(., 'Revisi Audit')]"))
    time.sleep(0.5)

    revised_row = find_budget_row(driver, "Pengadaan Bibit Rhizophora (15.000 pohon)")
    assert "Direvisi" in revised_row.text

    # Verifikasi jejak audit tercatat di modal Riwayat
    safe_click(driver, revised_row.find_element(By.XPATH, ".//button[contains(., 'Riwayat')]"))
    history_modal = wait.until(EC.visibility_of_element_located((By.ID, "budgetModal")))
    assert "Revisi dengan Jejak Audit" in history_modal.text
    safe_click(driver, history_modal.find_element(By.CLASS_NAME, "modal-close"))
    wait_for_modal_closed(driver, "budgetModal")

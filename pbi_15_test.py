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
    """Setup & teardown Chrome WebDriver dan login sebagai anggota berwenang (Mitra)."""
    options = webdriver.ChromeOptions()
    # options.add_argument("--headless=new")
    options.add_argument("--start-maximized")
    options.add_argument("--disable-search-engine-choice-screen")

    d = webdriver.Chrome(options=options)
    login_as_authorized_member(d, "Mitra Pelaksana")
    open_milestone_tab(d)
    yield d
    d.quit()


def clear_and_type(element, value):
    """Menghapus isi input React dan mengetikkan teks baru."""
    element.send_keys(Keys.CONTROL + "a")
    element.send_keys(Keys.BACKSPACE)
    if value:
        element.send_keys(str(value))


def set_react_date_input(driver, element, iso_date):
    """Mengisi input type='date' pada React secara deterministik lintas locale OS."""
    driver.execute_script(
        """
        const el = arguments[0];
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, arguments[1]);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        iso_date,
    )


def safe_click(driver, element):
    """Scroll ke elemen dan lakukan klik JavaScript agar tidak terhalang floating element."""
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    time.sleep(0.2)
    driver.execute_script("arguments[0].click();", element)


def wait_for_modal_closed(driver, modal_id, timeout=15):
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


def open_milestone_tab(driver):
    """Membuka tab 'Tugas & Milestone (PBI-15)' pada halaman Workspace."""
    wait = WebDriverWait(driver, 10)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Tugas & Milestone')]")
        )
    )
    safe_click(driver, tab_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "ws-milestone")))


# ==============================================================================
# PBI-15: MANAJEMEN MILESTONE, TUGAS, PIC, TENGGAT, DAN STATUS
# "Sebagai anggota proyek, saya ingin mengelola milestone, tugas, PIC, tenggat,
# dan status agar pelaksanaan program dapat dipantau."
# ==============================================================================

TEST_MILESTONE_TITLE = "Survei Lokasi Pembibitan Mangrove Selenium"
UPDATED_MILESTONE_TITLE = "Survei Lokasi Pembibitan Mangrove (Revisi)"


def test_01_read_milestones_tasks_and_progress(driver):
    """
    TC-01: Anggota proyek dapat melihat daftar tugas/milestone dan progresnya (READ).
    Harus menampilkan progres keseluruhan, daftar tugas/milestone, PIC, tenggat, dan status.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Verifikasi indikator progres pada header & panel PBI-15
    progress_badge = wait.until(EC.visibility_of_element_located((By.ID, "wsProgressText")))
    assert "%" in progress_badge.text, "Persentase progres proyek harus ditampilkan"

    milestone_tab = driver.find_element(By.ID, "ws-milestone")
    assert "PROGRES PELAKSANAAN KESELURUHAN" in milestone_tab.text

    # 2. Verifikasi daftar milestone/tugas termuat
    task_list = wait.until(EC.visibility_of_element_located((By.ID, "wsMilestonesList")))
    list_text = task_list.text
    assert len(list_text.strip()) > 0, "Daftar tugas dan milestone tidak boleh kosong"
    assert "PIC:" in list_text, "Informasi PIC harus tampil pada daftar tugas/milestone"
    assert "Tenggat:" in list_text, "Informasi tenggat harus tampil pada daftar tugas/milestone"


def test_02_create_task_validation(driver):
    """
    TC-02: Verifikasi validasi formulir saat membuat tugas/milestone baru (CREATE - Invalid).
    Modal tidak boleh tersubmit jika judul atau tenggat wajib masih kosong.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal tambah tugas
    open_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenAddTask")))
    safe_click(driver, open_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "taskModal")))
    assert modal.is_displayed(), "Modal tambah tugas/milestone harus terbuka"

    # 2. Kosongkan judul dan coba submit
    title_input = driver.find_element(By.ID, "taskTitle")
    clear_and_type(title_input, "")

    submit_btn = modal.find_element(By.CSS_SELECTOR, "button[type='submit']")
    safe_click(driver, submit_btn)

    time.sleep(0.5)
    assert modal.is_displayed(), "Modal harus tetap terbuka saat field wajib kosong"

    # 3. Tutup modal
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "taskModal")


def test_03_create_milestone_with_pic_pbi11_success(driver):
    """
    TC-03: Anggota berwenang dapat membuat milestone/tugas dengan judul, tenggat, status, dan PIC (CREATE - Valid).
    PIC dipilih dari daftar anggota proyek PBI-11.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal tambah milestone
    open_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenAddMilestone")))
    safe_click(driver, open_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "taskModal")))

    # 2. Pastikan tipe Milestone & pilih status
    Select(driver.find_element(By.ID, "taskType")).select_by_value("milestone")
    Select(driver.find_element(By.ID, "taskStatus")).select_by_value("Belum Dimulai")

    # 3. Isi judul, tenggat, kelompok milestone, PIC PBI-11, dan detail
    clear_and_type(driver.find_element(By.ID, "taskTitle"), TEST_MILESTONE_TITLE)
    set_react_date_input(driver, driver.find_element(By.ID, "taskDueDate"), "2026-11-28")
    clear_and_type(driver.find_element(By.ID, "taskMilestoneGroup"), "Tahap 2 - Persiapan Lahan")

    pic_select = Select(driver.find_element(By.ID, "taskPic"))
    assert len(pic_select.options) > 1, "Dropdown PIC harus berisi anggota proyek PBI-11"
    pic_select.select_by_index(1)

    clear_and_type(
        driver.find_element(By.ID, "taskDescription"),
        "Pemetaan koordinat GPS dan pengukuran salinitas lahan pesisir.",
    )

    # 4. Submit dan tunggu modal tertutup
    submit_btn = modal.find_element(By.CSS_SELECTOR, "button[type='submit']")
    safe_click(driver, submit_btn)
    wait_for_modal_closed(driver, "taskModal")

    # 5. Verifikasi milestone baru tampil di daftar
    wait.until(
        lambda d: TEST_MILESTONE_TITLE in d.find_element(By.ID, "wsMilestonesList").text
    )


def test_04_update_task_status_pic_due_date_and_details(driver):
    """
    TC-04: Pengelola dapat mengubah status, PIC (anggota PBI-11), tenggat, dan detail tugas (UPDATE).
    """
    wait = WebDriverWait(driver, 10)

    # 1. Cari kartu milestone yang baru dibuat pada TC-03
    card_xpath = f"//div[@id='wsMilestonesList']/div[.//h4[contains(., '{TEST_MILESTONE_TITLE}')]]"
    card = wait.until(EC.visibility_of_element_located((By.XPATH, card_xpath)))

    # 2. Klik tombol Edit
    edit_btn = card.find_element(By.XPATH, ".//button[contains(., 'Edit')]")
    safe_click(driver, edit_btn)

    modal = wait.until(EC.visibility_of_element_located((By.ID, "taskModal")))

    # 3. Ubah judul, status, tenggat, PIC (anggota PBI-11 lain), dan deskripsi
    clear_and_type(driver.find_element(By.ID, "taskTitle"), UPDATED_MILESTONE_TITLE)
    Select(driver.find_element(By.ID, "taskStatus")).select_by_value("Sedang Berjalan")
    set_react_date_input(driver, driver.find_element(By.ID, "taskDueDate"), "2026-12-05")

    pic_select = Select(driver.find_element(By.ID, "taskPic"))
    if len(pic_select.options) > 2:
        pic_select.select_by_index(2)

    clear_and_type(
        driver.find_element(By.ID, "taskDescription"),
        "Koordinat GPS terverifikasi dan siap penanaman kloter lanjutan.",
    )

    # 4. Simpan perubahan
    submit_btn = modal.find_element(By.CSS_SELECTOR, "button[type='submit']")
    safe_click(driver, submit_btn)
    wait_for_modal_closed(driver, "taskModal")

    # 5. Verifikasi perubahan tampil di UI
    updated_xpath = f"//div[@id='wsMilestonesList']/div[.//h4[contains(., '{UPDATED_MILESTONE_TITLE}')]]"
    updated_card = wait.until(EC.visibility_of_element_located((By.XPATH, updated_xpath)))
    assert "Sedang Berjalan" in updated_card.text
    assert "2026-12-05" in updated_card.text


def test_05_filter_tasks_by_type_and_pic(driver):
    """
    TC-05: Anggota proyek dapat memfilter tampilan berdasarkan tipe (Milestone/Tugas) dan PIC.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Filter hanya Milestone
    milestone_filter_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//div[@id='ws-milestone']//button[normalize-space()='Milestone']")
        )
    )
    safe_click(driver, milestone_filter_btn)
    time.sleep(0.3)

    list_text = driver.find_element(By.ID, "wsMilestonesList").text
    assert UPDATED_MILESTONE_TITLE in list_text

    # 2. Kembalikan ke Semua Aktif
    all_active_btn = driver.find_element(
        By.XPATH, "//div[@id='ws-milestone']//button[contains(., 'Semua Aktif')]"
    )
    safe_click(driver, all_active_btn)

    # 3. Filter PIC
    pic_filter = Select(driver.find_element(By.ID, "filterPicSelect"))
    if len(pic_filter.options) > 1:
        pic_filter.select_by_index(1)
        time.sleep(0.3)
        pic_filter.select_by_value("all")


def test_06_cancel_and_delete_unreferenced_task(driver):
    """
    TC-06: Pihak berwenang dapat membatalkan dan menghapus permanen tugas/milestone
    yang belum direferensikan dalam laporan progres (CANCEL & DELETE).
    """
    wait = WebDriverWait(driver, 10)

    card_xpath = f"//div[@id='wsMilestonesList']/div[.//h4[contains(., '{UPDATED_MILESTONE_TITLE}')]]"
    card = wait.until(EC.visibility_of_element_located((By.XPATH, card_xpath)))

    # 1. Batalkan item
    cancel_btn = card.find_element(By.XPATH, ".//button[contains(., 'Batalkan')]")
    safe_click(driver, cancel_btn)

    wait.until(
        lambda d: "Dibatalkan" in d.find_element(By.XPATH, card_xpath).text
    )

    # 2. Hapus permanen (karena tidak direferensikan dalam laporan)
    card = driver.find_element(By.XPATH, card_xpath)
    delete_btn = card.find_element(By.XPATH, ".//button[contains(., 'Hapus')]")
    safe_click(driver, delete_btn)

    wait.until(
        lambda d: UPDATED_MILESTONE_TITLE not in d.find_element(By.ID, "wsMilestonesList").text
    )


def test_07_archive_report_referenced_item_instead_of_delete(driver):
    """
    TC-07: Item yang telah direferensikan dalam laporan progres harus diarsipkan,
    bukan dihapus permanen, saat pihak berwenang melakukan penghapusan (ARCHIVE).
    """
    wait = WebDriverWait(driver, 10)

    # 1. Cari item yang memiliki badge 'Direferensikan di Laporan'
    ref_card_xpath = "//div[@id='wsMilestonesList']/div[.//span[contains(., 'Direferensikan di Laporan')]]"
    ref_card = wait.until(EC.visibility_of_element_located((By.XPATH, ref_card_xpath)))
    ref_title = ref_card.find_element(By.TAG_NAME, "h4").text.strip()

    # 2. Klik tombol 'Arsipkan'
    archive_btn = ref_card.find_element(By.XPATH, ".//button[contains(., 'Arsipkan')]")
    safe_click(driver, archive_btn)

    # 3. Item hilang dari daftar aktif
    wait.until(
        lambda d: ref_title not in d.find_element(By.ID, "wsMilestonesList").text
    )

    # 4. Buka tab filter 'Diarsipkan' dan pastikan item masih tersimpan dengan status Diarsipkan
    archived_tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//div[@id='ws-milestone']//button[contains(., 'Diarsipkan')]")
        )
    )
    safe_click(driver, archived_tab_btn)

    wait.until(
        lambda d: ref_title in d.find_element(By.ID, "wsMilestonesList").text
    )
    archived_list_text = driver.find_element(By.ID, "wsMilestonesList").text
    assert "Diarsipkan" in archived_list_text

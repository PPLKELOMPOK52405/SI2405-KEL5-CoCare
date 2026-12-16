import time
import urllib.request
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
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
    options = webdriver.ChromeOptions()
    # options.add_argument("--headless=new")
    options.add_argument("--start-maximized")
    options.add_argument("--disable-search-engine-choice-screen")

    d = webdriver.Chrome(options=options)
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
    time.sleep(0.2)
    driver.execute_script("arguments[0].click();", element)


def wait_for_modal_closed(driver, modal_id, timeout=15):
    """Menunggu hingga modal dengan ID tertentu tertutup sepenuhnya."""
    WebDriverWait(driver, timeout).until(
        EC.invisibility_of_element_located((By.ID, modal_id))
    )


def login_as_mitra(driver):
    """Login sebagai Mitra Pelaksana (Yayasan Hutan Lestari) melalui /login."""
    wait = WebDriverWait(driver, 15)
    driver.get(f"{BASE_URL}/login")

    role_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(., 'Mitra Pelaksana')]")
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


# ==============================================================================
# PBI-01: CRUD PROFIL ORGANISASI MITRA
# ==============================================================================


def test_01_read_mitra_directory_and_detail_modal(driver):
    """
    TC-01: Verifikasi direktori profil organisasi pada /mitra (READ)
    dan membuka modal detail profil lengkap & legalitas organisasi.
    """
    wait = WebDriverWait(driver, 15)
    driver.get(f"{BASE_URL}/mitra")

    # 1. Pastikan grid organisasi termuat
    grid = wait.until(EC.visibility_of_element_located((By.ID, "partnersGridContainer")))
    partner_cards = grid.find_elements(By.CLASS_NAME, "partner-card")
    assert len(partner_cards) > 0, "Daftar organisasi mitra tidak boleh kosong"

    # 2. Verifikasi nama pada kartu mitra pertama
    first_card = partner_cards[0]
    name_el = first_card.find_element(By.CLASS_NAME, "partner-name")
    assert len(name_el.text.strip()) > 0, "Nama organisasi harus terisi"

    # 3. Klik tombol 'Lihat Profil Lengkap'
    detail_btn = first_card.find_element(
        By.XPATH, ".//button[contains(., 'Lihat Profil Lengkap')]"
    )
    safe_click(driver, detail_btn)

    # 4. Verifikasi modal detail terbuka dan menampilkan informasi profil/legalitas
    detail_modal = wait.until(EC.visibility_of_element_located((By.ID, "partnerDetailModal")))
    assert detail_modal.is_displayed(), "Modal detail profil mitra harus muncul"

    modal_text = detail_modal.text
    assert (
        "Legalitas" in modal_text
        or "Profil" in modal_text
        or "NPWP" in modal_text
    ), "Modal detail mitra harus memuat informasi profil & legalitas"

    # 5. Tutup modal detail
    close_btn = detail_modal.find_element(By.CLASS_NAME, "modal-close-btn")
    safe_click(driver, close_btn)
    wait_for_modal_closed(driver, "partnerDetailModal")


def test_02_create_partner_profile_validation(driver):
    """
    TC-02: Verifikasi validasi formulir saat mendaftarkan profil organisasi baru (CREATE - Invalid).
    Harus menolak submit jika field wajib kosong atau kurang dari batas minimal karakter.
    """
    wait = WebDriverWait(driver, 15)
    login_as_mitra(driver)
    driver.get(f"{BASE_URL}/partner-profile")

    # 1. Pastikan form pendaftaran profil termuat
    visi_input = wait.until(EC.visibility_of_element_located((By.ID, "visi")))
    clear_and_type(visi_input, "Terlalu pendek")

    # 2. Klik simpan tanpa mengisi field wajib lainnya
    submit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btn-simpan-mitra")))
    safe_click(driver, submit_btn)

    # 3. Verifikasi pesan error validasi muncul
    err_box = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
    )
    assert err_box.is_displayed(), "Pesan error validasi harus muncul"
    assert (
        "wajib diisi" in err_box.text
        or "20 hingga 1000" in err_box.text
        or "minimal" in err_box.text
    )


def test_03_create_partner_profile_success(driver):
    """
    TC-03: Mendaftarkan profil organisasi baru dengan data lengkap & valid (CREATE - Success).
    """
    wait = WebDriverWait(driver, 15)
    login_as_mitra(driver)
    driver.get(f"{BASE_URL}/partner-profile")

    visi_text = "Mewujudkan masyarakat pesisir yang tangguh, mandiri, dan ekosistem hutan yang lestari."
    misi_text = "1. Melaksanakan konservasi dan rehabilitasi lahan kritis.\n2. Memberdayakan ekonomi komunitas lokal."
    pengalaman_text = "Melaksanakan program konservasi hutan dan pemberdayaan masyarakat sejak 2018 di 4 provinsi."
    portofolio_text = "Program Restorasi Mangrove Pesisir & Pemberdayaan UMKM Hijau 2024."
    legalitas_text = "Akta Notaris No. 12 Tahun 2018, SK Kemenkumham AHU-0014298.AH.01.04.2018"

    # 1. Isi seluruh field formulir profil organisasi
    clear_and_type(wait.until(EC.visibility_of_element_located((By.ID, "visi"))), visi_text)
    clear_and_type(driver.find_element(By.ID, "misi"), misi_text)
    clear_and_type(driver.find_element(By.ID, "pengalaman"), pengalaman_text)
    clear_and_type(driver.find_element(By.ID, "portofolio"), portofolio_text)
    clear_and_type(driver.find_element(By.ID, "legalitas"), legalitas_text)

    # 2. Submit form
    submit_btn = driver.find_element(By.ID, "btn-simpan-mitra")
    safe_click(driver, submit_btn)

    # 3. Verifikasi halaman berpindah ke ringkasan profil & menampilkan data yang disimpan
    summary = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='partner-profile-summary']"))
    )
    assert "Yayasan Hutan Lestari" in summary.text
    assert "Pending" in summary.text
    assert visi_text in summary.text


def test_04_read_partner_profile_summary(driver):
    """
    TC-04: Verifikasi pembacaan ringkasan profil organisasi yang sudah tersimpan (READ).
    """
    wait = WebDriverWait(driver, 15)
    login_as_mitra(driver)
    driver.get(f"{BASE_URL}/partner-profile")

    summary = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='partner-profile-summary']"))
    )
    assert "Yayasan Hutan Lestari" in summary.text
    assert "Mewujudkan masyarakat pesisir" in summary.text
    assert wait.until(EC.visibility_of_element_located((By.ID, "btn-edit-mitra"))).is_displayed()
    assert wait.until(EC.visibility_of_element_located((By.ID, "btn-hapus-mitra"))).is_displayed()


def test_05_update_partner_profile(driver):
    """
    TC-05: Mengubah data profil organisasi yang sudah ada (UPDATE).
    """
    wait = WebDriverWait(driver, 15)
    login_as_mitra(driver)
    driver.get(f"{BASE_URL}/partner-profile")

    # 1. Klik tombol Edit Profil & Dokumen
    edit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btn-edit-mitra")))
    safe_click(driver, edit_btn)
    wait.until(EC.url_contains("mode=edit"))

    # 2. Perbarui Visi dan Pengalaman
    new_visi = "Menjadi mitra konservasi terdepan untuk restorasi ekosistem darat dan pesisir Indonesia."
    new_pengalaman = "Mengelola 500+ hektar area rehabilitasi hutan bersama masyarakat adat sejak 2018."

    visi_input = wait.until(EC.visibility_of_element_located((By.ID, "visi")))
    pengalaman_input = driver.find_element(By.ID, "pengalaman")

    clear_and_type(visi_input, new_visi)
    clear_and_type(pengalaman_input, new_pengalaman)

    # 3. Simpan perubahan
    submit_btn = driver.find_element(By.ID, "btn-simpan-mitra")
    safe_click(driver, submit_btn)

    # 4. Verifikasi pesan sukses muncul
    success_msg = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='success-message']"))
    )
    assert "berhasil" in success_msg.text.lower()

    # 5. Kembali ke halaman ringkasan dan pastikan perubahan tersimpan
    driver.get(f"{BASE_URL}/partner-profile")
    summary = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='partner-profile-summary']"))
    )
    assert new_visi in summary.text
    assert new_pengalaman in summary.text


def test_06_delete_partner_profile_success(driver):
    """
    TC-06: Menghapus profil organisasi yang tidak terikat proyek aktif (DELETE - Success).
    """
    wait = WebDriverWait(driver, 15)
    login_as_mitra(driver)
    driver.get(f"{BASE_URL}/partner-profile")

    # 1. Klik tombol Hapus Profil pada halaman ringkasan
    delete_btn = wait.until(EC.element_to_be_clickable((By.ID, "btn-hapus-mitra")))
    safe_click(driver, delete_btn)

    # 2. Verifikasi dialog konfirmasi hapus muncul
    dialog = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='dialog-hapus-mitra']"))
    )
    assert "Hapus Profil Mitra?" in dialog.text

    # 3. Klik tombol Konfirmasi Hapus
    confirm_btn = wait.until(EC.element_to_be_clickable((By.ID, "btn-confirm-hapus")))
    safe_click(driver, confirm_btn)

    # 4. Verifikasi dialog tertutup dan pesan sukses penghapusan muncul
    wait.until(
        EC.invisibility_of_element_located((By.CSS_SELECTOR, "[data-testid='dialog-hapus-mitra']"))
    )
    success_msg = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='success-message']"))
    )
    assert "berhasil dihapus" in success_msg.text.lower()

    # 5. Verifikasi tampilan kembali ke form pendaftaran baru (ringkasan sudah tidak ada)
    assert wait.until(EC.visibility_of_element_located((By.ID, "visi"))).is_displayed()
    assert len(driver.find_elements(By.CSS_SELECTOR, "[data-testid='partner-profile-summary']")) == 0

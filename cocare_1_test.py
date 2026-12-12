import time
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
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
    d.get(f"{BASE_URL}/mitra")
    yield d
    d.quit()

def clear_and_type(element, value):
    """Menghapus isi input React dan mengetikkan teks baru."""
    element.send_keys(Keys.CONTROL + "a")
    element.send_keys(Keys.BACKSPACE)
    if value:
        element.send_keys(str(value))

def wait_for_modal_closed(driver, modal_id, timeout=15):
    """Menunggu hingga modal dengan ID tertentu tertutup sepenuhnya."""
    WebDriverWait(driver, timeout).until(
        EC.invisibility_of_element_located((By.ID, modal_id))
    )

# ==============================================================================
# COCARE-1 / PBI-01: CRUD PROFIL ORGANISASI MITRA
# "Sebagai perwakilan organisasi, saya ingin membuat, melihat, mengubah, dan
# menghapus profil organisasi agar identitas dasar organisasi CSR selalu terkelola."
# ==============================================================================

def test_01_read_partners_and_detail_modal(driver):
    """
    TC-01: Verifikasi pembacaan direktori profil organisasi (READ)
    dan melihat modal detail profil lengkap & legalitas organisasi.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Pastikan grid organisasi termuat
    grid = wait.until(EC.visibility_of_element_located((By.ID, "partnersGridContainer")))
    partner_cards = grid.find_elements(By.CLASS_NAME, "partner-card")
    assert len(partner_cards) > 0, "Daftar organisasi mitra tidak boleh kosong"

    # 2. Verifikasi konten pada kartu mitra pertama
    first_card = partner_cards[0]
    name_el = first_card.find_element(By.CLASS_NAME, "partner-name")
    assert len(name_el.text.strip()) > 0, "Nama organisasi harus terisi"

    # 3. Klik tombol 'Detail' / 'Lihat Profil Lengkap'
    detail_btn = first_card.find_element(By.CLASS_NAME, "btn-detail-partner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", detail_btn)
    detail_btn.click()

    # 4. Verifikasi modal detail terbuka dan menampilkan data legalitas
    detail_modal = wait.until(EC.visibility_of_element_located((By.ID, "partnerDetailModal")))
    assert detail_modal.is_displayed(), "Modal detail profil mitra harus muncul"

    modal_text = detail_modal.text
    assert ("NPWP" in modal_text or "PBI-02" in modal_text or "Profil Mitra" in modal_text), (
        "Modal detail mitra harus memuat informasi profil & legalitas"
    )

    # 5. Tutup modal detail
    close_btn = detail_modal.find_element(By.CLASS_NAME, "modal-close-btn")
    close_btn.click()
    wait_for_modal_closed(driver, "partnerDetailModal")


def test_02_create_partner_validation(driver):
    """
    TC-02: Verifikasi validasi formulir saat mendaftarkan profil organisasi baru (CREATE - Invalid).
    Harus menolak submit jika ada field wajib yang belum diisi.
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal pendaftaran profil organisasi
    open_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreatePartnerModal")))
    open_btn.click()

    modal = wait.until(EC.visibility_of_element_located((By.ID, "createPartnerModal")))
    assert modal.is_displayed(), "Modal tambah mitra harus terbuka"

    # 2. Kosongkan input nama
    name_input = driver.find_element(By.ID, "newPartnerName")
    clear_and_type(name_input, "")

    # 3. Klik tombol simpan
    submit_btn = driver.find_element(By.ID, "btnSubmitNewPartner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", submit_btn)
    submit_btn.click()

    # 4. Verifikasi muncul tanda validasi error
    wait.until(
        lambda d: d.find_element(By.ID, "err-newPartnerName").is_displayed()
        or "is-invalid" in d.find_element(By.ID, "newPartnerName").get_attribute("class")
        or len(d.find_elements(By.CLASS_NAME, "toast")) > 0
    )

    err_msg = driver.find_element(By.ID, "err-newPartnerName")
    assert err_msg.is_displayed(), "Pesan error nama organisasi harus muncul jika kosong"

    # 5. Tutup modal
    close_btn = modal.find_element(By.CLASS_NAME, "modal-close-btn")
    close_btn.click()
    wait_for_modal_closed(driver, "createPartnerModal")


def test_03_create_partner_success(driver):
    """
    TC-03: Mendaftarkan profil organisasi baru dengan data lengkap & valid (CREATE - Success).
    """
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal pendaftaran
    open_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreatePartnerModal")))
    open_btn.click()

    modal = wait.until(EC.visibility_of_element_located((By.ID, "createPartnerModal")))

    # 2. Isi formulir profil organisasi
    test_org_name = "Yayasan Konservasi Hayati Nusantara"
    clear_and_type(driver.find_element(By.ID, "newPartnerName"), test_org_name)
    clear_and_type(driver.find_element(By.ID, "newPartnerLocation"), "Samarinda, Kalimantan Timur")
    clear_and_type(
        driver.find_element(By.ID, "newPartnerDesc"),
        "Yayasan nirlaba konservasi biodiversitas hutan hujan tropis dan perlindungan satwa endemik Nusantara.",
    )
    clear_and_type(driver.find_element(By.ID, "newPartnerNpwp"), "02.777.888.9-123.000")
    clear_and_type(driver.find_element(By.ID, "newPartnerKemenkumham"), "AHU-0088991.AH.01.04.Tahun 2024")
    clear_and_type(driver.find_element(By.ID, "newPartnerOwnerName"), "Ir. Bambang Sujarwo, M.Si")
    clear_and_type(driver.find_element(By.ID, "newPartnerOwnerEmail"), "bambang.sujarwo@konservasihayati.org")
    clear_and_type(driver.find_element(By.ID, "newPartnerContactPhone"), "+62 811-9876-5432")
    clear_and_type(driver.find_element(By.ID, "newPartnerExperienceYears"), "6")

    # 3. Submit form
    submit_btn = driver.find_element(By.ID, "btnSubmitNewPartner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", submit_btn)
    submit_btn.click()

    # 4. Verifikasi modal tertutup
    wait_for_modal_closed(driver, "createPartnerModal")

    # 5. Verifikasi profil organisasi baru muncul di grid mitra
    wait.until(
        lambda d: test_org_name in d.find_element(By.ID, "partnersGridContainer").text
    )
    grid_text = driver.find_element(By.ID, "partnersGridContainer").text
    assert test_org_name in grid_text, f"Organisasi '{test_org_name}' harus muncul di halaman mitra"


def test_04_search_and_filter_partners(driver):
    """
    TC-04: Menguji filter tab kategori status dan live search bar mitra.
    """
    wait = WebDriverWait(driver, 10)

    search_input = wait.until(EC.visibility_of_element_located((By.ID, "partnerSearchInput")))

    # 1. Ketik kata kunci unik organisasi yang baru dibuat
    clear_and_type(search_input, "Hayati")
    time.sleep(1)

    # 2. Verifikasi hanya kartu yang cocok yang muncul
    cards = driver.find_elements(By.CLASS_NAME, "partner-card")
    for card in cards:
        assert "Hayati" in card.text, "Kartu yang tampil harus sesuai kata kunci 'Hayati'"

    # 3. Kosongkan input pencarian
    clear_and_type(search_input, "")
    time.sleep(1)
    all_cards = driver.find_elements(By.CLASS_NAME, "partner-card")
    assert len(all_cards) >= 2, "Setelah reset pencarian, seluruh organisasi harus tampil kembali"

    # 4. Uji tombol filter tab Aktif & Semua
    active_tab = driver.find_element(By.ID, "tabChip-active")
    active_tab.click()
    time.sleep(0.5)

    all_tab = driver.find_element(By.ID, "tabChip-all")
    all_tab.click()
    time.sleep(0.5)


def test_05_update_partner_profile(driver):
    """
    TC-05: Mengubah data profil organisasi yang sudah ada (UPDATE).
    """
    wait = WebDriverWait(driver, 10)
    target_name = "Yayasan Konservasi Hayati Nusantara"

    # 1. Cari kartu target
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "partnerSearchInput")))
    clear_and_type(search_input, "Hayati")
    time.sleep(1)

    cards = driver.find_elements(By.CLASS_NAME, "partner-card")
    assert len(cards) > 0, f"Kartu {target_name} harus ditemukan"
    target_card = cards[0]

    # 2. Klik tombol Ubah
    edit_btn = target_card.find_element(By.CLASS_NAME, "btn-edit-partner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", edit_btn)
    edit_btn.click()

    # 3. Verifikasi modal ubah terbuka
    edit_modal = wait.until(EC.visibility_of_element_located((By.ID, "editPartnerModal")))
    assert edit_modal.is_displayed(), "Modal ubah data mitra harus terbuka"

    # 4. Perbarui lokasi dan deskripsi
    new_location = "Balikpapan, Kalimantan Timur"
    new_desc = "Yayasan nirlaba restorasi hutan hujan terpadu dengan 500+ hektar area dampingan terkelola."

    loc_input = driver.find_element(By.ID, "editPartnerLocation")
    desc_input = driver.find_element(By.ID, "editPartnerDesc")

    clear_and_type(loc_input, new_location)
    clear_and_type(desc_input, new_desc)

    # 5. Simpan perubahan
    submit_btn = driver.find_element(By.ID, "btnSubmitEditPartner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", submit_btn)
    submit_btn.click()

    # 6. Verifikasi modal tertutup dan data terupdate
    wait_for_modal_closed(driver, "editPartnerModal")

    # Refresh filter pencarian untuk memastikan tampilan update
    clear_and_type(search_input, "Hayati")
    time.sleep(1)

    updated_card = driver.find_elements(By.CLASS_NAME, "partner-card")[0]
    assert new_location in updated_card.text, "Lokasi baru harus terupdate pada kartu"
    assert "500+ hektar" in updated_card.text, "Deskripsi baru harus terupdate pada kartu"


def test_06_delete_partner_with_active_relations_protection(driver):
    """
    TC-06A: Verifikasi proteksi integritas relasi aktif saat mencoba menghapus
    organisasi yang masih menjalankan program CSR aktif.
    """
    wait = WebDriverWait(driver, 10)

    # Reset search input
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "partnerSearchInput")))
    clear_and_type(search_input, "Hutan Lestari")
    time.sleep(1)

    cards = driver.find_elements(By.CLASS_NAME, "partner-card")
    assert len(cards) > 0, "Yayasan Hutan Lestari harus ditemukan"
    card = cards[0]

    # Klik tombol Hapus / Kelola
    delete_btn = card.find_element(By.CLASS_NAME, "btn-delete-partner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", delete_btn)
    delete_btn.click()

    # Modal hapus terbuka
    del_modal = wait.until(EC.visibility_of_element_located((By.ID, "deletePartnerModal")))
    modal_text = del_modal.text

    # Memastikan muncul perlindungan relasi aktif
    assert (
        "Penghapusan Ditolak" in modal_text
        or "Relasi Aktif Terdeteksi" in modal_text
        or "btnTogglePartnerStatus" in del_modal.get_attribute("innerHTML")
    ), "Sistem harus menolak penghapusan organisasi dengan relasi program aktif"

    # Tutup modal
    close_btn = del_modal.find_element(By.CLASS_NAME, "modal-close-btn")
    close_btn.click()
    wait_for_modal_closed(driver, "deletePartnerModal")


def test_07_delete_partner_success(driver):
    """
    TC-07B: Menghapus profil organisasi yang tidak memiliki relasi aktif (DELETE - Success).
    """
    wait = WebDriverWait(driver, 10)
    target_name = "Yayasan Konservasi Hayati Nusantara"

    # 1. Cari organisasi target
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "partnerSearchInput")))
    clear_and_type(search_input, "Hayati")
    time.sleep(1)

    cards = driver.find_elements(By.CLASS_NAME, "partner-card")
    assert len(cards) > 0, f"Kartu {target_name} harus ditemukan"
    target_card = cards[0]

    # 2. Klik tombol Hapus
    delete_btn = target_card.find_element(By.CLASS_NAME, "btn-delete-partner")
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", delete_btn)
    delete_btn.click()

    # 3. Modal konfirmasi hapus terbuka
    del_modal = wait.until(EC.visibility_of_element_located((By.ID, "deletePartnerModal")))

    # 4. Klik tombol Konfirmasi Hapus Permanen
    confirm_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnConfirmDeletePartner")))
    confirm_btn.click()

    # 5. Verifikasi modal tertutup
    wait_for_modal_closed(driver, "deletePartnerModal")
    time.sleep(1)

    # 6. Pastikan organisasi sudah terhapus dan tidak ada lagi
    clear_and_type(search_input, "Hayati")
    time.sleep(1)

    # Harus menampilkan pesan 'Tidak ada profil organisasi yang sesuai' atau 0 kartu
    remaining_cards = driver.find_elements(By.CLASS_NAME, "partner-card")
    assert len(remaining_cards) == 0, f"Organisasi '{target_name}' harus berhasil dihapus secara permanen"

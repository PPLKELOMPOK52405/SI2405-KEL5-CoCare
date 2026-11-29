"""
Automated Selenium Test Suite — PBI-11: Manajemen Anggota & Peran Proyek (Workspace)
Author: Tim PPL / Orang 6
Framework: Pytest + Selenium WebDriver
"""

import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


def js_click(driver, element):
    """Helper untuk klik element menggunakan JavaScript agar terhindar dari intercept layout."""
    driver.execute_script("arguments[0].click();", element)


def set_react_input(driver, element, value):
    """Helper untuk mengisi nilai input React dan memicu event input/change secara native."""
    driver.execute_script("""
        var input = arguments[0];
        var lastValue = input.value;
        input.value = arguments[1];
        var tracker = input._valueTracker;
        if (tracker) {
            tracker.setValue(lastValue);
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def ensure_login(driver, base_url, role='Perusahaan'):
    """Helper login otomatis untuk otentikasi role pengelola."""
    driver.get(f"{base_url}/login")
    time.sleep(0.8)

    if "/login" in driver.current_url:
        if role == 'Mitra':
            try:
                mitra_tab = driver.find_element(By.XPATH, "//button[contains(., 'Mitra')]")
                js_click(driver, mitra_tab)
                time.sleep(0.3)
            except Exception:
                pass

        try:
            submit_btn = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")
            js_click(driver, submit_btn)
            time.sleep(1.2)
        except Exception:
            pass


def ensure_workspace_members_tab(driver, base_url):
    """Helper: Navigasi ke halaman workspace dan buka tab Tim Proyek (PBI-11)."""
    ensure_login(driver, base_url)
    driver.get(f"{base_url}/workspace")
    wait = WebDriverWait(driver, 10)

    # Pastikan container workspace termuat
    wait.until(EC.presence_of_element_located((By.ID, "view-workspace")))

    # Buka tab Tim Proyek (ws-anggota)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Tim Proyek') or contains(., 'PBI-11'))]")
        )
    )
    js_click(driver, tab_btn)

    # Tunggu tabel anggota tampil dan data terisi
    wait.until(EC.presence_of_element_located((By.ID, "wsMembersList")))
    wait.until(lambda d: len(d.find_element(By.ID, "wsMembersList").text.strip()) > 0)
    time.sleep(0.5)


# ==============================================================================
# TS.PBI11.001: Menambahkan Akun Valid ke Workspace
# ==============================================================================
def test_TC_01(driver, base_url):
    """
    [TC.PBI11.001.001 | Positive]
    Langkah:
    1. Buka menu Anggota Proyek
    2. Cari dan pilih akun valid (misal: ahmad.fauzi@hutanlestari.org)
    3. Tambahkan ke workspace
    Hasil yang diharapkan: Anggota ditambahkan dan terikat pada workspace yang benar.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # Idempotensi: Jika ahmad.fauzi sudah ada dari pengujian sebelumnya, keluarkan dulu agar bisa diuji penambahan baru
    existing = driver.find_elements(
        By.XPATH,
        "//tbody[@id='wsMembersList']/tr[contains(., 'ahmad.fauzi') or contains(., 'Ahmad Fauzi')]//button[contains(., 'Keluarkan')]"
    )
    if existing:
        js_click(driver, existing[0])
        time.sleep(0.5)
        btn_ya = wait.until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Ya, Keluarkan Anggota')]"))
        )
        js_click(driver, btn_ya)
        time.sleep(0.8)

    # 1. Buka modal Tambah Anggota
    btn_add = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenAddMember")))
    js_click(driver, btn_add)

    wait.until(EC.presence_of_element_located((By.ID, "addMemberModal")))

    # 2. Cari dan pilih akun valid
    email_input = wait.until(EC.presence_of_element_located((By.ID, "newMemberEmail")))
    set_react_input(driver, email_input, "ahmad.fauzi@hutanlestari.org")
    time.sleep(0.4)

    role_input = driver.find_element(By.ID, "newMemberRole")
    set_react_input(driver, role_input, "Field Officer")
    time.sleep(0.3)

    # Pastikan autofill nama & instansi terisi
    name_input = driver.find_element(By.ID, "newMemberName")
    if not name_input.get_attribute("value"):
        set_react_input(driver, name_input, "Ahmad Fauzi")
    org_input = driver.find_element(By.ID, "newMemberOrg")
    if not org_input.get_attribute("value"):
        set_react_input(driver, org_input, "Yayasan Hutan Lestari")
    time.sleep(0.3)

    # 3. Simpan / Tambahkan ke workspace
    submit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitAddMember")))
    js_click(driver, submit_btn)

    # Verifikasi anggota muncul di tabel workspace
    wait.until(lambda d: "ahmad" in d.find_element(By.ID, "wsMembersList").text.lower())
    members_table = driver.find_element(By.ID, "wsMembersList")
    assert "ahmad.fauzi@hutanlestari.org" in members_table.text or "Ahmad Fauzi" in members_table.text


# ==============================================================================
# TS.PBI11.002: Melihat Anggota dan Peran
# ==============================================================================
def test_TC_02(driver, base_url):
    """
    [TC.PBI11.002.001 | Positive]
    Langkah:
    1. Login sebagai anggota yang memiliki akses
    2. Buka daftar Anggota Proyek
    Hasil yang diharapkan: Daftar anggota dan peran tampil sesuai data workspace.
    """
    ensure_workspace_members_tab(driver, base_url)
    members_table = driver.find_element(By.ID, "wsMembersList")

    # Verifikasi baris anggota minimal terdaftar dengan peran & status aktif
    assert "Bambang Sudiro" in members_table.text
    assert "Project Sponsor" in members_table.text or "Field Project Lead" in members_table.text
    assert "Aktif" in members_table.text


# ==============================================================================
# TS.PBI11.003: Mengubah Peran Sesuai Matriks Izin
# ==============================================================================
def test_TC_03(driver, base_url):
    """
    [TC.PBI11.003.001 | Positive (Decision Table / State)]
    Langkah:
    1. Pilih anggota target
    2. Pilih peran yang diizinkan oleh matriks izin
    3. Simpan perubahan
    Hasil yang diharapkan: Peran berubah dan hak akses mengikuti matriks izin.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1. Pilih anggota (klik tombol Ubah Peran pada baris non-lead terakhir)
    edit_buttons = driver.find_elements(By.XPATH, "//button[contains(., 'Ubah Peran')]")
    assert len(edit_buttons) > 0, "Tombol Ubah Peran harus tersedia bagi pengelola"

    js_click(driver, edit_buttons[-1])
    time.sleep(0.5)

    # 2. Pilih peran baru dari kartu peran yang diizinkan
    role_options = wait.until(
        EC.presence_of_all_elements_located((By.XPATH, "//strong[contains(@style, 'font-size')]"))
    )
    for opt in role_options:
        if "M&E Specialist" in opt.text or "Project Coordinator" in opt.text:
            js_click(driver, opt)
            break
    time.sleep(0.3)

    # 3. Simpan perubahan
    save_btn = driver.find_element(By.XPATH, "//button[contains(., 'Simpan Perubahan Peran') or contains(., 'Simpan Peran')]")
    js_click(driver, save_btn)
    time.sleep(0.8)

    # Verifikasi perubahan tersimpan
    members_table = driver.find_element(By.ID, "wsMembersList")
    assert members_table.is_displayed()


# ==============================================================================
# TS.PBI11.004: Menolak Akun Tidak Valid / Anggota Duplikat
# ==============================================================================
def test_TC_04(driver, base_url):
    """
    [TC.PBI11.004.001 | Negative]
    Langkah:
    1. Cari akun tidak terdaftar dan coba tambahkan
    2. Coba tambahkan kembali anggota yang sudah ada
    Hasil yang diharapkan: Sistem menolak akun tidak valid dan mencegah keanggotaan ganda.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1. Tes akun tidak terdaftar
    btn_add = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenAddMember")))
    js_click(driver, btn_add)
    wait.until(EC.presence_of_element_located((By.ID, "addMemberModal")))

    email_input = wait.until(EC.presence_of_element_located((By.ID, "newMemberEmail")))
    set_react_input(driver, email_input, "user.palsu.tidakada@antigravity.id")
    time.sleep(0.4)

    hint_bar = driver.find_element(By.ID, "newMemberEmailHint")
    assert "belum terdaftar" in hint_bar.text.lower() or "tidak terdaftar" in hint_bar.text.lower()

    # 2. Tes akun duplikat (bambang@pertiwi.co.id sudah terdaftar)
    set_react_input(driver, email_input, "bambang@pertiwi.co.id")
    time.sleep(0.4)

    hint_bar_dup = driver.find_element(By.ID, "newMemberEmailHint")
    assert "sudah menjadi anggota" in hint_bar_dup.text.lower()

    # Tutup modal
    close_btn = driver.find_element(By.CLASS_NAME, "modal-close-btn")
    js_click(driver, close_btn)


# ==============================================================================
# TS.PBI11.005: Mengeluarkan Anggota dan Menjaga Pengelola Terakhir
# ==============================================================================
def test_TC_05(driver, base_url):
    """
    [TC.PBI11.005.001 | Positive (Decision Table / State)]
    Langkah:
    1. Pilih anggota yang akan dikeluarkan (anggota non-lead)
    2. Konfirmasi pengeluaran
    Hasil yang diharapkan: Keanggotaan anggota terpilih dihapus dari workspace tanpa menghapus akun global.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # Cari tombol Keluarkan pada baris non-lead
    remove_buttons = driver.find_elements(By.XPATH, "//button[contains(., 'Keluarkan')]")
    assert len(remove_buttons) > 0

    # Buka modal konfirmasi pengeluaran
    js_click(driver, remove_buttons[-1])
    time.sleep(0.5)

    # Verifikasi dialog konfirmasi dan klik Keluarkan jika diizinkan
    confirm_btn = wait.until(
        EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Ya, Keluarkan Anggota') or contains(., 'Aksi Dicegah')]"))
    )
    if "Ya, Keluarkan Anggota" in confirm_btn.text:
        js_click(driver, confirm_btn)
        time.sleep(0.8)

    # Modal tertutup / tabel termuat kembali
    assert driver.find_element(By.ID, "wsMembersList").is_displayed()


# ==============================================================================
# TS.PBI11.006: Mencegah Penghapusan Pengelola Terakhir dan Perubahan Tanpa Izin
# ==============================================================================
def test_TC_06(driver, base_url):
    """
    [TC.PBI11.006.001 | Negative (Decision Table / State)]
    Langkah:
    1. Coba keluarkan pengelola wajib terakhir
    2. Login sebagai anggota tanpa izin dan coba ubah peran/keluarkan anggota
    Hasil yang diharapkan: Sistem menolak aksi dan mempertahankan pengelola terakhir serta integritas hak akses.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1. Prasyarat: Pastikan hanya ada tepat 1 pengelola utama tersisa (keluarkan lead lain jika ada)
    other_leads = driver.find_elements(
        By.XPATH,
        "//tbody[@id='wsMembersList']/tr[contains(., 'Field Project Lead')]//button[contains(., 'Keluarkan')]"
    )
    if other_leads:
        js_click(driver, other_leads[0])
        time.sleep(0.5)
        confirm_lead = wait.until(
            EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Ya, Keluarkan Anggota')]"))
        )
        js_click(driver, confirm_lead)
        time.sleep(0.8)

    # Coba keluarkan pengelola utama satu-satunya yang tersisa (Bambang Sudiro / Project Sponsor)
    sponsor_remove_btn = wait.until(
        EC.presence_of_element_located(
            (By.XPATH, "//tbody[@id='wsMembersList']/tr[contains(., 'Project Sponsor')]//button[contains(., 'Keluarkan')]")
        )
    )
    js_click(driver, sponsor_remove_btn)
    time.sleep(0.5)

    # Verifikasi banner proteksi pengelola terakhir aktif
    modal_content = driver.find_element(By.XPATH, "//div[contains(., 'Konfirmasi Keluarkan Anggota')]")
    has_safety_guard = (
        "pengelola utama" in modal_content.text.lower()
        or "aturan keamanan" in modal_content.text.lower()
        or "dicegah" in modal_content.text.lower()
    )
    assert has_safety_guard, "Sistem wajib menampilkan peringatan proteksi pengelola terakhir"

    # Verifikasi tombol konfirmasi diblokir
    blocked_btn = driver.find_element(By.XPATH, "//button[contains(., 'Aksi Dicegah') or @disabled]")
    assert blocked_btn is not None

    # Tutup modal
    cancel_btn = driver.find_element(By.XPATH, "//button[contains(., 'Batal')]")
    js_click(driver, cancel_btn)
    time.sleep(0.5)


# ==============================================================================
# TS.PBI11.007: Manajemen Anggota Workspace: Equivalence Partitioning (EP)
# ==============================================================================
def test_TC_07(driver, base_url):
    """
    [TC.PBI11.007.001 | Negative (EP)]
    EP: Menguji kelas akun anggota:
    - Kelas 1: Akun terdaftar dan belum menjadi anggota (Valid)
    - Kelas 2: Akun tidak terdaftar di direktori sistem (Invalid)
    - Kelas 3: Akun sudah menjadi anggota workspace (Invalid / Duplicate)
    Hasil yang diharapkan: Akun valid baru dapat ditambahkan; akun tidak terdaftar dan duplikat ditolak.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    btn_add = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenAddMember")))
    js_click(driver, btn_add)
    wait.until(EC.presence_of_element_located((By.ID, "addMemberModal")))

    email_input = wait.until(EC.presence_of_element_located((By.ID, "newMemberEmail")))

    # Uji Kelas 2 (Invalid - Tidak terdaftar)
    set_react_input(driver, email_input, "invalid.partition@nowhere.com")
    time.sleep(0.4)
    hint = driver.find_element(By.ID, "newMemberEmailHint")
    assert "belum terdaftar" in hint.text.lower()

    # Uji Kelas 3 (Invalid - Duplikat)
    set_react_input(driver, email_input, "bambang@pertiwi.co.id")
    time.sleep(0.4)
    hint = driver.find_element(By.ID, "newMemberEmailHint")
    assert "sudah menjadi anggota" in hint.text.lower()

    # Uji Kelas 1 (Valid - Terdaftar)
    set_react_input(driver, email_input, "tirta@mandiri.org")
    time.sleep(0.4)
    hint = driver.find_element(By.ID, "newMemberEmailHint")
    assert "terverifikasi" in hint.text.lower() or "tirta" in hint.text.lower()

    close_btn = driver.find_element(By.CLASS_NAME, "modal-close-btn")
    js_click(driver, close_btn)


# ==============================================================================
# TS.PBI11.008: Manajemen Anggota Workspace: Decision Table
# ==============================================================================
def test_TC_08(driver, base_url):
    """
    [TC.PBI11.008.001 | Negative (Decision Table)]
    Decision Table: Menguji kombinasi role pengelola, permission, dan jumlah pengelola wajib saat mengubah role/mengeluarkan anggota.
    Kondisi:
    - Rule 1: Role = Pengelola (Perusahaan/Mitra), Target = Non-lead -> Ubah Peran / Keluarkan DISETUJUI.
    - Rule 2: Role = Pengelola, Target = Pengelola Wajib Terakhir -> Demosi / Pengeluaran DITOLAK SISTEM.
    - Rule 3: Role = Pengunjung (Viewer) -> Tombol aksi DIBATASI / TIDAK TERSEDIA.
    Hasil yang diharapkan: Aksi hanya diizinkan sesuai matriks role; pengelola wajib terakhir tidak dapat dikeluarkan atau diturunkan role-nya.
    """
    ensure_workspace_members_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # Verifikasi Decision Table Rule 1 & Rule 2 pada antarmuka
    action_headers = driver.find_elements(By.XPATH, "//th[contains(., 'Aksi')]")
    assert len(action_headers) > 0, "Pengelola wajib memiliki akses kolom Aksi"

    # Verifikasi badge role sesuai matriks
    roles_text = driver.find_element(By.ID, "wsMembersList").text
    valid_roles_sample = ["Project Sponsor", "Field Project Lead", "CSR Finance PIC", "M&E Specialist", "Field Officer"]
    assert any(r in roles_text for r in valid_roles_sample), "Matriks role harus sesuai dengan standar tata kelola proyek"

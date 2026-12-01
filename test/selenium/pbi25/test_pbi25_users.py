"""
Automated Selenium Test Suite — PBI-25 (UC-25: Akun dan Status Pengguna)
Author: Tim PPL / Orang 6
Framework: pytest + Selenium WebDriver (Chrome / Edge Headless)

Test Cases:
  TS.PBI25.001  TC.PBI25.001.001  Mencari dan melihat akun pengguna (Positive)
  TS.PBI25.002  TC.PBI25.002.001  Membuat akun manual jika diizinkan (Positive)
  TS.PBI25.003  TC.PBI25.003.001  Mencegah duplikasi akun (Negative)
  TS.PBI25.004  TC.PBI25.004.001  Mengubah role dan status akun (Positive)
  TS.PBI25.005  TC.PBI25.005.001  Menonaktifkan dan mengaktifkan kembali akun (Positive)
  TS.PBI25.006  TC.PBI25.006.001  Mencegah penghapusan akun yang memiliki relasi (Negative)
  TS.PBI25.007  TC.PBI25.007.001  Administrasi Pengguna: EP pencarian (Negative / EP)
  TS.PBI25.008  TC.PBI25.008.001  Administrasi Pengguna: Decision Table (Negative / Decision Table)
"""

import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC


# ==============================================================================
# Helper Utilities
# ==============================================================================

def js_click(driver, element):
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    driver.execute_script("arguments[0].click();", element)


def set_react_input(driver, element, value):
    driver.execute_script("""
        var input = arguments[0];
        var lastValue = input.value;
        input.value = arguments[1];
        var tracker = input._valueTracker;
        if (tracker) { tracker.setValue(lastValue); }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def safe_get(driver, url, retries=3):
    for attempt in range(retries):
        try:
            driver.get(url)
            return
        except Exception:
            if attempt == retries - 1:
                raise
            time.sleep(1)


def reset_db(driver, base_url):
    safe_get(driver, f"{base_url}/")
    driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        fetch('/api/state/reset', { method: 'POST' })
            .then(r => r.json().catch(() => ({})))
            .then(d => cb(d))
            .catch(e => cb({ error: String(e) }));
    """)


def login_admin(driver, base_url):
    wait = WebDriverWait(driver, 25)
    safe_get(driver, f"{base_url}/admin/login")
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    safe_get(driver, f"{base_url}/admin/login")

    email_el = wait.until(EC.visibility_of_element_located((By.ID, "adminEmail")))
    pass_el = wait.until(EC.visibility_of_element_located((By.ID, "adminPassword")))
    set_react_input(driver, email_el, "admin@cocare.id")
    set_react_input(driver, pass_el, "password123")

    submit_btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']")))
    js_click(driver, submit_btn)
    wait.until(lambda d: "/admin/login" not in d.current_url and "/admin" in d.current_url)


def open_user_admin_tab(driver, base_url):
    login_admin(driver, base_url)
    wait = WebDriverWait(driver, 25)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'admin-tab-btn') and contains(., 'Akun & Status Pengguna')]")
        )
    )
    js_click(driver, tab_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "pbi25UserAdminPanel")))
    wait.until(EC.presence_of_element_located((By.ID, "adminUsersTable")))


def login_user_ui(driver, base_url, email, password, role="Perusahaan"):
    wait = WebDriverWait(driver, 12)
    driver.get(f"{base_url}/login")
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    driver.get(f"{base_url}/login")

    role_btn_id = "btnRoleMitra" if role == "Mitra" else "btnRolePerusahaan"
    try:
        role_btn = wait.until(EC.presence_of_element_located((By.ID, role_btn_id)))
        js_click(driver, role_btn)
    except Exception:
        pass

    email_el = wait.until(EC.visibility_of_element_located((By.ID, "loginEmailInput")))
    pass_el = wait.until(EC.visibility_of_element_located((By.ID, "loginPasswordInput")))
    set_react_input(driver, email_el, email)
    set_react_input(driver, pass_el, password)

    submit_btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']")))
    js_click(driver, submit_btn)


# ==============================================================================
# TS.PBI25.001 | TC.PBI25.001.001 — Mencari dan melihat akun pengguna (Positive)
# ==============================================================================
def test_tc_pbi25_001_001_cari_dan_lihat_akun(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)

    # Cari akun bambang@pertiwi.co.id
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "adminUserSearchInput")))
    set_react_input(driver, search_input, "bambang@pertiwi.co.id")

    wait.until(lambda d: "bambang@pertiwi.co.id" in d.find_element(By.ID, "adminUsersTable").text)
    table_text = driver.find_element(By.ID, "adminUsersTable").text
    assert "Bambang Sudiro" in table_text
    assert "Perusahaan" in table_text
    assert "Aktif" in table_text

    # Buka detail akun (id=1)
    detail_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnUserDetail_1")))
    js_click(driver, detail_btn)

    modal_text = wait.until(
        EC.visibility_of_element_located((By.XPATH, "//div[contains(@class, 'modal-dialog') and contains(., 'Detail Akun Pengguna')]"))
    ).text
    assert "bambang@pertiwi.co.id" in modal_text
    assert "Jejak Relasi Data" in modal_text


# ==============================================================================
# TS.PBI25.002 | TC.PBI25.002.001 — Membuat akun manual jika diizinkan (Positive)
# ==============================================================================
def test_tc_pbi25_002_001_buat_akun_manual(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    btn_open = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreateUserModal")))
    js_click(driver, btn_open)
    wait.until(EC.visibility_of_element_located((By.ID, "createUserModal")))

    set_react_input(driver, driver.find_element(By.ID, "createUserName"), "Nadia Manual Admin")
    set_react_input(driver, driver.find_element(By.ID, "createUserEmail"), "nadia.manual@mitra.org")
    set_react_input(driver, driver.find_element(By.ID, "createUserPassword"), "password123")
    set_react_input(driver, driver.find_element(By.ID, "createUserOrg"), "Yayasan Nadia Sejahtera")
    Select(driver.find_element(By.ID, "createUserRole")).select_by_visible_text("Mitra")
    Select(driver.find_element(By.ID, "createUserStatus")).select_by_visible_text("Aktif")

    js_click(driver, driver.find_element(By.ID, "btnSubmitCreateUser"))
    wait.until(EC.invisibility_of_element_located((By.ID, "createUserModal")))

    wait.until(lambda d: "nadia.manual@mitra.org" in d.find_element(By.ID, "adminUsersTable").text)
    assert "Yayasan Nadia Sejahtera" in driver.find_element(By.ID, "adminUsersTable").text


# ==============================================================================
# TS.PBI25.003 | TC.PBI25.003.001 — Mencegah duplikasi akun (Negative)
# ==============================================================================
def test_tc_pbi25_003_001_cegah_duplikasi_akun(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    js_click(driver, wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreateUserModal"))))
    wait.until(EC.visibility_of_element_located((By.ID, "createUserModal")))

    # Gunakan email yang sudah terdaftar (bambang@pertiwi.co.id)
    set_react_input(driver, driver.find_element(By.ID, "createUserName"), "Duplikat Bambang")
    set_react_input(driver, driver.find_element(By.ID, "createUserEmail"), "bambang@pertiwi.co.id")
    set_react_input(driver, driver.find_element(By.ID, "createUserPassword"), "password123")
    set_react_input(driver, driver.find_element(By.ID, "createUserOrg"), "PT Duplikat")

    js_click(driver, driver.find_element(By.ID, "btnSubmitCreateUser"))

    alert_el = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "#createUserModal [role='alert']"))
    )
    assert "sudah terdaftar" in alert_el.text.lower() or "duplikasi" in alert_el.text.lower()
    assert driver.find_element(By.ID, "createUserModal").is_displayed()


# ==============================================================================
# TS.PBI25.004 | TC.PBI25.004.001 — Mengubah role dan status akun (Positive)
# ==============================================================================
def test_tc_pbi25_004_001_ubah_role_dan_status(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Ubah akun pending@mitra.org (id=10) menjadi Aktif & role Perusahaan
    edit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnEditUser_10")))
    js_click(driver, edit_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "editUserModal")))

    Select(driver.find_element(By.ID, "editUserRoleSelect")).select_by_visible_text("Perusahaan")
    Select(driver.find_element(By.ID, "editUserStatusSelect")).select_by_visible_text("Aktif")
    set_react_input(driver, driver.find_element(By.ID, "editUserReasonInput"), "Aktivasi & penyesuaian role")

    js_click(driver, driver.find_element(By.ID, "btnSubmitEditUser"))
    wait.until(EC.invisibility_of_element_located((By.ID, "editUserModal")))

    wait.until(lambda d: "Aktif" in d.find_element(By.ID, "userRow_10").text and "Perusahaan" in d.find_element(By.ID, "userRow_10").text)


# ==============================================================================
# TS.PBI25.005 | TC.PBI25.005.001 — Nonaktifkan & aktifkan kembali akun (Positive)
# ==============================================================================
def test_tc_pbi25_005_001_nonaktifkan_dan_aktifkan_akun(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # 1. Nonaktifkan akun tirta@mandiri.org (id=7)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.ID, "btnEditUser_7"))))
    wait.until(EC.visibility_of_element_located((By.ID, "editUserModal")))
    Select(driver.find_element(By.ID, "editUserStatusSelect")).select_by_visible_text("Nonaktif")
    set_react_input(driver, driver.find_element(By.ID, "editUserReasonInput"), "Penonaktifan sementara untuk verifikasi")
    js_click(driver, driver.find_element(By.ID, "btnSubmitEditUser"))
    wait.until(EC.invisibility_of_element_located((By.ID, "editUserModal")))
    wait.until(lambda d: "Nonaktif" in d.find_element(By.ID, "userRow_7").text)

    # 2. Coba login sebagai tirta@mandiri.org -> harus ditolak
    login_user_ui(driver, base_url, "tirta@mandiri.org", "password123", role="Mitra")
    err_el = wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//*[@id='view-login']//*[contains(text(), 'Nonaktif') or contains(text(), 'Hanya akun aktif')]")
        )
    )
    assert "Nonaktif" in err_el.text or "Hanya akun aktif" in err_el.text
    assert "/login" in driver.current_url

    # 3. Admin mengaktifkan kembali akun id=7
    open_user_admin_tab(driver, base_url)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.ID, "btnEditUser_7"))))
    wait.until(EC.visibility_of_element_located((By.ID, "editUserModal")))
    Select(driver.find_element(By.ID, "editUserStatusSelect")).select_by_visible_text("Aktif")
    js_click(driver, driver.find_element(By.ID, "btnSubmitEditUser"))
    wait.until(EC.invisibility_of_element_located((By.ID, "editUserModal")))
    wait.until(lambda d: "Aktif" in d.find_element(By.ID, "userRow_7").text)

    # 4. Login kembali sebagai tirta@mandiri.org -> harus berhasil dialihkan dari /login
    login_user_ui(driver, base_url, "tirta@mandiri.org", "password123", role="Mitra")
    wait.until(lambda d: "/login" not in d.current_url)


# ==============================================================================
# TS.PBI25.006 | TC.PBI25.006.001 — Cegah hapus permanen akun berelasi (Negative)
# ==============================================================================
def test_tc_pbi25_006_001_cegah_hapus_akun_berelasi(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Bambang (id=1) memiliki relasi proyek/transaksi/audit
    js_click(driver, wait.until(EC.element_to_be_clickable((By.ID, "btnDeleteUser_1"))))
    modal = wait.until(EC.visibility_of_element_located((By.ID, "deleteUserModal")))
    assert "tidak dapat dihapus permanen" in modal.text.lower()

    # Pastikan opsi permanent tidak tersedia di dropdown kebijakan
    options_values = [opt.get_attribute("value") for opt in Select(driver.find_element(By.ID, "deleteActionSelect")).options]
    assert "permanent" not in options_values
    assert "deactivate" in options_values
    assert "anonymize" in options_values

    # Verifikasi API juga menolak ?action=permanent dengan HTTP 409
    status_code = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        const token = window.localStorage.getItem('cocare_token');
        fetch('/api/admin/users/1?action=permanent', {
            method: 'DELETE',
            headers: { 'Authorization': 'Bearer ' + token }
        }).then(r => cb(r.status)).catch(() => cb(0));
    """)
    assert status_code == 409


# ==============================================================================
# TS.PBI25.007 | TC.PBI25.007.001 — Equivalence Partitioning Pencarian (Negative)
# ==============================================================================
def test_tc_pbi25_007_001_ep_pencarian_akun(driver, base_url):
    reset_db(driver, base_url)
    open_user_admin_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "adminUserSearchInput")))

    # Kelas 1: Email terdaftar
    set_react_input(driver, search_input, "siti@hutanlestari.org")
    wait.until(lambda d: "siti@hutanlestari.org" in d.find_element(By.ID, "adminUsersTable").text)

    # Kelas 2: Email tidak terdaftar -> empty state tampil
    set_react_input(driver, search_input, "tidak.ada.akun.xyz@nowhere.invalid")
    empty_el = wait.until(EC.visibility_of_element_located((By.ID, "adminUsersEmpty")))
    assert "Tidak ada akun pengguna" in empty_el.text

    # Kelas 3: Kata kunci kosong -> menampilkan kembali daftar penuh
    set_react_input(driver, search_input, "")
    table = wait.until(EC.visibility_of_element_located((By.ID, "adminUsersTable")))
    assert "bambang@pertiwi.co.id" in table.text
    assert "siti@hutanlestari.org" in table.text


# ==============================================================================
# TS.PBI25.008 | TC.PBI25.008.001 — Decision Table Role, Status & Aksi (Negative)
# ==============================================================================
def test_tc_pbi25_008_001_decision_table_otorisasi(driver, base_url):
    reset_db(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # 1. Role non-Admin (Perusahaan) ditolak mengakses /admin dan API /api/admin/users (403)
    login_user_ui(driver, base_url, "bambang@pertiwi.co.id", "password123", role="Perusahaan")
    wait.until(lambda d: "/dashboard" in d.current_url or "/login" not in d.current_url)

    api_status_non_admin = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        const token = window.localStorage.getItem('cocare_token');
        fetch('/api/admin/users', {
            headers: { 'Authorization': 'Bearer ' + token }
        }).then(r => cb(r.status)).catch(() => cb(0));
    """)
    assert api_status_non_admin == 403

    driver.get(f"{base_url}/admin")
    wait.until(lambda d: "/admin" not in d.current_url or "Akses ditolak" in d.find_element(By.TAG_NAME, "body").text)

    # 2. Admin aktif: tombol hapus diri sendiri (id=11) harus disabled
    open_user_admin_tab(driver, base_url)
    self_delete_btn = wait.until(EC.presence_of_element_located((By.ID, "btnDeleteUser_11")))
    assert not self_delete_btn.is_enabled(), "Admin tidak boleh bisa menghapus/menonaktifkan dirinya sendiri"

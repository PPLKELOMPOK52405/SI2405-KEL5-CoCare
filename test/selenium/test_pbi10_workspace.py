"""
Test Suite E2E Automation - PBI-10 (UC-10 — Ruang Proyek Kolaborasi / Workspace)
Co-Care CSR Collaboration Platform (Next.js)

Framework : pytest + selenium webdriver
Target    : http://localhost:3000
Author    : QA Automation Engineer (Haikal Apriandi)
"""

import os
import sys
import time
import pytest

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException, ElementClickInterceptedException
from screen_video import start_screen_recording, stop_screen_recording


# ─────────────────────────────────────────────────────────────────────────────
# CONFIGURATION & CONSTANTS
# ─────────────────────────────────────────────────────────────────────────────

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3000")
HEADLESS_MODE = os.environ.get("HEADLESS", "true").lower() in ("true", "1", "yes")
SCREENSHOT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "screenshots")

os.makedirs(SCREENSHOT_DIR, exist_ok=True)

USER_PERUSAHAAN = {
    "email": "bambang@pertiwi.co.id",
    "password": "password123",
    "role": "Perusahaan",
    "name": "Bambang Sudiro",
    "org": "PT Pertiwi Nusantara",
}

USER_MITRA = {
    "email": "siti@hutanlestari.org",
    "password": "password123",
    "role": "Mitra",
    "name": "Siti Rahmawati, S.Hut",
    "org": "Yayasan Hutan Lestari",
}

USER_PIHAK_KETIGA = {
    "email": "tirta@mandiri.org",
    "password": "password123",
    "role": "Mitra",
    "name": "Dr. Tirta Wijaya",
    "org": "Yayasan Tirta Mandiri Nusantara",
}


# ─────────────────────────────────────────────────────────────────────────────
# PYTEST FIXTURES & HOOKS
# ─────────────────────────────────────────────────────────────────────────────

@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture
def driver(request):
    """
    Fixture Selenium WebDriver dengan dukungan Chrome dan Microsoft Edge.
    Mendukung opsi --headed dan --browser dari CLI, isolasi window size, serta mengambil screenshot
    otomatis (bukti_<nama_fungsi_test>.png) pada saat teardown sebagai bukti pengujian.
    """
    is_headed = False
    browser_pref = "chrome"
    try:
        is_headed = request.config.getoption("--headed")
    except Exception:
        pass
    try:
        browser_pref = (request.config.getoption("--browser") or "chrome").lower()
    except Exception:
        pass

    if browser_pref == "edge":
        edge_options = EdgeOptions()
        if HEADLESS_MODE and not is_headed:
            edge_options.add_argument("--headless=new")
        edge_options.add_argument("--disable-gpu")
        edge_options.add_argument("--no-sandbox")
        edge_options.add_argument("--disable-dev-shm-usage")
        edge_options.add_argument("--window-size=1920,1080")
        edge_options.add_argument("--log-level=3")
        _driver = webdriver.Edge(options=edge_options)
    else:
        chrome_options = Options()
        if HEADLESS_MODE and not is_headed:
            chrome_options.add_argument("--headless=new")
        chrome_options.add_argument("--disable-gpu")
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
        chrome_options.add_argument("--window-size=1920,1080")
        chrome_options.add_argument("--log-level=3")
        chrome_options.add_argument("--remote-allow-origins=*")
        try:
            _driver = webdriver.Chrome(options=chrome_options)
        except Exception:
            edge_options = EdgeOptions()
            if HEADLESS_MODE and not is_headed:
                edge_options.add_argument("--headless=new")
            edge_options.add_argument("--disable-gpu")
            edge_options.add_argument("--no-sandbox")
            edge_options.add_argument("--disable-dev-shm-usage")
            edge_options.add_argument("--window-size=1920,1080")
            _driver = webdriver.Edge(options=edge_options)
    _driver.implicitly_wait(3)

    # Bersihkan state database ke kondisi awal (seed)
    try:
        _driver.get(f"{BASE_URL}/")
        reset_database_state(_driver)
    except Exception:
        pass

    test_name = request.node.name.replace("/", "_").replace("[", "_").replace("]", "_")
    video_process = None
    video_path = None
    if request.config.getoption("--headed"):
        video_process, video_path = start_screen_recording(test_name, _driver)

    yield _driver

    # ── TEARDOWN: Automatic Screenshot Capture ──
    try:
        screenshot_filename = f"bukti_{test_name}.png"
        screenshot_path = os.path.join(SCREENSHOT_DIR, screenshot_filename)
        _driver.save_screenshot(screenshot_path)
        print(f"\n[EVIDENSI] Screenshot tersimpan: {screenshot_path}")
    except Exception as e:
        print(f"\n[WARN] Gagal mengambil screenshot {test_name}: {e}")
    finally:
        stop_screen_recording(video_process, video_path)
        _driver.quit()


# ─────────────────────────────────────────────────────────────────────────────
# ROBUST HELPER FUNCTIONS
# ─────────────────────────────────────────────────────────────────────────────

def wait_for_ready(driver, timeout=10):
    """Menunggu hingga dokumen selesai dimuat dan React selesai terhidrasi."""
    try:
        WebDriverWait(driver, timeout).until(
            lambda d: d.execute_script("return document.readyState === 'complete';")
        )
        WebDriverWait(driver, 5).until(
            lambda d: d.execute_script(
                "return document.body.getAttribute('data-hydrated') === 'true' || Boolean(window.__NEXT_DATA__);"
            )
        )
        time.sleep(0.5)
    except Exception:
        time.sleep(0.5)


def reset_database_state(driver):
    """Mengembalikan database Co-Care ke kondisi pristine seed state secara sinkron."""
    try:
        driver.execute_async_script("""
            const callback = arguments[arguments.length - 1];
            fetch('/api/state/reset', { method: 'POST' })
                .then(r => r.json().catch(() => ({})))
                .then(data => callback(data))
                .catch(err => callback({ error: String(err) }));
        """)
        time.sleep(0.5)
    except Exception as e:
        print(f"[WARN] Reset database state error: {e}")


def click_element(driver, element, wait_time=0.2):
    """
    Mengeksekusi klik secara stabil:
    1. Melakukan scroll ke tengah viewport agar terlihat.
    2. Menjalankan JavaScript click langsung pada elemen DOM agar React synthetic event
       listener terpanggil 100% tanpa terhalang koordinat child/icon.
    """
    driver.execute_script("arguments[0].scrollIntoView({block: 'center', inline: 'center'});", element)
    if wait_time > 0:
        time.sleep(wait_time)
    try:
        driver.execute_script("arguments[0].click();", element)
    except Exception:
        element.click()


def set_input_value(driver, element, value):
    """
    Mengisi input atau textarea dan mendispatch event input & change untuk React
    menggunakan native prototype property descriptor.
    """
    driver.execute_script("""
        var el = arguments[0];
        var val = arguments[1];
        var isTextArea = el.tagName.toLowerCase() === 'textarea';
        var proto = isTextArea ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        var nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (nativeSetter) {
            nativeSetter.call(el, val);
        } else {
            el.value = val;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def set_react_input_value(driver, element_id, value):
    """
    Mengisi input controlled React secara deterministik memakai native value setter
    + event input/change, agar aman ketika React me-remount form login.
    """
    return driver.execute_script(
        """
        const el = document.getElementById(arguments[0]);
        if (!el) return null;
        el.focus();
        const setter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype, 'value'
        ).set;
        setter.call(el, arguments[1]);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return el.value;
        """,
        element_id,
        value,
    )


def login_as(driver, email, password, role="Perusahaan"):
    """
    Fungsi pembantu autentikasi otomatis yang mengarah ke /login.
    Membersihkan sesi lama, mengisi form autentikasi, dan memverifikasi login berhasil.
    """
    wait = WebDriverWait(driver, 15)
    last_error = None

    for attempt in range(3):
        try:
            driver.get(f"{BASE_URL}/login")
            driver.execute_script("window.localStorage.clear();")
            driver.get(f"{BASE_URL}/login")
            wait_for_ready(driver)

            try:
                role_btn_id = "btnRoleMitra" if role == "Mitra" else "btnRolePerusahaan"
                role_btn = wait.until(EC.presence_of_element_located((By.ID, role_btn_id)))
                driver.execute_script("arguments[0].click();", role_btn)
            except Exception:
                pass
            wait.until(EC.visibility_of_element_located((By.ID, "loginEmailInput")))
            time.sleep(0.5)

            set_react_input_value(driver, "loginEmailInput", email)
            set_react_input_value(driver, "loginPasswordInput", password)

            actual = driver.execute_script(
                "return [document.getElementById('loginEmailInput').value,"
                " document.getElementById('loginPasswordInput').value];"
            )
            if actual != [email, password]:
                raise RuntimeError(
                    f"Form login tidak menerima nilai input (diharapkan {[email, password]}, aktual {actual})."
                )

            submit_btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']")))
            click_element(driver, submit_btn, wait_time=0.3)

            wait.until(lambda d: "/login" not in d.current_url)
            wait_for_ready(driver)
            time.sleep(0.5)
            return
        except Exception as err:
            last_error = err
            if attempt < 2:
                time.sleep(2)

    raise last_error


def wait_for_toast(driver, timeout=8):
    """Menunggu kemunculan notifikasi toast dan mengembalikan teks pesannya."""
    wait = WebDriverWait(driver, timeout)
    toast_elem = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "#toastContainer .toast, .toast"))
    )
    return toast_elem.text.strip()


# ─────────────────────────────────────────────────────────────────────────────
# TEST CASES IMPLEMENTATION: PBI-10 (UC-10 — Workspace Kolaborasi)
# ─────────────────────────────────────────────────────────────────────────────

def test_tc_pbi10_001_001_buat_workspace_dari_mutual_match(driver, base_url):
    """
    TS.PBI10.001 | TC.PBI10.001.001 (Positive - Buat Workspace dari Mutual Match):
    Prasyarat: Terdapat mutual match aktif hasil ACCEPTED dari PBI-09.
    Langkah:
      1. Pastikan mutual match aktif tersedia (Interest 102: Program Akses Air Bersih disetujui / ACCEPTED).
      2. Login sebagai pihak berwenang (PT Pertiwi Nusantara), buka halaman /workspace.
      3. Buka modal "+ Buat Workspace" (#btnOpenCreateWorkspace).
      4. Pilih mutual match aktif (#selectMutualMatch), isi nama ruang proyek (#inputWorkspaceName),
         isi deskripsi proyek (#inputWorkspaceDesc), lalu konfirmasi pembuatan (#btnSubmitWorkspace).
      5. Periksa data hasil pembuatan workspace baru.
    Ekspektasi:
      Workspace berhasil dibuat dengan status aktif (ACTIVE) dan terikat pada data perusahaan, mitra,
      program, serta mutual match yang sesuai.
    """
    # Prasyarat: Setujui pengajuan minat 102 agar menjadi kesepakatan Mutual Match (ACCEPTED)
    driver.get(f"{base_url}/")
    driver.execute_async_script("""
        const callback = arguments[arguments.length - 1];
        fetch('/api/interests/102', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                status: 'ACCEPTED',
                reason: 'Disetujui untuk kolaborasi air bersih Gunungkidul.'
            })
        })
        .then(r => r.json().catch(() => ({})))
        .then(data => callback(data))
        .catch(err => callback({ error: String(err) }));
    """)
    time.sleep(0.5)

    # 1. Login sebagai perusahaan
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    wait = WebDriverWait(driver, 15)

    # 2. Buka halaman /workspace
    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    # 3. Klik tombol "+ Buat Workspace"
    create_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreateWorkspace")))
    click_element(driver, create_btn)

    # 4. Tunggu modal pembuatan terbuka
    wait.until(EC.visibility_of_element_located((By.ID, "workspaceModal")))
    time.sleep(0.5)

    # Pilih kesepakatan mutual match 102 pada dropdown jika tersedia, atau gunakan opsi aktif
    match_select_elem = wait.until(EC.presence_of_element_located((By.ID, "selectMutualMatch")))
    match_select = Select(match_select_elem)
    try:
        match_select.select_by_value("102")
    except Exception:
        # Fallback pilih opsi pertama jika matchId 102 belum ter-render
        if len(match_select.options) > 0:
            match_select.select_by_index(0)
    time.sleep(0.3)

    new_project_name = "Proyek Akses Air Bersih Karst Gunungkidul 2026"
    name_input = wait.until(EC.visibility_of_element_located((By.ID, "inputWorkspaceName")))
    name_input.send_keys(Keys.CONTROL + "a")
    name_input.send_keys(Keys.BACKSPACE)
    set_input_value(driver, name_input, new_project_name)

    desc_input = wait.until(EC.visibility_of_element_located((By.ID, "inputWorkspaceDesc")))
    desc_input.send_keys(Keys.CONTROL + "a")
    desc_input.send_keys(Keys.BACKSPACE)
    set_input_value(
        driver,
        desc_input,
        "Implementasi instalasi sumur bor bertenaga surya untuk 850 keluarga di 3 dusun Gunungkidul.",
    )
    time.sleep(0.3)

    # Submit pembuatan workspace
    submit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitWorkspace")))
    click_element(driver, submit_btn)

    # Verifikasi notifikasi keberhasilan
    toast_msg = wait_for_toast(driver)
    assert any(k in toast_msg.lower() for k in ["berhasil", "dibuat", "sukses"]), (
        f"Notifikasi sukses pembuatan workspace tidak muncul: '{toast_msg}'"
    )

    # Verifikasi modal tertutup dan workspace baru aktif terpilih
    wait.until(EC.invisibility_of_element_located((By.ID, "workspaceModal")))
    time.sleep(1)

    # Verifikasi judul proyek baru terpampang di halaman
    project_title = wait.until(EC.visibility_of_element_located((By.ID, "wsProjectTitle"))).text
    assert ("Akses Air Bersih" in project_title) or (new_project_name in project_title) or ("Gunungkidul" in project_title), (
        f"Judul proyek baru tidak sesuai: '{project_title}'"
    )

    # Verifikasi status proyek aktif
    status_text = driver.find_element(By.ID, "wsProjectStatus").text
    assert any(k in status_text.lower() for k in ["berjalan", "aktif", "active"]), (
        f"Status workspace bukan aktif: '{status_text}'"
    )


def test_tc_pbi10_002_001_cegah_workspace_tanpa_mutual_match(driver, base_url):
    """
    TS.PBI10.002 | TC.PBI10.002.001 (Negative - Cegah Workspace Tanpa Mutual Match):
    Prasyarat: Tidak ada mutual match aktif untuk kandidat terkait (status masih PENDING/REJECTED).
    Langkah:
      1. Login sebagai perusahaan dan buka /workspace.
      2. Buka modal pembuatan workspace.
      3. Verifikasi opsi mutual match hanya memuat status ACCEPTED.
      4. Uji penolakan sistem terhadap permintaan non-mutual match (status 422 dari backend).
    Ekspektasi:
      Sistem menolak pembuatan workspace dan memunculkan pesan peringatan/error.
    """
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    wait = WebDriverWait(driver, 15)

    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    # 1. Verifikasi di level UI: Dropdown mutual match tidak menampilkan kandidat PENDING
    create_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenCreateWorkspace")))
    click_element(driver, create_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "workspaceModal")))
    time.sleep(0.5)

    match_select_elem = wait.until(EC.presence_of_element_located((By.ID, "selectMutualMatch")))
    match_options = match_select_elem.find_elements(By.TAG_NAME, "option")
    option_texts = [opt.text.lower() for opt in match_options]

    # Pastikan tidak ada opsi yang menyatakan status PENDING atau Ditolak
    for txt in option_texts:
        assert "pending" not in txt and "ditolak" not in txt, (
            f"Pelanggaran: Permintaan non-mutual match muncul di opsi pembentukan workspace: '{txt}'"
        )

    # Tutup modal
    close_btn = driver.find_element(By.CSS_SELECTOR, "#workspaceModal .modal-close-btn")
    click_element(driver, close_btn)
    wait.until(EC.invisibility_of_element_located((By.ID, "workspaceModal")))
    time.sleep(0.5)

    # 2. Verifikasi di level Backend / Business Logic: Coba buat workspace dari match yang PENDING (match 102)
    api_result = driver.execute_async_script("""
        const callback = arguments[arguments.length - 1];
        fetch('/api/workspaces', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                matchId: 102,
                name: 'Proyek Ilegal Non Mutual Match',
                description: 'Percobaan membuat workspace dari pengajuan PENDING'
            })
        }).then(async (r) => {
            const data = await r.json().catch(() => ({}));
            callback({ status: r.status, ok: r.ok, error: data.error || '' });
        }).catch(err => callback({ status: 500, ok: false, error: String(err) }));
    """)

    assert api_result is not None and api_result.get("status") == 422, (
        f"Backend tidak mengembalikan 422 saat match belum ACCEPTED: {api_result}"
    )
    assert "Mutual Match (ACCEPTED)" in api_result.get("error", ""), (
        f"Pesan error penolakan tidak sesuai: {api_result.get('error')}"
    )


def test_tc_pbi10_003_001_lihat_workspace_sesuai_hak_akses(driver, base_url):
    """
    TS.PBI10.003 | TC.PBI10.003.001 (Positive - Decision Table / State Hak Akses):
    Prasyarat: Workspace aktif sudah dibuat (Workspace 1: PT Pertiwi Nusantara & Yayasan Hutan Lestari).
    Langkah:
      1. Login sebagai perusahaan yang cocok (bambang@pertiwi.co.id) -> Workspace terlihat.
      2. Login sebagai mitra yang cocok (siti@hutanlestari.org) -> Workspace yang sama terlihat.
      3. Login sebagai pihak ketiga (pending@mitra.org / akun luar) -> Akses workspace ditolak / dibatasi.
    Ekspektasi:
      Hanya pihak berwenang yang terlibat dalam kemitraan yang dapat mengakses ruang proyek.
    """
    wait = WebDriverWait(driver, 15)

    # ── Skenario 1: Perusahaan yang cocok (PT Pertiwi Nusantara) ──
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    title_elem = wait.until(EC.visibility_of_element_located((By.ID, "wsProjectTitle")))
    assert "Restorasi Ekosistem Mangrove" in title_elem.text, (
        "Perusahaan terkait gagal melihat judul proyek workspace"
    )
    page_text = driver.find_element(By.ID, "view-workspace").text
    assert "PT Pertiwi Nusantara" in page_text, "Nama perusahaan sponsor tidak tercantum pada workspace"

    # ── Skenario 2: Mitra yang cocok (Yayasan Hutan Lestari) ──
    login_as(driver, USER_MITRA["email"], USER_MITRA["password"], role="Mitra")
    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    title_mitra = wait.until(EC.visibility_of_element_located((By.ID, "wsProjectTitle")))
    assert "Restorasi Ekosistem Mangrove" in title_mitra.text, (
        "Mitra pelaksana terkait gagal melihat judul proyek workspace yang sama"
    )
    page_text_mitra = driver.find_element(By.ID, "view-workspace").text
    assert "Yayasan Hutan Lestari" in page_text_mitra, "Nama mitra pelaksana tidak tercantum pada workspace"

    # ── Skenario 3: Pihak ketiga yang tidak terlibat dalam match (tirta@mandiri.org) ──
    login_as(driver, USER_PIHAK_KETIGA["email"], USER_PIHAK_KETIGA["password"], role="Mitra")
    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    # Pastikan ruang proyek kolaborasi tidak terbuka bagi pihak ketiga
    restricted_panel = wait.until(
        EC.presence_of_element_located((By.ID, "workspaceAccessRestricted"))
    )
    assert "Akses Ruang Proyek Dibatasi" in restricted_panel.text, (
        f"Panel proteksi akses tidak muncul untuk pihak ketiga: '{restricted_panel.text}'"
    )


def test_tc_pbi10_004_001_perbarui_metadata_proyek(driver, base_url):
    """
    TS.PBI10.004 | TC.PBI10.004.001 (Positive - Perbarui Metadata Proyek):
    Prasyarat: Workspace aktif dan pengguna memiliki hak pengelolaan.
    Langkah:
      1. Login sebagai pihak pengelola (bambang@pertiwi.co.id), buka /workspace.
      2. Klik tombol "Edit Metadata" (#btnOpenEditWorkspace).
      3. Ubah nama proyek (#inputWorkspaceName) dan deskripsi (#inputWorkspaceDesc), lalu simpan.
      4. Periksa apakah perubahan langsung ter-update di tampilan workspace.
    Ekspektasi:
      Perubahan metadata tersimpan dan langsung ter-update di halaman detail/daftar workspace.
    """
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    wait = WebDriverWait(driver, 15)

    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    # 1. Buka modal Edit Metadata
    edit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnOpenEditWorkspace")))
    click_element(driver, edit_btn)

    # 2. Tunggu modal edit terbuka
    wait.until(EC.visibility_of_element_located((By.ID, "workspaceModal")))
    time.sleep(0.5)

    updated_name = "Restorasi Ekosistem Mangrove & Pesisir Demak (Revisi Target 2026)"
    updated_desc = "Penambahan target tanam menjadi 20.000 bibit mangrove dan sentra tambak silvofishery ramah lingkungan."

    name_input = wait.until(EC.visibility_of_element_located((By.ID, "inputWorkspaceName")))
    name_input.send_keys(Keys.CONTROL + "a")
    name_input.send_keys(Keys.BACKSPACE)
    set_input_value(driver, name_input, updated_name)

    desc_input = wait.until(EC.visibility_of_element_located((By.ID, "inputWorkspaceDesc")))
    desc_input.send_keys(Keys.CONTROL + "a")
    desc_input.send_keys(Keys.BACKSPACE)
    set_input_value(driver, desc_input, updated_desc)
    time.sleep(0.3)

    # 3. Simpan perubahan
    submit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitWorkspace")))
    click_element(driver, submit_btn)

    # 4. Verifikasi notifikasi sukses
    toast_msg = wait_for_toast(driver)
    assert any(k in toast_msg.lower() for k in ["berhasil", "diperbarui", "update", "simpan"]), (
        f"Notifikasi pembaruan metadata tidak muncul: '{toast_msg}'"
    )

    # 5. Verifikasi modal tertutup dan judul proyek ter-update secara real-time
    wait.until(EC.invisibility_of_element_located((By.ID, "workspaceModal")))
    time.sleep(1)

    wait.until(lambda d: updated_name in d.find_element(By.ID, "wsProjectTitle").text)
    current_title = driver.find_element(By.ID, "wsProjectTitle").text
    assert updated_name in current_title, (
        f"Judul proyek di antarmuka belum ter-update: '{current_title}'"
    )


def test_tc_pbi10_005_001_arsipkan_dan_lindungi_hapus_permanen(driver, base_url):
    """
    TS.PBI10.005 | TC.PBI10.005.001 (Negative & BVA Kandidat - Arsipkan & Lindungi Hapus Permanen):
    Prasyarat: Workspace memiliki data turunan terkait (dokumen, anggaran, atau laporan).
    Langkah:
      1. Login sebagai pengelola workspace dan buka /workspace.
      2. Bagian A: Klik tombol "Arsipkan" (#btnArchiveWorkspace).
         Pastikan status berubah menjadi ARCHIVED (Diarsipkan).
      3. Bagian B: Coba lakukan aksi Hapus Permanen (#btnDeleteWorkspace).
         Pastikan sistem menolak penghapusan permanen karena memiliki data terkait dan
         menampilkan pesan peringatan yang merekomendasikan arsip.
    Ekspektasi:
      Workspace berhasil diarsipkan, dan proteksi integritas data menolak hard-delete jika memiliki relasi.
    """
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    wait = WebDriverWait(driver, 15)

    driver.get(f"{base_url}/workspace")
    wait_for_ready(driver)
    time.sleep(1)

    # ── BAGIAN A: Pengarsipan Workspace ──
    archive_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnArchiveWorkspace")))
    click_element(driver, archive_btn)

    # Verifikasi notifikasi pengarsipan
    toast_archive = wait_for_toast(driver)
    assert any(k in toast_archive.lower() for k in ["diarsipkan", "arsip", "berhasil"]), (
        f"Notifikasi pengarsipan tidak sesuai: '{toast_archive}'"
    )

    # Verifikasi status pada badge berubah menjadi 'Diarsipkan'
    wait.until(
        lambda d: any(
            k in d.find_element(By.ID, "wsProjectStatus").text.lower()
            for k in ["diarsipkan", "archived"]
        )
    )
    status_text = driver.find_element(By.ID, "wsProjectStatus").text
    assert any(k in status_text.lower() for k in ["diarsipkan", "archived"]), (
        f"Status workspace belum berubah menjadi Diarsipkan: '{status_text}'"
    )

    # Tunggu hingga notifikasi toast pengarsipan hilang sepenuhnya sebelum memicu aksi berikutnya
    try:
        wait.until(EC.invisibility_of_element_located((By.CSS_SELECTOR, "#toastContainer .toast, .toast")))
    except Exception:
        time.sleep(3.6)

    # ── BAGIAN B: Proteksi Penghapusan Permanen (Hard Delete) ──
    delete_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnDeleteWorkspace")))
    click_element(driver, delete_btn)

    # Verifikasi notifikasi penolakan hapus permanen karena ada data terkait
    toast_delete = wait_for_toast(driver)
    assert any(
        k in toast_delete.lower()
        for k in ["tidak dapat dihapus", "memiliki data terkait", "arsipkan", "gagal"]
    ), f"Pesan penolakan hapus permanen tidak muncul: '{toast_delete}'"

    # Pastikan workspace masih eksis dan tidak hilang dari tampilan
    assert driver.find_element(By.ID, "wsProjectTitle").is_displayed(), (
        "Ruang proyek seharusnya tidak terhapus permanen saat masih memiliki data terkait!"
    )


if __name__ == "__main__":
    pytest.main(["-v", __file__])

"""
Test Suite E2E Automation - PBI-09, PBI-07, & PBI-08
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
    Mendukung opsi --headed dan --browser dari baris perintah, stabilitas rendering, serta mengambil
    screenshot otomatis (bukti_<nama_test>.png) pada tahap teardown.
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

    # Bersihkan state database sebelum tiap test berjalan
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
            lambda d: d.execute_script("return document.body.getAttribute('data-hydrated') === 'true' || Boolean(window.__NEXT_DATA__);")
        )
        time.sleep(0.5)
    except Exception:
        time.sleep(0.5)


def set_input_value(driver, element, value):
    """
    Mengisi input atau textarea dengan memicu React synthetic events.
    Menggunakan nativeInputValueSetter agar React state ter-update.
    """
    driver.execute_script("""
        var el = arguments[0];
        var val = arguments[1];
        var isTextArea = el.tagName.toLowerCase() === 'textarea';
        var proto = isTextArea ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        var nativeInputValueSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (nativeInputValueSetter) {
            nativeInputValueSetter.call(el, val);
        } else {
            el.value = val;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def open_incoming_tab(driver, base_url):
    """Membuka tab Permintaan Masuk di /mitra dan memastikan tabel termuat."""
    driver.get(f"{base_url}/mitra")
    wait_for_ready(driver)
    wait = WebDriverWait(driver, 15)

    # Tunggu tab incoming muncul dan klik untuk memastikan tab aktif
    tab_incoming = wait.until(EC.element_to_be_clickable((By.ID, "tabIncomingInterests")))
    click_element(driver, tab_incoming)
    time.sleep(0.5)

    # Tunggu hingga tabel permintaan masuk muncul (interests di-fetch via useEffect)
    return wait.until(EC.visibility_of_element_located((By.ID, "tablePermintaanMasuk")))


def reset_database_state(driver):
    """
    Mengembalikan database Co-Care ke pristine seed state secara sinkron melalui
    network context browser via execute_async_script.
    """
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
        print(f"[WARN] Reset state via driver: {e}")


def click_element(driver, element, wait_time=0.2):
    """
    Mengeksekusi klik secara stabil:
    1. Melakukan scroll ke tengah viewport agar tidak tertutup sticky header/footer/drawer.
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


def set_react_input_value(driver, element_id, value):
    """
    Mengisi input controlled React secara deterministik memakai native value setter
    + event input/change. Menghindari race saat React me-remount form di tengah
    pengetikan Selenium (nilai send_keys hilang sehingga password kosong).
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
    Membersihkan sesi lama (localStorage), mengisi form, dan memverifikasi login berhasil.
    Menggunakan native setter agar tetap stabil saat form login di-remount React.
    """
    wait = WebDriverWait(driver, 15)
    last_error = None

    for attempt in range(3):
        try:
            # 1. Buka /login dan bersihkan session lama (retry untuk koneksi transien)
            driver.get(f"{BASE_URL}/login")
            driver.execute_script("window.localStorage.clear();")
            driver.get(f"{BASE_URL}/login")
            wait_for_ready(driver)

            # 2. Pilih tab role jika tersedia, lalu tunggu preset role diterapkan
            try:
                role_btn_id = "btnRoleMitra" if role == "Mitra" else "btnRolePerusahaan"
                role_btn = wait.until(EC.presence_of_element_located((By.ID, role_btn_id)))
                driver.execute_script("arguments[0].click();", role_btn)
            except Exception:
                pass
            wait.until(EC.visibility_of_element_located((By.ID, "loginEmailInput")))
            time.sleep(0.5)

            # 3. Isi email & password via native setter (React-friendly)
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

            # 4. Klik tombol Masuk
            submit_btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']")))
            click_element(driver, submit_btn, wait_time=0.3)

            # 5. Tunggu redirect sukses dari /login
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
# TEST CASES IMPLEMENTATION
# ─────────────────────────────────────────────────────────────────────────────

def test_tc_pbi09_001_001_kirim_ketertarikan(driver, base_url):
    """
    TC.PBI09.001.001 (Positive - Kirim Ketertarikan):
    1. Login sebagai perusahaan (PT Pertiwi Nusantara).
    2. Buka halaman eksplorasi kandidat eligible (/explore).
    3. Pilih program yang belum diajukan (Program ID 5: Desa Mandiri Energi Mikrohidro) via #btn-interest-5.
    4. Isi catatan pesan ketertarikan di #interestNote dan konfirmasi pengiriman (#btnSubmitInterest).
    5. Pastikan permintaan tercatat dan notifikasi sukses muncul.
    """
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    wait = WebDriverWait(driver, 15)

    # Navigasi ke halaman Eksplorasi
    driver.get(f"{base_url}/explore")
    wait_for_ready(driver)
    time.sleep(1)  # Tunggu programs ter-render sepenuhnya

    # Tunggu grid program tampil
    wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, ".programs-grid")))

    # Tunggu sampai kartu program muncul
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, ".program-card")))
    time.sleep(0.5)

    # Buka modal ketertarikan program 5
    direct_btn = wait.until(EC.presence_of_element_located((By.ID, "btn-interest-5")))
    click_element(driver, direct_btn)

    # Tunggu modal form Interest terbuka
    wait.until(EC.visibility_of_element_located((By.ID, "interestModal")))
    time.sleep(0.5)
    note_textarea = wait.until(EC.visibility_of_element_located((By.ID, "interestNote")))
    test_note = "PT Pertiwi Nusantara berkomitmen mendanai proyek mikrohidro sebesar Rp 300.000.000 termin 1."
    set_input_value(driver, note_textarea, test_note)
    time.sleep(0.3)

    # Submit pengajuan ketertarikan
    submit_btn = wait.until(
        EC.element_to_be_clickable((By.ID, "btnSubmitInterest"))
    )
    click_element(driver, submit_btn)

    # Verifikasi notifikasi sukses muncul
    toast_msg = wait_for_toast(driver)
    assert any(keyword in toast_msg.lower() for keyword in ["berhasil", "ketertarikan", "sinyal"]), (
        f"Pesan notifikasi sukses tidak sesuai: '{toast_msg}'"
    )


def test_tc_pbi09_002_001_lihat_status_dan_permintaan_masuk(driver, base_url):
    """
    TC.PBI09.002.001 (Positive - Lihat Status & Permintaan Masuk):
    1. Perusahaan membuka dashboard (/dashboard) dan memverifikasi pengajuan berstatus PENDING di panel Riwayat.
    2. Mitra login dan membuka /mitra pada tab 'Permintaan Masuk' dan memverifikasi data permintaan tersebut muncul.
    """
    wait = WebDriverWait(driver, 15)

    # ── Langkah 1: Verifikasi di sisi Perusahaan (/dashboard) ──
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    driver.get(f"{base_url}/dashboard")
    wait_for_ready(driver)
    time.sleep(1)  # Tunggu useEffect fetchInterests selesai

    # Temukan tabel Riwayat Ketertarikan Terkirim (#tableRiwayatKetertarikan)
    riwayat_table = wait.until(
        EC.presence_of_element_located((By.ID, "tableRiwayatKetertarikan"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", riwayat_table)
    time.sleep(0.5)

    table_text = riwayat_table.text
    assert ("Menunggu Respon" in table_text) or ("PENDING" in table_text), (
        f"Status PENDING/Menunggu Respon Mitra tidak ditemukan pada tabel riwayat perusahaan: '{table_text}'"
    )

    # ── Langkah 2: Verifikasi di sisi Mitra (/mitra) ──
    login_as(driver, USER_MITRA["email"], USER_MITRA["password"], role="Mitra")
    mitra_table = open_incoming_tab(driver, base_url)
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", mitra_table)

    assert "PT Pertiwi Nusantara" in mitra_table.text, (
        "Pengajuan dari PT Pertiwi Nusantara tidak ditemukan pada tabel Permintaan Masuk mitra"
    )


@pytest.mark.parametrize(
    "action,expected_badge_text,reason_text",
    [
        ("ACCEPTED", "Mutual Match", "Proposal selaras dengan rencana kerja konservasi 2026."),
        ("REJECTED", "Ditolak", "Alokasi kapasitas mitra untuk periode ini telah terisi penuh."),
    ],
)
def test_tc_pbi09_003_dan_006_keputusan_mitra_state_transition(
    driver, base_url, action, expected_badge_text, reason_text
):
    """
    TC.PBI09.003.001 & TC.PBI09.006.001 (Positive - Keputusan Mitra & State Transition):
    Menguji 2 cabang keputusan mitra via @pytest.mark.parametrize:
      1. Mitra Terima + Alasan -> Status berubah menjadi ACCEPTED (Mutual Match).
      2. Mitra Tolak + Alasan -> Status berubah menjadi REJECTED (Ditolak).
    """
    wait = WebDriverWait(driver, 15)

    # Login sebagai Mitra
    login_as(driver, USER_MITRA["email"], USER_MITRA["password"], role="Mitra")

    # Buka tab incoming - gunakan filter "Semua Permintaan" agar PENDING interest (id 102) terlihat
    driver.get(f"{base_url}/mitra?tab=incoming")
    wait_for_ready(driver)
    time.sleep(1)

    # Klik tab Permintaan Masuk jika belum aktif
    try:
        tab_incoming = wait.until(EC.presence_of_element_located((By.ID, "tabIncomingInterests")))
        click_element(driver, tab_incoming)
        time.sleep(0.5)
    except Exception:
        pass

    # Tunggu tabel muncul
    wait.until(EC.visibility_of_element_located((By.ID, "tablePermintaanMasuk")))
    time.sleep(0.5)

    # Temukan tombol aksi (Terima / Tolak) berdasarkan class penanda
    btn_class = "btn-action-accept" if action == "ACCEPTED" else "btn-action-reject"
    action_buttons = wait.until(
        EC.presence_of_all_elements_located((By.CSS_SELECTOR, f"#tablePermintaanMasuk .{btn_class}"))
    )
    assert len(action_buttons) > 0, f"Tombol aksi {action} tidak ditemukan pada tabel permintaan masuk"

    # Klik tombol aksi pada baris pertama
    click_element(driver, action_buttons[0])

    # Tunggu modal respon terbuka
    wait.until(EC.visibility_of_element_located((By.ID, "responseModal")))
    time.sleep(0.3)
    reason_textarea = wait.until(EC.visibility_of_element_located((By.ID, "responseReasonInput")))
    set_input_value(driver, reason_textarea, reason_text)
    time.sleep(0.3)

    # Submit keputusan
    confirm_btn = wait.until(
        EC.element_to_be_clickable((By.ID, "btnSubmitResponse"))
    )
    click_element(driver, confirm_btn)

    # Verifikasi notifikasi toast konfirmasi
    toast_msg = wait_for_toast(driver)
    assert any(k in toast_msg.lower() for k in ["diterima", "ditolak", "match", "berhasil"]), (
        f"Notifikasi respon mitra tidak sesuai: '{toast_msg}'"
    )

    # Verifikasi modal tertutup dan status tabel diperbarui
    wait.until(EC.invisibility_of_element_located((By.ID, "responseModal")))
    time.sleep(1)

    # Buka kembali tab incoming untuk memastikan data ter-update
    table = open_incoming_tab(driver, base_url)
    table_content = table.text
    assert expected_badge_text in table_content, (
        f"Status {expected_badge_text} tidak muncul pada tabel setelah aksi {action}. Tabel content: {table_content[:200]}"
    )


def test_tc_pbi09_004_001_batalkan_permintaan(driver, base_url):
    """
    TC.PBI09.004.001 (Positive - Batalkan Permintaan):
    1. Perusahaan membuka daftar permintaannya (/dashboard).
    2. Menemukan permintaan yang berstatus PENDING.
    3. Klik tombol 'Batalkan' (.btn-cancel-interest).
    4. Pastikan status berubah menjadi CANCELLED (Dibatalkan Perusahaan).
    """
    wait = WebDriverWait(driver, 15)
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")
    driver.get(f"{base_url}/dashboard")
    wait_for_ready(driver)
    time.sleep(1)  # Tunggu fetchInterests selesai

    # Scroll ke tabel riwayat ketertarikan
    riwayat_table = wait.until(
        EC.presence_of_element_located((By.ID, "tableRiwayatKetertarikan"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", riwayat_table)
    time.sleep(0.5)

    # Cari tombol 'Batalkan' (.btn-cancel-interest) - dari seed data interest 102 PENDING
    cancel_btn = wait.until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "#tableRiwayatKetertarikan .btn-cancel-interest"))
    )
    click_element(driver, cancel_btn)

    # Verifikasi notifikasi toast pembatalan
    toast_msg = wait_for_toast(driver)
    assert any(k in toast_msg.lower() for k in ["dibatalkan", "berhasil", "cancel"]), (
        f"Notifikasi pembatalan tidak sesuai: '{toast_msg}'"
    )

    # Verifikasi status pada baris berubah menjadi 'Dibatalkan Perusahaan' / 'CANCELLED'
    time.sleep(0.5)
    table_text = driver.find_element(By.ID, "tableRiwayatKetertarikan").text
    assert "Dibatalkan" in table_text or "CANCELLED" in table_text


def test_tc_pbi09_005_dan_007_negative_duplicate_and_decision_table(driver, base_url):
    """
    TC.PBI09.005.001 & TC.PBI09.007.001 (Negative & Decision Table):
    1. Negative Test: Perusahaan mencoba mengirim ketertarikan kedua pada program yang sudah memiliki
       permintaan aktif (Program ID 1) -> Sistem menolak dan menampilkan pesan peringatan duplikasi.
    2. Decision Table Test: Pada baris dengan status ACCEPTED (Mutual Match) atau REJECTED,
       tombol 'Batalkan' tidak tersedia / ditolak antarmuka.
    """
    wait = WebDriverWait(driver, 15)
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")

    # ── 1. Negative Test: Duplikasi Pengajuan Aktif ──
    driver.get(f"{base_url}/explore")
    wait_for_ready(driver)
    time.sleep(1)  # Tunggu programs ter-render

    wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, ".programs-grid")))
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, ".program-card")))
    time.sleep(0.5)

    # Buka form ketertarikan program 1 yang sudah berstatus ACCEPTED di seed db via #btn-interest-1
    direct_btn = wait.until(EC.presence_of_element_located((By.ID, "btn-interest-1")))
    click_element(driver, direct_btn)

    # Isi form dan kirim
    wait.until(EC.visibility_of_element_located((By.ID, "interestModal")))
    time.sleep(0.5)
    note_box = wait.until(EC.visibility_of_element_located((By.ID, "interestNote")))
    set_input_value(driver, note_box, "Percobaan pengajuan duplikat untuk menguji validasi sistem.")
    time.sleep(0.3)

    submit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitInterest")))
    click_element(driver, submit_btn)

    # Verifikasi pesan error duplikasi muncul
    toast_msg = wait_for_toast(driver)
    assert any(k in toast_msg.lower() for k in ["sudah ada", "aktif", "duplikat", "gagal", "ditolak"]), (
        f"Pesan penolakan duplikasi tidak muncul: '{toast_msg}'"
    )

    # Tutup modal jika masih terbuka
    try:
        close_btn = driver.find_element(By.CSS_SELECTOR, "#interestModal .modal-close-btn, .modal-close-btn")
        click_element(driver, close_btn, wait_time=0.1)
    except Exception:
        pass

    # ── 2. Decision Table: Tombol Batalkan Tidak Tersedia di Status Mutual Match ──
    driver.get(f"{base_url}/dashboard")
    wait_for_ready(driver)
    time.sleep(1)  # Tunggu fetchInterests selesai

    riwayat_table = wait.until(
        EC.presence_of_element_located((By.ID, "tableRiwayatKetertarikan"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", riwayat_table)
    time.sleep(0.5)

    # Temukan baris yang memiliki status 'Mutual Match'
    accepted_rows = riwayat_table.find_elements(
        By.XPATH, ".//tr[contains(., 'Mutual Match')]"
    )
    assert len(accepted_rows) > 0, "Tidak ada data riwayat dengan status Mutual Match untuk diuji"

    for row in accepted_rows:
        cancel_btns = row.find_elements(By.CSS_SELECTOR, ".btn-cancel-interest")
        assert len(cancel_btns) == 0, (
            "Pelanggaran Decision Table: Tombol 'Batalkan' masih muncul pada permintaan berstatus Mutual Match!"
        )


def test_tc_pbi09_006_dan_pbi09_007_kriteria_matching_ep_bva(driver, base_url):
    """
    TC.PBI09.006 - TC.PBI09.007 (Kriteria & Hasil Matching - EP, BVA, Decision Table):
    1. Equivalence Partitioning (EP): Filter kategori 'Lingkungan' memastikan hanya program Lingkungan yang muncul.
    2. EP Wilayah: Filter wilayah 'Yogyakarta' memastikan hanya program lokasi DIY yang tampil.
    3. Boundary Value Analysis (BVA) / Negative Search: Input kata kunci pencarian tanpa padanan (non-existent)
       memastikan hasil pencarian menampilkan indikator '0 program' (empty state).
    4. Reset Filter: Mengembalikan tampilan ke seluruh daftar program awal.
    """
    wait = WebDriverWait(driver, 15)

    # Login sebagai perusahaan agar explore bisa diakses dengan penuh
    login_as(driver, USER_PERUSAHAAN["email"], USER_PERUSAHAAN["password"], role="Perusahaan")

    driver.get(f"{base_url}/explore")
    wait_for_ready(driver)
    time.sleep(1)

    wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, ".programs-grid")))
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, ".program-card")))
    time.sleep(0.5)

    # ── 1. EP: Filter Kategori ──
    # ExploreView filter select: label "Fokus Kategori" with <select> inside .filter-group
    category_selects = driver.find_elements(By.CSS_SELECTOR, ".filter-group .filter-select")
    assert len(category_selects) > 0, "Tidak ditemukan elemen filter select"

    # Select pertama adalah kategori filter
    cat_select = Select(category_selects[0])
    cat_select.select_by_visible_text("Lingkungan")
    time.sleep(0.5)

    visible_cards = driver.find_elements(By.CSS_SELECTOR, ".programs-grid .program-card")
    assert len(visible_cards) > 0, "Tidak ada kartu program yang tampil untuk kategori 'Lingkungan'"
    for card in visible_cards:
        card_text = card.text.lower()
        assert any(k in card_text for k in ["lingkungan", "mangrove", "hutan", "pesisir", "restorasi"]), (
            f"Kartu program tidak sesuai dengan filter kategori Lingkungan: {card.text[:80]}"
        )

    # ── 2. EP: Filter Lokasi ──
    # Select kedua adalah lokasi filter
    loc_select = Select(category_selects[1])
    # Reset kategori dulu
    cat_select.select_by_visible_text("Semua Kategori")
    time.sleep(0.3)
    loc_select.select_by_visible_text("DI Yogyakarta")
    time.sleep(0.5)

    ygy_cards = driver.find_elements(By.CSS_SELECTOR, ".programs-grid .program-card")
    for card in ygy_cards:
        card_text = card.text.lower()
        assert any(k in card_text for k in ["yogyakarta", "gunungkidul", "karst"]), (
            f"Program yang tampil tidak berlokasi di wilayah Yogyakarta: {card.text[:80]}"
        )

    # Reset lokasi
    loc_select.select_by_visible_text("Semua Wilayah")
    time.sleep(0.3)

    # ── 3. BVA & Negative Search: Keyword Acak Tanpa Padanan (Boundary 0 Hasil) ──
    search_input = wait.until(EC.visibility_of_element_located((By.ID, "exploreSearchInput")))
    search_input.send_keys(Keys.CONTROL + "a")
    search_input.send_keys(Keys.BACKSPACE)
    set_input_value(driver, search_input, "KEYWORD_TIDAK_ADA_DI_DATABASE_999XYZ")

    # Tunggu counter hasil menampilkan 0 program secara dinamis: "Menampilkan 0 program CSR..."
    wait.until(
        lambda d: "0" in d.find_element(By.ID, "exploreResultCounter").text
    )
    result_counter = driver.find_element(By.ID, "exploreResultCounter")
    assert "0" in result_counter.text, f"Counter hasil matching bukan 0 saat keyword invalid: '{result_counter.text}'"

    no_cards = driver.find_elements(By.CSS_SELECTOR, ".programs-grid .program-card")
    assert len(no_cards) == 0, "Masih ada kartu program yang muncul saat pencarian tanpa kecocokan"

    # ── 4. Reset Filter ──
    reset_btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Reset Filter')]"))
    )
    click_element(driver, reset_btn)
    wait.until(
        lambda d: "0" not in d.find_element(By.ID, "exploreResultCounter").text
    )

    restored_cards = wait.until(
        EC.presence_of_all_elements_located((By.CSS_SELECTOR, ".programs-grid .program-card"))
    )
    assert len(restored_cards) >= 4, f"Daftar program belum ter-reset sempurna, hanya {len(restored_cards)} kartu"


if __name__ == "__main__":
    pytest.main(["-v", __file__])

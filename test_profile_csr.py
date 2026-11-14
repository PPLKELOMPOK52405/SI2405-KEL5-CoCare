import json
import os
import socket
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait


PROJECT_ROOT = Path(__file__).resolve().parent
BASE_URL = os.environ.get("COCARE_BASE_URL", "http://localhost:3000").rstrip("/")
PROFILE_CSR_PATH = "/profile-csr"
DASHBOARD_PATH = "/dashboard"
COMPANY_EMAIL = "bambang@pertiwi.co.id"
COMPANY_PASSWORD = "password123"
SLOW_MODE = True
SLOW_DELAY_SECONDS = 0.3

TEST_PROFILE = {
    "fokusCsr": "Pemberdayaan UMKM & Ekonomi Sirkular",
    "pilarSdgs": "4",
    "rentangAnggaran": "Rp 150 jt - Rp 500 jt",
    "wilayahPrioritas": "Demak, Jawa Tengah",
}


def jeda():
    if SLOW_MODE:
        time.sleep(SLOW_DELAY_SECONDS)


def scroll_to_element(driver, element):
    driver.execute_script(
        """
        document.documentElement.style.scrollBehavior = 'auto';
        document.body.style.scrollBehavior = 'auto';
        const element = arguments[0];
        element.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'});
        """,
        element,
    )


def klik_dengan_fallback(driver, element, kondisi_berhasil):
    scroll_to_element(driver, element)
    element.click()
    try:
        WebDriverWait(driver, 2).until(kondisi_berhasil)
    except TimeoutException:
        driver.execute_script("arguments[0].click();", element)
        WebDriverWait(driver, 5).until(kondisi_berhasil)
    jeda()


def app_url(driver, path):
    return f"{driver.execute_script('return window.location.origin')}{path}"


def tunggu_server(base_url, timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"{base_url}/login", timeout=3):
                return
        except (urllib.error.URLError, TimeoutError):
            time.sleep(0.5)
    raise RuntimeError(f"Aplikasi tidak merespons di {base_url} dalam {timeout} detik.")


def request_profile(driver, method="GET", body=None):
    payload = json.dumps(body).encode("utf-8") if body is not None else None
    request = urllib.request.Request(
        f"{app_url(driver, '/api/csr-profile')}",
        data=payload,
        method=method,
        headers={"Content-Type": "application/json"} if payload is not None else {},
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return response.status, json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read().decode("utf-8"))


def clear_profile(driver):
    status, result = request_profile(driver)
    assert status == 200, f"Gagal membaca profil CSR: {result}"
    if result.get("data") is not None:
        status, result = request_profile(driver, "DELETE")
        assert status == 200, (
            "Tidak dapat menyiapkan state profil kosong untuk test. "
            f"DELETE mengembalikan HTTP {status}: {result}"
        )


def ensure_profile(driver, profile=None):
    profile = profile or TEST_PROFILE
    status, result = request_profile(driver)
    assert status == 200, f"Gagal membaca profil CSR: {result}"

    method = "PUT" if result.get("data") is not None else "POST"
    status, result = request_profile(driver, method, profile)
    expected_status = 200 if method == "PUT" else 201
    assert status == expected_status, f"Gagal menyiapkan profil CSR: {result}"


def start_matching_test_server():
    """Run an isolated app with matching active in its own JSON database."""
    seed_path = PROJECT_ROOT / "server" / "data" / "seed.json"
    with seed_path.open("r", encoding="utf-8") as seed_file:
        database = json.load(seed_file)

    database["csrProfile"] = {
        **TEST_PROFILE,
        "organizationId": "ORG-001",
        "organizationName": "PT Pertiwi Nusantara Tbk",
        "minBudget": 150_000_000,
        "maxBudget": 500_000_000,
        "hasActiveMatching": True,
        "createdAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-01T00:00:00.000Z",
    }

    temporary_directory = tempfile.TemporaryDirectory(prefix="cocare-csr-selenium-")
    database_path = Path(temporary_directory.name) / "db.json"
    database_path.write_text(json.dumps(database), encoding="utf-8")

    with socket.socket() as available_port:
        available_port.bind(("127.0.0.1", 0))
        port = available_port.getsockname()[1]

    log_path = Path(temporary_directory.name) / "server.log"
    log_file = log_path.open("w", encoding="utf-8")
    environment = os.environ.copy()
    environment.update({
        "PORT": str(port),
        "DB_FILE": str(database_path),
        "NODE_ENV": "production",
    })
    process = subprocess.Popen(
        ["node", "server.js", "--prod"],
        cwd=PROJECT_ROOT,
        env=environment,
        stdout=log_file,
        stderr=subprocess.STDOUT,
    )
    base_url = f"http://127.0.0.1:{port}"

    try:
        deadline = time.time() + 60
        while time.time() < deadline:
            if process.poll() is not None:
                raise RuntimeError(f"Server Selenium berhenti saat startup:\n{log_path.read_text(encoding='utf-8')}")
            try:
                with urllib.request.urlopen(f"{base_url}/login", timeout=2):
                    return base_url, process, temporary_directory, log_file
            except (urllib.error.URLError, TimeoutError):
                time.sleep(0.5)

        raise RuntimeError(f"Server Selenium tidak siap dalam 60 detik:\n{log_path.read_text(encoding='utf-8')}")
    except Exception:
        process.terminate()
        process.wait(timeout=10)
        log_file.close()
        temporary_directory.cleanup()
        raise


def login_sebagai_perusahaan(driver, base_url):
    driver.get(f"{base_url}/login")
    wait = WebDriverWait(driver, 15)

    email_input = wait.until(
        EC.visibility_of_element_located((By.ID, "loginEmailInput"))
    )
    email_input.clear()
    email_input.send_keys(COMPANY_EMAIL)
    jeda()

    password_input = driver.find_element(By.ID, "loginPasswordInput")
    password_input.clear()
    password_input.send_keys(COMPANY_PASSWORD)
    jeda()

    submit_button = wait.until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "form button[type='submit']"))
    )
    scroll_to_element(driver, submit_button)
    wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, "form button[type='submit']"))
    ).click()
    jeda()
    wait.until(EC.url_contains(DASHBOARD_PATH))


@pytest.fixture
def driver(request):
    server_process = None
    temporary_directory = None
    log_file = None

    if request.node.originalname == "test_cegah_hapus_prioritas_matching_aktif":
        base_url, server_process, temporary_directory, log_file = start_matching_test_server()
    else:
        base_url = BASE_URL

    browser = None
    try:
        tunggu_server(base_url)
        chrome_options = webdriver.ChromeOptions()
        chrome_options.add_argument("--force-device-scale-factor=1")
        browser = webdriver.Chrome(options=chrome_options)
        browser.maximize_window()
        login_sebagai_perusahaan(browser, base_url)
        yield browser
    finally:
        if browser is not None:
            browser.quit()
        if server_process is not None:
            server_process.terminate()
            server_process.wait(timeout=10)
            log_file.close()
            temporary_directory.cleanup()


def isi_form_csr(driver, fokus, sdg_index, anggaran, wilayah):
    wait = WebDriverWait(driver, 15)

    input_fokus = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-fokus-csr']"))
    )
    replace_input_value(driver, input_fokus, fokus)
    jeda()

    select_sdg = Select(
        driver.find_element(By.CSS_SELECTOR, "[data-testid='select-pilar-sdgs']")
    )
    if sdg_index is not None:
        select_sdg.select_by_index(sdg_index)
    jeda()

    input_anggaran = driver.find_element(
        By.CSS_SELECTOR, "[data-testid='input-rentang-anggaran']"
    )
    replace_input_value(driver, input_anggaran, anggaran)
    jeda()

    input_wilayah = driver.find_element(
        By.CSS_SELECTOR, "[data-testid='input-wilayah-prioritas']"
    )
    replace_input_value(driver, input_wilayah, wilayah)
    jeda()


def klik_simpan(driver):
    button = driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-simpan-csr']")
    klik_dengan_fallback(
        driver,
        button,
        lambda current_driver: (
            DASHBOARD_PATH in current_driver.current_url
            or current_driver.find_elements(By.CSS_SELECTOR, "[data-testid='success-message']")
            or current_driver.find_elements(By.CSS_SELECTOR, "[data-testid='error-message']")
            or not current_driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-simpan-csr']").is_enabled()
        ),
    )


def tunggu_hasil_simpan(driver):
    wait = WebDriverWait(driver, 15)
    wait.until(
        lambda current_driver: DASHBOARD_PATH in current_driver.current_url
        or current_driver.find_elements(By.CSS_SELECTOR, "[data-testid='success-message']")
        or current_driver.find_elements(By.CSS_SELECTOR, "[data-testid='error-message']")
    )
    errors = driver.find_elements(By.CSS_SELECTOR, "[data-testid='error-message']")
    assert not errors, f"Server menolak penyimpanan: {errors[0].text if errors else ''}"


def assert_error_visible(driver):
    error = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
    )
    assert error.is_displayed()
    assert error.text.strip()


def replace_input_value(driver, element, value):
    driver.execute_script(
        """
        const input = arguments[0];
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, arguments[1]);
        input.dispatchEvent(new Event('input', {bubbles: true}));
        input.dispatchEvent(new Event('change', {bubbles: true}));
        """,
        element,
        value,
    )
    jeda()
    assert element.get_attribute("value") == value


# 1 & 2. TC.PBI03.001.001 (Create Valid) & TC.PBI03.002.001 (Validasi Input Kosong)
@pytest.mark.parametrize(
    "fokus,sdg_index,anggaran,wilayah,expected_status",
    [
        (
            "Pemberdayaan UMKM & Ekonomi Sirkular",
            1,
            "Rp 150 jt - Rp 500 jt",
            "Demak, Jawa Tengah",
            "valid",
        ),
        ("", 0, "", "", "invalid"),
    ],
    ids=["TC.PBI03.001.001", "TC.PBI03.002.001"],
)
def test_create_dan_validasi_prioritas_csr(
    driver, fokus, sdg_index, anggaran, wilayah, expected_status
):
    clear_profile(driver)
    driver.get(app_url(driver, PROFILE_CSR_PATH))
    jeda()
    isi_form_csr(driver, fokus, sdg_index, anggaran, wilayah)
    klik_simpan(driver)

    wait = WebDriverWait(driver, 15)
    if expected_status == "valid":
        tunggu_hasil_simpan(driver)
        assert DASHBOARD_PATH in driver.current_url or driver.find_elements(
            By.CSS_SELECTOR, "[data-testid='success-message']"
        )
    else:
        assert_error_visible(driver)


# 3. TC.PBI03.003.001 - Melihat Prioritas CSR Perusahaan
def test_lihat_prioritas_csr(driver):
    ensure_profile(driver)
    driver.get(app_url(driver, DASHBOARD_PATH))

    wait = WebDriverWait(driver, 15)
    wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='csr-profile-card']")))
    assert wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='csr-profile-fokus']"))
    ).text == TEST_PROFILE["fokusCsr"]
    assert TEST_PROFILE["rentangAnggaran"] in driver.find_element(
        By.CSS_SELECTOR, "[data-testid='csr-profile-rentang-anggaran']"
    ).text
    assert TEST_PROFILE["wilayahPrioritas"] in driver.find_element(
        By.CSS_SELECTOR, "[data-testid='csr-profile-wilayah-prioritas']"
    ).text
    assert driver.find_element(By.CSS_SELECTOR, "[data-testid='csr-profile-pilar-sdgs']").text


# 4. TC.PBI03.004.001 - Memperbarui Prioritas CSR Perusahaan
def test_update_prioritas_csr(driver):
    ensure_profile(driver)
    driver.get(app_url(driver, f"{PROFILE_CSR_PATH}?mode=edit"))
    wait = WebDriverWait(driver, 15)
    input_fokus = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-fokus-csr']"))
    )
    assert input_fokus.get_attribute("value") == TEST_PROFILE["fokusCsr"]

    isi_form_csr(
        driver,
        fokus="Konservasi Mangrove & Lingkungan Pesisir",
        sdg_index=2,
        anggaran="Rp 250 jt - Rp 750 jt",
        wilayah="Semarang, Jawa Tengah",
    )
    klik_simpan(driver)
    tunggu_hasil_simpan(driver)

    driver.get(app_url(driver, f"{PROFILE_CSR_PATH}?mode=edit"))
    updated_fokus = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='input-fokus-csr']"))
    )
    assert updated_fokus.get_attribute("value") == "Konservasi Mangrove & Lingkungan Pesisir"


# 5. TC.PBI03.005.001 - Mencegah Penghapusan Saat Matching Aktif
def test_cegah_hapus_prioritas_matching_aktif(driver):
    driver.get(app_url(driver, f"{PROFILE_CSR_PATH}?mode=edit"))
    wait = WebDriverWait(driver, 15)

    btn_hapus = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-hapus-csr']"))
    )
    klik_dengan_fallback(
        driver,
        btn_hapus,
        lambda current_driver: any(
            dialog.is_displayed()
            for dialog in current_driver.find_elements(By.CSS_SELECTOR, "[data-testid='dialog-hapus-csr']")
        ),
    )
    btn_confirm = wait.until(
        EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-confirm-hapus']"))
    )
    klik_dengan_fallback(
        driver,
        btn_confirm,
        lambda current_driver: (
            current_driver.find_elements(By.CSS_SELECTOR, "[data-testid='error-message']")
            or DASHBOARD_PATH in current_driver.current_url
            or not current_driver.find_element(By.CSS_SELECTOR, "[data-testid='btn-confirm-hapus']").is_enabled()
        ),
    )

    error = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
    )
    assert error.is_displayed()
    assert "matching aktif" in error.text.lower()


# 6. TC.PBI03.006.001 - Equivalence Partitioning (EP): Kelas Invalid (SDGs Tidak Dipilih)
def test_ep_kelas_invalid_sdg_kosong(driver):
    clear_profile(driver)
    driver.get(app_url(driver, PROFILE_CSR_PATH))
    isi_form_csr(
        driver,
        fokus="Pendidikan Vokasi Digital",
        sdg_index=0,
        anggaran="Rp 150 jt - Rp 500 jt",
        wilayah="Bandung, Jawa Barat",
    )
    klik_simpan(driver)
    assert_error_visible(driver)


# 7. TC.PBI03.007.001 - Boundary Value Analysis (BVA): Batas Bawah Anggaran Rp 0
def test_bva_batas_anggaran_tidak_valid(driver):
    clear_profile(driver)
    driver.get(app_url(driver, PROFILE_CSR_PATH))
    isi_form_csr(
        driver,
        fokus="Ketahanan Pangan Lokal",
        sdg_index=1,
        anggaran="Rp 0",
        wilayah="Demak, Jawa Tengah",
    )
    klik_simpan(driver)
    assert_error_visible(driver)

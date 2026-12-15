"""
Automated Selenium Test Suite — PBI-20 (COCARE-117): Indikator Dampak Program
Framework: Pytest + Selenium WebDriver (Visual Mode)
"""

import os
import time
import urllib.request
import urllib.error
import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC


ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
BACKUP_TARGETS = [
    os.path.join(ROOT_DIR, "data", "db.json"),
    os.path.join(ROOT_DIR, "data", "progress-reports.json"),
    os.path.join(ROOT_DIR, "data", "impact-metrics.json"),
]


@pytest.fixture(scope="module", autouse=True)
def backup_and_restore_data():
    """Backup dan restore otomatis seluruh file JSON di data/ agar kondisi awal tetap bersih."""
    snapshots = {}
    for path in BACKUP_TARGETS:
        if os.path.exists(path):
            with open(path, "rb") as f:
                snapshots[path] = f.read()
        else:
            snapshots[path] = None
    try:
        yield
    finally:
        for path, content in snapshots.items():
            if content is None:
                if os.path.exists(path):
                    os.remove(path)
            else:
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "wb") as f:
                    f.write(content)


@pytest.fixture(scope="function")
def driver():
    """Jalankan Chrome dalam mode VISUAL (non-headless) agar pergerakan UI terlihat jelas."""
    driver_instance = None
    try:
        chrome_opts = ChromeOptions()
        chrome_opts.add_argument("--no-sandbox")
        chrome_opts.add_argument("--disable-dev-shm-usage")
        chrome_opts.add_argument("--window-size=1400,900")
        driver_instance = webdriver.Chrome(options=chrome_opts)
    except Exception:
        edge_opts = EdgeOptions()
        edge_opts.add_argument("--no-sandbox")
        edge_opts.add_argument("--disable-dev-shm-usage")
        edge_opts.add_argument("--window-size=1400,900")
        driver_instance = webdriver.Edge(options=edge_opts)

    driver_instance.implicitly_wait(5)
    yield driver_instance
    try:
        driver_instance.quit()
    except Exception:
        pass


def js_click(driver, element):
    driver.execute_script("arguments[0].click();", element)


def set_react_input(driver, element, value):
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


def ensure_login(driver, base_url, role="Mitra"):
    driver.get(f"{base_url}/login")
    driver.execute_script("window.localStorage.clear();")
    driver.get(f"{base_url}/login")
    time.sleep(0.5)

    if "/login" in driver.current_url:
        if role == "Mitra":
            mitra_tab = WebDriverWait(driver, 10).until(
                EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Mitra')]"))
            )
            js_click(driver, mitra_tab)
            time.sleep(0.5)
        elif role == "Perusahaan":
            comp_tab = WebDriverWait(driver, 10).until(
                EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Perusahaan')]"))
            )
            js_click(driver, comp_tab)
            time.sleep(0.5)

        submit_btn = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']"))
        )
        js_click(driver, submit_btn)
        time.sleep(1.0)


def open_workspace_dampak_tab(driver, base_url, role="Mitra"):
    ensure_login(driver, base_url, role=role)
    driver.get(f"{base_url}/workspace")
    wait = WebDriverWait(driver, 10)
    wait.until(EC.presence_of_element_located((By.ID, "view-workspace")))
    time.sleep(0.5)

    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Dampak ESG') or contains(., 'PBI-20'))]")
        )
    )
    js_click(driver, tab_btn)
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='pbi20-impact-metrics-tab']")))
    wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, "[data-testid='impact-metrics-loading']")) == 0)
    time.sleep(0.5)


def create_metric_via_ui(driver, wait, m_type, name, definition, target, unit, period, sdg_prefix):
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-impact-metric']"))))
    time.sleep(0.5)

    Select(wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='select-metric-type']")))).select_by_value(m_type)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-period']"), period)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-name']"), name)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-definition']"), definition)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-target']"), str(target))
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-unit']"), unit)

    sdg_select = Select(driver.find_element(By.CSS_SELECTOR, "[data-testid='select-metric-sdg']"))
    for opt in sdg_select.options:
        if sdg_prefix in opt.text:
            sdg_select.select_by_visible_text(opt.text)
            break
    time.sleep(0.5)

    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-create-metric']"))))
    time.sleep(0.8)


# ==============================================================================
# TC.PBI20.001.001 (Positive): Menambahkan indikator dampak Output/Outcome + SDGs
# ==============================================================================
def test_TC_PBI20_001(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    metric_name = "Siswa Penerima Beasiswa Pesisir (TC01)"
    create_metric_via_ui(
        driver, wait,
        m_type="Output",
        name=metric_name,
        definition="Jumlah siswa SD pesisir yang menerima paket beasiswa dan edukasi ekologi.",
        target=250,
        unit="Siswa",
        period="Semester II 2026",
        sdg_prefix="SDG 4",
    )

    grid = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='impact-metrics-grid']")))
    assert metric_name in grid.text
    assert "SDG 4" in grid.text
    assert "250 Siswa" in grid.text


# ==============================================================================
# TC.PBI20.002.001 (Positive): Melihat detail indikator (target, aktual, %, periode, sumber)
# ==============================================================================
def test_TC_PBI20_002(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Perusahaan")
    wait = WebDriverWait(driver, 10)

    grid = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='impact-metrics-grid']")))
    assert "Bibit Mangrove Tertanam" in grid.text
    assert "10.000" in grid.text
    assert "15.000 Pohon" in grid.text
    assert "66.7% Tercapai" in grid.text
    assert "Berita Acara Tanam" in grid.text


# ==============================================================================
# TC.PBI20.003.001 (Positive): Update target/aktual -> persentase terhitung ulang & riwayat tercatat
# ==============================================================================
def test_TC_PBI20_003(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    metric_name = "Pelatihan Nelayan Ramah Lingkungan (TC03)"
    create_metric_via_ui(
        driver, wait,
        m_type="Output",
        name=metric_name,
        definition="Jumlah nelayan yang lulus pelatihan silvofishery.",
        target=100,
        unit="Orang",
        period="Triwulan III 2026",
        sdg_prefix="SDG 8",
    )

    card = wait.until(EC.presence_of_element_located((By.XPATH, f"//div[contains(@data-testid, 'impact-metric-card-') and contains(., '{metric_name}')]")))
    metric_id = card.get_attribute("data-testid").split("-")[-1]

    # Input capaian awal 80 dari 100 -> 80% Tercapai
    js_click(driver, card.find_element(By.CSS_SELECTOR, f"[data-testid='btn-edit-metric-{metric_id}']"))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-edit-metric-actual']"))), "80")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-edit-metric-source']"), "Daftar Hadir Pelatihan Kloter 1")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-edit-metric']"))))
    time.sleep(0.8)

    pct_el = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, f"[data-testid='metric-pct-{metric_id}']")))
    assert "80% Tercapai" in pct_el.text

    # Verifikasi riwayat perubahan tercatat
    js_click(driver, driver.find_element(By.CSS_SELECTOR, f"[data-testid='btn-history-metric-{metric_id}']"))
    time.sleep(0.5)
    hist = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='metric-history-list']")))
    assert "80" in hist.text
    assert "Pelaporan Capaian" in hist.text


# ==============================================================================
# TC.PBI20.004.001 (Negative): Sistem menolak nilai tanpa satuan/periode atau tanpa sumber data
# ==============================================================================
def test_TC_PBI20_004(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    # Uji tolak periode kosong saat buat indikator
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-impact-metric']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-metric-name']"))), "Indikator Periode Kosong")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-definition']"), "Definisi valid")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-target']"), "50")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-unit']"), "")
    time.sleep(0.3)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-create-metric']"))))
    time.sleep(0.5)

    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert'][data-testid='error-message']")))
    assert "wajib" in alert.text.lower()


# ==============================================================================
# TC.PBI20.005.001 (Negative): Pertahankan histori indikator Dilaporkan saat dicoba hapus permanen
# ==============================================================================
def test_TC_PBI20_005(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    # Indikator id=1 ("Bibit Mangrove Tertanam") berstatus Dilaporkan
    card = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='impact-metric-card-1']")))
    assert "Dilaporkan" in card.text

    # Tombol Hapus tidak boleh ada untuk indikator Dilaporkan; hanya ada Koreksi Nilai & Riwayat
    assert len(card.find_elements(By.CSS_SELECTOR, "[data-testid='btn-delete-metric-1']")) == 0
    assert len(card.find_elements(By.CSS_SELECTOR, "[data-testid='btn-edit-metric-1']")) == 1

    # Request DELETE langsung ke API ditolak (HTTP 400) dan mengarahkan ke Koreksi Terriwayat
    req = urllib.request.Request(
        f"{base_url}/api/workspace/impactMetrics/1",
        method="DELETE",
        headers={"x-user-role": "Mitra"},
    )
    with pytest.raises(urllib.error.HTTPError) as exc:
        urllib.request.urlopen(req)
    assert exc.value.code == 400


# ==============================================================================
# TC.PBI20.006.001 (Negative): Nilai aktual belum tersedia tampil 'Belum dilaporkan', bukan 0
# ==============================================================================
def test_TC_PBI20_006(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    metric_name = "Desa Adopsi Energi Bersih (TC06)"
    create_metric_via_ui(
        driver, wait,
        m_type="Outcome",
        name=metric_name,
        definition="Jumlah desa yang mengoperasikan panel surya komunal secara mandiri.",
        target=12,
        unit="Desa",
        period="Triwulan IV 2026",
        sdg_prefix="SDG 7",
    )

    card = wait.until(EC.presence_of_element_located((By.XPATH, f"//div[contains(@data-testid, 'impact-metric-card-') and contains(., '{metric_name}')]")))
    metric_id = card.get_attribute("data-testid").split("-")[-1]

    unreported = card.find_element(By.CSS_SELECTOR, f"[data-testid='metric-actual-unreported-{metric_id}']")
    assert "Belum dilaporkan" in unreported.text
    assert len(card.find_elements(By.CSS_SELECTOR, f"[data-testid='metric-pct-{metric_id}']")) == 0


# ==============================================================================
# TC.PBI20.007.001 (BVA): Boundary Value Analysis — target > 0 diterima, target <= 0 ditolak
# ==============================================================================
def test_TC_PBI20_007(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-impact-metric']"))))
    time.sleep(0.5)

    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-metric-period']"))), "Q4 2026")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-name']"), "BVA Target Test")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-definition']"), "Uji batas bawah target.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-unit']"), "Unit")

    # Boundary Invalid: target = 0 -> ditolak
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-target']"), "0")
    time.sleep(0.4)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-create-metric']"))))
    time.sleep(0.5)
    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert'][data-testid='error-message']")))
    assert "lebih dari 0" in alert.text

    # Boundary Valid: target = 1 -> diterima
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-metric-target']"), "1")
    time.sleep(0.4)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-create-metric']"))))
    time.sleep(0.8)

    grid = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='impact-metrics-grid']")))
    assert "BVA Target Test" in grid.text


# ==============================================================================
# TC.PBI20.008.001 (EP): Equivalence Partitioning — input numerik valid vs invalid/tanpa sumber
# ==============================================================================
def test_TC_PBI20_008(driver, base_url):
    open_workspace_dampak_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    metric_name = "EP Capaian Indikator (TC08)"
    create_metric_via_ui(
        driver, wait,
        m_type="Output",
        name=metric_name,
        definition="Uji partisi ekuivalensi input numerik.",
        target=200,
        unit="Pohon",
        period="Q4 2026",
        sdg_prefix="SDG 15",
    )

    card = wait.until(EC.presence_of_element_located((By.XPATH, f"//div[contains(@data-testid, 'impact-metric-card-') and contains(., '{metric_name}')]")))
    metric_id = card.get_attribute("data-testid").split("-")[-1]

    js_click(driver, card.find_element(By.CSS_SELECTOR, f"[data-testid='btn-edit-metric-{metric_id}']"))
    time.sleep(0.5)

    # Kelas Invalid: angka negatif (-10) ditolak
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-edit-metric-actual']"))), "-10")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-edit-metric-source']"), "Laporan Lapangan")
    time.sleep(0.4)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-edit-metric']"))))
    time.sleep(0.5)
    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert'][data-testid='error-message']")))
    assert "valid" in alert.text.lower() or "0" in alert.text

    # Kelas Valid: angka positif 150 dari target 200 -> 75% Tercapai
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-edit-metric-actual']"), "150")
    time.sleep(0.4)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-edit-metric']"))))
    time.sleep(0.8)

    pct_el = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, f"[data-testid='metric-pct-{metric_id}']")))
    assert "75% Tercapai" in pct_el.text

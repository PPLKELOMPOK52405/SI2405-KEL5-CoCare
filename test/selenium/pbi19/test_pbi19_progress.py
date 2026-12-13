"""
Automated Selenium Test Suite — PBI-19 (COCARE-116): Laporan Progres Program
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
from selenium.webdriver.support.ui import WebDriverWait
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
    """Login bersih sesuai role ('Mitra' atau 'Perusahaan')."""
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


def open_workspace_laporan_tab(driver, base_url, role="Mitra"):
    """Login sebagai role tertentu lalu buka halaman /workspace dan tab Laporan Progres (PBI-19)."""
    ensure_login(driver, base_url, role=role)
    driver.get(f"{base_url}/workspace")
    wait = WebDriverWait(driver, 10)
    wait.until(EC.presence_of_element_located((By.ID, "view-workspace")))
    time.sleep(0.5)

    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Laporan Progres') or contains(., 'PBI-19'))]")
        )
    )
    js_click(driver, tab_btn)
    wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='pbi19-progress-reports-tab']")))
    wait.until(lambda d: len(d.find_elements(By.CSS_SELECTOR, "[data-testid='progress-reports-loading']")) == 0)
    time.sleep(0.5)


# ==============================================================================
# TC.PBI19.001.001 (Positive): Mitra membuat dan mengirim laporan progres -> Terkirim (v1)
# ==============================================================================
def test_TC_PBI19_001(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    btn_add = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']")))
    js_click(driver, btn_add)
    time.sleep(0.5)

    period_label = "Bulan 9 - Sep 2026 (TC01)"
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), period_label)
    time.sleep(0.3)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-achievements']"), "Penanaman 2.500 bibit bakau zona selatan selesai.")
    time.sleep(0.3)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-challenges']"), "Gelombang pasang sempat menunda 2 hari.")
    time.sleep(0.3)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-evidence']"), "https://drive.google.com/file/d/bukti-sep-2026")
    time.sleep(0.5)

    btn_submit = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']")))
    js_click(driver, btn_submit)
    time.sleep(0.8)

    table = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='progress-reports-table']")))
    assert period_label in table.text
    row = driver.find_element(By.XPATH, f"//tr[contains(., '{period_label}')]")
    assert "Terkirim" in row.text
    assert "v1" in row.text


# ==============================================================================
# TC.PBI19.002.001 (Negative): Tolak pengiriman laporan jika field wajib/bukti kosong
# ==============================================================================
def test_TC_PBI19_002(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    btn_add = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']")))
    js_click(driver, btn_add)
    time.sleep(0.5)

    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), "Periode Kosong Bukti")
    time.sleep(0.5)

    btn_submit = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']")))
    js_click(driver, btn_submit)
    time.sleep(0.5)

    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert'][data-testid='error-message']")))
    assert "wajib" in alert.text.lower() or "belum lengkap" in alert.text.lower()


# ==============================================================================
# TC.PBI19.003.001 (Positive): Hak akses melihat laporan (Mitra vs Perusahaan)
# ==============================================================================
def test_TC_PBI19_003(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    # Mitra buat 1 Draft internal
    draft_period = "Draft Internal Mitra TC03"
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), draft_period)
    time.sleep(0.3)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-save-report-draft']"))))
    time.sleep(0.8)

    wait.until(lambda d: draft_period in d.find_element(By.CSS_SELECTOR, "[data-testid='progress-reports-table']").text)

    # Switch ke Perusahaan -> hanya lihat laporan proyek terkait (Terkirim/Disetujui), tidak melihat Draft internal Mitra
    open_workspace_laporan_tab(driver, base_url, role="Perusahaan")
    wait.until(lambda d: "Triwulan I" in d.find_element(By.CSS_SELECTOR, "[data-testid='progress-reports-table']").text)
    table_comp_text = driver.find_element(By.CSS_SELECTOR, "[data-testid='progress-reports-table']").text
    assert "Disetujui" in table_comp_text
    assert draft_period not in table_comp_text


# ==============================================================================
# TC.PBI19.004.001 (Positive): Revisi laporan Perlu Revisi -> versi naik v2, status Terkirim, riwayat tercatat
# ==============================================================================
def test_TC_PBI19_004(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    # 1. Mitra kirim laporan v1
    rev_period = "Bulan 10 - Okt 2026 (TC04)"
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), rev_period)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-achievements']"), "Pelatihan pembibitan tahap 1.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-challenges']"), "Hujan deras.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-evidence']"), "https://drive.google.com/file/d/v1")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.8)

    # 2. Perusahaan login & minta revisi
    open_workspace_laporan_tab(driver, base_url, role="Perusahaan")
    btn_review = wait.until(EC.element_to_be_clickable((By.XPATH, f"//tr[contains(., '{rev_period}')]//button[contains(., 'Review')]")))
    js_click(driver, btn_review)
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-decision-revision']"))))
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-review-note']"), "Mohon lampirkan koordinat foto.")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-review']"))))
    time.sleep(0.8)

    # 3. Mitra login & kirim revisi -> v2
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    btn_revise = wait.until(EC.element_to_be_clickable((By.XPATH, f"//tr[contains(., '{rev_period}')]//button[contains(., 'Revisi')]")))
    js_click(driver, btn_revise)
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-evidence']"))), "https://drive.google.com/file/d/v2-geotag")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-revision-note']"), "Foto geotag sudah dilampirkan.")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.8)

    row = wait.until(EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{rev_period}')]")))
    assert "v2" in row.text
    assert "Terkirim" in row.text

    # Verifikasi riwayat tercatat
    js_click(driver, row.find_element(By.XPATH, ".//button[contains(., 'Riwayat')]"))
    time.sleep(0.5)
    history_list = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='report-history-list']")))
    assert "v2" in history_list.text
    assert "Perlu Revisi" in history_list.text


# ==============================================================================
# TC.PBI19.005.001 (Negative): Pembatasan hapus permanen laporan Terkirim/Final & Penarikan tercatat
# ==============================================================================
def test_TC_PBI19_005(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    period_label = "Bulan 11 - Nov 2026 (TC05)"
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), period_label)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-achievements']"), "Kegiatan monitoring lapangan.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-challenges']"), "Tidak ada.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-evidence']"), "https://drive.google.com/file/d/nov")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.8)

    row = wait.until(EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{period_label}')]")))
    testid_attr = row.get_attribute("data-testid")
    report_id = testid_attr.split("-")[-1]

    # Tombol Hapus permanen tidak boleh tampil pada status Terkirim
    delete_btns = row.find_elements(By.CSS_SELECTOR, f"[data-testid='btn-delete-report-{report_id}']")
    assert len(delete_btns) == 0

    # Endpoint DELETE juga menolak keras (HTTP 400)
    req = urllib.request.Request(
        f"{base_url}/api/workspace/progressReports/{report_id}",
        method="DELETE",
        headers={"x-user-role": "Mitra"},
    )
    with pytest.raises(urllib.error.HTTPError) as exc:
        urllib.request.urlopen(req)
    assert exc.value.code == 400

    # Arahkan ke Penarikan tercatat melalui tombol Tarik
    btn_withdraw = row.find_element(By.CSS_SELECTOR, f"[data-testid='btn-withdraw-report-{report_id}']")
    js_click(driver, btn_withdraw)
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-withdraw-reason']"))), "Koreksi lampiran foto.")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-confirm-withdraw-report']"))))
    time.sleep(0.8)

    updated_row = wait.until(EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{period_label}')]")))
    assert "Ditarik" in updated_row.text


# ==============================================================================
# TC.PBI19.006.001 (Negative): Nilai aktual belum diisi tampil 'Belum dilaporkan', bukan 0
# ==============================================================================
def test_TC_PBI19_006(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    period_label = "Bulan 12 - Des 2026 (TC06)"
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), period_label)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-achievements']"), "Persiapan evaluasi akhir.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-challenges']"), "Menunggu rekapitulasi.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-evidence']"), "https://drive.google.com/file/d/des")
    # Sengaja biarkan actualNote kosong
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.8)

    row = wait.until(EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{period_label}')]")))
    assert "Belum dilaporkan" in row.text


# ==============================================================================
# TC.PBI19.007.001 (EP): Equivalence Partitioning — kelas valid diterima, tidak lengkap ditolak
# ==============================================================================
def test_TC_PBI19_007(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    # Kelas Invalid: bukti kosong -> ditolak
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-period']"))), "EP Test 2026")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-achievements']"), "Capaian valid")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-challenges']"), "Kendala valid")
    time.sleep(0.3)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.5)
    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert'][data-testid='error-message']")))
    assert "Bukti" in alert.text

    # Kelas Valid: lengkapi bukti -> diterima
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-evidence']"), "https://drive.google.com/file/d/ep-valid")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.8)
    table = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='progress-reports-table']")))
    assert "EP Test 2026" in table.text


# ==============================================================================
# TC.PBI19.008.001 (BVA): Boundary Value Analysis — rentang capaian 0-100% vs input invalid
# ==============================================================================
def test_TC_PBI19_008(driver, base_url):
    open_workspace_laporan_tab(driver, base_url, role="Mitra")
    wait = WebDriverWait(driver, 10)

    # Boundary Invalid: periode kosong -> ditolak
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-add-progress-report']"))))
    time.sleep(0.5)
    set_react_input(driver, wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[data-testid='input-report-actual']"))), "100%")
    time.sleep(0.3)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.5)
    alert = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, "[role='alert'][data-testid='error-message']")))
    assert "Periode" in alert.text

    # Boundary Valid: batas atas 100% dengan field wajib terisi -> diterima
    bva_period = "BVA Capaian 100% (TC08)"
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-period']"), bva_period)
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-achievements']"), "Capaian tahap akhir 100%.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-challenges']"), "Tidak ada.")
    set_react_input(driver, driver.find_element(By.CSS_SELECTOR, "[data-testid='input-report-evidence']"), "https://drive.google.com/file/d/bva-100")
    time.sleep(0.5)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-submit-report']"))))
    time.sleep(0.8)

    row = wait.until(EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{bva_period}')]")))
    assert "100%" in row.text
    assert "Terkirim" in row.text

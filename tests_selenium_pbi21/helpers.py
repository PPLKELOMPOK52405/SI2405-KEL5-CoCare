import time
import json
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC


ROLE_PRESETS = {
    "Perusahaan": {
        "id": 1,
        "name": "Bambang Sudiro",
        "email": "bambang@pertiwi.co.id",
        "role": "Perusahaan",
        "org": "PT Pertiwi Nusantara Tbk",
        "status": "Aktif",
    },
    "Mitra": {
        "id": 2,
        "name": "Siti Rahmawati, S.Hut",
        "email": "siti@hutanlestari.org",
        "role": "Mitra",
        "org": "Yayasan Hutan Lestari",
        "status": "Aktif",
    },
    "Admin": {
        "id": 11,
        "name": "Super Admin Co-Care",
        "email": "admin@cocare.id",
        "role": "Admin",
        "org": "Co-Care Platform Governance",
        "status": "Aktif",
    },
}


def wait_for_server_ready(base_url, timeout=25):
    """Tunggu sampai server Next.js/Express siap menerima koneksi (antisipasi restart node --watch)."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            r = requests.get(f"{base_url}/login", timeout=2)
            if r.status_code < 500:
                return True
        except Exception:
            pass
        time.sleep(0.5)
    return False


def safe_get(driver, url, base_url, retries=5):
    """Navigasi ke URL dengan retry otomatis jika server sedang restart (ERR_CONNECTION_REFUSED)."""
    wait_for_server_ready(base_url, timeout=25)
    last_err = None
    for _ in range(retries):
        try:
            driver.get(url)
            if driver.current_url.startswith(base_url):
                return
        except Exception as err:
            last_err = err
        wait_for_server_ready(base_url, timeout=15)
        time.sleep(0.5)
    if last_err:
        raise last_err


def reset_seed_db(base_url):
    """Reset database lokal ke seed awal jika endpoint /api/dev/reset tersedia."""
    try:
        res = requests.post(f"{base_url}/api/dev/reset", timeout=5)
        return res.ok
    except Exception:
        return False


def login_user(driver, base_url, role="Perusahaan", email=None, password="password123"):
    """Login via UI /login (atau /admin/login untuk Admin) dan pastikan session localStorage tersimpan."""
    preset = ROLE_PRESETS.get(role, ROLE_PRESETS["Perusahaan"]).copy()
    if email:
        preset["email"] = email

    target_login = f"{base_url}/admin/login" if role == "Admin" else f"{base_url}/login"
    safe_get(driver, target_login, base_url)
    wait = WebDriverWait(driver, 12)
    wait.until(lambda d: d.current_url.startswith(base_url))
    try:
        if role != "Admin":
            email_input = wait.until(EC.presence_of_element_located((By.ID, "loginEmailInput")))
            btn_label = "Perusahaan" if role == "Perusahaan" else "Mitra Pelaksana"
            role_btns = driver.find_elements(By.XPATH, f"//button[contains(., '{btn_label}')]")
            if role_btns:
                driver.execute_script("arguments[0].click();", role_btns[0])
            time.sleep(0.2)
            email_input.clear()
            email_input.send_keys(preset["email"])
            pwd = driver.find_element(By.ID, "loginPasswordInput")
            pwd.clear()
            pwd.send_keys(password)
            submit_btn = driver.find_element(By.XPATH, "//form//button[@type='submit']")
            driver.execute_script("arguments[0].click();", submit_btn)
            time.sleep(0.5)
    except Exception:
        pass

    driver.execute_script(
        f"""
        const user = {json.dumps(preset)};
        localStorage.setItem('cocare_user', JSON.stringify(user));
        localStorage.setItem('cocare_token', 'cocare_token_' + user.id + '_' + Date.now());
        """
    )
    time.sleep(0.3)


def open_workspace_laporan_tab(driver, base_url):
    """Buka halaman /workspace dan klik tab Laporan Progres (PBI-19 & 21)."""
    safe_get(driver, f"{base_url}/workspace", base_url)
    wait = WebDriverWait(driver, 12)

    for _ in range(5):
        tables = driver.find_elements(By.ID, "reportReviewTable")
        if tables and tables[0].is_displayed():
            return tables[0]
        try:
            tab_btn = wait.until(
                EC.presence_of_element_located(
                    (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Laporan Progres')]")
                )
            )
            driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", tab_btn)
            driver.execute_script("arguments[0].click();", tab_btn)
            time.sleep(0.6)
        except Exception:
            time.sleep(0.5)

    return wait.until(EC.visibility_of_element_located((By.ID, "reportReviewTable")))


def open_admin_review_tab(driver, base_url):
    """Buka halaman /admin dan klik menu Review Laporan (PBI-21)."""
    safe_get(driver, f"{base_url}/admin", base_url)
    wait = WebDriverWait(driver, 12)

    for _ in range(5):
        tables = driver.find_elements(By.ID, "reportReviewTable")
        if tables and tables[0].is_displayed():
            return tables[0]
        try:
            nav_btn = wait.until(
                EC.presence_of_element_located(
                    (By.XPATH, "//button[contains(., 'Review Laporan')]")
                )
            )
            driver.execute_script("arguments[0].click();", nav_btn)
            time.sleep(0.6)
        except Exception:
            time.sleep(0.5)

    return wait.until(EC.visibility_of_element_located((By.ID, "reportReviewTable")))


def open_report_detail_modal(driver, report_id):
    """Klik tombol Review & Detail / Lihat Review / Audit & Catatan pada baris laporan tertentu."""
    wait = WebDriverWait(driver, 10)
    row = wait.until(EC.presence_of_element_located((By.CSS_SELECTOR, f"tr[data-report-id='{report_id}']")))
    btn = row.find_element(
        By.XPATH,
        ".//button[contains(., 'Review & Detail') or contains(., 'Lihat Review') or contains(., 'Audit & Catatan')]",
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn)
    driver.execute_script("arguments[0].click();", btn)
    return wait.until(EC.visibility_of_element_located((By.ID, "reportReviewModal")))


def submit_review_in_modal(driver, decision_value, note_text):
    """Isi pilihan keputusan (#reviewDecisionSelect jika ada) dan catatan (#reviewNoteInput), lalu submit dan tunggu selesai."""
    wait = WebDriverWait(driver, 15)
    selects = driver.find_elements(By.ID, "reviewDecisionSelect")
    if selects:
        Select(selects[0]).select_by_value(decision_value)
    note_el = wait.until(EC.element_to_be_clickable((By.ID, "reviewNoteInput")))
    note_el.click()
    note_el.send_keys(Keys.CONTROL, "a")
    note_el.send_keys(Keys.BACKSPACE)
    note_el.send_keys(note_text)

    if note_el.get_attribute("value") != note_text:
        driver.execute_script(
            """
            const el = arguments[0];
            const val = arguments[1];
            const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
            setter.call(el, val);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            """,
            note_el,
            note_text,
        )

    wait.until(lambda d: d.find_element(By.ID, "reviewNoteInput").get_attribute("value") == note_text)

    submit_btn = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitReportReview")))
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", submit_btn)
    driver.execute_script("arguments[0].click();", submit_btn)

    # Tunggu sampai request API & reload daftar laporan selesai (tombol tidak lagi 'Menyimpan...')
    wait.until(
        lambda d: "Menyimpan..." not in d.find_element(By.ID, "btnSubmitReportReview").text
        and not d.find_element(By.ID, "btnSubmitReportReview").get_attribute("disabled")
    )
    time.sleep(0.3)


def api_create_progress_report(base_url, title, period="Triwulan III (Jul - Sep 2026)", doc="", evidence=None, status="Menunggu Review"):
    """Buat laporan PBI-19 via API untuk skenario prasyarat lengkap maupun tidak lengkap."""
    payload = {
        "title": title,
        "period": period,
        "submitDate": "12 Des 2026",
        "submittedBy": "Yayasan Hutan Lestari",
        "summary": "Ringkasan uji otomatis PBI-21",
        "doc": doc,
        "evidence": evidence if evidence is not None else [],
        "status": status,
        "notes": "",
    }
    res = requests.post(f"{base_url}/api/workspace/progressReports", json=payload, timeout=5)
    res.raise_for_status()
    data = res.json()
    time.sleep(0.5)
    wait_for_server_ready(base_url, timeout=25)
    return data

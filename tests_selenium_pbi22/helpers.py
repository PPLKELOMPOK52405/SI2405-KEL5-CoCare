import time
import json
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC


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


def login_company(driver, base_url, email="bambang@pertiwi.co.id", password="password123"):
    """Login sebagai Perusahaan (Bambang Sudiro) dan pastikan session localStorage tersimpan."""
    safe_get(driver, f"{base_url}/login", base_url)
    wait = WebDriverWait(driver, 12)
    wait.until(lambda d: d.current_url.startswith(base_url))
    try:
        email_input = wait.until(EC.presence_of_element_located((By.ID, "loginEmailInput")))
        role_btns = driver.find_elements(By.XPATH, "//button[contains(., 'Perusahaan')]")
        if role_btns:
            driver.execute_script("arguments[0].click();", role_btns[0])
        time.sleep(0.2)
        email_input.clear()
        email_input.send_keys(email)
        pwd = driver.find_element(By.ID, "loginPasswordInput")
        pwd.clear()
        pwd.send_keys(password)
        submit_btn = driver.find_element(By.XPATH, "//form//button[@type='submit']")
        driver.execute_script("arguments[0].click();", submit_btn)
        time.sleep(0.5)
    except Exception:
        pass

    user_obj = {
        "id": 1,
        "name": "Bambang Sudiro",
        "email": email,
        "role": "Perusahaan",
        "org": "PT Pertiwi Nusantara Tbk",
        "status": "Aktif",
    }
    driver.execute_script(
        f"""
        const user = {json.dumps(user_obj)};
        localStorage.setItem('cocare_user', JSON.stringify(user));
        localStorage.setItem('cocare_token', 'cocare_token_' + user.id + '_' + Date.now());
        """
    )
    time.sleep(0.3)


def open_esg_reports_dashboard(driver, base_url):
    """Buka halaman /dashboard dan tunggu panel PBI-22 (Snapshot Pelaporan & Ringkasan CSR/ESG) siap."""
    safe_get(driver, f"{base_url}/dashboard", base_url)
    wait = WebDriverWait(driver, 12)
    panel_heading = wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//h3[contains(., 'Snapshot Pelaporan') and contains(., 'CSR/ESG')]")
        )
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'start'});", panel_heading)
    time.sleep(0.4)
    return panel_heading


def open_create_snapshot_modal(driver):
    """Klik tombol Buat Snapshot CSR/ESG hingga modal form muncul."""
    wait = WebDriverWait(driver, 10)
    btn = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Buat Snapshot CSR/ESG')]"))
    )
    driver.execute_script("arguments[0].click();", btn)
    return wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//div[contains(@class, 'dash-panel') and .//h4[contains(., 'Buat Snapshot Laporan CSR/ESG')]]")
        )
    )


def fill_and_submit_snapshot_modal(driver, modal, title, period_value, program_indices=None, finalize=False, expect_close=True):
    """Isi judul, periode, dan pilihan cakupan program pada modal PBI-22 lalu simpan."""
    wait = WebDriverWait(driver, 15)
    title_input = modal.find_element(By.CSS_SELECTOR, "input[placeholder*='Laporan Ringkasan']")
    title_input.click()
    title_input.send_keys(Keys.CONTROL, "a")
    title_input.send_keys(Keys.BACKSPACE)
    title_input.send_keys(title)
    if title_input.get_attribute("value") != title:
        driver.execute_script(
            """
            const el = arguments[0];
            const val = arguments[1];
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(el, val);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            """,
            title_input,
            title,
        )
    wait.until(lambda d: title_input.get_attribute("value") == title)

    period_select = modal.find_element(By.CSS_SELECTOR, "select.form-select")
    Select(period_select).select_by_value(period_value)

    if program_indices is not None:
        checkboxes = modal.find_elements(By.CSS_SELECTOR, "input[type='checkbox']")
        for idx, cb in enumerate(checkboxes):
            should_check = idx in program_indices
            if cb.is_selected() != should_check:
                driver.execute_script("arguments[0].click();", cb)

    btn_label = "Finalkan Langsung" if finalize else "Simpan sebagai Draft"
    submit_btn = modal.find_element(By.XPATH, f".//button[contains(., '{btn_label}')]")
    driver.execute_script("arguments[0].click();", submit_btn)
    if expect_close:
        wait.until(
            lambda d: len(
                d.find_elements(
                    By.XPATH,
                    "//div[contains(@class, 'dash-panel') and .//h4[contains(., 'Buat Snapshot Laporan CSR/ESG')]]",
                )
            )
            == 0
        )
    else:
        time.sleep(0.5)


def open_snapshot_detail_by_title(driver, title):
    """Buka modal Detail Snapshot untuk laporan dengan judul tertentu."""
    wait = WebDriverWait(driver, 10)
    row = wait.until(
        EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{title}')]"))
    )
    detail_btn = row.find_element(By.XPATH, ".//button[contains(., 'Detail')]")
    driver.execute_script("arguments[0].click();", detail_btn)
    return wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, f"//div[contains(@class, 'dash-panel') and .//h4[contains(., '{title}')]]")
        )
    )

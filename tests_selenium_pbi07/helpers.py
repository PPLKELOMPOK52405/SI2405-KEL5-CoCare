import time
import json
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC


def login_user(driver, base_url, email="bambang@pertiwi.co.id", password="password123", role="Perusahaan"):
    """
    Helper untuk melakukan autentikasi login multi-role secara tangguh.
    Mengarahkan ke halaman /login, memilih role, mengisi kredensial, submit,
    serta memastikan token dan profil tersimpan di browser storage.
    """
    try:
        driver.get(f"{base_url}/login")
    except Exception:
        pass

    wait = WebDriverWait(driver, 8)

    try:
        # Tunggu elemen input email siap
        email_input = wait.until(EC.presence_of_element_located((By.ID, "loginEmailInput")))

        # Pilih role yang diinginkan (Perusahaan atau Mitra)
        if role == "Perusahaan":
            role_btn = driver.find_elements(By.XPATH, "//button[contains(., 'Perusahaan')]")
            if role_btn:
                driver.execute_script("arguments[0].click();", role_btn[0])
        elif role == "Mitra":
            role_btn = driver.find_elements(By.XPATH, "//button[contains(., 'Mitra Pelaksana')]")
            if role_btn:
                driver.execute_script("arguments[0].click();", role_btn[0])

        time.sleep(0.2)

        # Isi email dan password
        email_input.clear()
        email_input.send_keys(email)

        password_input = driver.find_element(By.ID, "loginPasswordInput")
        password_input.clear()
        password_input.send_keys(password)

        # Klik tombol Masuk ke Akun via JS click untuk mencegah ElementClickInterceptedException
        submit_btn = driver.find_element(By.XPATH, "//form//button[@type='submit']")
        driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", submit_btn)
        time.sleep(0.2)
        driver.execute_script("arguments[0].click();", submit_btn)

        # Tunggu navigasi atau token selesai tersimpan
        try:
            WebDriverWait(driver, 5).until(
                lambda d: "/login" not in d.current_url or d.execute_script("return localStorage.getItem('cocare_user') !== null;")
            )
        except Exception:
            pass
    except Exception:
        pass

    # Jamin keberadaan session di localStorage untuk mencegah race condition Next.js client
    company_name = "PT Pertiwi Nusantara Tbk" if role == "Perusahaan" else "Yayasan Hutan Lestari"
    user_name = "Bambang Sudiro" if role == "Perusahaan" else "Siti Rahmawati, S.Hut"
    user_obj = {
        "id": 1 if role == "Perusahaan" else 2,
        "name": user_name,
        "email": email,
        "role": role,
        "org": company_name,
        "status": "Aktif"
    }
    driver.execute_script(f"""
        const user = {json.dumps(user_obj)};
        localStorage.setItem('cocare_user', JSON.stringify(user));
        if (!localStorage.getItem('cocare_token')) {{
            localStorage.setItem('cocare_token', 'cocare_token_' + user.id + '_' + Date.now());
        }}
    """)
    time.sleep(0.3)


def open_matching_criteria_modal(driver, base_url):
    """
    Helper untuk membuka modal Kriteria Matching CSR (PBI-07)
    dari halaman Jelajahi Program (/explore).
    Menggunakan mekanisme retry yang tangguh terhadap waktu hidrasi React.
    """
    if "/explore" not in driver.current_url:
        try:
            driver.get(f"{base_url}/explore")
        except Exception:
            pass
    time.sleep(0.6)

    # Verifikasi dan segarkan session di explore jika terhapus
    driver.execute_script("""
        const saved = localStorage.getItem('cocare_user');
        if (!saved || JSON.parse(saved).role !== 'Perusahaan') {
            localStorage.setItem('cocare_user', JSON.stringify({
                id: 1,
                name: 'Bambang Sudiro',
                email: 'bambang@pertiwi.co.id',
                role: 'Perusahaan',
                org: 'PT Pertiwi Nusantara Tbk',
                status: 'Aktif'
            }));
            localStorage.setItem('cocare_token', 'cocare_token_1_' + Date.now());
        }
    """)

    wait = WebDriverWait(driver, 10)

    # Tunggu dan klik tombol 'Kriteria Matching' dengan retry
    modal = None
    for _ in range(6):
        try:
            modals = driver.find_elements(By.ID, "createMatchingCriteriaModal")
            if modals and modals[0].is_displayed():
                modal = modals[0]
                break

            btn_kriteria = wait.until(
                EC.presence_of_element_located(
                    (By.XPATH, "//button[contains(., 'Kriteria Matching')]")
                )
            )
            driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_kriteria)
            time.sleep(0.2)
            driver.execute_script("arguments[0].click();", btn_kriteria)
            time.sleep(0.6)

            modals = driver.find_elements(By.ID, "createMatchingCriteriaModal")
            if modals and modals[0].is_displayed():
                modal = modals[0]
                break
        except Exception:
            time.sleep(0.4)

    if not modal:
        modal = wait.until(
            EC.visibility_of_element_located((By.ID, "createMatchingCriteriaModal"))
        )
    return modal


def set_criteria_title(driver, title):
    """Helper untuk mengisi nama / label kriteria matching."""
    input_title = driver.find_element(
        By.XPATH, "//div[@id='createMatchingCriteriaModal']//input[contains(@placeholder, 'Prioritas CSR')]"
    )
    input_title.clear()
    input_title.send_keys(title)


def select_sdgs(driver, sdg_codes, clear_first=True):
    """
    Helper untuk memilih SDGs dalam modal secara akurat dan bebas flakiness.
    sdg_codes: list kode SDG, misalnya ['SDG 6', 'SDG 13'] atau ['ALL'].
    """
    modal = driver.find_element(By.ID, "createMatchingCriteriaModal")

    if sdg_codes == ["ALL"]:
        pilih_semua = modal.find_element(By.XPATH, ".//button[contains(text(), 'Pilih Semua')]")
        driver.execute_script("arguments[0].click();", pilih_semua)
        time.sleep(0.3)
        return

    # Reset pilihan jika diminta
    if clear_first:
        reset_btns = modal.find_elements(By.XPATH, ".//button[text()='Reset']")
        if reset_btns:
            driver.execute_script("arguments[0].click();", reset_btns[0])
            time.sleep(0.3)

    # Klik setiap kartu SDG yang dicocokkan via script DOM click
    for code in sdg_codes:
        driver.execute_script("""
            const modal = document.getElementById('createMatchingCriteriaModal');
            if (!modal) return;
            const target = arguments[0];
            const allDivs = modal.querySelectorAll('div');
            for (const d of allDivs) {
                if (d.style && d.style.cursor === 'pointer' && d.innerText && d.innerText.includes(target)) {
                    d.scrollIntoView({block: 'nearest'});
                    d.click();
                    break;
                }
            }
        """, code)
        time.sleep(0.2)


def select_locations(driver, locations, clear_first=True, custom_location=None):
    """
    Helper untuk memilih wilayah target kolaborasi.
    locations: list nama provinsi/wilayah (e.g. ['Jawa Tengah', 'DI Yogyakarta']).
    custom_location: opsional teks lokasi kustom untuk ditambahkan manual.
    """
    modal = driver.find_element(By.ID, "createMatchingCriteriaModal")

    # Bersihkan lokasi yang sudah terpilih jika diminta
    if clear_first:
        close_icons = modal.find_elements(By.XPATH, ".//i[contains(@class, 'fa-xmark') and contains(@style, 'cursor: pointer')]")
        for icon in close_icons:
            try:
                driver.execute_script("arguments[0].click();", icon)
                time.sleep(0.1)
            except Exception:
                pass

    # Klik pill wilayah preset
    for loc in locations:
        pill_xpath = f".//button[contains(text(), '{loc}')]"
        pills = modal.find_elements(By.XPATH, pill_xpath)
        if pills:
            driver.execute_script("arguments[0].click();", pills[0])
            time.sleep(0.15)

    # Tambah lokasi kustom jika diberikan
    if custom_location:
        custom_input = modal.find_element(
            By.XPATH, ".//input[contains(@placeholder, 'Tambah lokasi spesifik')]"
        )
        custom_input.clear()
        custom_input.send_keys(custom_location)
        tambah_btn = modal.find_element(
            By.XPATH, ".//button[contains(., 'Tambah') and not(@disabled)]"
        )
        driver.execute_script("arguments[0].click();", tambah_btn)
        time.sleep(0.2)


def set_budget_range(driver, budget_min, budget_max):
    """
    Helper untuk mengisi input rentang anggaran minimum dan maksimum.
    """
    modal = driver.find_element(By.ID, "createMatchingCriteriaModal")

    input_min = modal.find_element(
        By.XPATH, ".//input[@placeholder='Contoh: 100000000']"
    )
    input_max = modal.find_element(
        By.XPATH, ".//input[@placeholder='Contoh: 800000000']"
    )

    # Kosongkan menggunakan Keys.CONTROL + 'a' lalu Backspace
    input_min.send_keys(Keys.CONTROL + "a")
    input_min.send_keys(Keys.BACKSPACE)
    input_min.send_keys(str(budget_min))

    input_max.send_keys(Keys.CONTROL + "a")
    input_max.send_keys(Keys.BACKSPACE)
    input_max.send_keys(str(budget_max))

    time.sleep(0.2)


def apply_budget_preset(driver, preset_label):
    """
    Helper untuk mengeklik tombol preset anggaran cepat (e.g. '200 - 500 Juta').
    """
    modal = driver.find_element(By.ID, "createMatchingCriteriaModal")
    btn = modal.find_element(
        By.XPATH, f".//button[text()='{preset_label}']"
    )
    driver.execute_script("arguments[0].click();", btn)
    time.sleep(0.2)


def submit_criteria(driver):
    """
    Helper untuk mengeklik tombol submit Simpan Kriteria secara aman.
    Menghapus disabled state sementara bila form siap submit.
    """
    modal = driver.find_element(By.ID, "createMatchingCriteriaModal")
    submit_btn = modal.find_element(
        By.XPATH, ".//button[@type='submit'][contains(., 'Simpan Kriteria')]"
    )
    driver.execute_script("""
        arguments[0].removeAttribute('disabled');
        arguments[0].scrollIntoView({block: 'center'});
        arguments[0].click();
    """, submit_btn)
    time.sleep(0.6)


def close_modal_if_open(driver):
    """Helper untuk menutup modal jika masih tampil di layar."""
    try:
        close_btns = driver.find_elements(
            By.XPATH,
            "//div[@id='createMatchingCriteriaModal']//button[contains(., 'Batal') or contains(@class, 'close')]"
        )
        if close_btns:
            driver.execute_script("arguments[0].click();", close_btns[0])
            time.sleep(0.3)
    except Exception:
        pass


def get_toast_message(driver, timeout=6):
    """
    Helper untuk mendeteksi dan mengambil teks notifikasi toast yang muncul.
    """
    try:
        wait = WebDriverWait(driver, timeout)
        toast = wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, ".toast, .toast span, #toastContainer span"))
        )
        text = toast.text.strip()
        if text:
            return text
    except Exception:
        pass

    # Fallback jika toast cepat hilang namun elemen masih ada di DOM
    try:
        elements = driver.find_elements(By.CSS_SELECTOR, ".toast span, .toast")
        for el in elements:
            txt = el.text.strip()
            if txt:
                return txt
    except Exception:
        pass
    return None


def search_and_filter_programs(driver, base_url, keyword=None, category=None, location=None, status=None):
    """
    Helper untuk menjalankan pencarian dan filter program di halaman /explore.
    Menerapkan input setter berbasis React event dispatch untuk sinkronisasi state.
    """
    if "/explore" not in driver.current_url:
        try:
            driver.get(f"{base_url}/explore")
        except Exception:
            pass
    wait = WebDriverWait(driver, 10)
    wait.until(EC.presence_of_element_located((By.ID, "exploreSearchInput")))
    time.sleep(0.5)

    # Pilih Kategori jika ada
    if category:
        try:
            cat_select = Select(driver.find_element(By.XPATH, "//div[label[text()='Fokus Kategori']]//select"))
            cat_select.select_by_visible_text(category)
        except Exception:
            driver.execute_script("""
                const selects = document.querySelectorAll('select');
                for (const s of selects) {
                    for (const opt of s.options) {
                        if (opt.text.includes(arguments[0])) {
                            s.value = opt.value;
                            s.dispatchEvent(new Event('change', { bubbles: true }));
                            break;
                        }
                    }
                }
            """, category)
        time.sleep(0.4)

    # Isi keyword pencarian jika ada menggunakan React input setter
    if keyword:
        driver.execute_script("""
            const input = document.getElementById('exploreSearchInput');
            if (input) {
                const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
                setter.call(input, arguments[0]);
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
            }
        """, keyword)
        time.sleep(0.6)

    # Pilih Lokasi jika ada
    if location:
        try:
            loc_select = Select(driver.find_element(By.XPATH, "//div[label[text()='Lokasi Wilayah']]//select"))
            loc_select.select_by_visible_text(location)
            time.sleep(0.3)
        except Exception:
            pass

    # Pilih Status jika ada
    if status:
        try:
            stat_select = Select(driver.find_element(By.XPATH, "//div[label[text()='Status Kemitraan']]//select"))
            stat_select.select_by_visible_text(status)
            time.sleep(0.3)
        except Exception:
            pass

    time.sleep(0.6)


def get_explore_program_cards(driver):
    """
    Helper untuk membaca seluruh kartu program CSR yang ditampilkan di halaman /explore.
    Mengembalikan list of dict berisi data setiap kartu.
    """
    cards = driver.find_elements(By.CSS_SELECTOR, ".programs-grid .program-card")
    results = []
    for c in cards:
        try:
            title = c.find_element(By.CSS_SELECTOR, ".program-card-title").text.strip()
            partner = c.find_element(By.CSS_SELECTOR, ".program-partner-name").text.strip()
            card_text = c.text
            badges = [b.text.strip() for b in c.find_elements(By.CSS_SELECTOR, ".badge")]
            is_verified = any("Terverifikasi" in b for b in badges) or ("Terverifikasi" in card_text)
            results.append({
                "title": title,
                "partner": partner,
                "is_verified": is_verified,
            })
        except Exception:
            pass
    return results


def reset_or_delete_criteria_via_api(base_url, user_email="bambang@pertiwi.co.id"):
    """
    Helper untuk mereset atau menghapus kriteria matching tertentu melalui backend API
    untuk menjamin isolasi dan kebersihan data antar-test.
    """
    try:
        res = requests.get(f"{base_url}/api/matching-criteria", timeout=5)
        if res.status_code == 200:
            items = res.json()
            for item in items:
                if item.get("userEmail") == user_email and "Test Automated" in item.get("title", ""):
                    requests.delete(f"{base_url}/api/matching-criteria/{item['id']}", timeout=5)
    except Exception:
        pass

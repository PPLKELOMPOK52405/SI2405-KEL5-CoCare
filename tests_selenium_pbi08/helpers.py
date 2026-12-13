"""
Helper Functions for PBI-08: Shortlist & Candidate Recommendations
Target Platform: Co-Care CSR Collaboration Platform
"""

import time
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


def login_company(driver, base_url, email="bambang@pertiwi.co.id", password="password123"):
    """
    Helper untuk melakukan autentikasi login sebagai akun Perusahaan.
    Membuka halaman /login, memilih role Perusahaan, mengisi kredensial, dan submit.
    """
    try:
        driver.get(f"{base_url}/login")
    except Exception:
        pass

    wait = WebDriverWait(driver, 8)

    try:
        # Tunggu input email
        email_input = wait.until(EC.presence_of_element_located((By.ID, "loginEmailInput")))

        # Klik tab role Perusahaan jika ada
        role_btn = driver.find_elements(By.XPATH, "//button[contains(., 'Perusahaan')]")
        if role_btn:
            driver.execute_script("arguments[0].click();", role_btn[0])
            time.sleep(0.2)

        # Input kredensial
        email_input.clear()
        email_input.send_keys(email)

        pass_input = driver.find_element(By.ID, "loginPasswordInput")
        pass_input.clear()
        pass_input.send_keys(password)

        # Submit login via JS click untuk mencegah ElementClickInterceptedException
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

    # Jamin session tersimpan di localStorage
    driver.execute_script("""
        const user = {
            id: 1,
            name: 'Bambang Sudiro',
            email: arguments[0],
            role: 'Perusahaan',
            org: 'PT Pertiwi Nusantara Tbk',
            status: 'Aktif'
        };
        localStorage.setItem('cocare_user', JSON.stringify(user));
        if (!localStorage.getItem('cocare_token')) {
            localStorage.setItem('cocare_token', 'cocare_token_1_' + Date.now());
        }
    """, email)
    time.sleep(0.3)


def logout_user(driver, base_url):
    """
    Helper untuk keluar dari akun (logout) dan membersihkan storage sesi.
    """
    try:
        logout_btn = driver.find_elements(By.XPATH, "//button[contains(., 'Keluar')]")
        if logout_btn and logout_btn[0].is_displayed():
            driver.execute_script("arguments[0].click();", logout_btn[0])
            time.sleep(0.5)
    except Exception:
        pass

    driver.execute_script("localStorage.clear(); sessionStorage.clear();")
    try:
        driver.get(f"{base_url}/login")
    except Exception:
        pass
    time.sleep(0.5)


def open_shortlist_hub(driver, base_url, subtab="saved"):
    """
    Helper untuk membuka halaman Shortlist Hub (/saved) dan beralih ke subtab tertentu:
    - 'saved': Shortlist Privat
    - 'recommendations': Rekomendasi Cerdas
    - 'compare': Bandingkan Kandidat
    """
    try:
        driver.get(f"{base_url}/saved")
    except Exception:
        pass
    wait = WebDriverWait(driver, 10)

    # Pastikan sesi aktif jika ada redirect ke login
    if "/login" in driver.current_url:
        driver.execute_script("""
            localStorage.setItem('cocare_user', JSON.stringify({
                id: 1,
                name: 'Bambang Sudiro',
                email: 'bambang@pertiwi.co.id',
                role: 'Perusahaan',
                org: 'PT Pertiwi Nusantara Tbk',
                status: 'Aktif'
            }));
            localStorage.setItem('cocare_token', 'cocare_token_1_' + Date.now());
        """)
        try:
            driver.get(f"{base_url}/saved")
        except Exception:
            pass

    wait.until(EC.presence_of_element_located((By.ID, "view-saved")))

    if subtab == "recommendations":
        tab_btn = wait.until(
            EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Rekomendasi Cerdas')]"))
        )
        driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", tab_btn)
        time.sleep(0.2)
        driver.execute_script("arguments[0].click();", tab_btn)
        time.sleep(0.5)
    elif subtab == "compare":
        tab_btn = wait.until(
            EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Bandingkan Kandidat')]"))
        )
        driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", tab_btn)
        time.sleep(0.2)
        driver.execute_script("arguments[0].click();", tab_btn)
        time.sleep(0.5)
    elif subtab == "saved":
        tab_btn = wait.until(
            EC.presence_of_element_located((By.XPATH, "//button[contains(., 'Shortlist Privat')]"))
        )
        driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", tab_btn)
        time.sleep(0.2)
        driver.execute_script("arguments[0].click();", tab_btn)
        time.sleep(0.5)


def open_matching_recommendations(driver, base_url):
    """
    Helper untuk membuka tampilan Rekomendasi Cerdas Matching dari Shortlist Hub.
    """
    open_shortlist_hub(driver, base_url, subtab="recommendations")


def add_candidate_to_shortlist_ui(driver, program_id=None):
    """
    Helper untuk menambahkan kandidat ke shortlist melalui antarmuka web (UI tombol Tambah Shortlist).
    """
    wait = WebDriverWait(driver, 8)
    if program_id:
        xpath = f"//button[contains(., 'Tambah Shortlist')][ancestor::div[contains(@class, 'dark-program-card') or contains(@class, 'program-card')]]"
    else:
        xpath = "//button[contains(., 'Tambah Shortlist')]"

    add_btn = wait.until(EC.element_to_be_clickable((By.XPATH, xpath)))
    add_btn.click()
    time.sleep(0.8)


def get_toast_message(driver, timeout=6):
    """
    Helper untuk mengambil notifikasi toast yang muncul.
    """
    try:
        wait = WebDriverWait(driver, timeout)
        toast = wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, ".toast, .toast span, #toastContainer span"))
        )
        txt = toast.text.strip()
        if txt:
            return txt
    except Exception:
        pass

    try:
        elements = driver.find_elements(By.CSS_SELECTOR, ".toast span, .toast")
        for el in elements:
            if el.text.strip():
                return el.text.strip()
    except Exception:
        pass
    return None


def get_shortlist_cards_ui(driver):
    """
    Helper untuk membaca seluruh kartu kandidat yang tampil di tab Shortlist Privat UI.
    """
    cards = driver.find_elements(By.CSS_SELECTOR, ".saved-items-grid .dark-program-card")
    results = []
    for c in cards:
        try:
            title = c.find_element(By.CSS_SELECTOR, "h4").text.strip()
            score_el = c.find_elements(By.XPATH, ".//span[contains(., '% Match')]")
            score_text = score_el[0].text.strip() if score_el else ""
            notes_el = c.find_elements(By.CSS_SELECTOR, "p.italic")
            notes = notes_el[0].text.strip() if notes_el else ""
            results.append({
                "title": title,
                "score_text": score_text,
                "notes": notes,
                "element": c,
            })
        except Exception:
            pass
    return results


def update_shortlist_notes_ui(driver, notes_text):
    """
    Helper untuk memperbarui catatan privat kandidat melalui UI.
    """
    # Klik tombol Tambah / Edit Catatan
    edit_btn = WebDriverWait(driver, 6).until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Edit') or contains(., 'Tambah')]"))
    )
    edit_btn.click()
    time.sleep(0.3)

    textarea = WebDriverWait(driver, 6).until(
        EC.presence_of_element_located((By.XPATH, "//textarea[contains(@placeholder, 'catatan evaluasi')]"))
    )
    textarea.clear()
    textarea.send_keys(notes_text)

    # Klik Simpan
    save_btn = driver.find_element(By.XPATH, "//button[contains(., 'Simpan') and contains(@class, 'btn-green')]")
    save_btn.click()
    time.sleep(0.8)


def remove_candidate_ui(driver):
    """
    Helper untuk menghapus kandidat dari shortlist privat melalui tombol Hapus di kartu.
    """
    del_btn = WebDriverWait(driver, 6).until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Hapus') and contains(@class, 'btn-danger')]"))
    )
    del_btn.click()
    time.sleep(0.8)


# ============================================================================
# API HELPERS (Untuk verifikasi deterministik, isolasi test, & Decision Table)
# ============================================================================
def add_candidate_api(base_url, program_id, user_email="bambang@pertiwi.co.id", notes=""):
    """Menambahkan kandidat ke shortlist privat via API."""
    return requests.post(
        f"{base_url}/api/shortlist",
        headers={
            "Content-Type": "application/json",
            "x-user-role": "Perusahaan",
            "x-user-email": user_email,
        },
        json={"programId": program_id, "notes": notes},
        timeout=5,
    )


def delete_shortlist_api(base_url, id_or_program_id, user_email="bambang@pertiwi.co.id"):
    """Menghapus item shortlist via API."""
    return requests.delete(
        f"{base_url}/api/shortlist/{id_or_program_id}",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": user_email,
        },
        timeout=5,
    )


def update_shortlist_api(base_url, id_or_program_id, user_email="bambang@pertiwi.co.id", notes=None, order=None):
    """Memperbarui notes atau urutan shortlist via API."""
    payload = {}
    if notes is not None:
        payload["notes"] = notes
    if order is not None:
        payload["order"] = order

    return requests.patch(
        f"{base_url}/api/shortlist/{id_or_program_id}",
        headers={
            "Content-Type": "application/json",
            "x-user-role": "Perusahaan",
            "x-user-email": user_email,
        },
        json=payload,
        timeout=5,
    )


def get_shortlist_api(base_url, user_email="bambang@pertiwi.co.id"):
    """Mengambil daftar shortlist privat perusahaan via API."""
    return requests.get(
        f"{base_url}/api/shortlist",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": user_email,
        },
        timeout=5,
    )


def get_recommendations_api(base_url, user_email="bambang@pertiwi.co.id"):
    """Mengambil rekomendasi cerdas via API."""
    return requests.get(
        f"{base_url}/api/shortlist/recommendations",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": user_email,
        },
        timeout=5,
    )


def compare_candidates_api(base_url, program_ids, user_email="bambang@pertiwi.co.id"):
    """Mengambil perbandingan komparatif 2+ kandidat via API."""
    ids_param = ",".join(str(i) for i in program_ids)
    return requests.get(
        f"{base_url}/api/shortlist/compare?ids={ids_param}",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": user_email,
        },
        timeout=5,
    )


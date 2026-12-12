import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

# URL lokal aplikasi Co-Care
BASE_URL = "http://localhost:3000"

# 1. Fixture: Setup & Teardown Browser Chrome
@pytest.fixture
def driver():
    options = webdriver.ChromeOptions()
    # options.add_argument("--headless=new")  # Aktifkan jika ingin berjalan di background tanpa membuka window
    options.add_argument("--start-maximized")
    
    d = webdriver.Chrome(options=options)
    d.get(f"{BASE_URL}/login")
    yield d
    d.quit()

# 2. Fungsi Pembantu: Mengisi Input React Tanpa Mengubah Source Code
def clear_and_type(element, value):
    """
    Menghapus teks default pada input React (Ctrl+A -> Backspace)
    lalu mengetikkan teks baru.
    """
    element.send_keys(Keys.CONTROL + "a")
    element.send_keys(Keys.BACKSPACE)
    if value:
        element.send_keys(value)

def login(driver, email, password):
    wait = WebDriverWait(driver, 10)
    
    # Menemukan input email berdasarkan ID asli (#loginEmailInput)
    email_input = wait.until(
        EC.visibility_of_element_located((By.ID, "loginEmailInput"))
    )
    clear_and_type(email_input, email)
    
    # Menemukan input password berdasarkan ID asli (#loginPasswordInput)
    password_input = driver.find_element(By.ID, "loginPasswordInput")
    clear_and_type(password_input, password)
    
    # Klik tombol Masuk
    submit_btn = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")
    submit_btn.click()

# 3. Test Cases (Menjalankan Kasus Valid, Password Salah, Email Belum Terdaftar, & Email Kosong)
@pytest.mark.parametrize("email,password,expected,expected_path", [
    # TC-01: Valid Perusahaan -> Redirect ke Dashboard
    ("bambang@pertiwi.co.id", "password123", "success", "/dashboard"),
    
    # TC-02: Password Salah -> Muncul pesan error
    ("bambang@pertiwi.co.id", "passwordsalah", "error", None),
    
    # TC-03: Email Belum Terdaftar -> Muncul pesan error
    ("tidakada@cocare.id", "password123", "error", None),
    
    # TC-04: Email Kosong -> Validasi form (HTML5 required atau alert)
    ("", "password123", "error", None),
], ids=["TC-01_Valid_Perusahaan", "TC-02_Password_Salah", "TC-03_Email_Tidak_Terdaftar", "TC-04_Email_Kosong"])
def test_login(driver, email, password, expected, expected_path):
    login(driver, email, password)
    
    if expected == "success":
        # Verifikasi berhasil redirect ke halaman dashboard Co-Care
        WebDriverWait(driver, 10).until(EC.url_contains(expected_path))
        assert expected_path in driver.current_url
    else:
        # Verifikasi pesan error muncul di halaman ATAU terdeteksi validasi input kosong
        has_error = False
        
        # 1. Cek banner error bawaan UI (#FEF2F2 / ikon warning) atau notifikasi toast
        try:
            error_el = WebDriverWait(driver, 3).until(
                EC.visibility_of_element_located((
                    By.CSS_SELECTOR, 
                    ".toast, div[style*='FEF2F2'], i.fa-triangle-exclamation + span"
                ))
            )
            if error_el and len(error_el.text.strip()) > 0:
                has_error = True
        except Exception:
            pass
        
        # 2. Cek validasi HTML5 bawaan browser jika input kosong
        if not has_error:
            invalid_inputs = driver.find_elements(By.CSS_SELECTOR, "input:invalid")
            if invalid_inputs:
                validation_msg = invalid_inputs[0].get_attribute("validationMessage")
                if validation_msg and len(validation_msg.strip()) > 0:
                    has_error = True
                    
        assert has_error, "Seharusnya muncul pesan error atau validasi input di halaman"


# 4. (Opsional) Uji Login Super Admin (/admin/login) Tanpa Mengubah Apapun di Kode Asli
def test_admin_login():
    """Menguji login akun Super Admin langsung ke /admin/login."""
    options = webdriver.ChromeOptions()
    options.add_argument("--start-maximized")
    driver = webdriver.Chrome(options=options)
    
    try:
        driver.get(f"{BASE_URL}/admin/login")
        wait = WebDriverWait(driver, 10)
        
        # Menggunakan ID asli halaman admin (#adminEmail & #adminPassword)
        admin_email = wait.until(EC.visibility_of_element_located((By.ID, "adminEmail")))
        clear_and_type(admin_email, "admin@cocare.id")
        
        admin_pass = driver.find_element(By.ID, "adminPassword")
        clear_and_type(admin_pass, "password123")
        
        driver.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
        
        # Verifikasi redirect ke dashboard /admin
        wait.until(EC.url_contains("/admin"))
        assert "/admin" in driver.current_url
    finally:
        driver.quit()


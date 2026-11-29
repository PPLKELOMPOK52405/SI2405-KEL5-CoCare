import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

@pytest.fixture
def driver():
    d = webdriver.Chrome()
    d.get("http://localhost:3000/login")
    yield d
    d.quit()

def login(driver, email, password):
    # Coba cari input email dengan berbagai kemungkinan selector (Name, ID, atau Type)
    email_input = None
    selectors = [
        (By.NAME, "email"),
        (By.ID, "email"),
        (By.CSS_SELECTOR, "input[type='email']"),
        (By.CSS_SELECTOR, "input[placeholder*='email' i]")
    ]
    
    for locator in selectors:
        try:
            email_input = WebDriverWait(driver, 3).until(
                EC.visibility_of_element_located(locator)
            )
            break
        except:
            continue
            
    if not email_input:
        raise Exception("Kotak input email tidak ditemukan di halaman login!")

    email_input.clear()
    if email != "":
        email_input.send_keys(email)
    
    # Cari input password dengan cara yang sama
    password_input = None
    pass_selectors = [
        (By.NAME, "password"),
        (By.ID, "password"),
        (By.CSS_SELECTOR, "input[type='password']")
    ]
    
    for locator in pass_selectors:
        try:
            password_input = driver.find_element(*locator)
            break
        except:
            continue
            
    if password_input:
        password_input.clear()
        if password != "":
            password_input.send_keys(password)
        
    # Klik tombol submit / masuk
    driver.find_element(By.CSS_SELECTOR, "button[type='submit'], button.btn-primary").click()

@pytest.mark.parametrize("email,password,expected", [
    ("bambang@pertiwi.co.id", "password123", "success"),
    ("bambang@pertiwi.co.id", "salahsih", "error"),
    ("", "password123", "error"),
], ids=["TC-01", "TC-02", "TC-03"])
def test_login(driver, email, password, expected):
    login(driver, email, password)
    
    if expected == "success":
        WebDriverWait(driver, 10).until(EC.url_contains("/dashboard"))
        assert "/dashboard" in driver.current_url
    else:
        pesan_error = WebDriverWait(driver, 10).until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, ".text-red-500, [role='alert'], .error-message, span, p, div.error"))
        ).text
        assert len(pesan_error) > 0
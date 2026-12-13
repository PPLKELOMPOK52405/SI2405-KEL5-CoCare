import sys
import os
import pytest

# Pastikan root directory dan folder tests terdaftar di sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager


def pytest_addoption(parser):
    """Menambahkan opsi command line pytest secara aman."""
    try:
        parser.addoption(
            "--base-url",
            action="store",
            default="http://localhost:3000",
            help="Base URL aplikasi Co-Care (default: http://localhost:3000)",
        )
    except ValueError:
        pass

    try:
        parser.addoption(
            "--headless",
            action="store_true",
            default=False,
            help="Jalankan Chrome dalam mode headless (tanpa GUI)",
        )
    except ValueError:
        pass


@pytest.fixture(scope="session")
def base_url(request):
    """Fixture untuk menyediakan base URL aplikasi."""
    return request.config.getoption("--base-url").rstrip("/")


@pytest.fixture(scope="function")
def driver(request):
    """
    Fixture setup dan teardown Selenium WebDriver.
    Menyiapkan browser Chrome, mengonfigurasi opsi headless, pageLoadStrategy eager,
    dan menutup browser secara otomatis setelah setiap test case selesai.
    """
    is_headless = request.config.getoption("--headless")

    chrome_options = Options()
    if is_headless:
        chrome_options.add_argument("--headless=new")
    chrome_options.add_argument("--window-size=1920,1080")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")
    chrome_options.add_argument("--disable-notifications")
    chrome_options.add_argument("--disable-extensions")
    chrome_options.add_argument("--disable-blink-features=AutomationControlled")
    chrome_options.page_load_strategy = "eager"

    service = Service(ChromeDriverManager().install())
    web_driver = webdriver.Chrome(service=service, options=chrome_options)
    web_driver.set_page_load_timeout(25)
    web_driver.set_script_timeout(25)
    web_driver.implicitly_wait(5)

    yield web_driver

    # Teardown
    try:
        web_driver.quit()
    except Exception:
        pass

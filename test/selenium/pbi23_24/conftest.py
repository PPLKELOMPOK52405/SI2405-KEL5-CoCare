import os
import re
import time
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.common.exceptions import WebDriverException
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.edge.options import Options as EdgeOptions
from screen_video import start_screen_recording, stop_screen_recording


ROOT_DIR = Path(__file__).resolve().parents[3]
SCREENSHOT_DIR = ROOT_DIR / "test" / "selenium" / "screenshots"
UPLOAD_DIR = ROOT_DIR / "data" / "uploads" / "trust-safety"
DOWNLOAD_DIR = ROOT_DIR / "data" / "test-downloads" / "trust-safety"


def _reset_state(driver):
    """Reset state through the same browser origin used by the E2E test."""
    result = driver.execute_async_script(
        """
        const done = arguments[arguments.length - 1];
        fetch('/api/state/reset', { method: 'POST' })
          .then(async (response) => {
            const body = await response.json().catch(() => ({}));
            done({ status: response.status, body });
          })
          .catch((error) => done({ status: 0, error: String(error) }));
        """
    )
    if result.get("status") != 200:
        raise RuntimeError(f"Gagal reset seed pengujian: {result}")
    time.sleep(0.3)


def _navigate(driver, url, attempts=5):
    last_error = None
    for attempt in range(attempts):
        try:
            driver.get(url)
            return
        except WebDriverException as error:
            last_error = error
            if attempt == attempts - 1:
                raise
            time.sleep(1)
    raise last_error


def _chrome_options(headed):
    options = ChromeOptions()
    if not headed:
        options.add_argument("--headless=new")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1920,1080")
    options.add_argument("--log-level=3")
    options.add_argument("--remote-allow-origins=*")
    options.add_experimental_option(
        "prefs",
        {
            "download.default_directory": str(DOWNLOAD_DIR),
            "download.prompt_for_download": False,
            "download.directory_upgrade": True,
            "safebrowsing.enabled": True,
        },
    )
    return options


def _edge_options(headed):
    options = EdgeOptions()
    if not headed:
        options.add_argument("--headless=new")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--window-size=1920,1080")
    options.add_argument("--log-level=3")
    options.add_experimental_option(
        "prefs",
        {
            "download.default_directory": str(DOWNLOAD_DIR),
            "download.prompt_for_download": False,
        },
    )
    return options


@pytest.fixture
def driver(request, base_url):
    """
    Browser fixture khusus PBI-23/24.

    Gunakan ``--headed --browser chrome`` agar seluruh langkah terlihat di
    jendela Chrome. Tanpa ``--headed``, pengujian berjalan headless untuk CI.
    """
    headed = bool(request.config.getoption("--headed"))
    browser_name = (request.config.getoption("--browser") or "chrome").lower()
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    uploads_before = {item.name for item in UPLOAD_DIR.iterdir() if item.is_file()}

    if browser_name == "edge":
        browser = webdriver.Edge(options=_edge_options(headed))
    else:
        browser = webdriver.Chrome(options=_chrome_options(headed))

    browser.implicitly_wait(1)
    browser.set_page_load_timeout(30)
    browser.set_script_timeout(30)
    _navigate(browser, base_url)
    _reset_state(browser)
    browser.execute_script("window.localStorage.clear();")
    recorder = None
    video_path = None
    if headed and browser_name == "chrome":
        recorder, video_path = start_screen_recording(request.node.name, browser)

    yield browser

    safe_name = re.sub(r'[<>:"/\\|?*]+', "_", request.node.name)
    screenshot_path = SCREENSHOT_DIR / f"bukti_{safe_name}.png"
    try:
        browser.save_screenshot(str(screenshot_path))
        print(f"\n[EVIDENSI] Screenshot tersimpan: {screenshot_path}")
    except Exception as error:
        print(f"\n[WARN] Screenshot gagal dibuat: {error}")

    stop_screen_recording(recorder, video_path)

    try:
        _navigate(browser, base_url)
        _reset_state(browser)
    except Exception as error:
        print(f"\n[WARN] Reset teardown gagal: {error}")
    finally:
        browser.quit()

    # Bukti upload yang dibuat Selenium tidak boleh tertinggal sebagai data runtime.
    for item in UPLOAD_DIR.iterdir():
        if item.is_file() and item.name not in uploads_before:
            for attempt in range(3):
                try:
                    item.unlink()
                    break
                except OSError as error:
                    if attempt == 2:
                        print(f"\n[WARN] Bukti test gagal dibersihkan: {item} ({error})")
                    else:
                        time.sleep(0.25)

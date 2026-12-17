"""PBI-13/14 browser flows using an isolated database and private upload directory.
Run npm run build, then npm run test:collaboration:ui.
"""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import time
import urllib.request

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.edge.options import Options
from selenium.webdriver.support.ui import WebDriverWait

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture
def browser(tmp_path):
    assert (ROOT / ".next" / "BUILD_ID").exists(), "Run npm run build first"
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
    base = f"http://127.0.0.1:{port}"
    env = {**os.environ, "PORT": str(port), "NODE_ENV": "production",
           "DB_FILE": str(tmp_path / "db.json"),
           "COLLAB_UPLOAD_DIR": str(tmp_path / "uploads")}
    with (tmp_path / "server.log").open("w") as log:
        process = subprocess.Popen([shutil.which("node"), "server.js", "--prod"], cwd=ROOT,
                                   env=env, stdout=log, stderr=subprocess.STDOUT)
        driver = None
        try:
            for _ in range(120):
                assert process.poll() is None, (tmp_path / "server.log").read_text()
                try:
                    urllib.request.urlopen(base + "/api/health", timeout=1).close()
                    break
                except OSError:
                    time.sleep(.5)
            else:
                pytest.fail("Server did not start")
            options = Options()
            options.add_argument("--headless=new")
            options.add_argument("--window-size=1400,1000")
            options.add_experimental_option("prefs", {"download.default_directory": str(tmp_path),
                                                      "download.prompt_for_download": False})
            driver = webdriver.Edge(options=options)
            driver.set_script_timeout(20)
            yield driver, base, tmp_path
        finally:
            if driver:
                driver.quit()
            process.terminate()
            process.wait(timeout=20)


def wait(driver, selector):
    return WebDriverWait(driver, 20).until(
        lambda d: next((e for e in d.find_elements(By.CSS_SELECTOR, selector) if e.is_displayed()), False))


def click(driver, label, scope=""):
    button = WebDriverWait(driver, 20).until(lambda d: next(
        (b for b in d.find_elements(By.CSS_SELECTOR, f"{scope} button")
         if b.text.strip() == label and b.is_displayed() and b.is_enabled()), False))
    driver.execute_script("arguments[0].scrollIntoView({block:'center',behavior:'instant'})", button)
    button.click()


def fill(driver, selector, value):
    element = wait(driver, selector)
    driver.execute_script("""
      const element = arguments[0];
      const prototype = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, arguments[1]);
      element.dispatchEvent(new Event('input', {bubbles:true}));
      element.dispatchEvent(new Event('change', {bubbles:true}));
    """, element, value)


def login(driver, base, email):
    request = urllib.request.Request(base + "/api/auth/login",
        data=json.dumps({"email": email, "password": "password123"}).encode(),
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(request) as response:
        auth = json.load(response)
    driver.get(base + "/login")
    driver.execute_script("""
      localStorage.setItem('cocare_token', arguments[0]);
      localStorage.setItem('cocare_user', JSON.stringify(arguments[1]));
    """, auth["token"], auth["user"])
    driver.get(base + "/workspace")
    wait(driver, ".ws-tab-btn")


def wait_text(driver, selector, text):
    WebDriverWait(driver, 20).until(lambda d: text in d.find_element(By.CSS_SELECTOR, selector).text)


def test_meetings_and_messages_end_to_end(browser):
    driver, base, directory = browser
    login(driver, base, "bambang@pertiwi.co.id")
    click(driver, "Jadwal Koordinasi")
    click(driver, "Buat Jadwal Pertemuan")
    fill(driver, ".collab-dialog textarea", "Koordinasi E2E")
    fill(driver, ".collab-dialog input[type=datetime-local]", "2099-05-01T09:00")
    dates = driver.find_elements(By.CSS_SELECTOR, ".collab-dialog input[type=datetime-local]")
    driver.execute_script("""
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(arguments[0], '2099-05-01T10:00');
      arguments[0].dispatchEvent(new Event('input', {bubbles:true}));
    """, dates[1])
    checkboxes = driver.find_elements(By.CSS_SELECTOR, ".collab-participants input")
    checkboxes[0].click()
    checkboxes[1].click()
    click(driver, "Simpan Jadwal")
    wait_text(driver, ".collab-meetings", "Koordinasi E2E")
    click(driver, "Ubah", ".collab-meetings")
    fill(driver, ".collab-dialog textarea", "Koordinasi E2E diperbarui")
    click(driver, "Simpan Jadwal")
    wait_text(driver, ".collab-meetings", "Koordinasi E2E diperbarui")

    login(driver, base, "siti@hutanlestari.org")
    click(driver, "Jadwal Koordinasi")
    wait_text(driver, ".collab-meetings", "Koordinasi E2E diperbarui")
    click(driver, "Batalkan", ".collab-meetings")
    fill(driver, ".collab-dialog textarea", "Penundaan koordinasi")
    click(driver, "Konfirmasi Pembatalan")
    wait_text(driver, ".collab-meetings", "Dibatalkan")
    click(driver, "Detail & Riwayat")
    wait_text(driver, ".collab-history", "Jadwal diperbarui")
    click(driver, "×", ".collab-dialog")

    click(driver, "Pesan & Lampiran")
    fill(driver, "#wsChatInput", "Pesan koordinasi E2E")
    file = directory / "koordinasi.pdf"
    file.write_bytes(b"%PDF-1.4\n%%EOF")
    driver.find_element(By.CSS_SELECTOR, ".collab-composer input[type=file]").send_keys(str(file))
    click(driver, "Kirim Pesan")
    wait_text(driver, ".collab-thread", "Pesan koordinasi E2E")
    click(driver, "Edit", ".collab-thread")
    fill(driver, ".collab-dialog textarea", "Pesan E2E diperbarui")
    click(driver, "Simpan Perubahan")
    wait_text(driver, ".collab-thread", "Pesan E2E diperbarui")
    driver.refresh()
    click(driver, "Pesan & Lampiran")
    wait_text(driver, ".collab-thread", "Pesan E2E diperbarui")

    login(driver, base, "bambang@pertiwi.co.id")
    click(driver, "Pesan & Lampiran")
    wait_text(driver, ".collab-thread", "Pesan E2E diperbarui")
    assert not [b for b in driver.find_elements(By.CSS_SELECTOR, ".collab-thread button") if b.text == "Edit"]
    downloaded = directory / "koordinasi (1).pdf"
    wait(driver, ".collab-file").click()
    WebDriverWait(driver, 15).until(lambda _: downloaded.exists())
    assert downloaded.read_bytes() == file.read_bytes()

    driver.execute_cdp_cmd("Emulation.setDeviceMetricsOverride",
        {"width": 390, "height": 844, "deviceScaleFactor": 1, "mobile": True})
    driver.execute_script("document.querySelector('.collab-panel').scrollIntoView({behavior:'instant'})")
    overflow = driver.execute_script("""
      const panel = document.querySelector('.collab-panel');
      const bound = panel.getBoundingClientRect().right;
      return {
        panel: [panel.clientWidth, panel.scrollWidth],
        elements: [...panel.querySelectorAll('*')].map((el) => {
          const box = el.getBoundingClientRect();
          return [el.tagName, el.className, el.clientWidth, el.scrollWidth, Math.round(box.right - bound)];
        }).filter((item) => item[3] > item[2] + 1 || item[4] > 1),
      };
    """)
    assert overflow["panel"][1] <= overflow["panel"][0] + 1, overflow
    click(driver, "Hapus", ".collab-thread")
    fill(driver, ".collab-dialog textarea", "Selesai diuji")
    click(driver, "Konfirmasi Hapus")
    wait_text(driver, ".collab-thread", "Pesan ini telah dihapus")
    assert not driver.find_elements(By.CSS_SELECTOR, ".collab-file")
    click(driver, "Riwayat", ".collab-thread")
    wait_text(driver, ".collab-history", "Pesan koordinasi E2E")
    wait_text(driver, ".collab-history", "Pesan dihapus")

import os
import re
import urllib.request
import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.edge.options import Options as EdgeOptions


def pytest_addoption(parser):
    parser.addoption(
        "--base-url",
        action="store",
        default=None,
        help="Base URL of application",
    )
    parser.addoption(
        "--headed",
        action="store_true",
        default=False,
        help="Run browser in visible/headed mode",
    )
    parser.addoption(
        "--browser",
        action="store",
        default="chrome",
        help="Browser to run tests on: chrome or edge",
    )


def is_cocare_active(url):
    try:
        req = urllib.request.Request(f"{url}/api/users", headers={"User-Agent": "CoCareSeleniumRunner"})
        with urllib.request.urlopen(req, timeout=1.5) as res:
            return res.status == 200
    except Exception:
        return False


@pytest.fixture(scope="session")
def base_url(request):
    explicit_url = request.config.getoption("--base-url")
    if explicit_url:
        return explicit_url.rstrip("/")

    env_url = os.environ.get("BASE_URL")
    if env_url:
        return env_url.rstrip("/")

    # Otomatis mendeteksi port Co-Care yang sedang aktif (3000 atau 3001)
    for candidate in ["http://localhost:3000", "http://localhost:3001"]:
        if is_cocare_active(candidate):
            return candidate

    return "http://localhost:3000"


@pytest.fixture(scope="function")
def driver(request):
    headed = request.config.getoption("--headed")
    browser_pref = (request.config.getoption("--browser") or "chrome").lower()
    driver_instance = None

    if browser_pref == "edge":
        edge_opts = EdgeOptions()
        if not headed:
            edge_opts.add_argument("--headless=new")
        edge_opts.add_argument("--no-sandbox")
        edge_opts.add_argument("--disable-dev-shm-usage")
        edge_opts.add_argument("--disable-gpu")
        edge_opts.add_argument("--window-size=1400,900")
        driver_instance = webdriver.Edge(options=edge_opts)
    else:
        try:
            chrome_opts = ChromeOptions()
            if not headed:
                chrome_opts.add_argument("--headless=new")
            chrome_opts.add_argument("--no-sandbox")
            chrome_opts.add_argument("--disable-dev-shm-usage")
            chrome_opts.add_argument("--disable-gpu")
            chrome_opts.add_argument("--window-size=1400,900")
            driver_instance = webdriver.Chrome(options=chrome_opts)
        except Exception:
            edge_opts = EdgeOptions()
            if not headed:
                edge_opts.add_argument("--headless=new")
            edge_opts.add_argument("--no-sandbox")
            edge_opts.add_argument("--disable-dev-shm-usage")
            edge_opts.add_argument("--disable-gpu")
            edge_opts.add_argument("--window-size=1400,900")
            driver_instance = webdriver.Edge(options=edge_opts)

    driver_instance.implicitly_wait(5)
    yield driver_instance
    try:
        driver_instance.quit()
    except Exception:
        pass


def pytest_collection_modifyitems(config, items):
    """
    Enables searching by TC-01, TC-02, TC_01, TC_02 with `pytest -k TC-02`.
    """
    for item in items:
        m = re.search(r"TC_?(\d+)", item.name, re.IGNORECASE)
        if m:
            num = m.group(1).zfill(2)
            item.add_marker(f"TC-{num}")
            item.add_marker(f"TC_{num}")
            item.add_marker(f"TC{num}")


def pytest_report_teststatus(report, config):
    """
    Customize output to display 'TC-XX PASSED' format in verbose mode.
    """
    if report.when == "call" and config.getoption("verbose") > 0:
        node_id = report.nodeid
        m = re.search(r"TC_?(\d+)", node_id, re.IGNORECASE)
        tc_code = f"TC-{m.group(1).zfill(2)}" if m else "TC"

        if report.passed:
            return "passed", "P", f"{tc_code} PASSED"
        elif report.failed:
            return "failed", "F", f"{tc_code} FAILED"
        elif report.skipped:
            return "skipped", "s", f"{tc_code} SKIPPED"

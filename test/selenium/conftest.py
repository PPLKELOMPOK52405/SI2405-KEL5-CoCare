import os
import re
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

import pytest
from selenium.common.exceptions import TimeoutException
from selenium import webdriver
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.edge.options import Options as EdgeOptions


def pytest_addoption(parser):
    parser.addoption(
        "--headless",
        action="store_true",
        default=False,
        help="Run the Selenium browser without a visible window",
    )
    parser.addoption(
        "--headed",
        action="store_true",
        default=False,
        help="Compatibility option; Selenium runs headed by default",
    )
    parser.addoption(
        "--browser",
        action="store",
        default="edge",
        help="Browser to run tests on: edge or chrome",
    )


def _reserve_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def _health_check(url):
    try:
        with urllib.request.urlopen(f"{url}/api/health", timeout=2) as response:
            return response.status == 200
    except (OSError, TimeoutError):
        return False


@pytest.fixture(scope="session")
def base_url():
    project_root = Path(__file__).resolve().parents[2]
    if not (project_root / ".next" / "BUILD_ID").is_file():
        raise pytest.UsageError("Run `npm run build` before the isolated Selenium test suite.")

    port = _reserve_port()
    url = f"http://127.0.0.1:{port}"
    temp_dir = tempfile.TemporaryDirectory(prefix="cocare-pbi17-selenium-")
    log_file = Path(temp_dir.name) / "server.log"
    log_stream = log_file.open("w", encoding="utf-8")
    environment = os.environ.copy()
    environment.update(
        {
            "DB_FILE": str(Path(temp_dir.name) / "pbi17-e2e-db.json"),
            "NODE_ENV": "production",
            "PORT": str(port),
            "NEXT_TELEMETRY_DISABLED": "1",
        }
    )
    node = shutil.which("node")
    if not node:
        log_stream.close()
        temp_dir.cleanup()
        raise pytest.UsageError("Node.js is required to start the isolated Selenium test server.")

    process = subprocess.Popen(
        [node, "server.js", "--prod"],
        cwd=project_root,
        env=environment,
        stdout=log_stream,
        stderr=subprocess.STDOUT,
    )
    try:
        deadline = time.monotonic() + 120
        while time.monotonic() < deadline:
            if process.poll() is not None:
                output = log_file.read_text(encoding="utf-8", errors="replace")
                raise RuntimeError(
                    f"Isolated Co-Care server exited with code {process.returncode}:\n{output}"
                )
            if _health_check(url):
                break
            time.sleep(0.5)
        else:
            raise RuntimeError("Isolated Co-Care server did not become ready within 120 seconds.")

        yield url
    finally:
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=15)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
        log_stream.close()
        temp_dir.cleanup()


@pytest.fixture(scope="function")
def driver(request):
    headless = request.config.getoption("--headless")
    browser = (request.config.getoption("--browser") or "edge").lower()

    def create_edge():
        options = EdgeOptions()
        if headless:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1400,900")
        return webdriver.Edge(options=options)

    def create_chrome():
        options = ChromeOptions()
        if headless:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1400,900")
        return webdriver.Chrome(options=options)

    if browser == "edge":
        driver_instance = create_edge()
    elif browser == "chrome":
        try:
            driver_instance = create_chrome()
        except Exception:
            driver_instance = create_edge()
    else:
        raise pytest.UsageError("--browser must be either 'edge' or 'chrome'.")

    driver_instance.maximize_window()
    driver_instance.implicitly_wait(0)
    yield driver_instance
    driver_instance.quit()


def pytest_report_teststatus(report, config):
    if report.when == "call" and config.getoption("verbose") > 0:
        match = re.search(
            r"TC[_\.]PBI17[_\.](\d{3})[_\.](\d{3})",
            report.nodeid,
            re.IGNORECASE,
        )
        test_case = f"TC.PBI17.{match.group(1)}.{match.group(2)}" if match else "PBI-17"
        if report.passed:
            return "passed", "P", f"{test_case} PASS"
        if report.failed:
            return "failed", "F", f"{test_case} FAIL"
        if report.skipped:
            return "skipped", "s", f"{test_case} SKIPPED"

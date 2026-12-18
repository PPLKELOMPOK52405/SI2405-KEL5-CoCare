import os
import shutil
import socket
import subprocess
import tempfile
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import Select, WebDriverWait


PROJECT_ROOT = Path(__file__).resolve().parents[1]


class ProfileUISession:
    def __init__(self, driver, base_url, email, role, evidence_folder):
        self.driver = driver
        self.base_url = base_url
        self.email = email
        self.role = role
        self.wait = WebDriverWait(driver, 20)
        self.evidence_folder = PROJECT_ROOT / "test" / "evidence" / evidence_folder

    def api_call(self, path, method="GET", body=None, email=None, role=None):
        result = self.driver.execute_async_script(
            """
            const [path, method, body, email, role, callback] = arguments;
            const headers = {
              'x-user-email': email,
              'x-user-role': role,
              'x-user-name': 'QA Profile Test',
            };
            if (body !== null) headers['Content-Type'] = 'application/json';
            fetch(path, {
              method,
              headers,
              body: body === null ? undefined : JSON.stringify(body),
            })
              .then(async (response) => callback({
                status: response.status,
                data: await response.json(),
              }))
              .catch((error) => callback({ error: String(error) }));
            """,
            path,
            method,
            body,
            email or self.email,
            role or self.role,
        )
        if "error" in result:
            raise AssertionError(result["error"])
        return result

    def find(self, test_id):
        return self.wait.until(
            lambda driver: driver.find_element("css selector", f'[data-testid="{test_id}"]')
        )

    def fill(self, test_id, value):
        element = self.find(test_id)
        self.driver.execute_script(
            "arguments[0].scrollIntoView({ block: 'center', inline: 'center' }); arguments[0].focus();",
            element,
        )
        element.send_keys(Keys.CONTROL, "a")
        element.send_keys(str(value))
        return element

    def select(self, test_id, value):
        Select(self.find(test_id)).select_by_value(str(value))

    def click(self, test_id):
        element = self.find(test_id)
        self.driver.execute_script(
            "arguments[0].scrollIntoView({ block: 'center', inline: 'center' });",
            element,
        )
        self.driver.execute_script("arguments[0].click();", element)

    def open(self, path):
        self.driver.get(f"{self.base_url}{path}")

    def login_as(self, email, role):
        login = self.api_call(
            "/api/auth/login",
            "POST",
            {"email": email, "password": "password123", "role": role},
            email=email,
            role=role,
        )
        assert login["status"] == 200, login
        self.email = email
        self.role = role
        self.driver.execute_script(
            """
            localStorage.setItem('cocare_user', JSON.stringify(arguments[0]));
            localStorage.setItem('cocare_token', arguments[1]);
            """,
            login["data"]["user"],
            login["data"]["token"],
        )

    def capture_evidence(self, case_id):
        time.sleep(1)
        self.evidence_folder.mkdir(parents=True, exist_ok=True)
        screenshot = self.evidence_folder / f"{case_id}.png"
        assert self.driver.save_screenshot(str(screenshot))


def _reserve_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def _is_ready(url):
    try:
        with urllib.request.urlopen(f"{url}/api/health", timeout=2) as response:
            return response.status == 200
    except (OSError, TimeoutError):
        return False


@contextmanager
def profile_ui_test(email, role, evidence_folder):
    if not (PROJECT_ROOT / ".next" / "BUILD_ID").is_file():
        raise RuntimeError("Run `npm run build` before starting profile Selenium tests.")

    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js is required to start the isolated Selenium test server.")

    port = _reserve_port()
    base_url = f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory(prefix="cocare-profile-ui-") as temp_dir:
        log_path = Path(temp_dir) / "server.log"
        environment = os.environ.copy()
        environment.update(
            {
                "DB_FILE": str(Path(temp_dir) / "db.json"),
                "NODE_ENV": "production",
                "PORT": str(port),
                "NEXT_TELEMETRY_DISABLED": "1",
            }
        )
        with log_path.open("w", encoding="utf-8") as server_log:
            process = subprocess.Popen(
                [node, "server.js", "--prod"],
                cwd=PROJECT_ROOT,
                env=environment,
                stdout=server_log,
                stderr=subprocess.STDOUT,
            )
            driver = None
            try:
                deadline = time.monotonic() + 120
                while time.monotonic() < deadline:
                    if process.poll() is not None:
                        server_log.flush()
                        output = log_path.read_text(encoding="utf-8", errors="replace")
                        raise RuntimeError(
                            f"Isolated server exited with code {process.returncode}:\n{output}"
                        )
                    if _is_ready(base_url):
                        break
                    time.sleep(0.5)
                else:
                    raise RuntimeError("Isolated profile server was not ready after 120 seconds.")

                options = EdgeOptions()
                options.add_argument("--window-size=1400,900")
                driver = webdriver.Edge(options=options)
                driver.maximize_window()
                driver.implicitly_wait(0)
                driver.get(base_url)
                session = ProfileUISession(driver, base_url, email, role, evidence_folder)
                session.login_as(email, role)

                state = session.api_call("/api/state")
                assert state["status"] == 200
                reset = session.api_call(
                    "/api/state",
                    "PUT",
                    {"csrProfile": None, "partnerProfiles": []},
                )
                assert reset["status"] == 200, reset
                yield session
            finally:
                if driver is not None:
                    driver.quit()
                if process.poll() is None:
                    process.terminate()
                    try:
                        process.wait(timeout=15)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait(timeout=5)

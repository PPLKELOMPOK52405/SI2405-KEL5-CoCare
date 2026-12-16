import copy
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
from selenium.webdriver.common.by import By
from selenium.webdriver.edge.options import Options as EdgeOptions
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


class PBI17UISession:
    def __init__(self, driver, base_url):
        self.driver = driver
        self.base_url = base_url
        self.wait = WebDriverWait(driver, 20)

    def api_call(self, path, method="GET", body=None):
        result = self.driver.execute_async_script(
            """
            const [path, method, body, callback] = arguments;
            fetch(path, {
              method,
              headers: {
                'x-user-role': 'Perusahaan',
                'x-user-name': 'QA PBI-17',
                ...(body === null ? {} : { 'Content-Type': 'application/json' }),
              },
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
        )
        if "error" in result:
            raise AssertionError(result["error"])
        return result

    def open_workspace_termin(self):
        self.driver.get(f"{self.base_url}/workspace")
        time.sleep(0.8)
        termin_tab = self.wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Termin Dana')]")
            )
        )
        self.click(termin_tab)
        time.sleep(0.8)
        self.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="termin-table"]'))
        )

    def workspace_project(self):
        response = self.api_call("/api/state")
        assert response["status"] == 200
        return response["data"]["workspaceData"]["projectName"]

    def create_api_termin(self, project, name, amount, planned_date, status="Draft"):
        response = self.api_call(
            "/api/workspace/disbursements",
            "POST",
            {
                "termin": name,
                "amount": amount,
                "plannedDate": planned_date,
                "status": status,
                "project": project,
            },
        )
        assert response["status"] == 201, response["data"]
        return response["data"]

    def fill_input(self, test_id, value):
        element = self.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, f'[data-testid="{test_id}"]'))
        )
        element.clear()
        element.send_keys(str(value))
        return element

    def fill_date(self, test_id, value):
        element = self.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, f'[data-testid="{test_id}"]'))
        )
        self.driver.execute_script(
            """
            const element = arguments[0];
            const setter = Object.getOwnPropertyDescriptor(
              window.HTMLInputElement.prototype, 'value'
            ).set;
            setter.call(element, arguments[1]);
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
            """,
            element,
            value,
        )
        assert element.get_attribute("value") == value
        return element

    def click(self, element):
        self.driver.execute_script(
            "arguments[0].scrollIntoView({ block: 'center', inline: 'center' });",
            element,
        )
        self.driver.execute_script("arguments[0].click();", element)

    def capture_evidence(self, case_id):
        time.sleep(1)
        evidence_dir = Path(__file__).resolve().parents[1] / "evidence" / "pbi17"
        evidence_dir.mkdir(parents=True, exist_ok=True)
        screenshot_path = evidence_dir / f"{case_id}.png"
        assert self.driver.save_screenshot(str(screenshot_path))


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
def pbi17_ui_test():
    project_root = Path(__file__).resolve().parents[2]
    if not (project_root / ".next" / "BUILD_ID").is_file():
        raise RuntimeError("Run `npm run build` before starting PBI-17 Selenium tests.")

    port = _reserve_port()
    base_url = f"http://127.0.0.1:{port}"
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js is required to start the isolated Selenium test server.")

    with tempfile.TemporaryDirectory(prefix="cocare-pbi17-ui-") as temp_dir:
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
                cwd=project_root,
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
                            f"Isolated Co-Care server exited with code {process.returncode}:\n{output}"
                        )
                    if _is_ready(base_url):
                        break
                    time.sleep(0.5)
                else:
                    raise RuntimeError("Isolated Co-Care server was not ready after 120 seconds.")

                options = EdgeOptions()
                options.add_argument("--window-size=1400,900")
                driver = webdriver.Edge(options=options)
                driver.maximize_window()
                driver.implicitly_wait(0)
                driver.get(base_url)
                session = PBI17UISession(driver, base_url)

                login = session.api_call(
                    "/api/auth/login",
                    "POST",
                    {
                        "email": "bambang@pertiwi.co.id",
                        "password": "password123",
                        "role": "Perusahaan",
                    },
                )
                assert login["status"] == 200, login["data"]
                driver.execute_script(
                    """
                    localStorage.setItem('cocare_user', JSON.stringify(arguments[0]));
                    localStorage.setItem('cocare_token', arguments[1]);
                    """,
                    login["data"]["user"],
                    login["data"]["token"],
                )

                state = session.api_call("/api/state")
                assert state["status"] == 200
                workspace_data = copy.deepcopy(state["data"]["workspaceData"])
                approved_budget = sum(item["plan"] for item in workspace_data["budgetItems"])
                assert approved_budget == 750000000
                workspace_data["disbursements"] = []
                reset = session.api_call(
                    "/api/state",
                    "PUT",
                    {"workspaceData": workspace_data},
                )
                assert reset["status"] == 200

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

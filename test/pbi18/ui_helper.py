import base64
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
from selenium.webdriver.support.ui import Select, WebDriverWait


PROJECT_ROOT = Path(__file__).resolve().parents[2]
UPLOAD_DIRECTORY = PROJECT_ROOT / "public" / "uploads" / "expenses"
EVIDENCE_DIRECTORY = Path(__file__).resolve().parents[1] / "evidence" / "pbi18"


class PBI18UISession:
    def __init__(self, driver, base_url, dummy_files):
        self.driver = driver
        self.base_url = base_url
        self.dummy_files = dummy_files
        self.wait = WebDriverWait(driver, 20)
        self.created_uploads = set()

    def api_call(self, path, method="GET", body=None, file_path=None):
        file_payload = None
        if file_path is not None:
            file_path = Path(file_path)
            mime_type = {
                ".pdf": "application/pdf",
                ".jpg": "image/jpeg",
                ".jpeg": "image/jpeg",
                ".png": "image/png",
            }.get(file_path.suffix.lower(), "application/octet-stream")
            file_payload = {
                "name": file_path.name,
                "type": mime_type,
                "base64": base64.b64encode(file_path.read_bytes()).decode("ascii"),
            }

        result = self.driver.execute_async_script(
            """
            const [path, method, body, file, callback] = arguments;
            const headers = {
              'x-user-role': 'Perusahaan',
              'x-user-name': 'QA PBI-18',
            };
            let requestBody;
            if (file) {
              const form = new FormData();
              for (const [key, value] of Object.entries(body || {})) {
                if (value !== null && value !== undefined) form.append(key, String(value));
              }
              const bytes = Uint8Array.from(atob(file.base64), (char) => char.charCodeAt(0));
              form.append('file', new Blob([bytes], { type: file.type }), file.name);
              requestBody = form;
            } else if (body !== null) {
              headers['Content-Type'] = 'application/json';
              requestBody = JSON.stringify(body);
            }
            fetch(path, {
              method,
              headers,
              body: requestBody,
            })
              .then(async (response) => callback({
                status: response.status,
                data: response.status === 204 ? null : await response.json(),
              }))
              .catch((error) => callback({ error: String(error) }));
            """,
            path,
            method,
            body,
            file_payload,
        )
        if "error" in result:
            raise AssertionError(result["error"])
        response_data = result.get("data")
        stored_file = (
            response_data.get("file", {}).get("storedName")
            if isinstance(response_data, dict)
            else None
        )
        if stored_file:
            self.created_uploads.add(stored_file)
        return result

    def reset_test_data(self):
        state = self.api_call("/api/state")
        assert state["status"] == 200, state
        workspace_data = copy.deepcopy(state["data"]["workspaceData"])
        assert sum(int(item["plan"]) for item in workspace_data["budgetItems"]) == 750000000
        workspace_data["expenses"] = []
        reset = self.api_call("/api/state", "PUT", {"workspaceData": workspace_data})
        assert reset["status"] == 200, reset

    def create_api_expense(self, values=None, file_name="pdf"):
        body = {
            "description": "Bukti pengeluaran uji Selenium PBI-18",
            "amount": 10000000,
            "date": "2026-03-10",
            "budgetItemId": 1,
            "disbursementId": 1,
        }
        body.update(values or {})
        result = self.api_call(
            "/api/workspace/expenses",
            "POST",
            body,
            self.dummy_files[file_name],
        )
        assert result["status"] == 201, result["data"]
        return result["data"]

    def open_workspace_expenses(self):
        self.driver.get(f"{self.base_url}/workspace")
        tab = self.wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Bukti Pengeluaran')]")
            )
        )
        self.click(tab)
        self.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="expense-table"]'))
        )

    def find(self, test_id):
        return self.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, f'[data-testid="{test_id}"]'))
        )

    def click_test_id(self, test_id):
        self.click(self.find(test_id))

    def click(self, element):
        self.driver.execute_script(
            "arguments[0].scrollIntoView({ block: 'center', inline: 'center' });",
            element,
        )
        self.driver.execute_script("arguments[0].click();", element)

    def fill_input(self, test_id, value):
        element = self.find(test_id)
        element.clear()
        element.send_keys(str(value))
        return element

    def fill_date(self, test_id, value):
        element = self.find(test_id)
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

    def fill_month(self, test_id, value):
        element = self.find(test_id)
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

    def select_value(self, test_id, value):
        Select(self.find(test_id)).select_by_value(str(value))

    def upload_form_file(self, file_name):
        element = self.driver.find_element(By.CSS_SELECTOR, '[data-testid="expense-input-file"]')
        original_style = element.get_attribute("style") or ""
        try:
            self.driver.execute_script(
                """
                arguments[0].style.cssText +=
                  '; display:block; position:fixed; top:0; left:0; width:300px; height:40px;' +
                  ' opacity:1; visibility:visible; overflow:visible; clip:auto; clip-path:none; z-index:99999';
                """,
                element,
            )
            element.send_keys(str(self.dummy_files[file_name]))
        finally:
            self.driver.execute_script(
                "arguments[0].setAttribute('style', arguments[1]);",
                element,
                original_style,
            )

    def row(self, expense_id):
        return self.find(f"expense-row-{expense_id}")

    def visible_ids(self):
        return [
            row.get_attribute("data-testid").removeprefix("expense-row-")
            for row in self.driver.find_elements(By.CSS_SELECTOR, '[data-testid^="expense-row-"]')
        ]

    def capture_evidence(self, case_id):
        time.sleep(1)
        EVIDENCE_DIRECTORY.mkdir(parents=True, exist_ok=True)
        screenshot_path = EVIDENCE_DIRECTORY / f"{case_id}.png"
        assert self.driver.save_screenshot(str(screenshot_path))

    def clean_uploads(self, initial_files):
        current_files = set()
        if UPLOAD_DIRECTORY.exists():
            current_files = {file.name for file in UPLOAD_DIRECTORY.iterdir() if file.is_file()}
        for filename in (current_files - initial_files) | self.created_uploads:
            (UPLOAD_DIRECTORY / filename).unlink(missing_ok=True)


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


def _create_dummy_files(directory):
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    pdf = directory / "bukti.pdf"
    pdf.write_bytes(b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n")

    png = directory / "bukti.png"
    png.write_bytes(bytes([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0]))

    jpeg = directory / "bukti.jpg"
    jpeg.write_bytes(bytes([0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10, 0x4A, 0x46, 0x49, 0x46, 0, 1, 0xFF, 0xD9]))

    exe = directory / "malware.exe"
    exe.write_bytes(b"MZ test payload")
    text = directory / "catatan.txt"
    text.write_text("bukan bukti PDF atau gambar", encoding="utf-8")
    docx = directory / "dokumen.docx"
    docx.write_bytes(b"not a supported document")
    archive = directory / "arsip.zip"
    archive.write_bytes(b"not a supported archive")
    large_pdf = directory / "besar.pdf"
    large_pdf.write_bytes(b"%PDF-1.4\n" + bytes(5 * 1024 * 1024 + 1))

    return {
        "pdf": pdf,
        "png": png,
        "jpeg": jpeg,
        "exe": exe,
        "txt": text,
        "docx": docx,
        "zip": archive,
        "large_pdf": large_pdf,
    }


@contextmanager
def pbi18_ui_test():
    if not (PROJECT_ROOT / ".next" / "BUILD_ID").is_file():
        raise RuntimeError("Run `npm run build` before starting PBI-18 Selenium tests.")

    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js is required to start the isolated Selenium test server.")

    port = _reserve_port()
    base_url = f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory(prefix="cocare-pbi18-ui-") as temp_dir:
        log_path = Path(temp_dir) / "server.log"
        dummy_files = _create_dummy_files(Path(temp_dir) / "files")
        initial_upload_files = {
            file.name for file in UPLOAD_DIRECTORY.iterdir() if file.is_file()
        } if UPLOAD_DIRECTORY.exists() else set()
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
            session = None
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
                session = PBI18UISession(driver, base_url, dummy_files)

                login = session.api_call(
                    "/api/auth/login",
                    "POST",
                    {
                        "email": "bambang@pertiwi.co.id",
                        "password": "password123",
                        "role": "Perusahaan",
                    },
                )
                assert login["status"] == 200, login
                driver.execute_script(
                    """
                    localStorage.setItem('cocare_user', JSON.stringify(arguments[0]));
                    localStorage.setItem('cocare_token', arguments[1]);
                    """,
                    login["data"]["user"],
                    login["data"]["token"],
                )
                session.reset_test_data()
                yield session
            finally:
                if driver is not None:
                    driver.quit()
                if session is not None:
                    session.clean_uploads(initial_upload_files)
                if process.poll() is None:
                    process.terminate()
                    try:
                        process.wait(timeout=15)
                    except subprocess.TimeoutExpired:
                        process.kill()
                        process.wait(timeout=5)

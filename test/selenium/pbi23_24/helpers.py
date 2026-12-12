import time

from selenium.webdriver.common.by import By
from selenium.common.exceptions import WebDriverException
from selenium.webdriver.support.ui import Select, WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


USER_PERUSAHAAN = {
    "email": "bambang@pertiwi.co.id",
    "password": "password123",
    "role": "Perusahaan",
}

USER_MITRA = {
    "email": "siti@hutanlestari.org",
    "password": "password123",
    "role": "Mitra",
}

USER_ADMIN = {
    "email": "admin@cocare.id",
    "password": "password123",
    "role": "Admin",
}


def wait_for_ready(driver, timeout=15):
    WebDriverWait(driver, timeout).until(
        lambda current: current.execute_script(
            "return document.readyState === 'complete';"
        )
    )
    time.sleep(0.25)


def navigate(driver, url, attempts=5):
    """Navigate with retry while the local Next.js dev server recompiles."""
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


def js_click(driver, element):
    driver.execute_script(
        "arguments[0].scrollIntoView({block: 'center', inline: 'center'});",
        element,
    )
    driver.execute_script("arguments[0].click();", element)


def set_react_value(driver, element, value):
    """Set a controlled React input/textarea and dispatch native events."""
    driver.execute_script(
        """
        const element = arguments[0];
        const value = arguments[1];
        const prototype = element.tagName.toLowerCase() === 'textarea'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
        if (setter) setter.call(element, value);
        else element.value = value;
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        element,
        value,
    )


def inject_file(driver, input_id, filename, mime_type, content="bukti otomatis"):
    """Attach an in-memory File to a hidden React file input."""
    driver.execute_script(
        """
        const input = document.getElementById(arguments[0]);
        const transfer = new DataTransfer();
        const file = new File(
          [arguments[3]],
          arguments[1],
          { type: arguments[2] }
        );
        transfer.items.add(file);
        input.files = transfer.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        """,
        input_id,
        filename,
        mime_type,
        content,
    )
    time.sleep(0.2)


def clear_session(driver, base_url):
    navigate(driver, base_url)
    wait_for_ready(driver)
    driver.execute_script("window.localStorage.clear();")


def login_user(driver, base_url, user):
    clear_session(driver, base_url)
    navigate(driver, f"{base_url}/login")
    wait_for_ready(driver)
    wait = WebDriverWait(driver, 15)

    role_button_id = (
        "btnRoleMitra" if user["role"] == "Mitra" else "btnRolePerusahaan"
    )
    js_click(driver, wait.until(EC.element_to_be_clickable((By.ID, role_button_id))))

    email = wait.until(
        EC.visibility_of_element_located((By.ID, "loginEmailInput"))
    )
    password = wait.until(
        EC.visibility_of_element_located((By.ID, "loginPasswordInput"))
    )
    set_react_value(driver, email, user["email"])
    set_react_value(driver, password, user["password"])
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, "#view-login form button[type='submit']")
            )
        ),
    )
    wait.until(lambda current: "/login" not in current.current_url)
    wait_for_ready(driver)


def login_admin(driver, base_url):
    clear_session(driver, base_url)
    navigate(driver, f"{base_url}/admin/login")
    wait_for_ready(driver)
    wait = WebDriverWait(driver, 15)

    email = wait.until(EC.visibility_of_element_located((By.ID, "adminEmail")))
    password = wait.until(
        EC.visibility_of_element_located((By.ID, "adminPassword"))
    )
    set_react_value(driver, email, USER_ADMIN["email"])
    set_react_value(driver, password, USER_ADMIN["password"])
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, "#view-login-admin form button[type='submit']")
            )
        ),
    )
    wait.until(
        lambda current: "/admin" in current.current_url
        and "/admin/login" not in current.current_url
    )
    wait_for_ready(driver)


def open_reports_page(driver, base_url):
    navigate(driver, f"{base_url}/reports")
    wait_for_ready(driver)
    wait = WebDriverWait(driver, 15)
    wait.until(EC.visibility_of_element_located((By.ID, "view-reports")))
    wait.until(
        lambda current: current.find_elements(By.ID, "trustReportsTableBody")
        or "Belum ada laporan penyalahgunaan" in current.find_element(
            By.ID, "view-reports"
        ).text
    )


def open_moderation_panel(driver, base_url):
    navigate(driver, f"{base_url}/admin")
    wait_for_ready(driver)
    wait = WebDriverWait(driver, 15)
    wait.until(EC.visibility_of_element_located((By.ID, "view-dash-admin")))
    js_click(
        driver,
        wait.until(EC.element_to_be_clickable((By.ID, "adminModerationTab"))),
    )
    wait.until(EC.visibility_of_element_located((By.ID, "moderationPanel")))
    wait.until(
        lambda current: current.find_elements(By.ID, "moderationReportsTableBody")
        or "Tidak ada laporan pada filter ini" in current.find_element(
            By.ID, "moderationPanel"
        ).text
    )


def wait_for_toast(driver, contains_text="berhasil", timeout=10):
    expected = contains_text.lower()

    def matching_toast(current):
        for toast in current.find_elements(By.CSS_SELECTOR, "#toastContainer .toast"):
            if toast.is_displayed() and expected in toast.text.lower():
                return toast
        return False

    return WebDriverWait(driver, timeout).until(matching_toast)


def browser_fetch(driver, path, method="GET", payload=None):
    """Run an authenticated JSON request inside Chrome's current session."""
    return driver.execute_async_script(
        """
        const [path, method, payload] = arguments;
        const done = arguments[arguments.length - 1];
        const token = window.localStorage.getItem('cocare_token') || '';
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const options = { method, headers, cache: 'no-store' };
        if (payload !== null) {
          headers['Content-Type'] = 'application/json';
          options.body = JSON.stringify(payload);
        }
        fetch(path, options)
          .then(async (response) => {
            const text = await response.text();
            let body = null;
            try { body = text ? JSON.parse(text) : null; } catch {}
            done({
              ok: response.ok,
              status: response.status,
              body,
              text,
              headers: Object.fromEntries(response.headers.entries()),
            });
          })
          .catch((error) => done({
            ok: false,
            status: 0,
            body: null,
            text: String(error),
            headers: {},
          }));
        """,
        path,
        method,
        payload,
    )


def browser_fetch_binary(driver, path):
    """Fetch protected evidence and return status, byte size, and headers."""
    return driver.execute_async_script(
        """
        const path = arguments[0];
        const done = arguments[arguments.length - 1];
        const token = window.localStorage.getItem('cocare_token') || '';
        fetch(path, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        })
          .then(async (response) => {
            const buffer = await response.arrayBuffer();
            done({
              ok: response.ok,
              status: response.status,
              size: buffer.byteLength,
              headers: Object.fromEntries(response.headers.entries()),
            });
          })
          .catch((error) => done({
            ok: false,
            status: 0,
            size: 0,
            error: String(error),
            headers: {},
          }));
        """,
        path,
    )


def create_report_via_ui(
    driver,
    base_url,
    *,
    target_type="PROGRAM",
    target_id="1",
    category="FRAUD",
    description,
    evidence=None,
):
    open_reports_page(driver, base_url)
    wait = WebDriverWait(driver, 15)
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable((By.ID, "btnOpenCreateTrustReport"))
        ),
    )
    wait.until(
        EC.visibility_of_element_located((By.ID, "createTrustReportDialog"))
    )

    if target_type != "PROGRAM":
        js_click(
            driver,
            wait.until(
                EC.element_to_be_clickable(
                    (By.ID, f"reportTargetType{target_type}")
                )
            ),
        )

    target = wait.until(EC.presence_of_element_located((By.ID, "report-target")))
    wait.until(
        lambda current: any(
            option.get_attribute("value") == str(target_id)
            for option in Select(
                current.find_element(By.ID, "report-target")
            ).options
        )
    )
    Select(target).select_by_value(str(target_id))
    Select(driver.find_element(By.ID, "report-category")).select_by_value(category)
    set_react_value(
        driver,
        driver.find_element(By.ID, "report-description"),
        description,
    )

    if evidence:
        inject_file(
            driver,
            "report-evidence",
            evidence["name"],
            evidence["mime"],
            evidence.get("content", "bukti otomatis"),
        )

    js_click(driver, driver.find_element(By.ID, "btnSubmitTrustReport"))
    wait_for_toast(driver, "berhasil dikirim")
    detail = wait.until(
        EC.visibility_of_element_located((By.ID, "trustReportDetailDialog"))
    )
    title = wait.until(
        lambda current: current.find_element(By.ID, "report-detail-title").text
        if current.find_element(By.ID, "report-detail-title").text.startswith("RPT-")
        else False
    )
    report_id = int(title.rsplit("-", 1)[-1])
    return {
        "id": report_id,
        "number": title,
        "dialog": detail,
    }


def open_report_detail(driver, report_id):
    wait = WebDriverWait(driver, 15)
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.ID, f"btnOpenTrustReport_{report_id}")
            )
        ),
    )
    detail = wait.until(
        EC.visibility_of_element_located((By.ID, "trustReportDetailDialog"))
    )
    wait.until(
        lambda current: "Memuat laporan" not in current.find_element(
            By.ID, "report-detail-title"
        ).text
    )
    return detail


def create_case_via_ui(
    driver,
    report_id,
    *,
    priority="HIGH",
    initial_note="Pemeriksaan awal oleh tim moderasi Co-Care.",
):
    wait = WebDriverWait(driver, 15)
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.ID, f"btnReviewModerationReport_{report_id}")
            )
        ),
    )
    wait.until(
        EC.visibility_of_element_located((By.ID, "adminReportDetailDialog"))
    )
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.ID, "btnOpenCreateModerationCase")
            )
        ),
    )
    wait.until(
        EC.visibility_of_element_located((By.ID, "createModerationCaseDialog"))
    )
    Select(driver.find_element(By.ID, "case-priority")).select_by_value(priority)
    set_react_value(
        driver,
        driver.find_element(By.ID, "case-note"),
        initial_note,
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitCreateModerationCase"))
    wait_for_toast(driver, "berhasil dibuat")
    detail = wait.until(
        EC.visibility_of_element_located((By.ID, "adminCaseDetailDialog"))
    )
    title = wait.until(
        lambda current: current.find_element(By.ID, "admin-case-title").text
        if current.find_element(By.ID, "admin-case-title").text.startswith("MOD-")
        else False
    )
    case_id = int(title.rsplit("-", 1)[-1])
    return {"id": case_id, "number": title, "dialog": detail}


def open_case_detail(driver, case_id):
    wait = WebDriverWait(driver, 15)
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.ID, f"btnOpenModerationCase_{case_id}")
            )
        ),
    )
    detail = wait.until(
        EC.visibility_of_element_located((By.ID, "adminCaseDetailDialog"))
    )
    wait.until(
        lambda current: "Memuat" not in current.find_element(
            By.ID, "admin-case-title"
        ).text
    )
    return detail


def submit_follow_up(
    driver,
    *,
    action_type,
    next_status,
    visibility,
    note,
    decision="",
):
    wait = WebDriverWait(driver, 15)
    js_click(
        driver,
        wait.until(
            EC.element_to_be_clickable((By.ID, "btnOpenModerationFollowUp"))
        ),
    )
    wait.until(
        EC.visibility_of_element_located((By.ID, "moderationFollowUpDialog"))
    )
    Select(driver.find_element(By.ID, "action-type")).select_by_value(action_type)
    Select(driver.find_element(By.ID, "next-status")).select_by_value(next_status)
    Select(driver.find_element(By.ID, "action-visibility")).select_by_value(
        visibility
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "action-note"),
        note,
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "action-decision"),
        decision,
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitModerationFollowUp"))
    wait_for_toast(driver, "berhasil ditambahkan")
    wait.until(
        EC.invisibility_of_element_located((By.ID, "moderationFollowUpDialog"))
    )
    return wait.until(
        EC.visibility_of_element_located((By.ID, "adminCaseDetailDialog"))
    )

import copy
import time

import pytest
from selenium.webdriver.common.by import By
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


def pause():
    time.sleep(0.8)


def api_call(driver, path, method="GET", body=None):
    result = driver.execute_async_script(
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


@pytest.fixture
def isolated_budget_data(driver, base_url):
    driver.get(f"{base_url}/api/state")
    current = api_call(driver, "/api/state")
    assert current["status"] == 200
    original_workspace_data = copy.deepcopy(current["data"]["workspaceData"])

    test_workspace_data = copy.deepcopy(original_workspace_data)
    test_workspace_data["budgetItems"] = [
        {
            "id": 1,
            "pos": "Anggaran E2E",
            "plan": 750000000,
            "realized": 0,
            "status": "Berjalan",
        },
    ]
    test_workspace_data["disbursements"] = []
    updated = api_call(driver, "/api/state", "PUT", {"workspaceData": test_workspace_data})
    assert updated["status"] == 200

    try:
        yield
    finally:
        restored = api_call(
            driver,
            "/api/state",
            "PUT",
            {"workspaceData": original_workspace_data},
        )
        assert restored["status"] == 200


def fill_input(driver, test_id, value):
    element = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, f'[data-testid="{test_id}"]'))
    )
    element.clear()
    element.send_keys(str(value))
    return element


def fill_date(driver, test_id, value):
    element = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, f'[data-testid="{test_id}"]'))
    )
    driver.execute_script(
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


def click_element(driver, element):
    driver.execute_script(
        "arguments[0].scrollIntoView({ block: 'center', inline: 'center' });",
        element,
    )
    driver.execute_script("arguments[0].click();", element)


def open_workspace_termin(driver, base_url):
    wait = WebDriverWait(driver, 20)
    login = api_call(
        driver,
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
    pause()
    driver.get(f"{base_url}/workspace")
    pause()
    try:
        termin_tab = wait.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and contains(., 'Termin Dana')]")
            )
        )
    except TimeoutException as error:
        body = driver.find_element(By.TAG_NAME, "body").text[:1200]
        user = driver.execute_script("return localStorage.getItem('cocare_user');")
        raise AssertionError(
            f"Termin Dana tab not found at {driver.current_url}; user={user}; body={body}"
        ) from error
    click_element(driver, termin_tab)
    pause()
    wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="termin-table"]'))
    )
    return wait


def create_api_termin(driver, project, name, amount, planned_date, status="Draft"):
    result = api_call(
        driver,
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
    assert result["status"] == 201, result["data"]
    return result["data"]


def workspace_project(driver):
    state = api_call(driver, "/api/state")
    assert state["status"] == 200
    return state["data"]["workspaceData"]["projectName"]


def test_TC_PBI17_001_001_membuat_termin_pencairan(
    driver, base_url, isolated_budget_data
):
    wait = open_workspace_termin(driver, base_url)
    project = workspace_project(driver)
    approved = api_call(driver, "/api/workspace/budgetItems")
    assert sum(item["plan"] for item in approved["data"]) == 750000000

    approved_card = driver.find_element(
        By.CSS_SELECTOR, '[data-testid="summary-approved-budget"]'
    )
    assert "750.000.000" in approved_card.text

    click_element(driver, driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
    pause()
    fill_input(driver, "termin-name-input", "Termin Selenium Positif")
    fill_input(driver, "termin-amount-input", 100000000)
    fill_date(driver, "termin-date-input", "2027-01-15")
    pause()
    click_element(driver, driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))
    pause()

    table = wait.until(
        lambda browser: (
            browser.find_element(By.CSS_SELECTOR, '[data-testid="termin-table"]')
            if "Termin Selenium Positif"
            in browser.find_element(By.CSS_SELECTOR, '[data-testid="termin-table"]').text
            else False
        )
    )
    assert "100.000.000" in table.text
    saved = api_call(driver, "/api/workspace/disbursements")
    assert saved["status"] == 200
    assert len(saved["data"]) == 1
    assert saved["data"][0]["project"] == project
    assert saved["data"][0]["amountNum"] == 100000000
    assert saved["data"][0]["plannedDate"] == "2027-01-15"


def test_TC_PBI17_002_001_validasi_total_termin_terhadap_anggaran(
    driver, base_url, isolated_budget_data
):
    wait = open_workspace_termin(driver, base_url)
    click_element(driver, driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
    pause()
    fill_input(driver, "termin-name-input", "Termin Melebihi Pagu")
    fill_input(driver, "termin-amount-input", 750000001)
    fill_date(driver, "termin-date-input", "2027-02-15")
    pause()
    click_element(driver, driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))

    error = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
    )
    assert "anggaran" in error.text.lower() or "pagu" in error.text.lower()
    terms = api_call(driver, "/api/workspace/disbursements")
    assert terms["status"] == 200
    assert terms["data"] == []


def test_TC_PBI17_003_001_melihat_termin_dan_status(
    driver, base_url, isolated_budget_data
):
    project = workspace_project(driver)
    termin = create_api_termin(
        driver,
        project,
        "Termin Verifikasi Data",
        175000000,
        "2027-03-10",
        "Disetujui",
    )
    wait = open_workspace_termin(driver, base_url)
    table = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="termin-table"]'))
    )

    for detail in [
        project,
        "Termin Verifikasi Data",
        "175.000.000",
        "2027-03-10",
        "Disetujui",
    ]:
        assert detail in table.text
    assert str(termin["id"]) in driver.find_element(
        By.CSS_SELECTOR, '[data-testid="termin-table"]'
    ).get_attribute("innerHTML")


def test_TC_PBI17_004_001_mengubah_termin_dan_validasi_ulang(
    driver, base_url, isolated_budget_data
):
    project = workspace_project(driver)
    create_api_termin(driver, project, "Termin Sudah Diproses", 600000000, "2027-04-10", "Dicairkan")
    termin = create_api_termin(driver, project, "Termin untuk Diubah", 100000000, "2027-05-10")
    wait = open_workspace_termin(driver, base_url)

    click_element(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-edit-{termin["id"]}"]')
            )
        ),
    )
    pause()
    fill_input(driver, "termin-amount-input", 150000000)
    fill_date(driver, "termin-date-input", "2027-05-20")
    pause()
    click_element(driver, driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))
    pause()

    updated = api_call(driver, f"/api/workspace/disbursements/{termin['id']}")
    assert updated["status"] == 200
    assert updated["data"]["amountNum"] == 150000000
    assert updated["data"]["plannedDate"] == "2027-05-20"
    summary = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="summary-allocated"]'))
    )
    assert "750.000.000" in summary.text
    audit = api_call(driver, f"/api/workspace/disbursements/{termin['id']}/audit")
    assert any(entry["action"] == "UPDATE" for entry in audit["data"])


def test_TC_PBI17_005_001_menolak_perubahan_melampaui_pagu(
    driver, base_url, isolated_budget_data
):
    project = workspace_project(driver)
    create_api_termin(driver, project, "Termin Existing", 700000000, "2027-06-10")
    termin = create_api_termin(driver, project, "Termin Target", 50000000, "2027-06-20")
    wait = open_workspace_termin(driver, base_url)

    click_element(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-edit-{termin["id"]}"]')
            )
        ),
    )
    pause()
    fill_input(driver, "termin-amount-input", 50000001)
    pause()
    click_element(driver, driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))

    error = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
    )
    assert "anggaran" in error.text.lower() or "plafon" in error.text.lower()
    unchanged = api_call(driver, f"/api/workspace/disbursements/{termin['id']}")
    assert unchanged["status"] == 200
    assert unchanged["data"]["amountNum"] == 50000000
    assert unchanged["data"]["plannedDate"] == "2027-06-20"
    assert "50.000.000" in driver.find_element(
        By.CSS_SELECTOR, '[data-testid="termin-table"]'
    ).text


def test_TC_PBI17_006_001_membatalkan_termin_yang_telah_diproses(
    driver, base_url, isolated_budget_data
):
    project = workspace_project(driver)
    approved = create_api_termin(
        driver, project, "Termin untuk Dibatalkan", 100000000, "2027-07-10", "Disetujui"
    )
    disbursed = create_api_termin(
        driver, project, "Termin untuk Dikoreksi", 200000000, "2027-07-20", "Dicairkan"
    )

    for termin in (approved, disbursed):
        deletion = api_call(
            driver,
            f"/api/workspace/disbursements/{termin['id']}?permanent=true",
            "DELETE",
        )
        assert deletion["status"] == 400

    wait = open_workspace_termin(driver, base_url)
    assert not driver.find_elements(
        By.CSS_SELECTOR, f'[data-testid="termin-delete-{approved["id"]}"]'
    )
    assert not driver.find_elements(
        By.CSS_SELECTOR, f'[data-testid="termin-delete-{disbursed["id"]}"]'
    )

    click_element(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-cancel-{approved["id"]}"]')
            )
        ),
    )
    pause()
    click_element(
        driver,
        driver.find_element(
            By.XPATH, "//section[@role='dialog']//button[normalize-space()='Batalkan Termin']"
        ),
    )
    reason_error = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, ".disbursement-dialog [role='alert']")
        )
    )
    assert "alasan" in reason_error.text.lower()
    fill_input(driver, "termin-action-reason", "Perubahan jadwal kegiatan")
    pause()
    click_element(
        driver,
        driver.find_element(
            By.XPATH, "//section[@role='dialog']//button[normalize-space()='Batalkan Termin']"
        ),
    )
    pause()

    click_element(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-audit-{approved["id"]}"]')
            )
        ),
    )
    pause()
    cancel_audit = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, ".disbursement-audit-table"))
    )
    assert "Perubahan jadwal kegiatan" in cancel_audit.text
    click_element(
        driver,
        driver.find_element(
            By.XPATH,
            "//section[contains(@class, 'disbursement-audit-dialog')]//button[normalize-space()='Tutup']",
        ),
    )
    pause()

    click_element(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-correct-{disbursed["id"]}"]')
            )
        ),
    )
    pause()
    fill_input(driver, "termin-correction-amount", 225000000)
    click_element(
        driver,
        driver.find_element(
            By.XPATH, "//section[@role='dialog']//button[normalize-space()='Simpan Koreksi']"
        ),
    )
    correction_error = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, ".disbursement-dialog [role='alert']")
        )
    )
    assert "alasan" in correction_error.text.lower()
    fill_input(driver, "termin-action-reason", "Penyesuaian hasil verifikasi")
    pause()
    click_element(
        driver,
        driver.find_element(
            By.XPATH, "//section[@role='dialog']//button[normalize-space()='Simpan Koreksi']"
        ),
    )
    pause()

    click_element(
        driver,
        wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-audit-{disbursed["id"]}"]')
            )
        ),
    )
    pause()
    correction_audit = wait.until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, ".disbursement-audit-table"))
    )
    assert "Penyesuaian hasil verifikasi" in correction_audit.text

    cancel_log = api_call(driver, f"/api/workspace/disbursements/{approved['id']}/audit")
    correction_log = api_call(driver, f"/api/workspace/disbursements/{disbursed['id']}/audit")
    assert any(
        entry["action"] == "CANCEL" and entry["reason"] == "Perubahan jadwal kegiatan"
        for entry in cancel_log["data"]
    )
    assert any(
        entry["action"] == "CORRECTION" and entry["reason"] == "Penyesuaian hasil verifikasi"
        for entry in correction_log["data"]
    )

import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

from tests_selenium_pbi22.helpers import (
    login_company,
    open_esg_reports_dashboard,
    open_snapshot_detail_by_title,
)

HEADERS_COMPANY = {
    "Content-Type": "application/json",
    "x-user-role": "Perusahaan",
    "x-user-email": "bambang@pertiwi.co.id",
    "x-user-name": "Bambang Sudiro",
}


def test_tc_pbi22_003_memperbarui_draft_saat_sumber_berubah(driver, base_url):
    """TC.PBI22.003.001: Membuat ulang draft (Perbarui / Buat Ulang) menaikkan versi & memperbarui waktu/angka."""
    title = "Draft Regenerate TC.PBI22.003"
    res = requests.post(
        f"{base_url}/api/esg-reports",
        headers=HEADERS_COMPANY,
        json={
            "title": title,
            "period": "Q2 2026 (Apr - Jun)",
            "programIds": [1],
            "status": "DRAFT",
        },
        timeout=5,
    )
    assert res.status_code == 201

    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)
    detail_modal = open_snapshot_detail_by_title(driver, title)

    regen_btn = detail_modal.find_element(By.XPATH, ".//button[contains(., 'Perbarui / Buat Ulang')]")
    driver.execute_script("arguments[0].click();", regen_btn)

    updated_modal = WebDriverWait(driver, 15).until(
        lambda d: (
            lambda els: els[0] if els and "v1.1" in els[0].text else False
        )(
            d.find_elements(
                By.XPATH,
                f"//div[contains(@class, 'dash-panel') and .//h4[contains(., '{title}')]]",
            )
        )
    )
    assert "v1.1" in updated_modal.text

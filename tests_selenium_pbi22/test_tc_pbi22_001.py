from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from tests_selenium_pbi22.helpers import (
    login_company,
    open_esg_reports_dashboard,
    open_create_snapshot_modal,
    fill_and_submit_snapshot_modal,
)


def test_tc_pbi22_001_membuat_snapshot_laporan(driver, base_url):
    """TC.PBI22.001.001: Perusahaan membuat snapshot CSR/ESG untuk periode, perusahaan, dan cakupan program."""
    title = "Snapshot Selenium TC.PBI22.001"
    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)

    modal = open_create_snapshot_modal(driver)
    fill_and_submit_snapshot_modal(
        driver,
        modal,
        title=title,
        period_value="Q2 2026 (Apr - Jun)",
        program_indices=[0],
        finalize=False,
    )

    row = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located((By.XPATH, f"//tr[contains(., '{title}')]"))
    )
    assert "DRAFT" in row.text
    assert "v1.0" in row.text
    assert "Q2 2026 (Apr - Jun)" in row.text

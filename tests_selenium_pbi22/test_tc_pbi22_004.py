from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from tests_selenium_pbi22.helpers import (
    login_company,
    open_esg_reports_dashboard,
    open_create_snapshot_modal,
    fill_and_submit_snapshot_modal,
)


def test_tc_pbi22_004_menandai_data_sumber_belum_tersedia(driver, base_url):
    """TC.PBI22.004.001 (Negative): Data sumber belum tersedia ditandai Belum tersedia / Belum dilaporkan."""
    title = "Snapshot Parsial TC.PBI22.004"
    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)

    # Pilih program ke-2 (ID 2) yang tidak memiliki budgetItems/impactMetrics workspace
    modal = open_create_snapshot_modal(driver)
    fill_and_submit_snapshot_modal(
        driver,
        modal,
        title=title,
        period_value="Q3 2026 (Jul - Sep)",
        program_indices=[1],
        finalize=False,
    )

    detail_modal = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located(
            (By.XPATH, f"//div[contains(@class, 'dash-panel') and .//h4[contains(., '{title}')]]")
        )
    )
    assert "Belum tersedia / Belum dilaporkan" in detail_modal.text

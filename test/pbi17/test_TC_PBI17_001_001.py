from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_001_001_membuat_termin_pencairan():
    with pbi17_ui_test() as ui:
        ui.open_workspace_termin()
        project = ui.workspace_project()
        approved = ui.api_call("/api/workspace/budgetItems")
        assert sum(item["plan"] for item in approved["data"]) == 750000000
        assert "750.000.000" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="summary-approved-budget"]'
        ).text

        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
        ui.fill_input("termin-name-input", "Termin Selenium Positif")
        ui.fill_input("termin-amount-input", 100000000)
        ui.fill_date("termin-date-input", "2027-01-15")
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))

        table = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="termin-table"]'))
        )
        ui.wait.until(lambda _: "Termin Selenium Positif" in table.text)
        saved = ui.api_call("/api/workspace/disbursements")
        assert saved["status"] == 200
        assert len(saved["data"]) == 1
        assert saved["data"][0]["project"] == project
        assert saved["data"][0]["amountNum"] == 100000000
        assert saved["data"][0]["plannedDate"] == "2027-01-15"
        ui.capture_evidence("TC.PBI17.001.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

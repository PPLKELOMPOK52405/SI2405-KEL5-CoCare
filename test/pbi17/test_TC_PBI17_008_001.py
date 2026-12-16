from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_008_001_decision_table_data_budget_and_role():
    with pbi17_ui_test() as ui:
        ui.open_workspace_termin()
        approved_budget = ui.api_call("/api/workspace/budgetItems")
        assert approved_budget["status"] == 200
        assert sum(item["plan"] for item in approved_budget["data"]) == 750000000
        assert "750.000.000" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="summary-approved-budget"]'
        ).text

        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
        ui.fill_input("termin-name-input", "Termin Decision Table Selenium")
        ui.fill_input("termin-amount-input", 100000000)
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))
        error = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
        )
        assert "Tanggal rencana" in error.text

        ui.fill_date("termin-date-input", "2027-02-28")
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))
        table = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="termin-table"]'))
        )
        ui.wait.until(lambda _: "Termin Decision Table Selenium" in table.text)
        created = ui.api_call("/api/workspace/disbursements")
        assert created["status"] == 200
        assert len(created["data"]) == 1
        assert created["data"][0]["status"] == "Draft"
        assert created["data"][0]["amountNum"] == 100000000
        assert created["data"][0]["plannedDate"] == "2027-02-28"
        ui.capture_evidence("TC.PBI17.008.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

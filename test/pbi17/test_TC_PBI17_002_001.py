from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_002_001_validasi_total_termin_terhadap_anggaran():
    with pbi17_ui_test() as ui:
        ui.open_workspace_termin()
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
        ui.fill_input("termin-name-input", "Termin Melebihi Pagu")
        ui.fill_input("termin-amount-input", 750000001)
        ui.fill_date("termin-date-input", "2027-02-15")
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))

        error = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
        )
        assert "anggaran" in error.text.lower() or "pagu" in error.text.lower()
        terms = ui.api_call("/api/workspace/disbursements")
        assert terms["status"] == 200
        assert terms["data"] == []
        ui.capture_evidence("TC.PBI17.002.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

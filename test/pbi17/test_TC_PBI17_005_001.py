from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_005_001_menolak_perubahan_melampaui_pagu():
    with pbi17_ui_test() as ui:
        project = ui.workspace_project()
        ui.create_api_termin(project, "Termin Existing", 700000000, "2027-06-10")
        termin = ui.create_api_termin(project, "Termin Target", 50000000, "2027-06-20")
        ui.open_workspace_termin()

        edit_button = ui.wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-edit-{termin["id"]}"]')
            )
        )
        ui.click(edit_button)
        ui.fill_input("termin-amount-input", 50000001)
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))

        error = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
        )
        assert "anggaran" in error.text.lower() or "plafon" in error.text.lower()
        unchanged = ui.api_call(f"/api/workspace/disbursements/{termin['id']}")
        assert unchanged["status"] == 200
        assert unchanged["data"]["amountNum"] == 50000000
        assert unchanged["data"]["plannedDate"] == "2027-06-20"
        assert "50.000.000" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="termin-table"]'
        ).text
        ui.capture_evidence("TC.PBI17.005.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

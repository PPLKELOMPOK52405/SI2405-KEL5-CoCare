from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_004_001_mengubah_termin_dan_validasi_ulang():
    with pbi17_ui_test() as ui:
        project = ui.workspace_project()
        ui.create_api_termin(
            project,
            "Termin Sudah Diproses",
            600000000,
            "2027-04-10",
            "Dicairkan",
        )
        termin = ui.create_api_termin(
            project,
            "Termin untuk Diubah",
            100000000,
            "2027-05-10",
        )
        ui.open_workspace_termin()

        edit_button = ui.wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-edit-{termin["id"]}"]')
            )
        )
        ui.click(edit_button)
        ui.fill_input("termin-amount-input", 150000000)
        ui.fill_date("termin-date-input", "2027-05-20")
        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))

        updated = ui.api_call(f"/api/workspace/disbursements/{termin['id']}")
        assert updated["status"] == 200
        assert updated["data"]["amountNum"] == 150000000
        assert updated["data"]["plannedDate"] == "2027-05-20"
        summary = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="summary-allocated"]'))
        )
        assert "750.000.000" in summary.text
        audit = ui.api_call(f"/api/workspace/disbursements/{termin['id']}/audit")
        assert any(entry["action"] == "UPDATE" for entry in audit["data"])
        ui.capture_evidence("TC.PBI17.004.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

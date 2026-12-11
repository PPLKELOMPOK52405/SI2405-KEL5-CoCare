from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_003_001_melihat_termin_dan_status():
    with pbi17_ui_test() as ui:
        project = ui.workspace_project()
        termin = ui.create_api_termin(
            project,
            "Termin Verifikasi Data",
            175000000,
            "2027-03-10",
            "Disetujui",
        )
        ui.open_workspace_termin()
        table = ui.wait.until(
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
        assert str(termin["id"]) in table.get_attribute("innerHTML")
        ui.capture_evidence("TC.PBI17.003.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

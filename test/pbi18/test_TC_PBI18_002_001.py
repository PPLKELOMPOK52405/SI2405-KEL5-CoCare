import urllib.request
from urllib.parse import urljoin

from selenium.webdriver.support.ui import Select

from ui_helper import pbi18_ui_test


def test_TC_PBI18_002_001_list_filter_and_file_preview():
    with pbi18_ui_test() as ui:
        pending = ui.create_api_expense({"date": "2026-03-10"})
        approved = ui.create_api_expense(
            {
                "date": "2026-04-10",
                "budgetItemId": 2,
                "disbursementId": 2,
                "amount": 12000000,
            }
        )
        verified = ui.api_call(
            f"/api/workspace/expenses/{approved['id']}/verify",
            "POST",
            {},
        )
        assert verified["status"] == 200, verified

        ui.open_workspace_expenses()
        assert "600.000.000" in ui.find("expense-summary-disbursed").text
        assert "22.000.000" in ui.find("expense-summary-active").text

        Select(ui.find("expense-filter-status")).select_by_value("Disahkan")
        assert ui.visible_ids() == [str(approved["id"])]
        Select(ui.find("expense-filter-status")).select_by_value("Semua")
        ui.fill_month("expense-filter-period", "2026-03")
        assert ui.visible_ids() == [str(pending["id"])]

        ui.fill_month("expense-filter-period", "")
        row = ui.row(approved["id"])
        assert "Termin 2" in row.text
        file_link = ui.find(f"expense-file-{approved['id']}")
        file_response = urllib.request.urlopen(
            urljoin(ui.base_url, file_link.get_attribute("href"))
        )
        assert file_response.status == 200
        ui.capture_evidence("TC.PBI18.002.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

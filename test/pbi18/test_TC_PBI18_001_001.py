from ui_helper import pbi18_ui_test


def test_TC_PBI18_001_001_upload_valid_expense():
    with pbi18_ui_test() as ui:
        ui.open_workspace_expenses()
        assert "600.000.000" in ui.find("expense-summary-disbursed").text

        ui.click_test_id("expense-upload-button")
        ui.fill_input("expense-input-description", "Pembelian bibit mangrove Selenium")
        ui.fill_input("expense-input-amount", "10000000")
        ui.fill_date("expense-input-date", "2026-03-15")
        ui.select_value("expense-input-category", 1)
        ui.select_value("expense-input-disbursement", 1)
        ui.upload_form_file("pdf")
        ui.click_test_id("expense-save-button")

        ui.wait.until(
            lambda _: "Pembelian bibit mangrove Selenium" in ui.find("expense-table").text
        )
        saved = ui.api_call("/api/workspace/expenses")
        assert saved["status"] == 200
        expense = next(
            item for item in saved["data"]
            if item["description"] == "Pembelian bibit mangrove Selenium"
        )
        assert expense["amount"] == 10000000
        assert expense["status"] == "Menunggu Verifikasi"
        assert expense["projectName"] == "Restorasi Ekosistem Mangrove & Pesisir Demak 15.000 Pohon"
        ui.capture_evidence("TC.PBI18.001.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

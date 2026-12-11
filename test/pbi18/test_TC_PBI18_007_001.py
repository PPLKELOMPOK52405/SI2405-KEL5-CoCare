from ui_helper import pbi18_ui_test


def test_TC_PBI18_007_001_reject_invalid_fields_and_files():
    with pbi18_ui_test() as ui:
        ui.open_workspace_expenses()
        ui.click_test_id("expense-upload-button")
        ui.click_test_id("expense-save-button")
        assert "Uraian" in ui.find("expense-error-message").text

        ui.fill_input("expense-input-description", "Validasi EP Selenium")
        ui.fill_input("expense-input-amount", "0")
        ui.fill_date("expense-input-date", "2026-03-15")
        ui.select_value("expense-input-category", 1)
        ui.select_value("expense-input-disbursement", 1)
        ui.upload_form_file("pdf")
        ui.click_test_id("expense-save-button")
        assert "lebih dari Rp 0" in ui.find("expense-error-message").text

        ui.fill_input("expense-input-amount", "10000000")
        ui.upload_form_file("exe")
        ui.click_test_id("expense-save-button")
        assert "Format file tidak didukung" in ui.find("expense-error-message").text

        ui.upload_form_file("txt")
        ui.click_test_id("expense-save-button")
        assert "Format file tidak didukung" in ui.find("expense-error-message").text

        ui.upload_form_file("large_pdf")
        ui.click_test_id("expense-save-button")
        assert "maksimal berukuran 5 MB" in ui.find("expense-error-message").text

        ui.upload_form_file("png")
        ui.click_test_id("expense-save-button")
        ui.wait.until(
            lambda _: "Validasi EP Selenium" in ui.find("expense-table").text
        )
        saved = ui.api_call("/api/workspace/expenses")
        assert saved["status"] == 200
        assert saved["data"][0]["file"]["mimeType"] == "image/png"
        ui.capture_evidence("TC.PBI18.007.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

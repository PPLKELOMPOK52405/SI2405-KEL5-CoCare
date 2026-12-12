from ui_helper import pbi18_ui_test


def test_TC_PBI18_003_001_edit_before_approval_records_audit():
    with pbi18_ui_test() as ui:
        expense = ui.create_api_expense()
        ui.open_workspace_expenses()
        ui.click_test_id(f"expense-edit-{expense['id']}")

        ui.fill_input("expense-input-description", "Bukti telah diperbaiki Selenium")
        ui.fill_input("expense-input-amount", "12500000")
        ui.fill_date("expense-input-date", "2026-03-12")
        ui.select_value("expense-input-category", 2)
        ui.select_value("expense-input-disbursement", 2)
        ui.upload_form_file("png")
        ui.click_test_id("expense-save-button")

        ui.wait.until(
            lambda _: "Bukti telah diperbaiki Selenium" in ui.row(expense["id"]).text
        )
        updated = ui.api_call(f"/api/workspace/expenses/{expense['id']}")
        assert updated["data"]["amount"] == 12500000
        assert updated["data"]["file"]["mimeType"] == "image/png"
        assert updated["data"]["budgetItemId"] == 2
        assert updated["data"]["disbursementId"] == 2

        ui.click_test_id(f"expense-audit-{expense['id']}")
        modal = ui.find("expense-audit-modal")
        ui.wait.until(lambda _: "Pembaruan" in modal.text)
        assert "12.500.000" in modal.text
        assert "Pembaruan bukti penggunaan dana" in modal.text
        ui.capture_evidence("TC.PBI18.003.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

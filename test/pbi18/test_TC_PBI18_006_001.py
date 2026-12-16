from selenium.webdriver.common.by import By

from ui_helper import pbi18_ui_test


def test_TC_PBI18_006_001_protect_approved_expense_from_permanent_delete():
    with pbi18_ui_test() as ui:
        expense = ui.create_api_expense()
        verified = ui.api_call(
            f"/api/workspace/expenses/{expense['id']}/verify",
            "POST",
            {},
        )
        assert verified["status"] == 200, verified
        deleted = ui.api_call(
            f"/api/workspace/expenses/{expense['id']}?permanent=true",
            "DELETE",
            {"reason": "hapus permanen"},
        )
        assert deleted["status"] == 400

        ui.open_workspace_expenses()
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="expense-delete-{expense["id"]}"]'
        )
        ui.click_test_id(f"expense-cancel-{expense['id']}")
        ui.click_test_id("expense-action-confirm")
        assert "Alasan wajib" in ui.find("expense-action-error-message").text
        ui.fill_input("expense-action-reason", "Pembatalan beralasan Selenium")
        ui.click_test_id("expense-action-confirm")
        ui.wait.until(lambda _: "Dibatalkan" in ui.row(expense["id"]).text)
        audit = ui.api_call(f"/api/workspace/expenses/{expense['id']}/audit")
        assert audit["data"][-1]["action"] == "CANCEL"
        assert audit["data"][-1]["reason"] == "Pembatalan beralasan Selenium"
        ui.capture_evidence("TC.PBI18.006.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

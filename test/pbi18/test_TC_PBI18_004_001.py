from selenium.webdriver.common.by import By

from ui_helper import pbi18_ui_test


def test_TC_PBI18_004_001_block_direct_edit_after_approval():
    with pbi18_ui_test() as ui:
        expense = ui.create_api_expense()
        verified = ui.api_call(
            f"/api/workspace/expenses/{expense['id']}/verify",
            "POST",
            {},
        )
        assert verified["status"] == 200, verified
        direct_edit = ui.api_call(
            f"/api/workspace/expenses/{expense['id']}",
            "PUT",
            {"amount": 11000000},
        )
        assert direct_edit["status"] == 400
        assert "Koreksi" in direct_edit["data"]["error"]

        ui.open_workspace_expenses()
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="expense-edit-{expense["id"]}"]'
        )
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="expense-delete-{expense["id"]}"]'
        )
        ui.click_test_id(f"expense-correct-{expense['id']}")
        ui.click_test_id("expense-action-confirm")
        assert "Alasan wajib" in ui.find("expense-action-error-message").text
        ui.fill_input("expense-action-amount", "15000000")
        ui.fill_input("expense-action-reason", "Koreksi invoice final Selenium")
        ui.click_test_id("expense-action-confirm")
        ui.wait.until(
            lambda _: not ui.driver.find_elements(
                By.CSS_SELECTOR, '[data-testid="expense-action-confirm"]'
            )
        )
        assert "15.000.000" in ui.row(expense["id"]).text
        audit = ui.api_call(f"/api/workspace/expenses/{expense['id']}/audit")
        assert audit["data"][-1]["action"] == "CORRECTION"
        assert audit["data"][-1]["reason"] == "Koreksi invoice final Selenium"
        ui.capture_evidence("TC.PBI18.004.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

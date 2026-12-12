from selenium.webdriver.common.by import By

from ui_helper import pbi18_ui_test


def test_TC_PBI18_005_001_delete_pending_with_audited_reason():
    with pbi18_ui_test() as ui:
        expense = ui.create_api_expense()
        ui.open_workspace_expenses()
        ui.click_test_id(f"expense-delete-{expense['id']}")
        ui.click_test_id("expense-action-confirm")
        assert "Alasan wajib" in ui.find("expense-action-error-message").text

        ui.fill_input("expense-action-reason", "Unggahan duplikat Selenium")
        ui.click_test_id("expense-action-confirm")
        ui.wait.until(
            lambda _: not ui.driver.find_elements(
                By.CSS_SELECTOR, f'[data-testid="expense-row-{expense["id"]}"]'
            )
        )
        ui.click_test_id("expense-global-audit-button")
        modal = ui.find("expense-audit-modal")
        ui.wait.until(lambda _: "Penghapusan" in modal.text)
        assert "Unggahan duplikat Selenium" in modal.text
        assert "Bambang Sudiro" in modal.text
        ui.capture_evidence("TC.PBI18.005.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

from selenium.webdriver.common.by import By

from ui_helper import pbi18_ui_test


def test_TC_PBI18_008_001_enforce_expense_state_transitions():
    with pbi18_ui_test() as ui:
        expense = ui.create_api_expense()
        ui.open_workspace_expenses()

        ui.click_test_id(f"expense-reject-{expense['id']}")
        ui.click_test_id("expense-action-confirm")
        assert "Alasan wajib" in ui.find("expense-action-error-message").text
        ui.fill_input("expense-action-reason", "Lampiran perlu diperbaiki Selenium")
        ui.click_test_id("expense-action-confirm")
        ui.wait.until(lambda _: "Ditolak" in ui.row(expense["id"]).text)

        ui.click_test_id(f"expense-edit-{expense['id']}")
        ui.fill_input("expense-input-description", "Bukti diperbaiki lalu diajukan ulang")
        ui.fill_input("expense-input-amount", "12000000")
        ui.click_test_id("expense-save-button")
        ui.wait.until(
            lambda _: "Bukti diperbaiki lalu diajukan ulang" in ui.row(expense["id"]).text
        )
        ui.click_test_id(f"expense-resubmit-{expense['id']}")
        ui.wait.until(lambda _: "Menunggu Verifikasi" in ui.row(expense["id"]).text)
        ui.click_test_id(f"expense-verify-{expense['id']}")
        ui.wait.until(lambda _: "Disahkan" in ui.row(expense["id"]).text)

        illegal_reject = ui.api_call(
            f"/api/workspace/expenses/{expense['id']}/reject",
            "POST",
            {"reason": "Transisi ilegal"},
        )
        illegal_resubmit = ui.api_call(
            f"/api/workspace/expenses/{expense['id']}/resubmit",
            "POST",
            {},
        )
        assert illegal_reject["status"] == 400
        assert illegal_resubmit["status"] == 400
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="expense-edit-{expense["id"]}"]'
        )
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="expense-delete-{expense["id"]}"]'
        )

        ui.click_test_id(f"expense-correct-{expense['id']}")
        ui.fill_input("expense-action-amount", "15000000")
        ui.fill_input("expense-action-reason", "Koreksi setelah pengesahan Selenium")
        ui.click_test_id("expense-action-confirm")
        ui.wait.until(lambda _: "15.000.000" in ui.row(expense["id"]).text)
        ui.click_test_id(f"expense-cancel-{expense['id']}")
        ui.fill_input("expense-action-reason", "Pembatalan akhir Selenium")
        ui.click_test_id("expense-action-confirm")
        ui.wait.until(lambda _: "Dibatalkan" in ui.row(expense["id"]).text)

        for action in ("verify", "reject", "resubmit", "edit", "delete", "correct", "cancel"):
            assert not ui.driver.find_elements(
                By.CSS_SELECTOR, f'[data-testid="expense-{action}-{expense["id"]}"]'
            )
        audit = ui.api_call(f"/api/workspace/expenses/{expense['id']}/audit")
        assert [entry["action"] for entry in audit["data"]] == [
            "CREATE",
            "REJECT",
            "UPDATE",
            "RESUBMIT",
            "VERIFY",
            "CORRECTION",
            "CANCEL",
        ]
        ui.click_test_id(f"expense-audit-{expense['id']}")
        modal = ui.find("expense-audit-modal")
        ui.wait.until(lambda _: "Pembatalan" in modal.text)
        assert "Lampiran perlu diperbaiki Selenium" in modal.text
        assert "Koreksi setelah pengesahan Selenium" in modal.text
        ui.capture_evidence("TC.PBI18.008.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

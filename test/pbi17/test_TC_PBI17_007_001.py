from selenium.webdriver.common.by import By

from ui_helper import pbi17_ui_test


def _fill_and_save(ui, name, amount):
    ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
    ui.fill_input("termin-name-input", name)
    ui.fill_input("termin-amount-input", amount)
    ui.fill_date("termin-date-input", "2027-01-15")
    ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))


def test_TC_PBI17_007_001_bva_budget_boundaries_and_errors():
    with pbi17_ui_test() as ui:
        ui.open_workspace_termin()
        assert "750.000.000" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="summary-approved-budget"]'
        ).text

        _fill_and_save(ui, "Termin BVA minimum", 1)
        ui.wait.until(lambda _: "Termin BVA minimum" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="termin-table"]'
        ).text)

        _fill_and_save(ui, "Termin BVA tepat pagu", 749999999)
        table = ui.wait.until(
            lambda _: ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-table"]')
        )
        ui.wait.until(lambda _: "Termin BVA tepat pagu" in table.text)
        assert "750.000.000" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="summary-allocated"]'
        ).text
        assert "Rp 0" in ui.driver.find_element(
            By.CSS_SELECTOR, '[data-testid="summary-remaining"]'
        ).text

        ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-add-button"]'))
        ui.fill_input("termin-name-input", "Termin BVA ditolak")
        ui.fill_date("termin-date-input", "2027-01-16")
        for amount, expected in [
            (0, "lebih dari Rp 0"),
            (-1, "lebih dari Rp 0"),
            (-50000000, "lebih dari Rp 0"),
            (1, "melebihi sisa anggaran"),
        ]:
            ui.fill_input("termin-amount-input", amount)
            ui.click(ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="termin-save-button"]'))
            error = ui.wait.until(
                lambda _: ui.driver.find_element(By.CSS_SELECTOR, '[data-testid="error-message"]')
            )
            ui.wait.until(lambda _: expected.lower() in error.text.lower())

        stored = ui.api_call("/api/workspace/disbursements")
        assert stored["status"] == 200
        assert len(stored["data"]) == 2
        assert sum(item["amountNum"] for item in stored["data"]) == 750000000
        ui.click(ui.driver.find_element(
            By.XPATH, "//section[@role='dialog']//button[normalize-space()='Batal']"
        ))
        ui.capture_evidence("TC.PBI17.007.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

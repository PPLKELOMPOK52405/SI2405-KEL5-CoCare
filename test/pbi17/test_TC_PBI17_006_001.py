from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC

from ui_helper import pbi17_ui_test


def test_TC_PBI17_006_001_membatalkan_termin_dan_memeriksa_audit():
    with pbi17_ui_test() as ui:
        project = ui.workspace_project()
        approved = ui.create_api_termin(
            project,
            "Termin untuk Dibatalkan",
            100000000,
            "2027-07-10",
            "Disetujui",
        )
        disbursed = ui.create_api_termin(
            project,
            "Termin untuk Dikoreksi",
            200000000,
            "2027-07-20",
            "Dicairkan",
        )

        for termin in (approved, disbursed):
            deletion = ui.api_call(
                f"/api/workspace/disbursements/{termin['id']}?permanent=true",
                "DELETE",
            )
            assert deletion["status"] == 400

        ui.open_workspace_termin()
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="termin-delete-{approved["id"]}"]'
        )
        assert not ui.driver.find_elements(
            By.CSS_SELECTOR, f'[data-testid="termin-delete-{disbursed["id"]}"]'
        )

        cancel_button = ui.wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, f'[data-testid="termin-cancel-{approved["id"]}"]')
            )
        )
        ui.click(cancel_button)
        ui.click(
            ui.driver.find_element(
                By.XPATH,
                "//section[@role='dialog']//button[normalize-space()='Batalkan Termin']",
            )
        )
        reason_error = ui.wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, ".disbursement-dialog [role='alert']")
            )
        )
        assert "alasan" in reason_error.text.lower()
        ui.fill_input("termin-action-reason", "Perubahan jadwal kegiatan")
        ui.click(
            ui.driver.find_element(
                By.XPATH,
                "//section[@role='dialog']//button[normalize-space()='Batalkan Termin']",
            )
        )

        ui.click(
            ui.wait.until(
                EC.element_to_be_clickable(
                    (By.CSS_SELECTOR, f'[data-testid="termin-audit-{approved["id"]}"]')
                )
            )
        )
        cancel_audit = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, ".disbursement-audit-table"))
        )
        assert "Perubahan jadwal kegiatan" in cancel_audit.text
        ui.click(
            ui.driver.find_element(
                By.XPATH,
                "//section[contains(@class, 'disbursement-audit-dialog')]"
                "//button[normalize-space()='Tutup']",
            )
        )

        ui.click(
            ui.wait.until(
                EC.element_to_be_clickable(
                    (By.CSS_SELECTOR, f'[data-testid="termin-correct-{disbursed["id"]}"]')
                )
            )
        )
        ui.fill_input("termin-correction-amount", 225000000)
        ui.click(
            ui.driver.find_element(
                By.XPATH,
                "//section[@role='dialog']//button[normalize-space()='Simpan Koreksi']",
            )
        )
        correction_error = ui.wait.until(
            EC.visibility_of_element_located(
                (By.CSS_SELECTOR, ".disbursement-dialog [role='alert']")
            )
        )
        assert "alasan" in correction_error.text.lower()
        ui.fill_input("termin-action-reason", "Penyesuaian hasil verifikasi")
        ui.click(
            ui.driver.find_element(
                By.XPATH,
                "//section[@role='dialog']//button[normalize-space()='Simpan Koreksi']",
            )
        )

        ui.click(
            ui.wait.until(
                EC.element_to_be_clickable(
                    (By.CSS_SELECTOR, f'[data-testid="termin-audit-{disbursed["id"]}"]')
                )
            )
        )
        correction_audit = ui.wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, ".disbursement-audit-table"))
        )
        assert "Penyesuaian hasil verifikasi" in correction_audit.text
        cancel_log = ui.api_call(f"/api/workspace/disbursements/{approved['id']}/audit")
        correction_log = ui.api_call(f"/api/workspace/disbursements/{disbursed['id']}/audit")
        assert any(
            entry["action"] == "CANCEL" and entry["reason"] == "Perubahan jadwal kegiatan"
            for entry in cancel_log["data"]
        )
        assert any(
            entry["action"] == "CORRECTION"
            and entry["reason"] == "Penyesuaian hasil verifikasi"
            for entry in correction_log["data"]
        )
        ui.capture_evidence("TC.PBI17.006.001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

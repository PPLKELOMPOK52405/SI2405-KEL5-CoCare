from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.by import By

from ui_helper import pbi03_ui_test


def _create_profile(ui, profile):
    result = ui.api_call("/api/csr-profile", "POST", profile)
    assert result["status"] == 201, result
    return result["data"]["data"]


def _fill_form(ui, focus, sdg="4", budget="Rp 10 jt - Rp 100 jt", region="Jawa Barat"):
    ui.fill("input-fokus-csr", focus)
    if sdg is not None:
        ui.select("select-pilar-sdgs", sdg)
    ui.fill("input-rentang-anggaran", budget)
    ui.fill("input-wilayah-prioritas", region)


def run_ui_case(case_number):
    valid = {
        "fokusCsr": "Pendidikan inklusif untuk masyarakat",
        "pilarSdgs": "4",
        "rentangAnggaran": "Rp 10 jt - Rp 100 jt",
        "wilayahPrioritas": "Jawa Barat",
    }

    with pbi03_ui_test() as ui:
        if case_number == "001":
            ui.open("/profile-csr")
            _fill_form(ui, valid["fokusCsr"])
            ui.click("btn-simpan-csr")
            ui.wait.until(EC.url_contains("/dashboard"))
            saved = ui.api_call("/api/csr-profile")
            profile = saved["data"]["data"]
            assert profile["fokusCsr"] == valid["fokusCsr"]
            assert profile["organizationId"] == "ORG-001"
            assert profile["organizationName"] == "PT Pertiwi Nusantara Tbk"
            ui.open("/dashboard")
            assert "Pendidikan inklusif" in ui.find("csr-profile-card").text

        elif case_number == "002":
            ui.open("/profile-csr")
            ui.fill("input-fokus-csr", "")
            ui.select("select-pilar-sdgs", "")
            ui.fill("input-rentang-anggaran", "")
            ui.fill("input-wilayah-prioritas", "")
            ui.click("btn-simpan-csr")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
            )
            assert "wajib" in error.text.lower()
            assert ui.api_call("/api/csr-profile")["data"]["data"] is None

        elif case_number == "003":
            _create_profile(ui, valid)
            ui.open("/dashboard")
            card = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="csr-profile-card"]'))
            )
            for expected in [valid["fokusCsr"], "SDG 4", valid["wilayahPrioritas"]]:
                assert expected in card.text
            ui.open("/profile-csr?mode=edit")
            assert ui.find("input-fokus-csr").get_attribute("value") == valid["fokusCsr"]
            assert ui.find("input-rentang-anggaran").get_attribute("value") == valid["rentangAnggaran"]

        elif case_number == "004":
            _create_profile(ui, valid)
            ui.open("/profile-csr?mode=edit")
            ui.fill("input-fokus-csr", "Literasi digital komunitas")
            ui.select("select-pilar-sdgs", "9")
            ui.fill("input-rentang-anggaran", "Rp 25 jt - Rp 250 jt")
            ui.fill("input-wilayah-prioritas", "Jawa Tengah")
            ui.click("btn-simpan-csr")
            ui.wait.until(EC.url_contains("/dashboard"))
            response = ui.api_call("/api/csr-profile")["data"]["data"]
            assert response["fokusCsr"] == "Literasi digital komunitas"
            assert response["pilarSdgs"] == "9"
            assert response["minBudget"] == 25_000_000
            assert response["maxBudget"] == 250_000_000
            assert response["wilayahPrioritas"] == "Jawa Tengah"

        elif case_number == "005":
            profile = _create_profile(ui, valid)
            ui.api_call(
                "/api/state",
                "PUT",
                {"csrProfile": {**profile, "hasActiveMatching": True}},
            )
            ui.open("/profile-csr?mode=edit")
            ui.click("btn-hapus-csr")
            ui.click("btn-confirm-hapus")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="dialog-hapus-csr"] [data-testid="error-message"]'))
            )
            assert "matching aktif" in error.text.lower()
            assert ui.api_call("/api/csr-profile")["data"]["data"] is not None

        elif case_number == "006":
            ui.open("/profile-csr")
            _fill_form(ui, "Fokus valid untuk uji EP", sdg=None)
            ui.click("btn-simpan-csr")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
            )
            assert "sdgs" in error.text.lower()
            assert ui.api_call("/api/csr-profile")["data"]["data"] is None

        elif case_number == "007":
            ui.open("/profile-csr")
            _fill_form(ui, "Fokus valid untuk uji batas", budget="Rp 0")
            ui.click("btn-simpan-csr")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
            )
            assert "anggaran" in error.text.lower() or "Rp 0" in error.text
            assert ui.api_call("/api/csr-profile")["data"]["data"] is None
            ui.fill("input-rentang-anggaran", "Rp 10 jt")
            ui.click("btn-simpan-csr")
            ui.wait.until(EC.url_contains("/dashboard"))
            assert ui.api_call("/api/csr-profile")["data"]["data"]["minBudget"] == 10_000_000

        else:
            raise ValueError(f"Unknown PBI-03 case {case_number}")

        ui.capture_evidence(f"TC.PBI03.{case_number}.001")

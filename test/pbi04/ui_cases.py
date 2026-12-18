from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.common.by import By

from ui_helper import pbi04_ui_test


VALID_PROFILE = {
    "visi": "Mewujudkan masyarakat tangguh dan lestari.",
    "misi": "Mengembangkan program sosial berbasis kebutuhan warga.",
    "pengalaman": "Melaksanakan program konservasi dan pemberdayaan warga sejak 2018.",
    "portofolio": "Restorasi pesisir dan pelatihan ekonomi lokal.",
    "informasiLegalitas": "Akta yayasan AHU-0014298.AH.01.04 Tahun 2018.",
}


def _create(ui, values=None, email=None):
    body = {**VALID_PROFILE, **(values or {})}
    result = ui.api_call(
        "/api/partner-profiles",
        "POST",
        body,
        email=email,
        role="Mitra",
    )
    return result


def _fill_profile(ui, profile):
    for key, value in [
        ("input-visi", profile["visi"]),
        ("input-misi", profile["misi"]),
        ("input-pengalaman", profile["pengalaman"]),
        ("input-portofolio", profile["portofolio"]),
        ("input-legalitas", profile["informasiLegalitas"]),
    ]:
        ui.fill(key, value)


def run_ui_case(case_number):
    with pbi04_ui_test() as ui:
        if case_number == "001":
            ui.open("/partner-profile")
            _fill_profile(ui, VALID_PROFILE)
            ui.click("btn-simpan-mitra")
            ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="partner-profile-summary"]'))
            )
            assert VALID_PROFILE["pengalaman"] in ui.find("partner-profile-summary").text
            saved = ui.api_call("/api/partner-profiles/me")
            assert saved["data"]["data"]["verificationStatus"] == "Pending"
            assert saved["data"]["data"]["informasiLegalitas"] == VALID_PROFILE["informasiLegalitas"]

        elif case_number == "002":
            ui.open("/partner-profile")
            ui.fill("input-visi", "")
            ui.fill("input-misi", "")
            ui.fill("input-pengalaman", "")
            ui.fill("input-legalitas", "12")
            ui.click("btn-simpan-mitra")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
            )
            assert "wajib" in error.text.lower() or "minimal" in error.text.lower()
            assert ui.api_call("/api/partner-profiles/me")["data"]["data"] is None

        elif case_number == "003":
            profiles = []
            for email in [
                "siti@hutanlestari.org",
                "arif.mne@gmail.com",
                "hutanlestari@org.id",
            ]:
                created = _create(ui, email=email)
                assert created["status"] == 201, created
                profiles.append(created["data"]["data"])
            for profile, status in [(profiles[1], "Verified"), (profiles[2], "Rejected")]:
                updated = ui.api_call(
                    f"/api/partner-profiles/{profile['id']}/status",
                    "PATCH",
                    {"verificationStatus": status},
                    email="admin@cocare.id",
                    role="Admin",
                )
                assert updated["status"] == 200, updated
            visible = ui.api_call("/api/partner-profiles?verifiedOnly=true")
            profiles = visible["data"]["data"]
            assert [profile["organizationName"] for profile in profiles] == ["Independen Konsultan"]
            ui.login_as("bambang@pertiwi.co.id", "Perusahaan")
            ui.open("/mitra")
            ui.wait.until(
                lambda driver: "Organisasi & Mitra Terverifikasi"
                in driver.find_element("tag name", "body").text
            )

        elif case_number == "004":
            created = _create(ui)
            assert created["status"] == 201, created
            ui.open("/partner-profile")
            ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="partner-profile-summary"]'))
            )
            ui.click("btn-edit-mitra")
            ui.wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="input-pengalaman"]')))
            updated_values = {
                **VALID_PROFILE,
                "pengalaman": "Menjalankan program konservasi dan penguatan usaha warga sejak tahun 2016.",
                "portofolio": "Program mangrove, ekonomi lokal, serta literasi digital.",
            }
            _fill_profile(ui, updated_values)
            ui.click("btn-simpan-mitra")
            ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="success-message"]'))
            )
            persisted = ui.api_call("/api/partner-profiles/me")["data"]["data"]
            assert persisted["pengalaman"] == updated_values["pengalaman"]
            assert persisted["portofolio"] == updated_values["portofolio"]
            assert created["data"]["data"]["id"] == persisted["id"]

        elif case_number == "005":
            pending = _create(ui, email="siti@hutanlestari.org")
            rejected = _create(ui, email="arif.mne@gmail.com")
            assert pending["status"] == rejected["status"] == 201
            for profile, status in [
                (pending["data"]["data"], "Pending"),
                (rejected["data"]["data"], "Rejected"),
            ]:
                assert ui.api_call(
                    f"/api/partner-profiles/{profile['id']}/status",
                    "PATCH",
                    {"verificationStatus": status},
                    email="admin@cocare.id",
                    role="Admin",
                )["status"] == 200
            public = ui.api_call("/api/partner-profiles?verifiedOnly=true")
            assert public["data"]["data"] == []
            ui.login_as("bambang@pertiwi.co.id", "Perusahaan")
            ui.open("/mitra")
            ui.wait.until(
                lambda driver: "Organisasi & Mitra Terverifikasi"
                in driver.find_element("tag name", "body").text
            )

        elif case_number == "006":
            created = _create(ui)
            assert created["status"] == 201, created
            profile_id = created["data"]["data"]["id"]
            state = ui.api_call("/api/state")["data"]
            profiles = state["partnerProfiles"]
            profiles[0]["hasActiveProject"] = True
            ui.api_call("/api/state", "PUT", {"partnerProfiles": profiles})
            ui.open("/partner-profile")
            ui.click("btn-hapus-mitra")
            ui.click("btn-confirm-hapus")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="dialog-hapus-mitra"] [data-testid="error-message"]'))
            )
            assert "proyek aktif" in error.text.lower()
            assert ui.api_call(f"/api/partner-profiles/{profile_id}")["data"]["data"]["hasActiveProject"]

        elif case_number == "007":
            ui.open("/partner-profile")
            ui.fill("input-visi", "Visi cukup panjang untuk validasi field")
            ui.fill("input-misi", "Misi lengkap untuk menjalankan program masyarakat.")
            ui.fill("input-pengalaman", "Pengalaman pelaksanaan program sosial sejak tahun 2018.")
            ui.fill("input-legalitas", "abc")
            ui.click("btn-simpan-mitra")
            error = ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="error-message"]'))
            )
            assert "legalitas" in error.text.lower() or "minimal" in error.text.lower()
            assert ui.api_call("/api/partner-profiles/me")["data"]["data"] is None
            ui.fill("input-legalitas", VALID_PROFILE["informasiLegalitas"])
            ui.click("btn-simpan-mitra")
            ui.wait.until(
                EC.visibility_of_element_located((By.CSS_SELECTOR, '[data-testid="partner-profile-summary"]'))
            )
            assert ui.api_call("/api/partner-profiles/me")["status"] == 200

        elif case_number == "008":
            invalid = _create(ui, {"informasiLegalitas": ""})
            assert invalid["status"] == 400
            created = _create(ui)
            assert created["status"] == 201, created
            verified = ui.api_call(
                f"/api/partner-profiles/{created['data']['data']['id']}/status",
                "PATCH",
                {"verificationStatus": "Verified"},
                email="admin@cocare.id",
                role="Admin",
            )
            assert verified["status"] == 200, verified
            inactive = _create(ui, email="pending@mitra.org")
            assert inactive["status"] == 403
            public = ui.api_call("/api/partner-profiles?verifiedOnly=true")
            assert len(public["data"]["data"]) == 1
            assert public["data"]["data"][0]["verificationStatus"] == "Verified"
            ui.open("/partner-profile")
            summary = ui.find("partner-profile-summary").text
            assert "Verified" in summary

        else:
            raise ValueError(f"Unknown PBI-04 case {case_number}")

        ui.capture_evidence(f"TC.PBI04.{case_number}.001")

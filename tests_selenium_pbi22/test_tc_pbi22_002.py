import requests

from tests_selenium_pbi22.helpers import (
    login_company,
    open_esg_reports_dashboard,
    open_snapshot_detail_by_title,
)

HEADERS_COMPANY = {
    "Content-Type": "application/json",
    "x-user-role": "Perusahaan",
    "x-user-email": "bambang@pertiwi.co.id",
    "x-user-name": "Bambang Sudiro",
}


def test_tc_pbi22_002_melihat_ringkasan_dan_sumber_data(driver, base_url):
    """TC.PBI22.002.001: Menampilkan ringkasan program, dana, status review, sumber data, dan waktu pembaruan."""
    title = "Snapshot Ringkasan TC.PBI22.002"
    res = requests.post(
        f"{base_url}/api/esg-reports",
        headers=HEADERS_COMPANY,
        json={
            "title": title,
            "period": "Q1 2026 (Jan - Mar)",
            "companyName": "PT Pertiwi Nusantara Tbk",
            "programIds": [1],
            "status": "DRAFT",
        },
        timeout=5,
    )
    assert res.status_code == 201

    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)
    detail_modal = open_snapshot_detail_by_title(driver, title)

    text = detail_modal.text
    assert "Sumber Data & Ketersediaan Aktual" in text
    assert "Cakupan Program" in text
    assert "Riwayat Versi" in text
    assert "Status Review" in text
    assert "Q1 2026 (Jan - Mar)" in text
    assert "Realisasi Anggaran" in text

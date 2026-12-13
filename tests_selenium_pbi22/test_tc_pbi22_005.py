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


def test_tc_pbi22_005_mempertahankan_laporan_final(driver, base_url):
    """TC.PBI22.005.001 (Negative): Laporan final tidak dapat dihapus permanen; hanya bisa dibuat versi koreksi."""
    title = "Laporan Final Audit TC.PBI22.005"
    res = requests.post(
        f"{base_url}/api/esg-reports",
        headers=HEADERS_COMPANY,
        json={
            "title": title,
            "period": "Tahunan 2026",
            "programIds": [1],
            "status": "FINAL",
        },
        timeout=5,
    )
    assert res.status_code == 201
    report_id = res.json()["id"]

    # Backend menolak DELETE pada FINAL (400)
    res_del = requests.delete(f"{base_url}/api/esg-reports/{report_id}", headers=HEADERS_COMPANY, timeout=5)
    assert res_del.status_code == 400

    # UI tidak menampilkan tombol Hapus Draft pada FINAL, melainkan Buat Versi Koreksi
    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)
    detail_modal = open_snapshot_detail_by_title(driver, title)
    assert "Hapus Draft" not in detail_modal.text
    assert "Buat Versi Koreksi" in detail_modal.text

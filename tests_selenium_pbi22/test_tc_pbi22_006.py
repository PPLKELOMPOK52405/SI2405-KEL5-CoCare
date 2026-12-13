import requests

from tests_selenium_pbi22.helpers import (
    login_company,
    open_esg_reports_dashboard,
    open_create_snapshot_modal,
    fill_and_submit_snapshot_modal,
)

HEADERS_COMPANY = {
    "Content-Type": "application/json",
    "x-user-role": "Perusahaan",
    "x-user-email": "bambang@pertiwi.co.id",
    "x-user-name": "Bambang Sudiro",
}


def test_tc_pbi22_006_ep_ketersediaan_sumber_data(driver, base_url):
    """TC.PBI22.006.001 (EP): Kelas lengkap (program 1), parsial (program 2), dan kosong (0 program ditolak)."""
    # 1. Lengkap
    res_full = requests.post(
        f"{base_url}/api/esg-reports",
        headers=HEADERS_COMPANY,
        json={"title": "EP Lengkap TC006", "period": "Q1 2026 (Jan - Mar)", "programIds": [1], "status": "DRAFT"},
        timeout=5,
    )
    assert res_full.status_code == 201
    assert res_full.json()["summaryMetrics"]["actualRealizedBudget"] is not None

    # 2. Sebagian tidak tersedia
    res_partial = requests.post(
        f"{base_url}/api/esg-reports",
        headers=HEADERS_COMPANY,
        json={"title": "EP Parsial TC006", "period": "Q3 2026 (Jul - Sep)", "programIds": [2], "status": "DRAFT"},
        timeout=5,
    )
    assert res_partial.status_code == 201
    assert res_partial.json()["summaryMetrics"]["actualRealizedBudget"] is None

    # 3. Kosong di UI -> validasi menolak submit tanpa memilih minimal 1 program
    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)
    modal = open_create_snapshot_modal(driver)
    fill_and_submit_snapshot_modal(
        driver,
        modal,
        title="EP Kosong TC006",
        period_value="Q4 2026 (Okt - Des)",
        program_indices=[],
        finalize=False,
        expect_close=False,
    )
    assert modal.is_displayed()

from selenium.webdriver.common.by import By

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    submit_review_in_modal,
    api_create_progress_report,
)


def test_tc_pbi21_005_menolak_persetujuan_data_tidak_lengkap(driver, base_url):
    """TC.PBI21.005.001 (Negative): Laporan tanpa bukti wajib ditolak saat dipilih Disetujui."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Tidak Lengkap TC.PBI21.005",
        period="Triwulan IV (Okt - Des 2026)",
        doc="",
        evidence=[],
    )
    report_id = created["id"]

    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    open_report_detail_modal(driver, report_id)

    submit_review_in_modal(driver, "Disetujui", "Coba setujui laporan tidak lengkap TC005")

    modal_text = driver.find_element(By.ID, "reportReviewModal").text
    assert "belum memenuhi syarat persetujuan" in modal_text.lower() or "belum lengkap" in modal_text.lower()

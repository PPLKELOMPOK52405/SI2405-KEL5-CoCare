from selenium.webdriver.common.by import By

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    submit_review_in_modal,
    api_create_progress_report,
)


def test_tc_pbi21_003_menyetujui_laporan_data_lengkap(driver, base_url):
    """TC.PBI21.003.001: Perusahaan menetapkan Disetujui pada laporan lengkap beserta catatan."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Lengkap TC.PBI21.003",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-lengkap-q3.pdf",
        evidence=["foto-lapangan.jpg", "berita-acara.pdf"],
    )
    report_id = created["id"]

    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    open_report_detail_modal(driver, report_id)

    note_text = "Disetujui penuh karena dokumen dan bukti lengkap TC003."
    submit_review_in_modal(driver, "Disetujui", note_text)

    modal_text = driver.find_element(By.ID, "reportReviewModal").text
    assert "Disetujui" in modal_text
    assert note_text in modal_text
    assert "Bambang Sudiro" in modal_text

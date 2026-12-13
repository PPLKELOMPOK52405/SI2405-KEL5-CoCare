from selenium.webdriver.common.by import By

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    submit_review_in_modal,
    api_create_progress_report,
)


def test_tc_pbi21_004_meminta_revisi_laporan(driver, base_url):
    """TC.PBI21.004.001: Perusahaan menetapkan Perlu Revisi dengan catatan; Mitra dapat melihat permintaan revisi."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Revisi TC.PBI21.004",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-revisi.pdf",
        evidence=["foto-awal.jpg"],
    )
    report_id = created["id"]

    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    open_report_detail_modal(driver, report_id)

    revisi_note = "Mohon lengkapi rincian kuitansi termin ke-2 TC004."
    submit_review_in_modal(driver, "Perlu Revisi", revisi_note)

    # Mitra login & cek status Perlu Revisi + catatan tampil
    login_user(driver, base_url, role="Mitra")
    open_workspace_laporan_tab(driver, base_url)
    row = driver.find_element(By.CSS_SELECTOR, f"tr[data-report-id='{report_id}']")
    assert "Perlu Revisi" in row.text
    modal_mitra = open_report_detail_modal(driver, report_id)
    assert revisi_note in modal_mitra.text

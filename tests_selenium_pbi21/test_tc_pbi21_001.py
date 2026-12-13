from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    submit_review_in_modal,
    api_create_progress_report,
)


def test_tc_pbi21_001_menambahkan_catatan_review(driver, base_url):
    """TC.PBI21.001.001: Perusahaan menambahkan catatan review pada laporan terkirim."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Uji TC.PBI21.001",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-q3.pdf",
        evidence=["foto-1.jpg"],
    )
    report_id = created["id"]

    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    open_report_detail_modal(driver, report_id)

    note_text = "Catatan review awal TC.PBI21.001: cek lampiran dokumentasi."
    submit_review_in_modal(driver, "DRAFT", note_text)

    WebDriverWait(driver, 12).until(
        lambda d: note_text in d.find_element(By.ID, "reportReviewModal").text
    )
    modal_text = driver.find_element(By.ID, "reportReviewModal").text
    assert note_text in modal_text
    assert "DRAFT" in modal_text
    assert "Triwulan III" in modal_text

from selenium.webdriver.common.by import By

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    submit_review_in_modal,
    api_create_progress_report,
)


def test_tc_pbi21_007_state_transition(driver, base_url):
    """TC.PBI21.007.001 (State Transition): Menunggu Review -> DRAFT -> Perlu Revisi -> Koreksi Disetujui."""
    created = api_create_progress_report(
        base_url,
        title="Laporan State Transition TC.PBI21.007",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-st.pdf",
        evidence=["bukti-st.jpg"],
    )
    report_id = created["id"]

    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    open_report_detail_modal(driver, report_id)

    # 1. Simpan DRAFT
    submit_review_in_modal(driver, "DRAFT", "Draft awal pemeriksaan TC007")
    # 2. Tetapkan Perlu Revisi
    submit_review_in_modal(driver, "Perlu Revisi", "Perlu revisi lampiran TC007")
    # 3. Koreksi menjadi Disetujui
    submit_review_in_modal(driver, "Disetujui", "Koreksi final menjadi Disetujui TC007")

    modal_text = driver.find_element(By.ID, "reportReviewModal").text
    assert "Disetujui" in modal_text
    assert "Perlu Revisi" in modal_text
    assert "Koreksi" in modal_text

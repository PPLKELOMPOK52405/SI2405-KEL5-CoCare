import requests
from selenium.webdriver.common.by import By

from tests_selenium_pbi21.helpers import (
    login_user,
    open_admin_review_tab,
    open_report_detail_modal,
    api_create_progress_report,
)


def test_tc_pbi21_008_decision_table_role_dan_kelengkapan(driver, base_url):
    """TC.PBI21.008.001 (Decision Table): Admin hanya bisa catatan audit; hanya Perusahaan atas laporan lengkap bisa Disetujui."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Decision Table TC.PBI21.008",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-dt.pdf",
        evidence=["bukti-dt.jpg"],
    )
    report_id = created["id"]

    # Admin login -> masuk ke /admin -> Review Laporan -> tidak memiliki pilihan Disetujui/Perlu Revisi
    login_user(driver, base_url, role="Admin")
    open_admin_review_tab(driver, base_url)
    modal_admin = open_report_detail_modal(driver, report_id)
    assert len(driver.find_elements(By.ID, "reviewDecisionSelect")) == 0
    assert "Mode Audit Super Admin" in modal_admin.text

    # Backend juga menolak Admin menetapkan Disetujui (403)
    res_admin_approve = requests.post(
        f"{base_url}/api/workspace/report-reviews",
        headers={"x-user-role": "Admin", "x-user-email": "admin@cocare.id"},
        json={"reportId": report_id, "decision": "Disetujui", "note": "Coba approve sebagai admin", "isDraft": False},
        timeout=5,
    )
    assert res_admin_approve.status_code == 403

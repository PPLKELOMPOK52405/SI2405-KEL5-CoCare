import requests

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    submit_review_in_modal,
    api_create_progress_report,
)


def test_tc_pbi21_002_melihat_status_dan_catatan_sesuai_akses(driver, base_url):
    """TC.PBI21.002.001: Perusahaan & Mitra melihat review sesuai akses; DRAFT disembunyikan dari Mitra; Pengunjung ditolak."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Uji Akses TC.PBI21.002",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-q3.pdf",
        evidence=["foto-1.jpg"],
    )
    report_id = created["id"]

    # Perusahaan tambah DRAFT & FINAL
    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    open_report_detail_modal(driver, report_id)
    draft_note = "Catatan internal DRAFT khusus perusahaan TC002"
    final_note = "Catatan resmi FINAL terlihat oleh mitra TC002"
    submit_review_in_modal(driver, "DRAFT", draft_note)
    submit_review_in_modal(driver, "Disetujui", final_note)

    # Mitra hanya melihat catatan FINAL, bukan DRAFT
    login_user(driver, base_url, role="Mitra")
    open_workspace_laporan_tab(driver, base_url)
    modal_mitra = open_report_detail_modal(driver, report_id)
    assert final_note in modal_mitra.text
    assert draft_note not in modal_mitra.text

    # Pengunjung ditolak oleh API (403)
    res_guest = requests.get(
        f"{base_url}/api/workspace/report-reviews/reports",
        headers={"x-user-role": "Pengunjung"},
        timeout=5,
    )
    assert res_guest.status_code == 403

import requests

from tests_selenium_pbi21.helpers import (
    login_user,
    open_workspace_laporan_tab,
    open_report_detail_modal,
    api_create_progress_report,
)


def test_tc_pbi21_006_mempertahankan_keputusan_final(driver, base_url):
    """TC.PBI21.006.001 (Negative): Keputusan final tidak dapat dihapus permanen; koreksi lewat catatan lanjutan."""
    created = api_create_progress_report(
        base_url,
        title="Laporan Final Audit TC.PBI21.006",
        period="Triwulan III (Jul - Sep 2026)",
        doc="laporan-final.pdf",
        evidence=["foto-final.jpg"],
    )
    report_id = created["id"]

    # Buat keputusan final
    res_post = requests.post(
        f"{base_url}/api/workspace/report-reviews",
        headers={"x-user-role": "Perusahaan", "x-user-email": "bambang@pertiwi.co.id"},
        json={"reportId": report_id, "decision": "Disetujui", "note": "Keputusan final awal TC006", "isDraft": False},
        timeout=5,
    )
    assert res_post.status_code == 201
    final_review_id = res_post.json()["review"]["id"]

    # Coba hapus & ubah langsung via API -> wajib ditolak 400
    res_del = requests.delete(
        f"{base_url}/api/workspace/report-reviews/{final_review_id}",
        headers={"x-user-role": "Perusahaan", "x-user-email": "bambang@pertiwi.co.id"},
        timeout=5,
    )
    assert res_del.status_code == 400

    res_patch = requests.patch(
        f"{base_url}/api/workspace/report-reviews/{final_review_id}",
        headers={"x-user-role": "Perusahaan", "x-user-email": "bambang@pertiwi.co.id"},
        json={"note": "Ubah langsung tanpa koreksi", "isDraft": False},
        timeout=5,
    )
    assert res_patch.status_code == 400

    # Di UI, item FINAL tidak memiliki tombol Hapus Draft, dan tersedia form Catatan Lanjutan
    login_user(driver, base_url, role="Perusahaan")
    open_workspace_laporan_tab(driver, base_url)
    modal = open_report_detail_modal(driver, report_id)
    assert "Hapus Draft" not in modal.text
    assert "Koreksi" in modal.text or "Lanjutan" in modal.text

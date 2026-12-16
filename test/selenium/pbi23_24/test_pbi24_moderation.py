"""
Selenium E2E — PBI-24: Tindak Lanjut Moderasi.

Jalankan di Chrome terlihat:
python -m pytest -c test/selenium/pytest.ini \
  test/selenium/pbi23_24/test_pbi24_moderation.py -v --headed --browser chrome
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select, WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from .helpers import (
    USER_PERUSAHAAN,
    browser_fetch,
    create_case_via_ui,
    create_report_via_ui,
    js_click,
    login_admin,
    login_user,
    open_case_detail,
    open_moderation_panel,
    open_report_detail,
    open_reports_page,
    set_react_value,
    submit_follow_up,
)


def _open_seed_case(driver, base_url):
    open_moderation_panel(driver, base_url)
    js_click(driver, driver.find_element(By.ID, "moderationCasesTab"))
    return open_case_detail(driver, 1)


def test_tc_pbi24_001_001_buat_kasus_dari_laporan(driver, base_url):
    """Positive: Admin membuat kasus yang tetap terhubung ke laporan asal."""
    login_admin(driver, base_url)
    open_moderation_panel(driver, base_url)
    created = create_case_via_ui(
        driver,
        2,
        priority="URGENT",
        initial_note=(
            "Periksa pola permintaan akses dan validasi kronologi secara internal."
        ),
    )

    text = created["dialog"].text
    assert created["number"].startswith("MOD-")
    assert "Kasus Dibuka" in text
    assert "Mendesak" in text
    assert "RPT-2026-0002" in text
    assert "Dalam Peninjauan" in text
    assert "CASE CREATED" in text
    assert "CASE INITIAL NOTE ADDED" in text
    assert "Super Admin Co-Care" in text


def test_tc_pbi24_002_001_detail_bukti_dan_riwayat_kasus(
    driver, base_url
):
    """Positive: bukti privat dan riwayat laporan ikut terlihat di kasus Admin."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    report = create_report_via_ui(
        driver,
        base_url,
        target_id="2",
        category="FRAUD",
        description=(
            "Bukti transaksi menunjukkan nilai yang berbeda dari ringkasan "
            "anggaran program yang dipublikasikan."
        ),
        evidence={
            "name": "bukti-kasus-admin.pdf",
            "mime": "application/pdf",
            "content": "%PDF-1.4 bukti kasus admin",
        },
    )

    login_admin(driver, base_url)
    open_moderation_panel(driver, base_url)
    js_click(
        driver,
        WebDriverWait(driver, 15).until(
            EC.element_to_be_clickable(
                (By.ID, f"btnReviewModerationReport_{report['id']}")
            )
        ),
    )
    report_detail = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.ID, "adminReportDetailDialog"))
    )
    assert "bukti-kasus-admin.pdf" in report_detail.text
    assert "REPORT SUBMITTED" in report_detail.text
    assert "Bambang Sudiro" in report_detail.text

    js_click(driver, driver.find_element(By.ID, "btnOpenCreateModerationCase"))
    WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.ID, "createModerationCaseDialog"))
    )
    Select(driver.find_element(By.ID, "case-priority")).select_by_value("HIGH")
    set_react_value(
        driver,
        driver.find_element(By.ID, "case-note"),
        "Bandingkan bukti transaksi dengan metadata dan dokumen sumber.",
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitCreateModerationCase"))
    case_detail = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.ID, "adminCaseDetailDialog"))
    )
    WebDriverWait(driver, 15).until(
        lambda current: report["number"] in case_detail.text
    )
    assert "bukti-kasus-admin.pdf" in case_detail.text
    assert report["number"] in case_detail.text
    assert "CASE CREATED" in case_detail.text


def test_tc_pbi24_003_001_tindak_lanjut_dan_status_action_required(
    driver, base_url
):
    """State transition: IN_REVIEW -> ACTION_REQUIRED, terlihat oleh pelapor."""
    login_admin(driver, base_url)
    detail = _open_seed_case(driver, base_url)
    assert "Dalam Penyelidikan" in detail.text

    note = (
        "Pelapor perlu mengirim dokumen sumber agar tim dapat memverifikasi "
        "kemiripan proposal."
    )
    decision = "Meminta klarifikasi dan dokumen sumber dari pelapor"
    detail = submit_follow_up(
        driver,
        action_type="INVESTIGATION",
        next_status="ACTION_REQUIRED",
        visibility="REPORTER",
        note=note,
        decision=decision,
    )
    assert "Tindakan Diperlukan" in detail.text
    assert note in detail.text
    assert decision in detail.text
    assert "Terlihat Pelapor" in detail.text
    assert "Perlu Informasi" in detail.text

    login_user(driver, base_url, USER_PERUSAHAAN)
    open_reports_page(driver, base_url)
    report_detail = open_report_detail(driver, 1)
    assert "Perlu Informasi" in report_detail.text
    assert decision in report_detail.text
    assert "REPORT STATUS UPDATED BY MODERATION" in report_detail.text


def test_tc_pbi24_004_001_nonadmin_tidak_dapat_mengakses_moderasi(
    driver, base_url
):
    """Negative/RBAC: Perusahaan ditolak oleh guard UI dan API Admin."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    driver.get(f"{base_url}/admin")
    wait = WebDriverWait(driver, 15)
    wait.until(lambda current: "/dashboard" in current.current_url)
    assert not driver.find_elements(By.ID, "moderationPanel")

    read_denied = browser_fetch(driver, "/api/admin/moderation-cases/1")
    update_denied = browser_fetch(
        driver,
        "/api/admin/moderation-cases/1/follow-ups",
        method="POST",
        payload={
            "actionType": "WARNING",
            "nextStatus": "ACTION_REQUIRED",
            "visibility": "REPORTER",
            "note": "Upaya perubahan oleh pengguna nonadmin harus ditolak.",
            "decision": "",
        },
    )
    assert read_denied["status"] == 403
    assert update_denied["status"] == 403
    assert "khusus untuk role Admin" in driver.find_element(By.TAG_NAME, "body").text


def test_tc_pbi24_005_001_gabung_kasus_duplikat_tanpa_hapus(
    driver, base_url
):
    """Positive/state: kasus sumber menjadi MERGED dan tetap dapat ditelusuri."""
    login_admin(driver, base_url)
    open_moderation_panel(driver, base_url)
    source = create_case_via_ui(
        driver,
        2,
        priority="MEDIUM",
        initial_note="Bandingkan objek laporan dengan kasus moderasi yang sudah aktif.",
    )
    assert source["id"] == 2

    js_click(driver, driver.find_element(By.ID, "btnOpenMergeModerationCase"))
    wait = WebDriverWait(driver, 15)
    wait.until(
        EC.visibility_of_element_located((By.ID, "mergeModerationCaseDialog"))
    )
    Select(driver.find_element(By.ID, "merge-target")).select_by_value("1")
    reason = (
        "Objek, kronologi, dan bukti mengarah pada insiden yang sama dengan "
        "kasus canonical."
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "merge-reason"),
        reason,
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitMergeModerationCase"))
    wait.until(
        EC.invisibility_of_element_located((By.ID, "mergeModerationCaseDialog"))
    )
    source_detail = driver.find_element(By.ID, "adminCaseDetailDialog")
    assert "Digabung" in source_detail.text
    assert "Kasus canonical: #1" in source_detail.text
    assert "CASE MERGED" in source_detail.text
    assert reason in source_detail.text

    source_api = browser_fetch(driver, "/api/admin/moderation-cases/2")
    target_api = browser_fetch(driver, "/api/admin/moderation-cases/1")
    report_api = browser_fetch(driver, "/api/trust-safety/reports/2")
    hard_delete = browser_fetch(
        driver, "/api/admin/moderation-cases/2", method="DELETE"
    )
    assert source_api["body"]["data"]["status"] == "MERGED"
    assert len(target_api["body"]["data"]["reports"]) == 2
    assert report_api["body"]["data"]["status"] == "DUPLICATE"
    assert hard_delete["status"] == 405
    assert hard_delete["body"]["code"] == "HARD_DELETE_NOT_ALLOWED"


def test_tc_pbi24_006_001_decision_table_transisi_dan_catatan_internal(
    driver, base_url
):
    """Decision table: opsi transisi valid tersedia dan catatan internal privat."""
    login_admin(driver, base_url)
    _open_seed_case(driver, base_url)
    js_click(driver, driver.find_element(By.ID, "btnOpenModerationFollowUp"))
    wait = WebDriverWait(driver, 15)
    wait.until(
        EC.visibility_of_element_located((By.ID, "moderationFollowUpDialog"))
    )
    next_status = Select(driver.find_element(By.ID, "next-status"))
    status_values = {option.get_attribute("value") for option in next_status.options}
    assert status_values == {
        "IN_REVIEW",
        "ACTION_REQUIRED",
        "RESOLVED",
        "CLOSED",
    }
    assert "OPEN" not in status_values
    assert "MERGED" not in status_values

    secret_note = (
        "CATATAN-RAHASIA-PBI24 hanya untuk tim moderasi dan tidak untuk pelapor."
    )
    secret_decision = "KEPUTUSAN-RAHASIA-PBI24"
    Select(driver.find_element(By.ID, "action-type")).select_by_value("OTHER")
    next_status.select_by_value("IN_REVIEW")
    Select(driver.find_element(By.ID, "action-visibility")).select_by_value(
        "INTERNAL"
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "action-note"),
        secret_note,
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "action-decision"),
        secret_decision,
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitModerationFollowUp"))
    wait.until(
        EC.invisibility_of_element_located((By.ID, "moderationFollowUpDialog"))
    )
    admin_detail = driver.find_element(By.ID, "adminCaseDetailDialog")
    assert secret_note in admin_detail.text
    assert secret_decision in admin_detail.text
    assert "Internal Admin" in admin_detail.text

    invalid_transition = browser_fetch(
        driver,
        "/api/admin/moderation-cases/1",
        method="PATCH",
        payload={
            "status": "OPEN",
            "reason": "Transisi mundur tanpa mekanisme yang diizinkan.",
        },
    )
    assert invalid_transition["status"] == 422

    login_user(driver, base_url, USER_PERUSAHAAN)
    open_reports_page(driver, base_url)
    reporter_detail = open_report_detail(driver, 1)
    assert secret_note not in reporter_detail.text
    assert secret_decision not in reporter_detail.text
    reporter_api = browser_fetch(driver, "/api/trust-safety/reports/1")
    linked_case = reporter_api["body"]["data"]["linkedCase"]
    assert linked_case["decision"] == ""
    assert all(
        item.get("note") != secret_note for item in linked_case["followUps"]
    )


def test_tc_pbi24_007_001_state_transition_resolved_ke_closed(
    driver, base_url
):
    """State transition: IN_REVIEW -> RESOLVED -> CLOSED dan masuk arsip."""
    login_admin(driver, base_url)
    _open_seed_case(driver, base_url)

    resolution_note = (
        "Pemeriksaan selesai dan ditemukan duplikasi narasi tanpa dampak "
        "keamanan tambahan."
    )
    decision = "Program diwajibkan memperbarui narasi dan sumber dokumen"
    resolved_detail = submit_follow_up(
        driver,
        action_type="CONTENT_RESTRICTION",
        next_status="RESOLVED",
        visibility="REPORTER",
        note=resolution_note,
        decision=decision,
    )
    assert "Terselesaikan" in resolved_detail.text
    assert decision in resolved_detail.text

    close_note = (
        "Seluruh tindakan korektif telah dikonfirmasi sehingga kasus dapat ditutup."
    )
    closed_detail = submit_follow_up(
        driver,
        action_type="NO_ACTION",
        next_status="CLOSED",
        visibility="REPORTER",
        note=close_note,
    )
    assert "Ditutup" in closed_detail.text
    assert close_note in closed_detail.text
    assert "Tambah Tindak Lanjut" in closed_detail.text
    assert "Gabungkan" not in closed_detail.text

    case_api = browser_fetch(driver, "/api/admin/moderation-cases/1")
    report_api = browser_fetch(driver, "/api/trust-safety/reports/1")
    assert case_api["body"]["data"]["status"] == "CLOSED"
    assert case_api["body"]["data"]["closedAt"]
    assert report_api["body"]["data"]["status"] == "CLOSED"

    js_click(
        driver,
        closed_detail.find_element(By.CSS_SELECTOR, ".modal-close-btn"),
    )
    wait = WebDriverWait(driver, 15)
    wait.until(
        EC.invisibility_of_element_located((By.ID, "adminCaseDetailDialog"))
    )
    js_click(driver, driver.find_element(By.ID, "moderationArchiveTab"))
    archive_row = wait.until(
        EC.visibility_of_element_located((By.ID, "moderationCaseRow_1"))
    )
    assert "Ditutup" in archive_row.text

"""
Selenium E2E — PBI-23: Data Laporan Penyalahgunaan.

Jalankan di Chrome terlihat:
python -m pytest -c test/selenium/pytest.ini \
  test/selenium/pbi23_24/test_pbi23_reports.py -v --headed --browser chrome
"""

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import Select, WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from .helpers import (
    USER_MITRA,
    USER_PERUSAHAAN,
    browser_fetch,
    browser_fetch_binary,
    create_report_via_ui,
    inject_file,
    js_click,
    login_admin,
    login_user,
    open_moderation_panel,
    open_report_detail,
    open_reports_page,
    set_react_value,
    wait_for_toast,
)


VALID_DESCRIPTION = (
    "Program menampilkan informasi penggunaan dana yang tidak konsisten "
    "dengan dokumen publik dan perlu ditinjau oleh tim moderasi."
)


def test_tc_pbi23_001_001_buat_laporan_dengan_bukti(driver, base_url):
    """Positive: laporan valid dan bukti privat tersimpan dengan audit awal."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    created = create_report_via_ui(
        driver,
        base_url,
        target_id="1",
        category="FRAUD",
        description=VALID_DESCRIPTION,
        evidence={
            "name": "bukti-pbi23.pdf",
            "mime": "application/pdf",
            "content": "%PDF-1.4 bukti otomatis PBI-23",
        },
    )

    text = created["dialog"].text
    assert created["number"].startswith("RPT-")
    assert "Terkirim" in text
    assert VALID_DESCRIPTION in text
    assert "bukti-pbi23.pdf" in text
    assert "Bukti Terlampir (1)" in text
    assert "REPORT SUBMITTED" in text


def test_tc_pbi23_002_001_hak_akses_dan_bukti_privat(driver, base_url):
    """Decision table: pemilik dan Admin boleh membaca; pengguna lain ditolak."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    created = create_report_via_ui(
        driver,
        base_url,
        target_id="2",
        category="MISLEADING_INFORMATION",
        description=VALID_DESCRIPTION,
        evidence={
            "name": "bukti-privat.png",
            "mime": "image/png",
            "content": "PNG bukti privat PBI-23",
        },
    )
    report_id = created["id"]

    owner_detail = browser_fetch(
        driver, f"/api/trust-safety/reports/{report_id}"
    )
    assert owner_detail["status"] == 200
    evidence_url = owner_detail["body"]["data"]["evidence"][0]["downloadUrl"]
    owner_download = browser_fetch_binary(driver, evidence_url)
    assert owner_download["status"] == 200
    assert owner_download["size"] > 0
    assert "no-store" in owner_download["headers"].get("cache-control", "")
    assert owner_download["headers"].get("x-content-type-options") == "nosniff"

    login_user(driver, base_url, USER_MITRA)
    denied_detail = browser_fetch(
        driver, f"/api/trust-safety/reports/{report_id}"
    )
    denied_evidence = browser_fetch_binary(driver, evidence_url)
    assert denied_detail["status"] == 404
    assert denied_evidence["status"] == 404
    open_reports_page(driver, base_url)
    assert created["number"] not in driver.find_element(By.ID, "view-reports").text
    assert "RPT-2026-0002" in driver.find_element(By.ID, "view-reports").text

    login_admin(driver, base_url)
    open_moderation_panel(driver, base_url)
    js_click(
        driver,
        WebDriverWait(driver, 15).until(
            EC.element_to_be_clickable(
                (By.ID, f"btnReviewModerationReport_{report_id}")
            )
        ),
    )
    admin_detail = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((By.ID, "adminReportDetailDialog"))
    )
    assert created["number"] in admin_detail.text
    assert "bukti-privat.png" in admin_detail.text
    assert browser_fetch_binary(driver, evidence_url)["status"] == 200


def test_tc_pbi23_003_001_tambah_informasi_dan_bukti(driver, base_url):
    """Positive: informasi baru ditambahkan tanpa mengubah laporan awal."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    open_reports_page(driver, base_url)
    detail = open_report_detail(driver, 1)
    original_description = (
        "Proposal program memiliki bagian anggaran dan narasi dampak yang identik"
    )
    assert original_description in detail.text

    js_click(driver, driver.find_element(By.ID, "btnOpenReportAddition"))
    wait = WebDriverWait(driver, 15)
    wait.until(EC.visibility_of_element_located((By.ID, "reportAdditionDialog")))
    addition = (
        "Klarifikasi tambahan: pola yang sama ditemukan pada lampiran anggaran "
        "versi terbaru tanggal 20 November 2026."
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "addition-message"),
        addition,
    )
    inject_file(
        driver,
        "addition-evidence",
        "klarifikasi-tambahan.png",
        "image/png",
        "PNG klarifikasi tambahan",
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitReportAddition"))
    wait_for_toast(driver, "berhasil dicatat")
    wait.until(
        EC.invisibility_of_element_located((By.ID, "reportAdditionDialog"))
    )

    detail = driver.find_element(By.ID, "trustReportDetailDialog")
    assert addition in detail.text
    assert original_description in detail.text
    assert "klarifikasi-tambahan.png" in detail.text
    assert "Informasi Tambahan (1)" in detail.text
    assert "REPORT INFORMATION ADDED" in detail.text


def test_tc_pbi23_004_001_validasi_field_wajib_dan_format_bukti(
    driver, base_url
):
    """Negative/EP: field wajib dan tipe berkas di luar kelas valid ditolak."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    open_reports_page(driver, base_url)
    initial = browser_fetch(driver, "/api/trust-safety/reports?limit=100")
    initial_total = initial["body"]["meta"]["total"]

    wait = WebDriverWait(driver, 15)
    js_click(driver, driver.find_element(By.ID, "btnOpenCreateTrustReport"))
    wait.until(
        EC.visibility_of_element_located((By.ID, "createTrustReportDialog"))
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitTrustReport"))
    errors = wait.until(
        lambda current: current.find_elements(
            By.CSS_SELECTOR, "#createTrustReportDialog .trust-field-error"
        )
    )
    error_text = " ".join(item.text for item in errors)
    assert "Pilih objek" in error_text
    assert "Pilih kategori" in error_text
    assert "minimal 20 karakter" in error_text

    Select(driver.find_element(By.ID, "report-target")).select_by_value("1")
    Select(driver.find_element(By.ID, "report-category")).select_by_value("OTHER")
    set_react_value(
        driver,
        driver.find_element(By.ID, "report-description"),
        VALID_DESCRIPTION,
    )
    inject_file(
        driver,
        "report-evidence",
        "script-berbahaya.exe",
        "application/x-msdownload",
        "bukan bukti yang didukung",
    )
    wait.until(
        EC.text_to_be_present_in_element(
            (
                By.CSS_SELECTOR,
                "#createTrustReportDialog .trust-field-error",
            ),
            "format berkas tidak didukung",
        )
    )
    after = browser_fetch(driver, "/api/trust-safety/reports?limit=100")
    assert after["body"]["meta"]["total"] == initial_total


def test_tc_pbi23_005_001_tarik_laporan_tanpa_hard_delete(driver, base_url):
    """State transition: SUBMITTED -> WITHDRAWN dan rekam audit tetap ada."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    created = create_report_via_ui(
        driver,
        base_url,
        target_id="3",
        category="DUPLICATE_CONTENT",
        description=VALID_DESCRIPTION,
    )

    js_click(driver, driver.find_element(By.ID, "btnOpenWithdrawReport"))
    wait = WebDriverWait(driver, 15)
    wait.until(EC.visibility_of_element_located((By.ID, "withdrawReportDialog")))
    set_react_value(
        driver,
        driver.find_element(By.ID, "withdraw-reason"),
        "terlalu",
    )
    js_click(driver, driver.find_element(By.ID, "btnConfirmWithdrawReport"))
    wait.until(
        EC.text_to_be_present_in_element(
            (By.CSS_SELECTOR, "#withdrawReportDialog .trust-field-error"),
            "minimal 10 karakter",
        )
    )

    reason = "Laporan salah sasaran dan perlu ditarik oleh pelapor."
    set_react_value(
        driver,
        driver.find_element(By.ID, "withdraw-reason"),
        reason,
    )
    js_click(driver, driver.find_element(By.ID, "btnConfirmWithdrawReport"))
    wait_for_toast(driver, "ditarik tanpa")
    wait.until(
        EC.invisibility_of_element_located((By.ID, "withdrawReportDialog"))
    )
    detail = driver.find_element(By.ID, "trustReportDetailDialog")
    assert "Ditarik Pelapor" in detail.text
    assert reason in detail.text
    assert "REPORT WITHDRAWN" in detail.text
    assert not detail.find_elements(By.ID, "btnOpenReportAddition")
    assert not detail.find_elements(By.ID, "btnOpenWithdrawReport")

    hard_delete = browser_fetch(
        driver,
        f"/api/trust-safety/reports/{created['id']}",
        method="DELETE",
    )
    persisted = browser_fetch(
        driver, f"/api/trust-safety/reports/{created['id']}"
    )
    assert hard_delete["status"] == 405
    assert hard_delete["body"]["code"] == "HARD_DELETE_NOT_ALLOWED"
    assert persisted["status"] == 200
    assert persisted["body"]["data"]["status"] == "WITHDRAWN"


def test_tc_pbi23_006_001_equivalence_partition_objek_laporan(
    driver, base_url
):
    """EP: akun valid diterima; akun sendiri/Admin/objek tak dikenal ditolak."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    open_reports_page(driver, base_url)
    wait = WebDriverWait(driver, 15)
    js_click(driver, driver.find_element(By.ID, "btnOpenCreateTrustReport"))
    wait.until(
        EC.visibility_of_element_located((By.ID, "createTrustReportDialog"))
    )
    js_click(driver, driver.find_element(By.ID, "reportTargetTypeACCOUNT"))

    target = driver.find_element(By.ID, "report-target")
    wait.until(lambda current: len(Select(target).options) > 1)
    option_values = {option.get_attribute("value") for option in Select(target).options}
    assert "3" in option_values
    assert "1" not in option_values
    assert "11" not in option_values

    Select(target).select_by_value("3")
    Select(driver.find_element(By.ID, "report-category")).select_by_value(
        "ACCOUNT_MISUSE"
    )
    set_react_value(
        driver,
        driver.find_element(By.ID, "report-description"),
        "Akun berulang kali meminta akses dokumen di luar kewenangan proyek.",
    )
    js_click(driver, driver.find_element(By.ID, "btnSubmitTrustReport"))
    wait_for_toast(driver, "berhasil dikirim")
    detail = wait.until(
        EC.visibility_of_element_located((By.ID, "trustReportDetailDialog"))
    )
    assert "Arif Wicaksono" in detail.text
    assert "Akun Pengguna" in detail.text

    invalid_category = browser_fetch(
        driver,
        "/api/trust-safety/reports",
        method="POST",
        payload={
            "targetType": "ACCOUNT",
            "targetId": "3",
            "category": "TIDAK_VALID",
            "description": VALID_DESCRIPTION,
        },
    )
    invalid_target = browser_fetch(
        driver,
        "/api/trust-safety/reports",
        method="POST",
        payload={
            "targetType": "ACCOUNT",
            "targetId": "99999",
            "category": "ACCOUNT_MISUSE",
            "description": VALID_DESCRIPTION,
        },
    )
    assert invalid_category["status"] == 400
    assert invalid_target["status"] == 422


def test_tc_pbi23_007_001_bva_panjang_uraian_19_20_2000_2001(
    driver, base_url
):
    """BVA: 19/2001 ditolak dan 20/2000 karakter diterima."""
    login_user(driver, base_url, USER_PERUSAHAAN)
    open_reports_page(driver, base_url)
    wait = WebDriverWait(driver, 15)
    js_click(driver, driver.find_element(By.ID, "btnOpenCreateTrustReport"))
    wait.until(
        EC.visibility_of_element_located((By.ID, "createTrustReportDialog"))
    )
    Select(driver.find_element(By.ID, "report-target")).select_by_value("1")
    Select(driver.find_element(By.ID, "report-category")).select_by_value("OTHER")
    description = driver.find_element(By.ID, "report-description")
    assert description.get_attribute("maxlength") == "2000"

    set_react_value(driver, description, "A" * 19)
    js_click(driver, driver.find_element(By.ID, "btnSubmitTrustReport"))
    wait.until(
        EC.text_to_be_present_in_element(
            (
                By.CSS_SELECTOR,
                "#createTrustReportDialog .trust-field-error",
            ),
            "minimal 20 karakter",
        )
    )

    set_react_value(driver, description, "B" * 20)
    js_click(driver, driver.find_element(By.ID, "btnSubmitTrustReport"))
    wait_for_toast(driver, "berhasil dikirim")
    wait.until(
        EC.visibility_of_element_located((By.ID, "trustReportDetailDialog"))
    )
    assert "B" * 20 in driver.find_element(
        By.ID, "trustReportDetailDialog"
    ).text

    accepted_max = browser_fetch(
        driver,
        "/api/trust-safety/reports",
        method="POST",
        payload={
            "targetType": "PROGRAM",
            "targetId": "1",
            "category": "OTHER",
            "description": "C" * 2000,
        },
    )
    rejected_above_max = browser_fetch(
        driver,
        "/api/trust-safety/reports",
        method="POST",
        payload={
            "targetType": "PROGRAM",
            "targetId": "1",
            "category": "OTHER",
            "description": "D" * 2001,
        },
    )
    assert accepted_max["status"] == 201
    assert rejected_above_max["status"] == 400

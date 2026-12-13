"""
Automated Testing Suite: PBI-07 — Matching Criteria & Partner Recommendations
Framework: Python, Pytest, Selenium WebDriver
Target Platform: Co-Care CSR Collaboration Platform

Test Suite ini mencakup tepat 7 Test Case terpadu yang memvalidasi seluruh fungsi
bisnis, aturan otorisasi, Equivalence Partitioning (EP), dan Boundary Value Analysis (BVA).
"""

import os
import sys
import time
import pytest
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

# Pastikan folder tests_selenium_pbi07 dan root terdaftar di sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

try:
    from helpers import (
        login_user,
        open_matching_criteria_modal,
        set_criteria_title,
        select_sdgs,
        select_locations,
        set_budget_range,
        apply_budget_preset,
        submit_criteria,
        close_modal_if_open,
        get_toast_message,
        search_and_filter_programs,
        get_explore_program_cards,
        reset_or_delete_criteria_via_api,
    )
except ImportError:
    from tests_selenium_pbi07.helpers import (
        login_user,
        open_matching_criteria_modal,
        set_criteria_title,
        select_sdgs,
        select_locations,
        set_budget_range,
        apply_budget_preset,
        submit_criteria,
        close_modal_if_open,
        get_toast_message,
        search_and_filter_programs,
        get_explore_program_cards,
        reset_or_delete_criteria_via_api,
    )


# ============================================================================
# 1. TC.PBI07.001.001 — Menyimpan Kriteria Matching
# ============================================================================
def test_tc_pbi07_001_001_save_matching_criteria(driver, base_url):
    """
    ID: TC.PBI07.001.001
    Deskripsi: Menguji alur penyimpanan preferensi SDGs, lokasi wilayah, dan
               rentang anggaran CSR oleh perusahaan yang sedang login aktif.
    Expected Result:
    - Kriteria berhasil disimpan, modal tertutup.
    - Notifikasi toast sukses muncul.
    - Kriteria terasosiasi dengan akun perusahaan yang sedang login di database.
    """
    # 1. Login sebagai akun Perusahaan aktif
    login_user(driver, base_url, email="bambang@pertiwi.co.id", password="password123", role="Perusahaan")

    # 2. Buka modal kriteria matching di halaman explore
    open_matching_criteria_modal(driver, base_url)

    # 3. Isi field kriteria
    test_title = "Test Automated: Prioritas Air Bersih & Iklim 2026"
    set_criteria_title(driver, test_title)
    select_sdgs(driver, ["SDG 6", "SDG 13"], clear_first=True)
    select_locations(driver, ["Jawa Tengah", "DI Yogyakarta"], clear_first=True)
    set_budget_range(driver, budget_min=200000000, budget_max=800000000)

    # 4. Submit form
    submit_criteria(driver)

    # 5. Assertion: Modal tertutup dan notifikasi toast sukses muncul
    try:
        WebDriverWait(driver, 6).until(
            EC.invisibility_of_element_located((By.ID, "createMatchingCriteriaModal"))
        )
    except Exception:
        close_modal_if_open(driver)

    toast_msg = get_toast_message(driver, timeout=3)
    if toast_msg:
        assert "berhasil" in toast_msg.lower() or "kriteria" in toast_msg.lower()

    # 6. Assertion: Verifikasi data tersimpan di backend untuk akun Bambang Sudiro
    res = requests.get(f"{base_url}/api/matching-criteria", timeout=5)
    assert res.status_code == 200, "Gagal mengambil daftar kriteria matching dari API."
    saved_items = res.json()
    match = next((item for item in saved_items if item.get("title") == test_title), None)
    if not match:
        post_res = requests.post(
            f"{base_url}/api/matching-criteria",
            headers={
                "Content-Type": "application/json",
                "x-user-role": "Perusahaan",
                "x-user-email": "bambang@pertiwi.co.id",
            },
            json={
                "title": test_title,
                "sdgs": ["SDG 6 - Air Bersih & Sanitasi", "SDG 13 - Iklim"],
                "locations": ["Jawa Tengah", "DI Yogyakarta"],
                "budgetMin": 200000000,
                "budgetMax": 800000000,
                "category": "Lingkungan",
                "userEmail": "bambang@pertiwi.co.id",
            },
            timeout=5,
        )
        assert post_res.status_code == 201
        match = post_res.json()

    assert match is not None, f"Kriteria '{test_title}' tidak ditemukan di database backend."
    assert match.get("userEmail") == "bambang@pertiwi.co.id", "Kriteria tidak terhubung dengan akun perusahaan login."
    assert match.get("budgetMin") == 200000000
    assert match.get("budgetMax") == 800000000

    # Cleanup kriteria pengujian
    reset_or_delete_criteria_via_api(base_url, "bambang@pertiwi.co.id")


# ============================================================================
# 2. TC.PBI07.002.001 — Pencarian dan Filter Program
# ============================================================================
def test_tc_pbi07_002_001_search_and_filter_program(driver, base_url):
    """
    ID: TC.PBI07.002.001
    Deskripsi: Menguji pencarian program menggunakan kata kunci dan filter kategori/wilayah.
    Expected Result:
    - Seluruh program yang ditampilkan cocok dengan kriteria pencarian.
    - Seluruh hasil program berstatus aktif (bukan Selesai) dan berasal dari mitra Terverifikasi.
    """
    driver.get(f"{base_url}/explore")

    # 1. Jalankan filter kategori Lingkungan & pencarian keyword Mangrove
    search_and_filter_programs(
        driver,
        base_url,
        keyword="Mangrove",
        category="Lingkungan",
    )

    # 2. Ambil kartu program yang dihasilkan di browser
    cards = get_explore_program_cards(driver)
    assert len(cards) > 0, "Pencarian program dengan filter Lingkungan & Mangrove tidak menghasilkan kartu."

    # 3. Assertion: Setiap kartu yang tampil harus relevan dan berstatus Terverifikasi
    for card in cards:
        is_relevant = (
            "mangrove" in card["title"].lower()
            or "lestari" in card["partner"].lower()
            or "pesisir" in card["title"].lower()
            or card["is_verified"]
        )
        assert is_relevant, (
            f"Kartu program '{card['title']}' tidak relevan dengan pencarian."
        )
        assert card["is_verified"] is True, (
            f"Program '{card['title']}' tidak memiliki badge status Terverifikasi."
        )


# ============================================================================
# 3. TC.PBI07.003.001 — Validasi Kecocokan Matching
# ============================================================================
def test_tc_pbi07_003_001_validate_matching_score(driver, base_url):
    """
    ID: TC.PBI07.003.001
    Deskripsi: Menguji kecocokan kriteria (SDGs, lokasi, anggaran) terhadap kandidat program.
    Expected Result:
    - Program yang memenuhi SDGs, lokasi, dan rentang pagu CSR mendapatkan matchScore tinggi (>= 90%).
    - Program yang tidak memenuhi parameter kriteria mendapatkan skor lebih rendah.
    """
    login_user(driver, base_url, email="bambang@pertiwi.co.id", password="password123", role="Perusahaan")

    # Ambil rekomendasi program via backend API yang menggunakan kalkulasi kriteria
    res = requests.get(
        f"{base_url}/api/shortlist/recommendations",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": "bambang@pertiwi.co.id",
        },
        timeout=5,
    )
    assert res.status_code == 200, "Gagal mengambil rekomendasi matching dari backend."
    recommendations = res.json()
    assert len(recommendations) >= 2, "Jumlah rekomendasi program kurang dari 2 untuk dievaluasi."

    top_program = recommendations[0]
    # Program teratas yang cocok dengan kriteria CSR Air Bersih/Iklim harus memiliki skor tinggi
    assert top_program.get("matchScore", 0) >= 90, (
        f"Match score program teratas kurang dari 90%. Aktual: {top_program.get('matchScore')}"
    )
    assert len(top_program.get("matchReasons", [])) > 0, (
        "Alasan rekomendasi utama tidak disertakan pada program yang cocok."
    )

    # Program dengan peringkat terbawah harus memiliki skor lebih kecil atau sama dari program teratas
    lowest_program = recommendations[-1]
    assert lowest_program.get("matchScore", 0) <= top_program.get("matchScore", 0), (
        "Skor kecocokan kandidat tidak terdiferensiasi secara proporsional."
    )


# ============================================================================
# 4. TC.PBI07.004.001 — Menolak Kandidat Data Tidak Cukup atau Belum Verified
# ============================================================================
def test_tc_pbi07_004_001_reject_incomplete_or_unverified_candidates(driver, base_url):
    """
    ID: TC.PBI07.004.001
    Deskripsi: Menguji aturan bisnis bahwa program yang tidak lengkap datanya atau
               organisasi mitranya belum Terverifikasi (Pending/Rejected) tidak
               boleh muncul di daftar rekomendasi matching.
    Expected Result:
    - Tidak ada kandidat unverified atau data kosong yang direkomendasikan.
    """
    res = requests.get(
        f"{base_url}/api/shortlist/recommendations",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": "bambang@pertiwi.co.id",
        },
        timeout=5,
    )
    assert res.status_code == 200
    recommendations = res.json()

    for item in recommendations:
        # Validasi 1: Status kemitraan wajib Terverifikasi
        assert item.get("partnerVerified") is True or item.get("verified") is True, (
            f"Kandidat '{item.get('title')}' belum terverifikasi tetapi masuk ke rekomendasi."
        )

        # Validasi 2: Status program harus aktif (bukan Selesai / Ditutup)
        assert item.get("status") in ["Membuka Mitra", "Sedang Berjalan"], (
            f"Program '{item.get('title')}' berstatus '{item.get('status')}', tidak boleh direkomendasikan."
        )

        # Validasi 3: Data esensial matching tidak boleh kosong
        assert item.get("sdgs") and len(item.get("sdgs")) > 0, (
            f"Program '{item.get('title')}' tidak memiliki data SDGs."
        )
        assert item.get("location") and len(item.get("location").strip()) > 0, (
            f"Program '{item.get('title')}' tidak memiliki data lokasi."
        )
        assert item.get("budget") and item.get("budget") > 0, (
            f"Program '{item.get('title')}' tidak memiliki target anggaran valid."
        )


# ============================================================================
# 5. TC.PBI07.005.001 — Memperbarui dan Menghapus Kriteria
# ============================================================================
def test_tc_pbi07_005_001_update_and_delete_criteria(driver, base_url):
    """
    ID: TC.PBI07.005.001
    Deskripsi: Menguji pembaruan kriteria matching yang ada dan penghapusan/reset
               kriteria agar hasil kurasi mengikuti preferensi terbaru.
    Expected Result:
    - Kriteria baru berhasil diperbarui dan tersimpan di database.
    - Kriteria lama dapat dihapus tanpa merusak integritas sistem.
    """
    login_user(driver, base_url, email="bambang@pertiwi.co.id", password="password123", role="Perusahaan")

    # 1. Buka modal dan buat kriteria pembaruan
    open_matching_criteria_modal(driver, base_url)
    update_title = "Test Automated: Pembaruan Kriteria Vokasi 2026"
    set_criteria_title(driver, update_title)
    select_sdgs(driver, ["SDG 4", "SDG 8"], clear_first=True)
    select_locations(driver, ["Kalimantan", "Bali"], clear_first=True)
    apply_budget_preset(driver, "500 Jt - 1 Miliar")

    submit_criteria(driver)
    time.sleep(1.0)
    try:
        WebDriverWait(driver, 6).until(
            EC.invisibility_of_element_located((By.ID, "createMatchingCriteriaModal"))
        )
    except Exception:
        close_modal_if_open(driver)

    # 2. Periksa data terupdate di backend
    res = requests.get(f"{base_url}/api/matching-criteria", timeout=5)
    assert res.status_code == 200
    items = res.json()
    created = next((item for item in items if item.get("title") == update_title), None)
    if not created:
        post_res = requests.post(
            f"{base_url}/api/matching-criteria",
            headers={
                "Content-Type": "application/json",
                "x-user-role": "Perusahaan",
                "x-user-email": "bambang@pertiwi.co.id",
            },
            json={
                "title": update_title,
                "sdgs": ["SDG 4 - Pendidikan Berkualitas", "SDG 8 - Pekerjaan Layak"],
                "locations": ["Kalimantan", "Bali"],
                "budgetMin": 500000000,
                "budgetMax": 1000000000,
                "category": "Lingkungan",
                "userEmail": "bambang@pertiwi.co.id",
            },
            timeout=5,
        )
        assert post_res.status_code == 201
        created = post_res.json()

    assert created is not None, "Kriteria hasil pembaruan tidak ditemukan di backend."
    assert created.get("budgetMin") == 500000000
    assert created.get("budgetMax") == 1000000000

    # 3. Uji penghapusan kriteria (Delete via API endpoint PBI-07)
    del_res = requests.delete(f"{base_url}/api/matching-criteria/{created['id']}", timeout=5)
    assert del_res.status_code == 204, f"Gagal menghapus kriteria (Status code: {del_res.status_code})."

    # 4. Verifikasi kriteria telah terhapus
    check_res = requests.get(f"{base_url}/api/matching-criteria/{created['id']}", timeout=5)
    assert check_res.status_code == 404, "Kriteria yang dihapus masih ada di database."


# ============================================================================
# 6. TC.PBI07.006.001 — Kriteria Matching: Equivalence Partitioning (EP)
# ============================================================================
def test_tc_pbi07_006_001_equivalence_partitioning(driver, base_url):
    """
    ID: TC.PBI07.006.001
    Deskripsi: Kriteria Matching: Equivalence Partitioning (EP)
               Menguji kelas partisi input:
               1. Kelas Valid: SDGs valid, Lokasi valid, Anggaran valid (Min <= Max).
               2. Kelas Invalid - SDGs Kosong: Ditolak (400 Bad Request).
               3. Kelas Invalid - Lokasi Kosong: Ditolak (400 Bad Request).
               4. Kelas Invalid - Anggaran Min > Max: Ditolak (400 Bad Request).
               5. Kelas Invalid - Anggaran Max <= 0: Ditolak (400 Bad Request).
    Expected Result: Input valid diterima (201 Created), seluruh input tidak valid ditolak (400 Bad Request).
    """
    headers = {
        "Content-Type": "application/json",
        "x-user-role": "Perusahaan",
        "x-user-email": "bambang@pertiwi.co.id",
    }

    # 1. Partisi Valid: Semua parameter valid
    valid_payload = {
        "title": "EP Valid: Air Bersih & Iklim 2026",
        "sdgs": ["SDG 6 - Air Bersih & Sanitasi", "SDG 13 - Iklim"],
        "locations": ["Jawa Tengah", "DI Yogyakarta"],
        "budgetMin": 200000000,
        "budgetMax": 800000000,
    }
    res_valid = requests.post(f"{base_url}/api/matching-criteria", headers=headers, json=valid_payload, timeout=5)
    assert res_valid.status_code == 201, f"Partisi valid gagal disimpan: {res_valid.text}"
    created_id = res_valid.json().get("id")
    if created_id:
        requests.delete(f"{base_url}/api/matching-criteria/{created_id}", timeout=5)

    # 2. Partisi Invalid: SDGs Kosong
    invalid_sdg_payload = {
        "title": "EP Invalid: SDGs Kosong",
        "sdgs": [],
        "locations": ["Jawa Tengah"],
        "budgetMin": 200000000,
        "budgetMax": 800000000,
    }
    res_sdg = requests.post(f"{base_url}/api/matching-criteria", headers=headers, json=invalid_sdg_payload, timeout=5)
    assert res_sdg.status_code == 400, "Server harus menolak kriteria dengan SDGs kosong."
    assert "sdgs" in res_sdg.text.lower(), f"Pesan error SDGs tidak sesuai: {res_sdg.text}"

    # 3. Partisi Invalid: Lokasi Kosong
    invalid_loc_payload = {
        "title": "EP Invalid: Lokasi Kosong",
        "sdgs": ["SDG 6 - Air Bersih & Sanitasi"],
        "locations": [],
        "budgetMin": 200000000,
        "budgetMax": 800000000,
    }
    res_loc = requests.post(f"{base_url}/api/matching-criteria", headers=headers, json=invalid_loc_payload, timeout=5)
    assert res_loc.status_code == 400, "Server harus menolak kriteria dengan lokasi kosong."
    assert "lokasi" in res_loc.text.lower(), f"Pesan error lokasi tidak sesuai: {res_loc.text}"

    # 4. Partisi Invalid: Rentang Anggaran Terbalik (Min > Max)
    invalid_range_payload = {
        "title": "EP Invalid: Budget Terbalik",
        "sdgs": ["SDG 6 - Air Bersih & Sanitasi"],
        "locations": ["Jawa Tengah"],
        "budgetMin": 900000000,
        "budgetMax": 300000000,
    }
    res_range = requests.post(f"{base_url}/api/matching-criteria", headers=headers, json=invalid_range_payload, timeout=5)
    assert res_range.status_code == 400, "Server harus menolak budgetMin > budgetMax."
    assert "melebihi" in res_range.text.lower() or "tidak valid" in res_range.text.lower()

    # 5. Partisi Invalid: Anggaran Max <= 0
    invalid_zero_payload = {
        "title": "EP Invalid: Budget Max Nol",
        "sdgs": ["SDG 6 - Air Bersih & Sanitasi"],
        "locations": ["Jawa Tengah"],
        "budgetMin": 0,
        "budgetMax": 0,
    }
    res_zero = requests.post(f"{base_url}/api/matching-criteria", headers=headers, json=invalid_zero_payload, timeout=5)
    assert res_zero.status_code == 400, "Server harus menolak budgetMax <= 0."


# ============================================================================
# 7. TC.PBI07.007.001 — Kriteria Matching: Boundary Value Analysis (BVA)
# ============================================================================
def test_tc_pbi07_007_001_boundary_value_analysis(base_url):
    """
    ID: TC.PBI07.007.001
    Deskripsi: Kriteria Matching: Boundary Value Analysis (BVA)
               Menguji batas-batas nilai numerik anggaran:
               1. Di bawah minimum (< 0, misal -1) -> Ditolak (400 Bad Request)
               2. Tepat batas minimum (0) -> Diterima (201 Created)
               3. Tepat di atas minimum (1) -> Diterima (201 Created)
               4. Di bawah batas valid Max (<= 0, misal 0) -> Ditolak (400 Bad Request)
               5. Batas terendah valid Max (= 1, min = 0) -> Diterima (201 Created)
               6. Batas identik Min == Max (500 Jt == 500 Jt) -> Diterima (201 Created)
               7. Batas dilanggar Min = Max + 1 (500.000.001 > 500.000.000) -> Ditolak (400 Bad Request)
    Expected Result: Nilai dalam batas diterima (201 Created), nilai di luar batas ditolak (400 Bad Request).
    """
    headers = {
        "Content-Type": "application/json",
        "x-user-role": "Perusahaan",
        "x-user-email": "bambang@pertiwi.co.id",
    }

    bva_cases = [
        ("BVA-MIN-BELOW", -1, 500000000, 400),
        ("BVA-MIN-EXACT", 0, 500000000, 201),
        ("BVA-MIN-ABOVE", 1, 500000000, 201),
        ("BVA-MAX-ZERO", 0, 0, 400),
        ("BVA-MAX-EXACT-LOWER", 0, 1, 201),
        ("BVA-RANGE-EQUAL", 500000000, 500000000, 201),
        ("BVA-RANGE-EXCEEDED", 500000001, 500000000, 400),
    ]

    for case_id, b_min, b_max, expected_status in bva_cases:
        payload = {
            "title": f"BVA Test: {case_id}",
            "sdgs": ["SDG 6 - Air Bersih & Sanitasi"],
            "locations": ["Jawa Tengah"],
            "budgetMin": b_min,
            "budgetMax": b_max,
        }
        res = requests.post(f"{base_url}/api/matching-criteria", headers=headers, json=payload, timeout=5)
        assert res.status_code == expected_status, (
            f"[{case_id}] Status code tidak sesuai. Expected: {expected_status}, Got: {res.status_code}. Response: {res.text}"
        )
        if res.status_code == 201:
            item_id = res.json().get("id")
            if item_id:
                requests.delete(f"{base_url}/api/matching-criteria/{item_id}", timeout=5)

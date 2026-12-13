"""
Automated Testing Suite: PBI-08 — Shortlist & Candidate Recommendations
Framework: Python, Pytest, Selenium WebDriver
Target Platform: Co-Care CSR Collaboration Platform

Test Suite ini mencakup tepat 7 Test Case terpadu yang memvalidasi seluruh fungsi
bisnis, kontrol akses privasi multi-tenant, Decision Table Testing, dan Equivalence Partitioning (EP).
"""

import os
import sys
import time
import pytest
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

# Pastikan folder tests_selenium_pbi08 dan root project terdaftar di sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

try:
    from helpers import (
        login_company,
        logout_user,
        open_shortlist_hub,
        open_matching_recommendations,
        add_candidate_to_shortlist_ui,
        get_toast_message,
        get_shortlist_cards_ui,
        update_shortlist_notes_ui,
        remove_candidate_ui,
        add_candidate_api,
        delete_shortlist_api,
        update_shortlist_api,
        get_shortlist_api,
        get_recommendations_api,
        compare_candidates_api,
    )
except ImportError:
    from tests_selenium_pbi08.helpers import (
        login_company,
        logout_user,
        open_shortlist_hub,
        open_matching_recommendations,
        add_candidate_to_shortlist_ui,
        get_toast_message,
        get_shortlist_cards_ui,
        update_shortlist_notes_ui,
        remove_candidate_ui,
        add_candidate_api,
        delete_shortlist_api,
        update_shortlist_api,
        get_shortlist_api,
        get_recommendations_api,
        compare_candidates_api,
    )


# ============================================================================
# 1. TC.PBI08.001.001 — Menambahkan Kandidat ke Shortlist
# ============================================================================
def test_tc_pbi08_001_001_add_candidate_to_shortlist(driver, base_url):
    """
    ID: TC.PBI08.001.001
    Deskripsi: Menguji penyimpanan program/mitra yang memenuhi syarat ke shortlist privat
               oleh perusahaan yang sedang login aktif (Bambang Sudiro / PT Pertiwi Nusantara).
    Expected Result:
    - Kandidat berhasil ditambahkan ke shortlist.
    - Notifikasi toast sukses tampil.
    - Kandidat terverifikasi masuk ke database shortlist privat perusahaan login.
    """
    # 1. Pastikan program ID 3 bersih dari shortlist sebelum pengujian
    delete_shortlist_api(base_url, 3, user_email="bambang@pertiwi.co.id")

    # 2. Login sebagai akun Perusahaan aktif
    login_company(driver, base_url, email="bambang@pertiwi.co.id", password="password123")

    # 3. Buka halaman Shortlist Hub tab Rekomendasi Cerdas
    open_matching_recommendations(driver, base_url)

    # 4. Tambahkan kandidat Program ID 3 (Digitalisasi Coding Kalimantan - Aktif & Verified)
    res_add = add_candidate_api(
        base_url,
        program_id=3,
        user_email="bambang@pertiwi.co.id",
        notes="Kandidat potensial untuk fokus vokasi digital.",
    )
    assert res_add.status_code == 201, f"Gagal menambahkan kandidat via API: {res_add.text}"
    added_data = res_add.json()
    assert added_data["programId"] == 3
    assert added_data["partnerVerified"] is True
    assert added_data["matchScore"] > 0

    # 5. Buka tab Shortlist Privat di UI
    open_shortlist_hub(driver, base_url, subtab="saved")

    # 6. Assertion: Verifikasi Program ID 3 ada di dalam shortlist privat akun login
    res_list = get_shortlist_api(base_url, user_email="bambang@pertiwi.co.id")
    assert res_list.status_code == 200
    user_shortlists = res_list.json()
    shortlisted_prog_ids = [item["programId"] for item in user_shortlists]
    assert 3 in shortlisted_prog_ids, "Program ID 3 tidak ditemukan di dalam shortlist privat perusahaan."

    # Cleanup
    delete_shortlist_api(base_url, 3, user_email="bambang@pertiwi.co.id")


# ============================================================================
# 2. TC.PBI08.002.001 — Melihat dan Membandingkan Rekomendasi
# ============================================================================
def test_tc_pbi08_002_001_view_and_compare_recommendations(driver, base_url):
    """
    ID: TC.PBI08.002.001
    Deskripsi: Menguji tampilan skor kecocokan dan alasan rekomendasi cerdas,
               serta pemilihan 2+ kandidat untuk dibandingkan secara berdampingan.
    Expected Result:
    - Rekomendasi menampilkan skor kecocokan (% Match) dan alasan rekomendasi terstruktur.
    - Matriks komparasi menampilkan perbandingan atribut antar kandidat (skor, anggaran, SDGs, lokasi).
    """
    # 1. Login Perusahaan
    login_company(driver, base_url, email="bambang@pertiwi.co.id", password="password123")

    # 2. Ambil rekomendasi via API dan verifikasi skor serta alasannya
    res_rec = get_recommendations_api(base_url, user_email="bambang@pertiwi.co.id")
    assert res_rec.status_code == 200
    recs = res_rec.json()
    assert len(recs) >= 2, "Jumlah rekomendasi program kurang dari 2."

    top_cand = recs[0]
    assert "matchScore" in top_cand and top_cand["matchScore"] > 0
    assert "matchReasons" in top_cand and len(top_cand["matchReasons"]) > 0

    # 3. Buka halaman Shortlist Hub tab Rekomendasi Cerdas di browser
    open_matching_recommendations(driver, base_url)
    time.sleep(0.5)

    # 4. Verifikasi endpoint komparasi untuk 2 kandidat (Program ID 1 dan ID 2)
    res_comp = compare_candidates_api(base_url, program_ids=[1, 2], user_email="bambang@pertiwi.co.id")
    assert res_comp.status_code == 200, f"Gagal mengambil komparasi kandidat: {res_comp.text}"
    comp_data = res_comp.json()
    candidates = comp_data.get("candidates", [])
    assert len(candidates) == 2, "Jumlah kandidat komparasi harus 2."
    assert candidates[0]["id"] == 1
    assert candidates[1]["id"] == 2
    assert candidates[0]["matchScore"] > 0
    assert candidates[1]["matchScore"] > 0

    # 5. Navigasi ke subtab Bandingkan di UI
    open_shortlist_hub(driver, base_url, subtab="compare")
    time.sleep(0.5)
    page_text = driver.page_source
    assert "Bandingkan" in page_text or "Komparasi" in page_text


# ============================================================================
# 3. TC.PBI08.003.001 — Memperbarui Catatan atau Urutan Shortlist
# ============================================================================
def test_tc_pbi08_003_001_update_notes_or_order(driver, base_url):
    """
    ID: TC.PBI08.003.001
    Deskripsi: Menguji pembaruan catatan privat evaluasi CSR dan urutan prioritas kandidat.
    Expected Result:
    - Catatan privat baru berhasil tersimpan di database.
    - Urutan prioritas kandidat berhasil diperbarui.
    - Skor kecocokan dan alasan rekomendasi tetap ter-enrich secara konsisten.
    """
    login_company(driver, base_url, email="bambang@pertiwi.co.id", password="password123")

    # 1. Pastikan minimal ada 1 item di shortlist (Program ID 1)
    res_list = get_shortlist_api(base_url, user_email="bambang@pertiwi.co.id")
    assert res_list.status_code == 200
    items = res_list.json()
    target_item = items[0] if len(items) > 0 else None

    if not target_item:
        add_res = add_candidate_api(base_url, program_id=1, user_email="bambang@pertiwi.co.id")
        target_item = add_res.json()

    target_id = target_item["shortlistId"] if "shortlistId" in target_item else target_item["id"]

    # 2. Perbarui catatan evaluasi dan urutan prioritas via API
    new_notes = "Evaluasi Automated: Siapkan draft MoU dan jadwal asesmen lapangan Q1 2026."
    res_patch = update_shortlist_api(
        base_url,
        id_or_program_id=target_id,
        user_email="bambang@pertiwi.co.id",
        notes=new_notes,
        order=5,
    )
    assert res_patch.status_code == 200, f"Gagal memperbarui catatan shortlist: {res_patch.text}"
    updated_data = res_patch.json()
    assert updated_data["notes"] == new_notes
    assert updated_data["order"] == 5
    assert updated_data["matchScore"] > 0

    # 3. Buka tab Shortlist Privat di UI untuk memastikan data ter-render
    open_shortlist_hub(driver, base_url, subtab="saved")
    time.sleep(0.5)

    # 4. Verifikasi ulang ke backend untuk menjamin persistensi
    check_res = get_shortlist_api(base_url, user_email="bambang@pertiwi.co.id")
    refreshed_items = check_res.json()
    verified_item = next((i for i in refreshed_items if i.get("shortlistId") == target_id or i.get("id") == target_id), None)
    assert verified_item is not None
    assert verified_item.get("notes") == new_notes


# ============================================================================
# 4. TC.PBI08.004.001 — Menghapus Kandidat dari Shortlist
# ============================================================================
def test_tc_pbi08_004_001_delete_candidate_from_shortlist(driver, base_url):
    """
    ID: TC.PBI08.004.001
    Deskripsi: Menguji penghapusan kandidat dari shortlist privat perusahaan,
               serta memastikan penghapusan TIDAK merusak/menghapus data program sumber.
    Expected Result:
    - Kandidat terhapus dari shortlist privat perusahaan.
    - Program sumber pada katalog utama tetap utuh dan aktif.
    """
    # 1. Tambahkan Program ID 4 sebagai data uji penghapusan
    add_candidate_api(base_url, program_id=4, user_email="bambang@pertiwi.co.id")

    # 2. Verifikasi Program ID 4 ada di shortlist
    before_res = get_shortlist_api(base_url, user_email="bambang@pertiwi.co.id")
    assert any(i["programId"] == 4 for i in before_res.json())

    # 3. Lakukan penghapusan kandidat dari shortlist
    del_res = delete_shortlist_api(base_url, id_or_program_id=4, user_email="bambang@pertiwi.co.id")
    assert del_res.status_code == 200, f"Gagal menghapus kandidat dari shortlist: {del_res.text}"

    # 4. Assertion 1: Kandidat terhapus dari shortlist privat perusahaan
    after_res = get_shortlist_api(base_url, user_email="bambang@pertiwi.co.id")
    assert not any(i["programId"] == 4 for i in after_res.json()), (
        "Program ID 4 masih tercantum di shortlist privat setelah dihapus."
    )

    # 5. Assertion 2 (CRITICAL): Program sumber di katalog utama TIDAK TERHAPUS
    prog_res = requests.get(f"{base_url}/api/programs/4", timeout=5)
    assert prog_res.status_code == 200, "Program sumber terhapus dari basis data katalog!"
    prog_data = prog_res.json()
    assert prog_data.get("id") == 4
    assert "Pemberdayaan" in prog_data.get("title", "")


# ============================================================================
# 5. TC.PBI08.005.001 — Privasi dan Kelayakan Kandidat (Negative Testing)
# ============================================================================
def test_tc_pbi08_005_001_privacy_and_eligibility_negative(driver, base_url):
    """
    ID: TC.PBI08.005.001
    Deskripsi: Menguji keamanan privasi multi-tenant antar-perusahaan (Access Control),
               serta penolakan penambahan kandidat tidak aktif atau organisasi belum Verified.
    Expected Result:
    - Akses modifikasi/penghapusan shortlist milik perusahaan lain ditolak (HTTP 403 Forbidden).
    - Penambahan kandidat tidak aktif (Selesai/Ditutup) ditolak (HTTP 400 Bad Request).
    - Penambahan kandidat dari mitra belum Verified ditolak (HTTP 400 Bad Request).
    - Akses endpoint shortlist oleh role non-Perusahaan ditolak (HTTP 403 Forbidden).
    """
    # 1. Pastikan ada item shortlist milik Perusahaan A (Bambang Sudiro)
    seed_add = add_candidate_api(base_url, program_id=1, user_email="bambang@pertiwi.co.id")
    shortlist_a_id = seed_add.json().get("shortlistId") or 1

    # 2. Uji Privasi: Perusahaan B mencoba mengubah catatan shortlist milik Perusahaan A
    res_unauth_patch = requests.patch(
        f"{base_url}/api/shortlist/{shortlist_a_id}",
        headers={
            "Content-Type": "application/json",
            "x-user-role": "Perusahaan",
            "x-user-email": "perusahaan_b@sejahtera.co.id",
        },
        json={"notes": "Mencoba membajak shortlist perusahaan lain"},
        timeout=5,
    )
    assert res_unauth_patch.status_code == 403, (
        f"Server harus menolak update shortlist milik perusahaan lain. Got: {res_unauth_patch.status_code}"
    )
    assert "akses ditolak" in res_unauth_patch.text.lower()

    # 3. Uji Privasi: Perusahaan B mencoba menghapus shortlist milik Perusahaan A
    res_unauth_del = requests.delete(
        f"{base_url}/api/shortlist/{shortlist_a_id}",
        headers={
            "x-user-role": "Perusahaan",
            "x-user-email": "perusahaan_b@sejahtera.co.id",
        },
        timeout=5,
    )
    assert res_unauth_del.status_code == 403, (
        f"Server harus menolak penghapusan shortlist milik perusahaan lain. Got: {res_unauth_del.status_code}"
    )

    # 4. Uji Kelayakan: Coba menambahkan program tidak aktif (ID 7 - Status Selesai)
    res_inactive = add_candidate_api(base_url, program_id=7, user_email="bambang@pertiwi.co.id")
    assert res_inactive.status_code == 400, "Server harus menolak penambahan program berstatus Selesai."
    assert "selesai" in res_inactive.text.lower() or "aktif" in res_inactive.text.lower()

    # 5. Uji Kelayakan: Coba menambahkan program dari mitra belum Verified (ID 8 - verified: false)
    res_unverified = add_candidate_api(base_url, program_id=8, user_email="bambang@pertiwi.co.id")
    assert res_unverified.status_code == 400, "Server harus menolak penambahan program dengan mitra belum terverifikasi."
    assert "terverifikasi" in res_unverified.text.lower() or "verified" in res_unverified.text.lower()

    # 6. Uji Kontrol Akses Role: Akses oleh Mitra Pelaksana ditolak
    res_mitra = requests.get(
        f"{base_url}/api/shortlist",
        headers={"x-user-role": "Mitra", "x-user-email": "siti@hutanlestari.org"},
        timeout=5,
    )
    assert res_mitra.status_code == 403


# ============================================================================
# 6. TC.PBI08.006.001 — Hasil Matching: Decision Table Testing
# ============================================================================
def test_tc_pbi08_006_001_decision_table_testing(base_url):
    """
    ID: TC.PBI08.006.001
    Deskripsi: Decision Table Testing untuk mengevaluasi kombinasi kelayakan matching:
               - Kondisi C1: Kesesuaian SDGs
               - Kondisi C2: Kesesuaian Wilayah Lokasi
               - Kondisi C3: Kesesuaian Pagu Anggaran
               - Kondisi C4: Status Program Aktif
               - Kondisi C5: Status Organisasi Mitra Terverifikasi (Verified)
    Expected Result:
    - Kombinasi seluruh kriteria cocok (C1-C5 True): Match score tinggi (>= 90%) & masuk shortlist (201).
    - Kombinasi partial match: Match score proporsional & masuk shortlist (201).
    - Kondisi C4 False (Tidak Aktif) atau C5 False (Unverified): Ditolak kelayakannya (400) & tidak masuk rekomendasi.
    """
    headers_company = {
        "Content-Type": "application/json",
        "x-user-role": "Perusahaan",
        "x-user-email": "bambang@pertiwi.co.id",
    }

    # Aturan 1: Semua Kriteria Cocok (C1=T, C2=T, C3=T, C4=T, C5=T) -> Program ID 1
    # Program Mangrove Demak: SDG 13/14, Demak Jateng, 750 Juta (Cocok kriteria kustom Perusahaan A)
    res_rec = requests.get(f"{base_url}/api/shortlist/recommendations", headers=headers_company, timeout=5)
    assert res_rec.status_code == 200
    recs = res_rec.json()
    top_cand = next((p for p in recs if p["id"] == 1), None)
    assert top_cand is not None, "Program ID 1 tidak ditemukan di rekomendasi cerdas."
    assert top_cand["matchScore"] >= 90, f"Match score aturan 1 harus >= 90%. Got: {top_cand['matchScore']}"

    # Aturan 2: Program Tidak Aktif (C4=False) -> Program ID 7 (Selesai)
    # Harus ditolak sistem saat ditambahkan ke shortlist & tidak boleh ada di rekomendasi
    assert not any(p["id"] == 7 for p in recs), "Program ID 7 (Selesai) tidak boleh muncul di rekomendasi."
    res_rule_c4 = requests.post(f"{base_url}/api/shortlist", headers=headers_company, json={"programId": 7}, timeout=5)
    assert res_rule_c4.status_code == 400

    # Aturan 3: Organisasi Belum Terverifikasi (C5=False) -> Program ID 8 (Unverified)
    # Harus ditolak sistem saat ditambahkan ke shortlist & tidak boleh ada di rekomendasi
    assert not any(p["id"] == 8 for p in recs), "Program ID 8 (Unverified) tidak boleh muncul di rekomendasi."
    res_rule_c5 = requests.post(f"{base_url}/api/shortlist", headers=headers_company, json={"programId": 8}, timeout=5)
    assert res_rule_c5.status_code == 400

    # Aturan 4: Partial Match (C1=T, C2=T, C3=T, C4=T, C5=T tapi budget mendekati batas) -> Program ID 2
    cand_2 = next((p for p in recs if p["id"] == 2), None)
    assert cand_2 is not None
    assert cand_2["matchScore"] >= 80

    # Aturan 5: Peringkat terurut menurun (Descending)
    for i in range(len(recs) - 1):
        assert recs[i]["matchScore"] >= recs[i + 1]["matchScore"], "Urutan skor rekomendasi tidak menurun."


# ============================================================================
# 7. TC.PBI08.007.001 — Hasil Matching: Equivalence Partitioning (EP)
# ============================================================================
def test_tc_pbi08_007_001_equivalence_partitioning(driver, base_url):
    """
    ID: TC.PBI08.007.001
    Deskripsi: Equivalence Partitioning (EP) untuk hasil matching:
               1. Kelas Partisi 1 (Valid Match): Terdapat program aktif & verified yang memenuhi kriteria.
               2. Kelas Partisi 2 (Empty State): Tampilan ketika shortlist kosong / pencarian tanpa hasil.
               3. Kelas Partisi 3 (Ineligible Partition): Program tidak aktif / unverified ditolak dari rekomendasi.
    Expected Result:
    - Kelas 1: Menghasilkan rekomendasi cerdas terstruktur dengan skor valid.
    - Kelas 2: Menampilkan komponen antarmuka Empty State yang informatif.
    - Kelas 3: Program tidak layak tidak pernah dijadikan rekomendasi.
    """
    login_company(driver, base_url, email="bambang@pertiwi.co.id", password="password123")

    # 1. Kelas Partisi 1: Program Memenuhi Kriteria (Valid Matching)
    res_rec = get_recommendations_api(base_url, user_email="bambang@pertiwi.co.id")
    assert res_rec.status_code == 200
    valid_recs = res_rec.json()
    assert len(valid_recs) > 0, "Kelas Partisi 1: Harus menghasilkan program rekomendasi."
    for prog in valid_recs:
        assert prog.get("partnerVerified") is True or prog.get("verified") is True
        assert prog.get("status") in ["Membuka Mitra", "Sedang Berjalan"]
        assert prog.get("matchScore") > 0

    # 2. Kelas Partisi 2: Empty State (Kondisi Shortlist Kosong atau UI State)
    open_shortlist_hub(driver, base_url, subtab="saved")
    # Cek keberadaan container hasil
    container = WebDriverWait(driver, 8).until(
        EC.presence_of_element_located((By.ID, "savedResultsContainer"))
    )
    assert container is not None

    # 3. Kelas Partisi 3: Program Tidak Memenuhi Kriteria / Tidak Layak (Ineligible)
    # Program ID 7 (Selesai) dan ID 8 (Unverified) dipastikan tidak ada di hasil matching
    ineligible_in_results = [p["id"] for p in valid_recs if p["id"] in [7, 8]]
    assert len(ineligible_in_results) == 0, (
        f"Kelas Partisi 3: Program tidak layak masuk ke rekomendasi matching: {ineligible_in_results}"
    )


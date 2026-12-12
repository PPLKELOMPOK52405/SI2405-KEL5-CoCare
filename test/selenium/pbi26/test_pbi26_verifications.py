"""
Automated Selenium Test Suite — PBI-26 (UC-26: Verifikasi Organisasi)
Author: Tim PPL / Orang 6
Framework: pytest + Selenium WebDriver (Chrome / Edge Headless)

Menjalankan per 1 test case:
  python -m pytest test/selenium/pbi26/test_pbi26_verifications.py -k "TC_PBI26_001" -v --browser edge
"""

import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import StaleElementReferenceException


def wait_for_text(driver, css_selector, expected_text, timeout=20, case_insensitive=False):
    def _check(d):
        try:
            txt = d.find_element(By.CSS_SELECTOR, css_selector).text
            return expected_text.lower() in txt.lower() if case_insensitive else expected_text in txt
        except StaleElementReferenceException:
            return False

    WebDriverWait(driver, timeout).until(_check)


# ==============================================================================
# Helper Utilities
# ==============================================================================

def js_click(driver, element):
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", element)
    driver.execute_script("arguments[0].click();", element)


def set_react_input(driver, element, value):
    driver.execute_script("""
        var input = arguments[0];
        var lastValue = input.value;
        input.value = arguments[1];
        var tracker = input._valueTracker;
        if (tracker) { tracker.setValue(lastValue); }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def safe_get(driver, url, retries=3):
    for attempt in range(retries):
        try:
            driver.get(url)
            return
        except Exception:
            if attempt == retries - 1:
                raise
            time.sleep(1)


def reset_db(driver, base_url):
    safe_get(driver, f"{base_url}/")
    driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        fetch('/api/state/reset', { method: 'POST' })
            .then(r => r.json().catch(() => ({})))
            .then(d => cb(d))
            .catch(e => cb({ error: String(e) }));
    """)


def seed_partner_profile(driver, base_url, with_document=True):
    """Membuat profil mitra (siti@hutanlestari.org) dan opsional dokumen legalitas valid."""
    safe_get(driver, f"{base_url}/")
    result = driver.execute_async_script("""
        const withDoc = arguments[0];
        const cb = arguments[arguments.length - 1];
        (async () => {
            const loginRes = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: 'siti@hutanlestari.org',
                    password: 'password123',
                    role: 'Mitra'
                })
            });
            const loginData = await loginRes.json();
            const token = loginData.token;

            const profRes = await fetch('/api/partner-profiles', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({
                    visi: 'Mewujudkan masyarakat tangguh dan ekosistem pesisir lestari.',
                    misi: 'Mengembangkan program sosial dan konservasi berbasis warga lokal.',
                    pengalaman: 'Melaksanakan program restorasi mangrove sejak 2018.',
                    portofolio: 'Restorasi pesisir Demak dan pelatihan ekonomi hijau.',
                    informasiLegalitas: 'Akta Yayasan AHU-0014298.AH.01.04 Tahun 2018.'
                })
            });
            const profData = await profRes.json();
            const profileId = profData.data?.id;

            if (withDoc && profileId) {
                const formData = new FormData();
                formData.append('name', 'Akta Pendirian Yayasan');
                formData.append('type', 'Akta Notaris');
                formData.append('documentNumber', 'AHU-0014298-2018');
                const pdfBlob = new Blob(['%PDF-1.4\\n1 0 obj\\n<<>>\\nendobj\\ntrailer\\n<<>>\\n%%EOF'], { type: 'application/pdf' });
                formData.append('file', pdfBlob, 'akta_yayasan.pdf');

                await fetch('/api/partner-profiles/' + profileId + '/documents', {
                    method: 'POST',
                    headers: { 'Authorization': 'Bearer ' + token },
                    body: formData
                });
            }
            cb({ ok: true, profileId, mitraToken: token });
        })().catch(err => cb({ ok: false, error: String(err) }));
    """, with_document)
    assert result.get("ok"), f"Gagal menyiapkan profil mitra: {result}"
    return result


def login_admin(driver, base_url):
    wait = WebDriverWait(driver, 25)
    safe_get(driver, f"{base_url}/admin/login")
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    safe_get(driver, f"{base_url}/admin/login")

    email_el = wait.until(EC.visibility_of_element_located((By.ID, "adminEmail")))
    pass_el = wait.until(EC.visibility_of_element_located((By.ID, "adminPassword")))
    set_react_input(driver, email_el, "admin@cocare.id")
    set_react_input(driver, pass_el, "password123")

    submit_btn = wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']")))
    js_click(driver, submit_btn)
    wait.until(lambda d: "/admin/login" not in d.current_url and "/admin" in d.current_url)


def open_verification_tab(driver, base_url):
    login_admin(driver, base_url)
    wait = WebDriverWait(driver, 25)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'admin-tab-btn') and contains(., 'Verifikasi Organisasi')]")
        )
    )
    js_click(driver, tab_btn)
    wait.until(EC.visibility_of_element_located((By.ID, "verification-heading")))


def login_as_user(driver, base_url, email, password, role="Perusahaan"):
    wait = WebDriverWait(driver, 20)
    safe_get(driver, f"{base_url}/login")
    driver.execute_script("window.localStorage.clear(); window.sessionStorage.clear();")
    safe_get(driver, f"{base_url}/login")

    role_btn_id = "btnRoleMitra" if role == "Mitra" else "btnRolePerusahaan"
    try:
        js_click(driver, wait.until(EC.presence_of_element_located((By.ID, role_btn_id))))
    except Exception:
        pass

    set_react_input(driver, wait.until(EC.visibility_of_element_located((By.ID, "loginEmailInput"))), email)
    set_react_input(driver, wait.until(EC.visibility_of_element_located((By.ID, "loginPasswordInput"))), password)
    js_click(driver, wait.until(EC.element_to_be_clickable((By.CSS_SELECTOR, "button[type='submit']"))))
    wait.until(lambda d: "/login" not in d.current_url)


def create_verification_draft_via_ui(driver, wait):
    btn_start = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(., 'Buat pemeriksaan')]")
        )
    )
    js_click(driver, btn_start)
    wait.until(EC.visibility_of_element_located((By.CSS_SELECTOR, ".verification-detail")))


# ==============================================================================
# TS.PBI26.001 | TC.PBI26.001.001 — Membuat catatan pemeriksaan organisasi
# ==============================================================================
def test_TC_PBI26_001_001_buat_catatan_pemeriksaan(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=True)
    open_verification_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)

    # 1-3: Buka antrean, pilih organisasi, buat catatan pemeriksaan
    create_verification_draft_via_ui(driver, wait)

    detail_text = driver.find_element(By.CSS_SELECTOR, ".verification-detail").text
    assert "Yayasan Hutan Lestari" in detail_text
    assert "Akta Pendirian Yayasan" in detail_text
    assert "AHU-0014298-2018" in detail_text

    records_text = driver.find_element(By.CSS_SELECTOR, ".verification-record-list").text
    assert "Yayasan Hutan Lestari" in records_text
    assert "Pending" in records_text


# ==============================================================================
# TS.PBI26.002 | TC.PBI26.002.001 — Melihat dokumen dan riwayat verifikasi
# ==============================================================================
def test_TC_PBI26_002_001_lihat_dokumen_dan_riwayat(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=True)
    open_verification_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)

    # 1. Admin membuat catatan dan menetapkan keputusan agar riwayat tercatat
    create_verification_draft_via_ui(driver, wait)
    Select(driver.find_element(By.ID, "verification-status")).select_by_value("Rejected")
    set_react_input(
        driver,
        driver.find_element(By.ID, "verification-reason"),
        "Perlu melampirkan salinan NPWP organisasi terbaru.",
    )
    js_click(driver, driver.find_element(By.XPATH, "//button[contains(., 'Simpan keputusan')]"))

    wait.until(lambda d: "Perlu melampirkan salinan NPWP" in d.find_element(By.CSS_SELECTOR, ".verification-history").text)
    detail_text = driver.find_element(By.CSS_SELECTOR, ".verification-detail").text
    assert "Akta Pendirian Yayasan" in detail_text
    assert "Perlu melampirkan salinan NPWP organisasi terbaru." in detail_text

    # 2. Organisasi terkait (Mitra) login dan melihat status & alasan verifikasi di /partner-profile
    login_as_user(driver, base_url, "siti@hutanlestari.org", "password123", role="Mitra")
    safe_get(driver, f"{base_url}/partner-profile")
    wait.until(lambda d: "Yayasan Hutan Lestari" in d.find_element(By.TAG_NAME, "body").text)
    body_text = driver.find_element(By.TAG_NAME, "body").text
    assert "Rejected" in body_text or "Ditolak" in body_text
    assert "Perlu melampirkan salinan NPWP" in body_text


# ==============================================================================
# TS.PBI26.003 | TC.PBI26.003.001 — Menetapkan status Verified
# ==============================================================================
def test_TC_PBI26_003_001_tetapkan_status_verified(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=True)
    open_verification_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)

    create_verification_draft_via_ui(driver, wait)
    Select(driver.find_element(By.ID, "verification-status")).select_by_value("Verified")
    set_react_input(
        driver,
        driver.find_element(By.ID, "verification-reason"),
        "Seluruh dokumen legalitas wajib lengkap, valid, dan terverifikasi.",
    )
    js_click(driver, driver.find_element(By.XPATH, "//button[contains(., 'Simpan keputusan')]"))

    wait_for_text(driver, ".verification-record-list", "Verified")

    # Pastikan organisasi memenuhi syarat visibilitas/matching (?verifiedOnly=true)
    verified_names = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        fetch('/api/partner-profiles?verifiedOnly=true')
            .then(r => r.json())
            .then(d => cb((d.data || []).map(x => x.organizationName)))
            .catch(() => cb([]));
    """)
    assert "Yayasan Hutan Lestari" in verified_names


# ==============================================================================
# TS.PBI26.004 | TC.PBI26.004.001 — Menetapkan Rejected dengan alasan
# ==============================================================================
def test_TC_PBI26_004_001_tetapkan_rejected_dengan_alasan(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=True)
    open_verification_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)

    create_verification_draft_via_ui(driver, wait)
    Select(driver.find_element(By.ID, "verification-status")).select_by_value("Rejected")
    reason_text = "Nomor akta pendirian tidak sesuai dengan dokumen resmi yang dilampirkan."
    set_react_input(driver, driver.find_element(By.ID, "verification-reason"), reason_text)
    js_click(driver, driver.find_element(By.XPATH, "//button[contains(., 'Simpan keputusan')]"))

    wait_for_text(driver, ".verification-record-list", "Rejected")
    assert reason_text in driver.find_element(By.CSS_SELECTOR, ".verification-detail").text


# ==============================================================================
# TS.PBI26.005 | TC.PBI26.005.001 — Dokumen tidak lengkap tetap Pending (Negative)
# ==============================================================================
def test_TC_PBI26_005_001_dokumen_tidak_lengkap_tetap_pending(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=False)
    open_verification_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)

    create_verification_draft_via_ui(driver, wait)
    Select(driver.find_element(By.ID, "verification-status")).select_by_value("Verified")
    set_react_input(
        driver,
        driver.find_element(By.ID, "verification-reason"),
        "Mencoba menyetujui organisasi tanpa lampiran dokumen wajib.",
    )
    js_click(driver, driver.find_element(By.XPATH, "//button[contains(., 'Simpan keputusan')]"))

    wait_for_text(driver, ".verification-detail", "belum lengkap", case_insensitive=True)
    assert "Pending" in driver.find_element(By.CSS_SELECTOR, ".verification-record-list").text


# ==============================================================================
# TS.PBI26.006 | TC.PBI26.006.001 — Pembatasan role & koreksi keputusan final
# ==============================================================================
def test_TC_PBI26_006_001_pembatasan_role_dan_koreksi_keputusan_final(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=True)

    # 1. Login sebagai non-admin (Perusahaan) dan verifikasi ditolak mengakses API verifikasi (403)
    login_as_user(driver, base_url, "bambang@pertiwi.co.id", "password123", role="Perusahaan")
    non_admin_status = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        const token = window.localStorage.getItem('cocare_token');
        fetch('/api/admin/verifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ profileId: 1 })
        }).then(r => cb(r.status)).catch(() => cb(0));
    """)
    assert non_admin_status == 403

    # 2. Admin menetapkan keputusan final Verified, lalu coba hapus permanen (ditolak 409) & koreksi lewat riwayat
    open_verification_tab(driver, base_url)
    wait = WebDriverWait(driver, 20)
    create_verification_draft_via_ui(driver, wait)

    Select(driver.find_element(By.ID, "verification-status")).select_by_value("Verified")
    set_react_input(
        driver,
        driver.find_element(By.ID, "verification-reason"),
        "Keputusan awal disetujui setelah pemeriksaan dokumen.",
    )
    js_click(driver, driver.find_element(By.XPATH, "//button[contains(., 'Simpan keputusan')]"))
    wait_for_text(driver, ".verification-record-list", "Verified")

    # Tombol "Batalkan draft" tidak boleh muncul setelah keputusan final tersimpan
    assert len(driver.find_elements(By.XPATH, "//button[contains(., 'Batalkan draft')]")) == 0

    # Hapus permanen melalui API harus ditolak 409
    delete_status = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        const token = window.localStorage.getItem('cocare_token');
        fetch('/api/admin/verifications', {
            headers: { 'Authorization': 'Bearer ' + token }
        }).then(r => r.json()).then(d => {
            const recId = d.records[0].id;
            return fetch('/api/admin/verifications/' + recId, {
                method: 'DELETE',
                headers: { 'Authorization': 'Bearer ' + token }
            });
        }).then(r => cb(r.status)).catch(() => cb(0));
    """)
    assert delete_status == 409

    # Koreksi keputusan melalui riwayat (Verified -> Rejected)
    Select(driver.find_element(By.ID, "verification-status")).select_by_value("Rejected")
    set_react_input(
        driver,
        driver.find_element(By.ID, "verification-reason"),
        "Koreksi keputusan: ditemukan pembaruan akta yang belum disahkan.",
    )
    js_click(driver, driver.find_element(By.XPATH, "//button[contains(., 'Simpan keputusan')]"))
    wait.until(lambda d: "Koreksi keputusan" in d.find_element(By.CSS_SELECTOR, ".verification-history").text)
    assert "Keputusan awal disetujui" in driver.find_element(By.CSS_SELECTOR, ".verification-history").text


# ==============================================================================
# TS.PBI26.007 | TC.PBI26.007.001 — Role dan Hak Akses: Decision Table
# ==============================================================================
def test_TC_PBI26_007_001_decision_table_role_hak_akses(driver, base_url):
    reset_db(driver, base_url)
    seed_partner_profile(driver, base_url, with_document=True)
    safe_get(driver, f"{base_url}/")

    # Matrix Decision Table terhadap /api/admin/verifications:
    # 1. Pengunjung (tanpa token) -> 401
    # 2. Perusahaan -> 403
    # 3. Mitra -> 403
    # 4. Admin Aktif -> 200
    unauth_status = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        fetch('/api/admin/verifications').then(r => cb(r.status)).catch(() => cb(0));
    """)
    assert unauth_status == 401

    results = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        (async () => {
            const checks = [
                { email: 'bambang@pertiwi.co.id', role: 'Perusahaan' },
                { email: 'siti@hutanlestari.org', role: 'Mitra' },
                { email: 'admin@cocare.id', role: 'Admin' }
            ];
            const out = {};
            for (const c of checks) {
                const lr = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: c.email, password: 'password123', role: c.role })
                });
                const ld = await lr.json();
                const vr = await fetch('/api/admin/verifications', {
                    headers: { 'Authorization': 'Bearer ' + ld.token }
                });
                out[c.role] = vr.status;
            }
            cb(out);
        })();
    """)
    assert results["Perusahaan"] == 403
    assert results["Mitra"] == 403
    assert results["Admin"] == 200


# ==============================================================================
# TS.PBI26.008 | TC.PBI26.008.001 — Role dan Hak Akses: Equivalence Partitioning
# ==============================================================================
def test_TC_PBI26_008_001_ep_identitas_role(driver, base_url):
    reset_db(driver, base_url)
    safe_get(driver, f"{base_url}/")

    # EP Kelas 1: Role terdaftar (Admin / Perusahaan / Mitra) diterima saat login
    # EP Kelas 2: Role tidak dikenal ('AuditorFiktif') ditolak (400/403)
    # EP Kelas 3: Role/identitas kosong pada endpoint terproteksi ditolak (401/400)
    ep_results = driver.execute_async_script("""
        const cb = arguments[arguments.length - 1];
        (async () => {
            const validLogin = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'admin@cocare.id', password: 'password123', role: 'Admin' })
            });
            const validData = await validLogin.json();

            const unknownRoleLogin = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'admin@cocare.id', password: 'password123', role: 'AuditorFiktif' })
            });

            const emptyRoleAccess = await fetch('/api/admin/verifications', {
                headers: { 'Authorization': '' }
            });

            const unknownRoleUpdate = await fetch('/api/admin/users/2', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + validData.token
                },
                body: JSON.stringify({ role: 'AuditorFiktif' })
            });

            const emptyRoleUpdate = await fetch('/api/admin/users/2', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + validData.token
                },
                body: JSON.stringify({ role: '' })
            });

            cb({
                validLoginStatus: validLogin.status,
                unknownRoleLoginStatus: unknownRoleLogin.status,
                emptyRoleAccessStatus: emptyRoleAccess.status,
                unknownRoleUpdateStatus: unknownRoleUpdate.status,
                emptyRoleUpdateStatus: emptyRoleUpdate.status
            });
        })();
    """)
    assert ep_results["validLoginStatus"] == 200
    assert ep_results["unknownRoleLoginStatus"] in (400, 403)
    assert ep_results["emptyRoleAccessStatus"] == 401
    assert ep_results["unknownRoleUpdateStatus"] == 400
    assert ep_results["emptyRoleUpdateStatus"] == 400

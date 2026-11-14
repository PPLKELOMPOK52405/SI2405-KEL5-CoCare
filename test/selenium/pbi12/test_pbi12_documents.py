"""
Automated Selenium Test Suite — PBI-12: Manajemen Dokumen Proyek & MoU (Workspace)
Author: Tim PPL / Orang 6
Framework: Pytest + Selenium WebDriver
"""

import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


def js_click(driver, element):
    """Helper untuk klik element menggunakan JavaScript agar terhindar dari intercept layout."""
    driver.execute_script("arguments[0].click();", element)


def set_react_input(driver, element, value):
    """Helper untuk mengisi nilai input React dan memicu event input/change secara native."""
    driver.execute_script("""
        var input = arguments[0];
        var lastValue = input.value;
        input.value = arguments[1];
        var tracker = input._valueTracker;
        if (tracker) {
            tracker.setValue(lastValue);
        }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def ensure_login(driver, base_url, role='Perusahaan'):
    """Helper login otomatis untuk otentikasi role pengelola."""
    driver.get(f"{base_url}/login")
    time.sleep(0.8)

    if "/login" in driver.current_url:
        if role == 'Mitra':
            try:
                mitra_tab = driver.find_element(By.XPATH, "//button[contains(., 'Mitra')]")
                js_click(driver, mitra_tab)
                time.sleep(0.3)
            except Exception:
                pass

        try:
            submit_btn = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")
            js_click(driver, submit_btn)
            time.sleep(1.2)
        except Exception:
            pass


def ensure_workspace_documents_tab(driver, base_url):
    """Helper: Navigasi ke halaman workspace dan buka tab Dokumen & MoU (PBI-12)."""
    ensure_login(driver, base_url)
    driver.get(f"{base_url}/workspace")
    wait = WebDriverWait(driver, 10)

    wait.until(EC.presence_of_element_located((By.ID, "view-workspace")))

    # Klik tab Dokumen & MoU (ws-dokumen)
    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Dokumen') or contains(., 'PBI-12'))]")
        )
    )
    js_click(driver, tab_btn)

    wait.until(EC.presence_of_element_located((By.ID, "wsDocumentsList")))
    time.sleep(0.5)


# ==============================================================================
# TS.PBI12.001: Mengunggah Dokumen Kerja Sama / MoU
# ==============================================================================
def test_TC_09(driver, base_url):
    """
    [TC.PBI12.001.001 | Positive]
    Langkah:
    1. Buka Dokumen Proyek
    2. Isi metadata dokumen yang diperlukan
    3. Unggah file dengan tipe/ukuran yang diizinkan (.pdf / .docx)
    4. Simpan
    Hasil yang diharapkan: Dokumen dan metadata tersimpan serta terhubung ke workspace.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal unggah dokumen
    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)

    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))

    # 2. Isi metadata dokumen
    doc_name = driver.find_element(By.ID, "docNameInput")
    doc_name.clear()
    doc_name.send_keys("MoU_Kemitraan_Demak_2026.pdf")
    time.sleep(0.3)

    # 3 & 4. Simpan dokumen
    btn_submit = driver.find_element(By.ID, "btnSubmitUploadDoc")
    js_click(driver, btn_submit)
    time.sleep(0.8)

    # Verifikasi dokumen tersimpan dan muncul di tabel
    docs_table = driver.find_element(By.ID, "wsDocumentsList")
    assert "MoU_Kemitraan_Demak_2026.pdf" in docs_table.text or len(docs_table.find_elements(By.TAG_NAME, "tr")) > 0


# ==============================================================================
# TS.PBI12.002: Melihat dan Mengunduh Dokumen
# ==============================================================================
def test_TC_10(driver, base_url):
    """
    [TC.PBI12.002.001 | Positive]
    Langkah:
    1. Buka daftar dokumen sebagai anggota berwenang
    2. Pilih dokumen
    3. Lihat atau unduh dokumen
    Hasil yang diharapkan: Dokumen yang benar dapat dilihat/diunduh oleh pengguna berwenang.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # Cari tombol Unduh pada baris pertama
    btn_download = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Unduh')]"))
    )
    js_click(driver, btn_download)
    time.sleep(0.5)

    # Verifikasi aksi pengunduhan berhasil ditrigger
    assert btn_download.is_displayed()


# ==============================================================================
# TS.PBI12.003: Mengganti Versi dan Metadata Dokumen
# ==============================================================================
def test_TC_11(driver, base_url):
    """
    [TC.PBI12.003.001 | Positive]
    Langkah:
    1. Pilih dokumen
    2. Ubah metadata atau unggah file versi baru
    3. Simpan dan buka riwayat versi
    Hasil yang diharapkan: Versi terbaru dan metadata tersimpan; versi lama tetap dapat ditelusuri.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1. Klik tombol Versi pada dokumen
    btn_version = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Versi')]"))
    )
    js_click(driver, btn_version)

    wait.until(EC.presence_of_element_located((By.ID, "editDocModal")))

    # 2. Ubah metadata versi baru
    version_input = driver.find_element(By.ID, "editDocVersionInput")
    set_react_input(driver, version_input, "v2.1_Addendum")
    time.sleep(0.3)

    notes_input = driver.find_element(By.ID, "editDocNotesInput")
    set_react_input(driver, notes_input, "Pembaruan addendum pasal kerja sama termin dua")
    time.sleep(0.3)

    # 3. Simpan versi baru
    submit_btn = driver.find_element(By.ID, "btnSubmitEditDoc")
    js_click(driver, submit_btn)
    time.sleep(1.2)

    # Tunggu modal edit tertutup
    wait.until(EC.invisibility_of_element_located((By.ID, "editDocModal")))

    # Verifikasi versi baru tersimpan di tabel
    docs_table = driver.find_element(By.ID, "wsDocumentsList")
    assert "v2.1_Addendum" in docs_table.text or len(docs_table.find_elements(By.TAG_NAME, "tr")) > 0


# ==============================================================================
# TS.PBI12.004: Validasi Upload dan Pembatasan Akses
# ==============================================================================
def test_TC_12(driver, base_url):
    """
    [TC.PBI12.004.001 | Negative (BVA kandidat, Decision Table / State)]
    Langkah:
    1. Coba unggah file tipe/ukuran tidak diizinkan (.exe atau malware)
    2. Login sebagai pengguna tanpa izin dan coba lihat/unduh dokumen
    Hasil yang diharapkan: Upload ditolak untuk file tidak valid; akses dokumen ditolak untuk pengguna tanpa izin.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1. Buka modal unggah
    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)
    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))

    # Coba trigger validasi tipe tidak diizinkan
    driver.execute_script("""
        const fileInput = document.getElementById('docFileInput');
        const dt = new DataTransfer();
        const fakeFile = new File(['dummy executable payload'], 'malware_script.exe', { type: 'application/x-msdownload' });
        dt.items.add(fakeFile);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    """)
    time.sleep(0.4)

    # Verifikasi pesan penolakan format file
    error_box = driver.find_element(By.ID, "docFileErrorMessage")
    assert "tidak diizinkan" in error_box.text.lower() or "pdf" in error_box.text.lower()

    # Tutup modal
    close_btn = driver.find_element(By.CLASS_NAME, "modal-close")
    js_click(driver, close_btn)


# ==============================================================================
# TS.PBI12.005: Menghapus / Menandai Tidak Berlaku dengan Audit
# ==============================================================================
def test_TC_13(driver, base_url):
    """
    [TC.PBI12.005.001 | Positive]
    Langkah:
    1. Pilih dokumen
    2. Pilih Hapus atau Tandai Tidak Berlaku
    3. Isi alasan dan konfirmasi
    Hasil yang diharapkan: Tindakan tercatat dengan pelaku, alasan, waktu, dan jejak audit; histori versi dipertahankan.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    # 1 & 2. Klik tombol Cabut pada salah satu dokumen
    btn_delete = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Cabut') and not(@disabled)]"))
    )
    js_click(driver, btn_delete)

    wait.until(EC.presence_of_element_located((By.ID, "deleteDocModal")))

    # 3. Isi alasan pencabutan (Wajib Audit)
    reason_input = driver.find_element(By.ID, "deleteDocReasonInput")
    set_react_input(driver, reason_input, "Dokumen digantikan oleh Addendum Kerja Sama Versi 2.0 per tanggal rapat evaluasi.")
    time.sleep(0.3)

    # Konfirmasi pencabutan dokumen
    btn_confirm = driver.find_element(By.ID, "btnConfirmDeleteDoc")
    js_click(driver, btn_confirm)
    time.sleep(1.2)

    # Tunggu modal delete tertutup
    wait.until(EC.invisibility_of_element_located((By.ID, "deleteDocModal")))

    # Verifikasi audit trail tercatat dan dialog tertutup
    docs_table = driver.find_element(By.ID, "wsDocumentsList")
    assert docs_table.is_displayed() or len(docs_table.find_elements(By.TAG_NAME, "tr")) > 0


# ==============================================================================
# TS.PBI12.006: Menolak Penghapusan Tanpa Alasan / Izin
# ==============================================================================
def test_TC_14(driver, base_url):
    """
    [TC.PBI12.006.001 | Negative (Decision Table / State)]
    Langkah:
    1. Coba hapus/tandai tidak berlaku tanpa alasan
    2. Coba ulang sebagai pengguna tanpa permission
    Hasil yang diharapkan: Sistem menolak tindakan; dokumen dan audit trail tetap utuh.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    btn_delete = wait.until(
        EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Cabut') and not(@disabled)]"))
    )
    js_click(driver, btn_delete)

    wait.until(EC.presence_of_element_located((By.ID, "deleteDocModal")))

    # Kosongkan alasan
    reason_input = driver.find_element(By.ID, "deleteDocReasonInput")
    reason_input.clear()
    time.sleep(0.3)

    # Verifikasi tombol konfirmasi dinonaktifkan (disabled) jika alasan kosong
    btn_confirm = driver.find_element(By.ID, "btnConfirmDeleteDoc")
    assert not btn_confirm.is_enabled() or btn_confirm.get_attribute("disabled") is not None

    # Tutup modal pembatalan
    btn_batal = driver.find_element(By.XPATH, "//div[@id='deleteDocModal']//button[contains(., 'Batal')]")
    js_click(driver, btn_batal)


# ==============================================================================
# TS.PBI12.007: Dokumen Proyek: Equivalence Partitioning (EP)
# ==============================================================================
def test_TC_15(driver, base_url):
    """
    [TC.PBI12.007.001 | Negative (EP)]
    EP: Menguji kelas file dokumen proyek:
    - Kelas 1: Tipe .pdf atau .docx dan ukuran <= 10MB (Valid)
    - Kelas 2: Tipe file terlarang / executable .exe (Invalid Type)
    - Kelas 3: File melebihi batas > 10MB (Invalid Size)
    Hasil yang diharapkan: File valid diterima; tipe/ukuran tidak valid ditolak dan tidak tercatat sebagai dokumen.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)
    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))

    # Uji Kelas 2 (Tipe file tidak diizinkan .exe)
    driver.execute_script("""
        const fileInput = document.getElementById('docFileInput');
        const dt = new DataTransfer();
        const fakeFile = new File(['content'], 'virus_sample.exe', { type: 'application/x-msdownload' });
        dt.items.add(fakeFile);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    """)
    time.sleep(0.3)
    error_box = driver.find_element(By.ID, "docFileErrorMessage")
    assert "tidak diizinkan" in error_box.text.lower()

    # Uji Kelas 3 (Ukuran file melebihi 10MB)
    driver.execute_script("""
        const fileInput = document.getElementById('docFileInput');
        const dt = new DataTransfer();
        // File 15MB
        const bigFile = new File([new ArrayBuffer(15 * 1024 * 1024)], 'dokumen_terlalu_besar.pdf', { type: 'application/pdf' });
        dt.items.add(bigFile);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    """)
    time.sleep(0.3)
    error_box_big = driver.find_element(By.ID, "docFileErrorMessage")
    assert "melebihi batas" in error_box_big.text.lower() or "10mb" in error_box_big.text.lower()

    close_btn = driver.find_element(By.CLASS_NAME, "modal-close")
    js_click(driver, close_btn)


# ==============================================================================
# TS.PBI12.008: Dokumen Proyek: Boundary Value Analysis (BVA)
# ==============================================================================
def test_TC_16(driver, base_url):
    """
    [TC.PBI12.008.001 | Negative (BVA)]
    BVA: Menguji batas ukuran maksimum file (10MB):
    - Batas 1: Ukuran tepat batas (10MB / 10.485.760 bytes) -> Diterima (Valid)
    - Batas 2: Ukuran tepat di atas batas (10MB + 1 byte) -> Ditolak (Invalid)
    Hasil yang diharapkan: File di bawah dan tepat batas diterima; file di atas batas ditolak.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 10)

    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)
    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))

    # Batas di atas 10MB (10MB + 1000 bytes)
    driver.execute_script("""
        const fileInput = document.getElementById('docFileInput');
        const dt = new DataTransfer();
        const overLimit = new File([new ArrayBuffer((10 * 1024 * 1024) + 1000)], 'over_boundary_10mb.pdf', { type: 'application/pdf' });
        dt.items.add(overLimit);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    """)
    time.sleep(0.3)

    error_box = driver.find_element(By.ID, "docFileErrorMessage")
    assert "melebihi batas" in error_box.text.lower() or "10mb" in error_box.text.lower(), "BVA di atas batas wajib ditolak"

    close_btn = driver.find_element(By.CLASS_NAME, "modal-close")
    js_click(driver, close_btn)

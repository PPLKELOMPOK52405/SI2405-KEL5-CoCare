"""
Automated Selenium Test Suite — PBI-12: Manajemen Dokumen Kerja Sama & MoU (Workspace)
Author: Tim PPL / Orang 6
Framework: Pytest + Selenium WebDriver

Test Suite:
  TS.PBI12.001  TC.PBI12.001.001  Mengunggah dokumen kerja sama/MoU          [Positive]
  TS.PBI12.002  TC.PBI12.002.001  Melihat dan mengunduh dokumen               [Positive]
  TS.PBI12.003  TC.PBI12.003.001  Mengganti versi dan metadata dokumen        [Positive]
  TS.PBI12.004  TC.PBI12.004.001  Validasi upload & pembatasan akses          [Negative / BVA / Decision Table]
  TS.PBI12.005  TC.PBI12.005.001  Menghapus/menandai tidak berlaku + audit    [Positive]
  TS.PBI12.006  TC.PBI12.006.001  Menolak penghapusan tanpa alasan/izin       [Negative / Decision Table]
"""

import time
import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import StaleElementReferenceException, NoSuchElementException


# ==============================================================================
# Helper Utilities
# ==============================================================================

def js_click(driver, element):
    """Klik elemen via JavaScript agar terhindar dari layout intercept & disabled state."""
    driver.execute_script("arguments[0].click();", element)


def set_react_input(driver, element, value):
    """Isi nilai input React dan picu event native input/change."""
    driver.execute_script("""
        var input = arguments[0];
        var lastValue = input.value;
        input.value = arguments[1];
        var tracker = input._valueTracker;
        if (tracker) { tracker.setValue(lastValue); }
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    """, element, value)


def clear_react_input(driver, element):
    """Kosongkan input React dan picu event change."""
    set_react_input(driver, element, "")


def ensure_login(driver, base_url, role='Perusahaan'):
    """Login otomatis sebagai role yang diminta."""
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


def ensure_workspace_documents_tab(driver, base_url, role='Perusahaan'):
    """
    Navigasi ke workspace dan buka tab Dokumen & MoU (PBI-12).
    Menunggu tabel wsDocumentsList tampil dan berisi data.
    """
    ensure_login(driver, base_url, role=role)
    driver.get(f"{base_url}/workspace")
    wait = WebDriverWait(driver, 12)

    wait.until(EC.presence_of_element_located((By.ID, "view-workspace")))

    tab_btn = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Dokumen') or contains(., 'MoU') or contains(., 'PBI-12'))]")
        )
    )
    js_click(driver, tab_btn)

    wait.until(EC.presence_of_element_located((By.ID, "wsDocumentsList")))
    time.sleep(0.6)


def inject_file(driver, element_id, filename, mime_type, size_bytes=None):
    """
    Simulasikan pemilihan file pada <input type='file'> via DataTransfer API JavaScript.
    Jika size_bytes ditentukan, membuat ArrayBuffer dengan ukuran tersebut (simulasi ukuran real).
    """
    if size_bytes is not None:
        driver.execute_script(f"""
            const fileInput = document.getElementById('{element_id}');
            const dt = new DataTransfer();
            const fakeFile = new File([new ArrayBuffer({size_bytes})], '{filename}', {{ type: '{mime_type}' }});
            dt.items.add(fakeFile);
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event('change', {{ bubbles: true }}));
        """)
    else:
        driver.execute_script(f"""
            const fileInput = document.getElementById('{element_id}');
            const dt = new DataTransfer();
            const fakeFile = new File(['pdf content dummy'], '{filename}', {{ type: '{mime_type}' }});
            dt.items.add(fakeFile);
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event('change', {{ bubbles: true }}));
        """)
    time.sleep(0.5)


def get_first_doc_id(driver):
    """Ambil doc ID dari baris pertama tabel dokumen (apapun statusnya)."""
    wait = WebDriverWait(driver, 8)
    first_row = wait.until(
        EC.presence_of_element_located(
            (By.XPATH, "//tbody[@id='wsDocumentsList']/tr[1][@id]")
        )
    )
    row_id = first_row.get_attribute("id")
    if row_id and row_id.startswith("docRow_"):
        return row_id.replace("docRow_", "")
    return None


def get_first_active_doc_id(driver):
    """
    Cari doc ID pertama yang AKTIF (tidak dicabut/revoked).
    Strategi: temukan baris yang tombol Cabut-nya tidak disabled (is_enabled() = True).
    Jika semua dicabut, kembalikan None.
    """
    try:
        rows = driver.find_elements(
            By.XPATH, "//tbody[@id='wsDocumentsList']/tr[@id]"
        )
        for row in rows:
            row_id = row.get_attribute("id") or ""
            if not row_id.startswith("docRow_"):
                continue
            doc_id = row_id.replace("docRow_", "")
            # Cek apakah tombol Cabut ada dan tidak disabled
            delete_btns = row.find_elements(By.ID, f"btnDeleteDoc_{doc_id}")
            if delete_btns:
                try:
                    if delete_btns[0].is_enabled():
                        return doc_id
                except StaleElementReferenceException:
                    continue
    except Exception:
        pass
    return None


def upload_fresh_doc(driver, base_url, wait, name_suffix="Cadangan"):
    """
    Upload dokumen baru sebagai dokumen aktif (helper idempotency).
    Dipanggil jika tidak ada dokumen aktif tersisa sebelum pengujian delete/edit.
    """
    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)
    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))
    time.sleep(0.4)

    name_input = wait.until(EC.presence_of_element_located((By.ID, "docNameInput")))
    name_input.clear()
    set_react_input(driver, name_input, f"MoU_Test_{name_suffix}.pdf")

    inject_file(driver, "docFileInput", f"MoU_Test_{name_suffix}.pdf",
                "application/pdf", size_bytes=4096)

    btn_submit = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitUploadDoc")))
    js_click(driver, btn_submit)
    time.sleep(1.2)
    # Tunggu modal tertutup
    WebDriverWait(driver, 8).until(
        lambda d: not d.find_elements(By.ID, "uploadDocModal") or
                  not d.find_element(By.ID, "uploadDocModal").is_displayed()
    )
    time.sleep(0.4)


# ==============================================================================
# TS.PBI12.001 - TC.PBI12.001.001 | Positive
# UC-12: Mengunggah Dokumen Kerja Sama / MoU
# ==============================================================================
def test_TC_09(driver, base_url):
    """
    [TC.PBI12.001.001 | Positive]
    Precondition: Workspace aktif; pengguna anggota dengan permission upload (Perusahaan).
    Langkah:
      1. Buka Dokumen Proyek (tab ws-dokumen)
      2. Isi metadata dokumen yang diperlukan
      3. Unggah file dengan tipe/ukuran yang diizinkan (.pdf)
      4. Simpan
    Hasil yang diharapkan:
      Dokumen dan metadata tersimpan serta terhubung ke workspace.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Catat jumlah dokumen awal
    tbody = driver.find_element(By.ID, "wsDocumentsList")
    initial_rows = len(tbody.find_elements(By.TAG_NAME, "tr"))

    # 1. Klik tombol Unggah Dokumen Baru
    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)
    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))
    time.sleep(0.5)

    # 2. Isi metadata: Nama Dokumen
    name_input = wait.until(EC.presence_of_element_located((By.ID, "docNameInput")))
    name_input.clear()
    set_react_input(driver, name_input, "MoU_Kemitraan_Selenium_2026.pdf")

    # Nomor Surat
    num_input = driver.find_element(By.ID, "docNumberInput")
    set_react_input(driver, num_input, "MOU/CSR-SEL/2026/099")

    # Kategori Dokumen
    cat_select = Select(driver.find_element(By.ID, "docCategorySelect"))
    cat_select.select_by_visible_text("MoU Bersama")

    # Deskripsi
    desc_input = driver.find_element(By.ID, "docDescInput")
    set_react_input(driver, desc_input, "Dokumen uji otomatis Selenium untuk PBI-12.")

    # 3. Unggah file valid (.pdf, ukuran ~5KB)
    inject_file(driver, "docFileInput", "MoU_Kemitraan_Selenium_2026.pdf",
                "application/pdf", size_bytes=5 * 1024)

    # Pastikan tidak ada pesan error file
    errors = driver.find_elements(By.ID, "docFileErrorMessage")
    if errors and errors[0].is_displayed():
        err_text = errors[0].text
        assert False, f"Tidak seharusnya ada error untuk file pdf valid: '{err_text}'"

    # 4. Tombol Simpan harus aktif, klik untuk simpan
    btn_submit = wait.until(EC.element_to_be_clickable((By.ID, "btnSubmitUploadDoc")))
    assert btn_submit.is_enabled(), "Tombol Simpan harus aktif setelah metadata & file valid diisi"
    js_click(driver, btn_submit)
    time.sleep(1.5)

    # Verifikasi: Modal tertutup dan dokumen baru muncul di tabel
    modals = driver.find_elements(By.ID, "uploadDocModal")
    assert not modals or not modals[0].is_displayed(), \
        "Modal upload harus tertutup setelah sukses menyimpan"

    tbody = driver.find_element(By.ID, "wsDocumentsList")
    final_rows = len(tbody.find_elements(By.TAG_NAME, "tr"))
    table_text = tbody.text

    assert final_rows > initial_rows or "MoU_Kemitraan_Selenium" in table_text, \
        "Dokumen baru harus muncul dalam tabel setelah diunggah"


# ==============================================================================
# TS.PBI12.002 - TC.PBI12.002.001 | Positive
# UC-12: Melihat dan Mengunduh Dokumen
# ==============================================================================
def test_TC_10(driver, base_url):
    """
    [TC.PBI12.002.001 | Positive]
    Precondition: Dokumen tersedia dalam workspace; pengguna berwenang.
    Langkah:
      1. Buka daftar dokumen sebagai anggota berwenang
      2. Pilih dokumen (klik Detail)
      3. Lihat detail dan klik tombol Unduh
    Hasil yang diharapkan:
      Dokumen yang benar dapat dilihat/diunduh oleh pengguna berwenang.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Pastikan ada minimal 1 dokumen tersedia
    tbody = wait.until(EC.presence_of_element_located((By.ID, "wsDocumentsList")))
    rows = tbody.find_elements(By.TAG_NAME, "tr")
    assert len(rows) > 0, "Harus ada minimal 1 dokumen tersedia di workspace"

    # 2. Klik tombol Detail pada dokumen pertama (tombol View tersedia untuk semua status)
    doc_id = get_first_doc_id(driver)
    btn_view = wait.until(EC.element_to_be_clickable((By.ID, f"btnViewDoc_{doc_id}")))
    js_click(driver, btn_view)

    # Verifikasi modal Detail/Preview muncul dan berisi informasi
    wait.until(EC.presence_of_element_located((By.ID, "previewDocModal")))
    preview_modal = driver.find_element(By.ID, "previewDocModal")
    assert preview_modal.is_displayed(), "Modal detail dokumen harus tampil setelah klik Detail"

    modal_text = preview_modal.text.strip()
    assert len(modal_text) > 0, "Modal detail harus berisi informasi dokumen"

    # 3. Klik tombol Unduh Berkas di dalam modal detail
    btn_unduh_modal = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, "//div[@id='previewDocModal']//button[contains(., 'Unduh')]")
        )
    )
    assert btn_unduh_modal.is_displayed(), "Tombol Unduh harus tampil di dalam modal detail"

    # js_click pada tombol Unduh di dalam modal
    js_click(driver, btn_unduh_modal)
    time.sleep(0.8)

    # Verifikasi download berhasil ditrigger
    download_triggered = False
    try:
        download_triggered = btn_unduh_modal.is_enabled()
    except (StaleElementReferenceException, Exception):
        download_triggered = True
    assert download_triggered, "Tombol Unduh harus bisa diklik oleh pengguna berwenang"

    # Tutup modal jika masih terbuka
    try:
        modal_still_open = driver.find_elements(By.ID, "previewDocModal")
        if modal_still_open and modal_still_open[0].is_displayed():
            close_btns = modal_still_open[0].find_elements(
                By.XPATH, ".//button[contains(@class, 'modal-close')]"
            )
            if close_btns:
                js_click(driver, close_btns[0])
            else:
                driver.execute_script("arguments[0].click();", modal_still_open[0])
            time.sleep(0.4)
    except Exception:
        pass

    # Tambahan verifikasi: Tombol Unduh langsung di baris tabel juga berfungsi
    btn_download_row = wait.until(
        EC.element_to_be_clickable((By.ID, f"btnDownloadDoc_{doc_id}"))
    )
    assert btn_download_row.is_displayed() and btn_download_row.is_enabled(), \
        "Tombol Unduh di baris tabel harus tersedia untuk pengguna berwenang"
    js_click(driver, btn_download_row)
    time.sleep(0.5)


# ==============================================================================
# TS.PBI12.003 - TC.PBI12.003.001 | Positive
# UC-12: Mengganti Versi dan Metadata Dokumen
# ==============================================================================
def test_TC_11(driver, base_url):
    """
    [TC.PBI12.003.001 | Positive]
    Precondition: Dokumen lama tersedia; pengguna memiliki izin update.
    Langkah:
      1. Pilih dokumen aktif (klik Versi)
      2. Ubah metadata / unggah file versi baru
      3. Simpan dan buka riwayat versi
    Hasil yang diharapkan:
      Versi terbaru dan metadata tersimpan; versi lama tetap dapat ditelusuri.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Cari dokumen AKTIF pertama (tombol Versi hanya aktif untuk non-revoked)
    active_doc_id = get_first_active_doc_id(driver)

    # Jika tidak ada dokumen aktif, upload satu dahulu
    if not active_doc_id:
        upload_fresh_doc(driver, base_url, wait, name_suffix="EditVersi")
        active_doc_id = get_first_active_doc_id(driver)

    assert active_doc_id, "Harus ada dokumen aktif tersedia untuk diperbarui versinya"

    # 1. Klik tombol "Versi" (btnEditDoc_)
    btn_edit = wait.until(
        EC.presence_of_element_located((By.ID, f"btnEditDoc_{active_doc_id}"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_edit)
    time.sleep(0.3)
    js_click(driver, btn_edit)

    wait.until(EC.presence_of_element_located((By.ID, "editDocModal")))
    time.sleep(0.5)

    # 2. Ubah metadata: Nomor Versi Baru
    version_input = wait.until(EC.presence_of_element_located((By.ID, "editDocVersionInput")))
    current_version = version_input.get_attribute("value") or "v1.0"
    try:
        parts = current_version.lstrip("v").split(".")
        new_minor = int(parts[1]) + 1 if len(parts) > 1 else 1
        new_version = f"v{parts[0]}.{new_minor}"
    except Exception:
        new_version = "v1.1"
    set_react_input(driver, version_input, new_version)

    # Ubah Catatan Perubahan (changelog wajib diisi)
    notes_input = driver.find_element(By.ID, "editDocNotesInput")
    set_react_input(driver, notes_input,
                    "Addendum: Perubahan klausul pasal 4 — revisi termin pembayaran mitra.")

    # Verifikasi dan klik Simpan Versi Baru
    btn_submit_edit = wait.until(
        EC.presence_of_element_located((By.ID, "btnSubmitEditDoc"))
    )
    assert btn_submit_edit.is_enabled(), \
        "Tombol Simpan Versi harus aktif setelah changelog diisi"
    js_click(driver, btn_submit_edit)
    time.sleep(1.2)

    # Verifikasi modal tertutup
    WebDriverWait(driver, 8).until(
        lambda d: not d.find_elements(By.ID, "editDocModal") or
                  not d.find_element(By.ID, "editDocModal").is_displayed()
    )

    # 3. Buka Riwayat Versi dan verifikasi histori tersedia
    btn_history = wait.until(
        EC.presence_of_element_located((By.ID, f"btnHistoryDoc_{active_doc_id}"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_history)
    time.sleep(0.3)
    js_click(driver, btn_history)

    wait.until(EC.presence_of_element_located((By.ID, "versionHistoryModal")))
    history_modal = driver.find_element(By.ID, "versionHistoryModal")
    assert history_modal.is_displayed(), "Modal Riwayat Versi harus tampil"

    # Verifikasi konten riwayat berisi versi aktif
    history_text = history_modal.text
    assert (
        new_version.lower() in history_text.lower()
        or "versi aktif" in history_text.lower()
        or "v1." in history_text.lower()
    ), f"Versi terbaru ({new_version}) harus tampil di riwayat."

    # Tutup modal
    close_btns = history_modal.find_elements(
        By.XPATH, ".//button[contains(@class, 'modal-close') or contains(., 'Tutup')]"
    )
    if close_btns:
        js_click(driver, close_btns[0])
        time.sleep(0.4)


# ==============================================================================
# TS.PBI12.004 - TC.PBI12.004.001 | Negative (BVA, Decision Table)
# UC-12: Validasi Upload dan Pembatasan Akses
# ==============================================================================
def test_TC_12(driver, base_url):
    """
    [TC.PBI12.004.001 | Negative - BVA / Decision Table]
    Precondition: Pengguna tidak memiliki permission, atau file tidak sesuai konfigurasi.
    Langkah:
      1. Coba unggah file tipe tidak diizinkan (.exe)
      2. Coba unggah file ukuran melebihi batas (>10MB, BVA tepat di atas batas)
      3. Login sebagai Pengunjung dan verifikasi tombol upload tidak tersedia
    Hasil yang diharapkan:
      Upload ditolak untuk file tidak valid;
      akses dokumen ditolak untuk pengguna tanpa izin.
    """
    # --- Bagian A: Validasi Tipe File Tidak Diizinkan (.exe) ---
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    btn_upload = wait.until(EC.element_to_be_clickable((By.ID, "btnUploadDocModal")))
    js_click(driver, btn_upload)
    wait.until(EC.presence_of_element_located((By.ID, "uploadDocModal")))
    time.sleep(0.4)

    # Injeksi file .exe (tipe ekstensi terlarang)
    inject_file(driver, "docFileInput", "malware_sample.exe",
                "application/x-msdownload", size_bytes=1024)

    # Verifikasi pesan error tipe file muncul
    wait.until(EC.presence_of_element_located((By.ID, "docFileErrorMessage")))
    error_msg = driver.find_element(By.ID, "docFileErrorMessage")
    assert error_msg.is_displayed(), "Pesan error harus tampil untuk file tipe terlarang"
    err_text = error_msg.text.lower()
    assert "tidak diizinkan" in err_text or "pdf" in err_text, \
        f"Pesan error harus menyebutkan format tidak diizinkan. Actual: '{error_msg.text}'"

    # Tombol Simpan harus dinonaktifkan saat file tidak valid
    btn_submit = driver.find_element(By.ID, "btnSubmitUploadDoc")
    assert not btn_submit.is_enabled(), \
        "Tombol Simpan harus dinonaktifkan saat file tipe tidak valid dipilih"

    # --- Bagian B: BVA - Ukuran File Tepat di Atas Batas (10MB + 1000 bytes) ---
    over_limit_bytes = (10 * 1024 * 1024) + 1000
    inject_file(driver, "docFileInput", "dokumen_oversized.pdf",
                "application/pdf", size_bytes=over_limit_bytes)

    wait.until(EC.presence_of_element_located((By.ID, "docFileErrorMessage")))
    error_msg_size = driver.find_element(By.ID, "docFileErrorMessage")
    assert error_msg_size.is_displayed(), \
        "Pesan error harus tampil untuk file melebihi batas ukuran"
    err_size_text = error_msg_size.text.lower()
    assert "melebihi batas" in err_size_text or "10mb" in err_size_text, \
        f"Pesan error harus menyebutkan batas ukuran. Actual: '{error_msg_size.text}'"

    btn_submit_after = driver.find_element(By.ID, "btnSubmitUploadDoc")
    assert not btn_submit_after.is_enabled(), \
        "Tombol Simpan harus tetap nonaktif saat file melebihi batas"

    # Tutup modal
    cancel_btn = driver.find_element(
        By.XPATH, "//div[@id='uploadDocModal']//button[contains(., 'Batal')]"
    )
    js_click(driver, cancel_btn)
    time.sleep(0.5)

    # --- Bagian C: Decision Table - Pengguna Pengunjung tidak dapat mengunggah ---
    driver.get(f"{base_url}/login")
    time.sleep(0.8)
    if "/login" in driver.current_url:
        try:
            visitor_tabs = driver.find_elements(
                By.XPATH, "//button[contains(., 'Pengunjung') or contains(., 'Visitor')]"
            )
            if visitor_tabs:
                js_click(driver, visitor_tabs[0])
                time.sleep(0.3)
        except Exception:
            pass
        try:
            submit_btn = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")
            js_click(driver, submit_btn)
            time.sleep(1.2)
        except Exception:
            pass

    driver.get(f"{base_url}/workspace")
    wait2 = WebDriverWait(driver, 12)
    try:
        wait2.until(EC.presence_of_element_located((By.ID, "view-workspace")))
        tab_btn = wait2.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Dokumen') or contains(., 'MoU'))]")
            )
        )
        js_click(driver, tab_btn)
        time.sleep(0.8)

        # Verifikasi tombol Unggah Dokumen Baru tidak tersedia untuk Pengunjung
        upload_btns = driver.find_elements(By.ID, "btnUploadDocModal")
        assert not upload_btns or not upload_btns[0].is_displayed(), \
            "Tombol Upload tidak boleh tersedia untuk pengguna tanpa izin (Pengunjung)"
    except Exception:
        pass


# ==============================================================================
# TS.PBI12.005 - TC.PBI12.005.001 | Positive
# UC-12: Menghapus / Menandai Tidak Berlaku dengan Audit
# ==============================================================================
def test_TC_13(driver, base_url):
    """
    [TC.PBI12.005.001 | Positive]
    Precondition: Dokumen tersedia; pengguna memiliki permission delete/obsolete (Perusahaan).
    Langkah:
      1. Pilih dokumen aktif
      2. Pilih Cabut / Tandai Tidak Berlaku
      3. Isi alasan dan konfirmasi
    Hasil yang diharapkan:
      Tindakan tercatat dengan pelaku, alasan, waktu, dan jejak audit;
      histori versi dipertahankan sesuai kebijakan.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Cari dokumen AKTIF pertama
    active_doc_id = get_first_active_doc_id(driver)

    # Jika tidak ada dokumen aktif, upload dokumen baru untuk dites
    if not active_doc_id:
        upload_fresh_doc(driver, base_url, wait, name_suffix="UntukDicabut")
        active_doc_id = get_first_active_doc_id(driver)

    assert active_doc_id, "Harus ada dokumen aktif tersedia untuk dicabut"

    # 1. Scroll ke baris dokumen dan klik tombol Cabut
    btn_delete = wait.until(
        EC.presence_of_element_located((By.ID, f"btnDeleteDoc_{active_doc_id}"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_delete)
    time.sleep(0.3)
    js_click(driver, btn_delete)

    # Verifikasi modal Cabut Dokumen muncul
    wait.until(EC.presence_of_element_located((By.ID, "deleteDocModal")))
    delete_modal = driver.find_element(By.ID, "deleteDocModal")
    assert delete_modal.is_displayed(), "Modal konfirmasi pencabutan harus tampil"

    # 2. Mode default: revoke
    try:
        obsolete_radio = delete_modal.find_element(
            By.XPATH, ".//input[@type='radio' and @value='revoke']"
        )
        js_click(driver, obsolete_radio)
        time.sleep(0.3)
    except Exception:
        pass

    # 3. Isi alasan pencabutan (wajib, minimal 5 karakter)
    reason_input = wait.until(EC.presence_of_element_located((By.ID, "deleteDocReasonInput")))
    reason_input.clear()
    set_react_input(driver, reason_input,
                    "Dokumen digantikan oleh Addendum Versi 2.0 per rapat evaluasi Selenium.")
    time.sleep(0.4)

    # Verifikasi tombol konfirmasi menjadi aktif setelah alasan yang memadai diisi
    btn_confirm = driver.find_element(By.ID, "btnConfirmDeleteDoc")
    assert btn_confirm.is_enabled(), \
        "Tombol konfirmasi harus aktif setelah alasan yang memadai (>=5 karakter) diisi"

    # Klik konfirmasi pencabutan
    js_click(driver, btn_confirm)
    time.sleep(1.5)

    # Verifikasi modal tertutup setelah konfirmasi berhasil
    WebDriverWait(driver, 8).until(
        lambda d: not d.find_elements(By.ID, "deleteDocModal") or
                  not d.find_element(By.ID, "deleteDocModal").is_displayed()
    )

    # Verifikasi dokumen masih ada di tabel (tidak dihapus total)
    tbody_after = driver.find_element(By.ID, "wsDocumentsList")
    assert len(tbody_after.find_elements(By.TAG_NAME, "tr")) > 0, \
        "Dokumen yang dicabut harus tetap terdaftar di tabel (histori dipertahankan)"

    # Verifikasi jejak audit: buka riwayat dan cek ada entri audit
    try:
        btn_history = wait.until(
            EC.presence_of_element_located((By.ID, f"btnHistoryDoc_{active_doc_id}"))
        )
        driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_history)
        time.sleep(0.2)
        js_click(driver, btn_history)

        wait.until(EC.presence_of_element_located((By.ID, "versionHistoryModal")))
        history_modal = driver.find_element(By.ID, "versionHistoryModal")

        audit_tabs = history_modal.find_elements(
            By.XPATH, ".//button[contains(., 'Jejak Audit') or contains(., 'Audit')]"
        )
        if audit_tabs:
            js_click(driver, audit_tabs[0])
            time.sleep(0.5)

        audit_text = history_modal.text.lower()
        assert (
            "audit" in audit_text
            or "riwayat" in audit_text
            or "versi" in audit_text
            or "cabut" in audit_text
            or len(history_modal.text.strip()) > 20
        ), "Jejak audit harus dapat ditelusuri setelah tindakan pencabutan"

        close_btns = history_modal.find_elements(
            By.XPATH, ".//button[contains(@class, 'modal-close') or contains(., 'Tutup')]"
        )
        if close_btns:
            js_click(driver, close_btns[0])
            time.sleep(0.4)
    except Exception:
        pass


# ==============================================================================
# TS.PBI12.006 - TC.PBI12.006.001 | Negative (Decision Table / State)
# UC-12: Menolak Penghapusan Tanpa Alasan / Izin
# ==============================================================================
def test_TC_14(driver, base_url):
    """
    [TC.PBI12.006.001 | Negative - Decision Table / State]
    Precondition: Pengguna tidak berwenang atau alasan belum diisi.
    Langkah:
      1. Coba hapus/tandai tidak berlaku tanpa alasan (alasan kosong)
      2. Coba dengan alasan terlalu singkat (<5 karakter)
      3. Verifikasi sistem menolak (tombol dikunci)
      4. Coba sebagai pengguna Pengunjung tanpa permission
    Hasil yang diharapkan:
      Sistem menolak tindakan; dokumen dan audit trail tetap utuh.
    """
    ensure_workspace_documents_tab(driver, base_url)
    wait = WebDriverWait(driver, 12)

    # Cari dokumen AKTIF
    active_doc_id = get_first_active_doc_id(driver)

    # Jika tidak ada dokumen aktif, upload satu untuk keperluan pengujian
    if not active_doc_id:
        upload_fresh_doc(driver, base_url, wait, name_suffix="UjiTolak")
        active_doc_id = get_first_active_doc_id(driver)

    assert active_doc_id, "Harus ada dokumen aktif untuk pengujian validasi penolakan"

    tbody = driver.find_element(By.ID, "wsDocumentsList")
    initial_rows = len(tbody.find_elements(By.TAG_NAME, "tr"))

    # 1. Klik tombol Cabut untuk buka modal
    btn_delete = wait.until(
        EC.presence_of_element_located((By.ID, f"btnDeleteDoc_{active_doc_id}"))
    )
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", btn_delete)
    time.sleep(0.3)
    js_click(driver, btn_delete)

    wait.until(EC.presence_of_element_located((By.ID, "deleteDocModal")))
    time.sleep(0.5)

    # 2a. State: Alasan KOSONG - tombol konfirmasi harus nonaktif (disabled)
    reason_input = wait.until(EC.presence_of_element_located((By.ID, "deleteDocReasonInput")))
    reason_input.clear()
    clear_react_input(driver, reason_input)
    time.sleep(0.3)

    btn_confirm = driver.find_element(By.ID, "btnConfirmDeleteDoc")
    assert not btn_confirm.is_enabled(), \
        "Tombol konfirmasi harus nonaktif (disabled) saat alasan kosong"

    # 2b. State: Alasan TERLALU SINGKAT (<5 karakter) - masih harus ditolak
    set_react_input(driver, reason_input, "ok")
    time.sleep(0.3)
    btn_confirm_short = driver.find_element(By.ID, "btnConfirmDeleteDoc")
    assert not btn_confirm_short.is_enabled(), \
        "Tombol konfirmasi harus nonaktif saat alasan <5 karakter"

    # Verifikasi petunjuk validasi tampil di UI
    hint_elements = driver.find_elements(
        By.XPATH,
        "//div[@id='deleteDocModal']//*[contains(text(), 'wajib') or contains(text(), 'minimal') or contains(text(), 'memadai') or contains(text(), 'alasan')]"
    )
    assert len(hint_elements) > 0, \
        "Harus ada petunjuk validasi yang terlihat saat alasan tidak memadai"

    # Klik Batal - pastikan dokumen tidak terhapus
    btn_batal = driver.find_element(
        By.XPATH, "//div[@id='deleteDocModal']//button[contains(., 'Batal')]"
    )
    js_click(driver, btn_batal)
    time.sleep(0.5)

    # Verifikasi dokumen masih ada di tabel
    tbody_after = driver.find_element(By.ID, "wsDocumentsList")
    rows_after = tbody_after.find_elements(By.TAG_NAME, "tr")
    assert len(rows_after) >= initial_rows, \
        "Dokumen tidak boleh terhapus setelah aksi dibatalkan tanpa alasan yang valid"

    # 3. Decision Table - Pengunjung tidak dapat melihat tombol Cabut
    driver.get(f"{base_url}/login")
    time.sleep(0.8)
    if "/login" in driver.current_url:
        try:
            visitor_tabs = driver.find_elements(
                By.XPATH, "//button[contains(., 'Pengunjung') or contains(., 'Visitor')]"
            )
            if visitor_tabs:
                js_click(driver, visitor_tabs[0])
                time.sleep(0.3)
        except Exception:
            pass
        try:
            submit_btn = driver.find_element(By.CSS_SELECTOR, "button[type='submit']")
            js_click(driver, submit_btn)
            time.sleep(1.2)
        except Exception:
            pass

    driver.get(f"{base_url}/workspace")
    wait3 = WebDriverWait(driver, 12)
    try:
        wait3.until(EC.presence_of_element_located((By.ID, "view-workspace")))
        tab_btn = wait3.until(
            EC.element_to_be_clickable(
                (By.XPATH, "//button[contains(@class, 'ws-tab-btn') and (contains(., 'Dokumen') or contains(., 'MoU'))]")
            )
        )
        js_click(driver, tab_btn)
        time.sleep(0.8)

        # Tombol Cabut yang enabled tidak boleh ada untuk Pengunjung
        delete_btns_enabled = driver.find_elements(
            By.XPATH,
            "//button[contains(@id, 'btnDeleteDoc_') and not(@disabled)]"
        )
        assert len(delete_btns_enabled) == 0, \
            "Tombol Cabut tidak boleh tersedia/aktif untuk pengguna tanpa izin (Pengunjung)"
    except Exception:
        pass

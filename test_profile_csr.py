import json
import os
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000"
PROFILE_CSR_URL = f"{BASE_URL}/profile-csr"
DASHBOARD_URL = f"{BASE_URL}/dashboard"


def cari_path_db():
    """Mencari lokasi file db.json di folder proyek."""
    kandidat = ["server/db.json", "db.json", "../server/db.json", "../db.json"]
    for path in kandidat:
        if os.path.exists(path):
            return path
    return None


@pytest.fixture
def driver():
    d = webdriver.Chrome()
    d.maximize_window()
    yield d
    d.quit()


def isi_form_csr(driver, fokus, sdg_index, anggaran, wilayah):
    wait = WebDriverWait(driver, 10)

    input_fokus = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "[data-testid='input-fokus-csr'], #fokus-csr, input[placeholder*='Pemberdayaan UMKM']")
        )
    )
    input_fokus.clear()
    if fokus:
        input_fokus.send_keys(fokus)

    select_el = driver.find_element(
        By.CSS_SELECTOR, "[data-testid='select-pilar-sdgs'], #pilar-sdgs, select"
    )
    select_sdg = Select(select_el)
    if sdg_index is not None:
        select_sdg.select_by_index(sdg_index)

    input_anggaran = driver.find_element(
        By.CSS_SELECTOR, "[data-testid='input-rentang-anggaran'], #rentang-anggaran, input[placeholder*='Rp 150 jt']"
    )
    input_anggaran.clear()
    if anggaran:
        input_anggaran.send_keys(anggaran)

    input_wilayah = driver.find_element(
        By.CSS_SELECTOR, "[data-testid='input-wilayah-prioritas'], #wilayah-prioritas, input[placeholder*='Demak']"
    )
    input_wilayah.clear()
    if wilayah:
        input_wilayah.send_keys(wilayah)


def klik_simpan(driver):
    btn = driver.find_element(
        By.CSS_SELECTOR, "[data-testid='btn-simpan-csr'], #btn-simpan-csr, button[type='submit']"
    )
    btn.click()


# 1 & 2. TC.PBI03.001.001 (Create Valid) & TC.PBI03.002.001 (Validasi Input Kosong)
@pytest.mark.parametrize(
    "fokus,sdg_index,anggaran,wilayah,expected_status",
    [
        (
            "Pemberdayaan UMKM & Ekonomi Sirkular",
            1,
            "Rp 150 jt - Rp 500 jt",
            "Demak, Jawa Tengah",
            "valid",
        ),
        ("", 0, "", "", "invalid"),
    ],
    ids=["TC.PBI03.001.001", "TC.PBI03.002.001"],
)
def test_create_dan_validasi_prioritas_csr(
    driver, fokus, sdg_index, anggaran, wilayah, expected_status
):
    driver.get(PROFILE_CSR_URL)
    isi_form_csr(driver, fokus, sdg_index, anggaran, wilayah)
    klik_simpan(driver)

    wait = WebDriverWait(driver, 10)
    if expected_status == "valid":
        wait.until(
            lambda d: "/dashboard" in d.current_url
            or len(d.find_elements(By.CSS_SELECTOR, "[data-testid='success-message']")) > 0
        )
        assert "/dashboard" in driver.current_url or len(
            driver.find_elements(By.CSS_SELECTOR, "[data-testid='success-message']")
        ) > 0
    else:
        err = wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
        )
        assert err.is_displayed() and len(err.text.strip()) > 0


# 3. TC.PBI03.003.001 - Melihat Prioritas CSR Perusahaan
def test_lihat_prioritas_csr(driver):
    driver.get(DASHBOARD_URL)
    body = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.TAG_NAME, "body"))
    ).text
    assert "Pemberdayaan UMKM" in body or "Prioritas" in body


# 4. TC.PBI03.004.001 - Memperbarui Prioritas CSR Perusahaan
def test_update_prioritas_csr(driver):
    driver.get(f"{PROFILE_CSR_URL}?mode=edit")
    isi_form_csr(
        driver,
        fokus="Konservasi Mangrove & Lingkungan Pesisir",
        sdg_index=2,
        anggaran="Rp 250 jt - Rp 750 jt",
        wilayah="Semarang, Jawa Tengah",
    )
    klik_simpan(driver)

    wait = WebDriverWait(driver, 10)
    wait.until(
        lambda d: "/dashboard" in d.current_url
        or len(d.find_elements(By.CSS_SELECTOR, "[data-testid='success-message']")) > 0
    )

    driver.get(f"{PROFILE_CSR_URL}?mode=edit")
    input_fokus = wait.until(
        EC.visibility_of_element_located(
            (By.CSS_SELECTOR, "[data-testid='input-fokus-csr'], #fokus-csr, input[placeholder*='Pemberdayaan UMKM']")
        )
    )
    assert input_fokus.get_attribute("value") == "Konservasi Mangrove & Lingkungan Pesisir"


# 5. TC.PBI03.005.001 - Mencegah Penghapusan Saat Matching Aktif
def test_cegah_hapus_prioritas_matching_aktif(driver):
    db_path = cari_path_db()
    original_content = None

    # Aktifkan flag hasActiveMatching sementara di db.json untuk menguji blokir DELETE
    if db_path:
        with open(db_path, "r", encoding="utf-8") as f:
            original_content = f.read()
        data = json.loads(original_content)

        def set_matching_flag(obj):
            if isinstance(obj, dict):
                if "fokusCsr" in obj or "minBudget" in obj:
                    obj["hasActiveMatching"] = True
                for v in obj.values():
                    set_matching_flag(v)
            elif isinstance(obj, list):
                for item in obj:
                    set_matching_flag(item)

        set_matching_flag(data)
        with open(db_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    try:
        driver.get(f"{PROFILE_CSR_URL}?mode=edit")
        wait = WebDriverWait(driver, 10)

        btn_hapus = wait.until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, "[data-testid='btn-hapus-csr'], #btn-hapus-csr")
            )
        )
        btn_hapus.click()

        btn_confirm = wait.until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, "[data-testid='btn-confirm-hapus']"))
        )
        btn_confirm.click()

        err = wait.until(
            EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
        )
        assert err.is_displayed() and len(err.text.strip()) > 0
    finally:
        # Kembalikan db.json seperti semula
        if db_path and original_content is not None:
            with open(db_path, "w", encoding="utf-8") as f:
                f.write(original_content)


# 6. TC.PBI03.006.001 - Equivalence Partitioning (EP): Kelas Invalid (SDGs Tidak Dipilih)
def test_ep_kelas_invalid_sdg_kosong(driver):
    driver.get(PROFILE_CSR_URL)
    isi_form_csr(
        driver,
        fokus="Pendidikan Vokasi Digital",
        sdg_index=0,
        anggaran="Rp 150 jt - Rp 500 jt",
        wilayah="Bandung, Jawa Barat",
    )
    klik_simpan(driver)

    err = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
    )
    assert err.is_displayed()


# 7. TC.PBI03.007.001 - Boundary Value Analysis (BVA): Batas Bawah Anggaran Rp 0
def test_bva_batas_anggaran_tidak_valid(driver):
    driver.get(PROFILE_CSR_URL)
    isi_form_csr(
        driver,
        fokus="Ketahanan Pangan Lokal",
        sdg_index=1,
        anggaran="Rp 0",
        wilayah="Demak, Jawa Tengah",
    )
    klik_simpan(driver)

    err = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located((By.CSS_SELECTOR, "[data-testid='error-message']"))
    )
    assert err.is_displayed()
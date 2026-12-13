from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from tests_selenium_pbi22.helpers import (
    login_company,
    open_esg_reports_dashboard,
    open_create_snapshot_modal,
    fill_and_submit_snapshot_modal,
)


def test_tc_pbi22_007_state_transition_draft_final_koreksi(driver, base_url):
    """TC.PBI22.007.001 (State Transition): DRAFT -> FINAL -> Buat Versi Koreksi (DRAFT v2.0)."""
    title = "State Transition TC.PBI22.007"
    login_company(driver, base_url)
    open_esg_reports_dashboard(driver, base_url)

    # 1. Buat DRAFT
    modal = open_create_snapshot_modal(driver)
    fill_and_submit_snapshot_modal(
        driver,
        modal,
        title=title,
        period_value="Q2 2026 (Apr - Jun)",
        program_indices=[0],
        finalize=False,
    )

    # 2. Finalkan dari Detail Modal
    detail_modal = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located(
            (By.XPATH, f"//div[contains(@class, 'dash-panel') and .//h4[contains(., '{title}')]]")
        )
    )
    finalize_btn = detail_modal.find_element(By.XPATH, ".//button[contains(., 'Finalkan')]")
    driver.execute_script("arguments[0].click();", finalize_btn)

    detail_modal = WebDriverWait(driver, 15).until(
        lambda d: (
            lambda els: els[0] if els and "FINAL" in els[0].text else False
        )(
            d.find_elements(
                By.XPATH,
                f"//div[contains(@class, 'dash-panel') and .//h4[contains(., '{title}')]]",
            )
        )
    )
    assert "FINAL" in detail_modal.text

    # 3. Buat Versi Koreksi
    corr_btn = detail_modal.find_element(By.XPATH, ".//button[contains(., 'Buat Versi Koreksi')]")
    driver.execute_script("arguments[0].click();", corr_btn)

    corr_form = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (By.XPATH, "//form[contains(@class, 'dash-panel') and .//h4[contains(., 'Buat Versi Koreksi')]]")
        )
    )
    textarea = corr_form.find_element(By.CSS_SELECTOR, "textarea.form-textarea")
    textarea.send_keys("Koreksi penyesuaian angka dampak Q2 TC007")
    submit_corr = corr_form.find_element(By.XPATH, ".//button[@type='submit']")
    driver.execute_script("arguments[0].click();", submit_corr)

    # Verifikasi versi koreksi v2.0 berstatus DRAFT dibuat dan tampil
    WebDriverWait(driver, 15).until(
        lambda d: "v2.0" in d.find_element(By.TAG_NAME, "body").text
    )
    page_text = driver.find_element(By.TAG_NAME, "body").text
    assert "v2.0" in page_text
    assert "Koreksi" in page_text

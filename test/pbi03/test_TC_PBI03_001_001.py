from ui_cases import run_ui_case


def test_TC_PBI03_001_001_create_company_csr_priority():
    run_ui_case("001")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

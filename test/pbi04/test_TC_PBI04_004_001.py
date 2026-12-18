from ui_cases import run_ui_case


def test_TC_PBI04_004_001_update_partner_experience_and_portfolio():
    run_ui_case("004")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

from ui_cases import run_ui_case


def test_TC_PBI04_005_001_hide_unverified_partner_profiles():
    run_ui_case("005")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

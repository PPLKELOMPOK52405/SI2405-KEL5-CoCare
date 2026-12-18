from ui_cases import run_ui_case


def test_TC_PBI04_003_001_show_verified_public_partner():
    run_ui_case("003")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

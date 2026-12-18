from ui_cases import run_ui_case


def test_TC_PBI04_008_001_verification_and_legal_status_decision_table():
    run_ui_case("008")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

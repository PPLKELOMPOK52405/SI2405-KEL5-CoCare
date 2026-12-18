from ui_cases import run_ui_case


def test_TC_PBI03_002_001_reject_invalid_csr_priority():
    run_ui_case("002")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

from ui_cases import run_ui_case


def test_TC_PBI03_003_001_view_csr_priority():
    run_ui_case("003")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

from ui_cases import run_ui_case


def test_TC_PBI03_005_001_block_delete_during_active_matching():
    run_ui_case("005")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

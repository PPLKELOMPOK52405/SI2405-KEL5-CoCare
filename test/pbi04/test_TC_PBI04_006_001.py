from ui_cases import run_ui_case


def test_TC_PBI04_006_001_block_delete_with_active_project():
    run_ui_case("006")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

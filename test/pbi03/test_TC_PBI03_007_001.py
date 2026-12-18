from ui_cases import run_ui_case


def test_TC_PBI03_007_001_budget_boundary_values():
    run_ui_case("007")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

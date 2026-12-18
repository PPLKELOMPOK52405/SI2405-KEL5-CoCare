from ui_cases import run_ui_case


def test_TC_PBI04_007_001_equivalence_partitioning():
    run_ui_case("007")


if __name__ == "__main__":
    import pytest

    raise SystemExit(pytest.main([__file__, "-v"]))

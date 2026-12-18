import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from profile_ui_helper import profile_ui_test


def pbi04_ui_test(email="siti@hutanlestari.org", role="Mitra"):
    return profile_ui_test(email, role, "pbi04")

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from profile_ui_helper import profile_ui_test


def pbi03_ui_test():
    return profile_ui_test(
        "bambang@pertiwi.co.id",
        "Perusahaan",
        "pbi03",
    )

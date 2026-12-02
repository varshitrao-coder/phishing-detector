"""Tests for tools/logo_tamper_demo.py (no external data needed)."""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import logo_tamper_demo as demo  # noqa: E402


def test_perturb_pixel_changes_exactly_one_value() -> None:
    arr = np.full((4, 4, 3), 255, dtype=np.uint8)
    out = demo.perturb_pixel(arr)
    assert out.dtype == np.uint8
    assert out[0, 0, 0] == 0  # 255 wraps to 0
    assert (out != arr).sum() == 1
    assert arr[0, 0, 0] == 255  # input untouched


def test_perturb_pixel_greyscale() -> None:
    arr = np.zeros((2, 2), dtype=np.uint8)
    assert demo.perturb_pixel(arr)[0, 0] == 1


def test_tamper_logo_changes_hash(tmp_path: Path) -> None:
    src = tmp_path / "logo.png"
    Image.fromarray(np.random.default_rng(0).integers(0, 256, (8, 8, 3), dtype=np.uint8)).save(src)
    dst = tmp_path / "logo_modified.png"
    orig, new = demo.tamper_logo(src, dst)
    assert orig == demo.sha256_file(src)
    assert len(orig) == 64 and orig != new

"""Logo tampering demo: show that a one-pixel change breaks the SHA-256 match.

The extension trusts a site's logo only if its SHA-256 hash equals the hash
stored in the whitelist. This script takes a logo, changes a single channel
value of one pixel (an invisible, steganography-style edit), saves the result
and prints both hashes, so you can see that even an imperceptible edit is
detected. The printed original hash can also be pasted into
``extension/src/whitelist.js``.

Usage:
    python tools/logo_tamper_demo.py path/to/logo.jpg [--out logo_modified.jpg]
"""

from __future__ import annotations

import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image


def sha256_file(path: str | Path) -> str:
    """Return the hex SHA-256 digest of a file's raw bytes."""
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def perturb_pixel(arr: np.ndarray, row: int = 0, col: int = 0, channel: int = 0) -> np.ndarray:
    """Return a copy of an image array with one value bumped by 1 (mod 256).

    Works for both colour (H, W, C) and greyscale (H, W) uint8 arrays.
    """
    out = arr.astype(np.uint16, copy=True)
    index = (row, col, channel) if out.ndim == 3 else (row, col)
    out[index] = (out[index] + 1) % 256
    return out.astype(np.uint8)


def tamper_logo(src: str | Path, dst: str | Path) -> tuple[str, str]:
    """Write a one-pixel-modified copy of ``src`` to ``dst``.

    Returns ``(original_hash, modified_hash)``.
    """
    arr = np.array(Image.open(src))
    Image.fromarray(perturb_pixel(arr)).save(dst)
    return sha256_file(src), sha256_file(dst)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("logo", type=Path, help="Path to the original logo image")
    parser.add_argument("--out", type=Path, default=None,
                        help="Where to save the modified image (default: <name>_modified<ext>)")
    args = parser.parse_args()

    out = args.out or args.logo.with_name(f"{args.logo.stem}_modified{args.logo.suffix}")
    orig_hash, new_hash = tamper_logo(args.logo, out)
    print("Original hash:", orig_hash)
    print("Modified hash:", new_hash)
    print("Saved modified image to:", out)
    print("Hashes match:", orig_hash == new_hash)


if __name__ == "__main__":
    main()

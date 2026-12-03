#!/usr/bin/env python3
"""Generate responsive WebP variants of the campaign images.

Writes public/assets/campaign/w/<name>-<width>.webp for each width below the
original's own width. The originals stay untouched (the lightbox shows them in
full). Run again after adding or replacing a campaign image:

    python3 scripts/campaign-images.py
"""
import json
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parent.parent
ROOT = REPO / "public" / "assets" / "campaign"
OUT = ROOT / "w"
# Read by src/foundation/campaignMedia.ts to build srcset and width/height.
MANIFEST = REPO / "src" / "foundation" / "campaignVariants.json"
WIDTHS = (480, 960, 1600)
QUALITY = 78


def main() -> None:
    OUT.mkdir(exist_ok=True)
    manifest = {}
    for src in sorted(ROOT.iterdir()):
        if src.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            entry = {"width": im.width, "height": im.height, "variants": []}
            manifest[src.name] = entry
            for width in WIDTHS:
                if width >= im.width:
                    continue
                height = round(im.height * width / im.width)
                dest = OUT / f"{src.stem}-{width}.webp"
                im.resize((width, height), Image.LANCZOS).save(dest, "WEBP", quality=QUALITY, method=6)
                entry["variants"].append(width)
                print(f"{dest.relative_to(REPO)}  {dest.stat().st_size // 1024} KB")
    MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()

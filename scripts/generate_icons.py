"""Generate Crimson app icons (desktop, web, Android adaptive, and dev variant) from a source PNG."""

from pathlib import Path
import sys
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "src" / "assets" / "icon-source.png"
ICONS = ROOT / "src-tauri" / "icons"
DEV_ICONS = ICONS / "dev"
ASSETS = ROOT / "src" / "assets"
PUBLIC = ROOT / "public"

# Off-white paper background matching the app's light theme and source image.
BG_CREAM = (251, 250, 247, 255)
DEV_BG = (28, 22, 24, 255)
DEV_RING = (224, 79, 95, 255)


def extract_transparent_mark(src: Image.Image) -> Image.Image:
    """Remove the near-white backdrop so the crimson emblem sits cleanly on any background."""
    rgba = src.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    # Sample corner color as background reference
    br, bg, bb, _ = px[0, 0]
    min_x, min_y, max_x, max_y = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # Distance from white/paper background
            dist = ((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2) ** 0.5
            if dist < 24:
                px[x, y] = (r, g, b, 0)
            elif dist < 75:
                alpha = int(min(255, max(0, (dist - 24) / (75 - 24) * 255)))
                px[x, y] = (r, g, b, alpha)
                min_x, min_y = min(min_x, x), min(min_y, y)
                max_x, max_y = max(max_x, x), max(max_y, y)
            else:
                px[x, y] = (r, g, b, 255)
                min_x, min_y = min(min_x, x), min(min_y, y)
                max_x, max_y = max(max_x, x), max(max_y, y)
    # Crop tightly to the emblem bounding box
    cropped = rgba.crop((min_x, min_y, max_x + 1, max_y + 1))
    return cropped


def place_centered(mark: Image.Image, size: int, scale: float, bg: tuple[int, int, int, int] | None) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), bg if bg is not None else (0, 0, 0, 0))
    target = int(round(size * scale))
    mw, mh = mark.size
    ratio = min(target / mw, target / mh)
    nw, nh = max(1, int(round(mw * ratio))), max(1, int(round(mh * ratio)))
    resized = mark.resize((nw, nh), Image.Resampling.LANCZOS)
    ox = (size - nw) // 2
    oy = (size - nh) // 2
    canvas.alpha_composite(resized, (ox, oy))
    return canvas


def tint_mark(mark: Image.Image, color: tuple[int, int, int]) -> Image.Image:
    out = Image.new("RGBA", mark.size, (0, 0, 0, 0))
    alpha = mark.getchannel("A")
    solid = Image.new("RGBA", mark.size, (*color, 255))
    out.paste(solid, (0, 0), alpha)
    return out


def main() -> None:
    if not SOURCE.exists():
        raise FileNotFoundError(f"Icon source not found: {SOURCE}")

    ICONS.mkdir(parents=True, exist_ok=True)
    DEV_ICONS.mkdir(parents=True, exist_ok=True)
    ASSETS.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)

    src = Image.open(SOURCE)
    mark = extract_transparent_mark(src)

    # Logo & favicon (transparent background for seamless light/dark rendering)
    place_centered(mark, 256, 0.92, None).save(ASSETS / "logo.png")
    place_centered(mark, 64, 0.92, None).save(PUBLIC / "favicon.png")

    # Main Tauri master icon (1024x1024 solid cream square)
    master = place_centered(mark, 1024, 0.72, BG_CREAM)
    master.save(ICONS / "icon.png")

    # Standard desktop PNG sizes
    for name, sz in [
        ("32x32.png", 32),
        ("64x64.png", 64),
        ("128x128.png", 128),
        ("128x128@2x.png", 256),
        ("Square30x30Logo.png", 30),
        ("Square44x44Logo.png", 44),
        ("Square71x71Logo.png", 71),
        ("Square89x89Logo.png", 89),
        ("Square107x107Logo.png", 107),
        ("Square142x142Logo.png", 142),
        ("Square150x150Logo.png", 150),
        ("Square284x284Logo.png", 284),
        ("Square310x310Logo.png", 310),
        ("StoreLogo.png", 50),
    ]:
        place_centered(mark, sz, 0.72, BG_CREAM).save(ICONS / name)

    # Windows multi-size ICO
    master.save(
        ICONS / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # macOS ICNS (Pillow supports saving ICNS cleanly)
    try:
        master.save(ICONS / "icon.icns", format="ICNS")
    except Exception as exc:
        print(f"Warning: could not write icon.icns ({exc})")

    # Dev icons (dark charcoal background + soft rose emblem so Dev is unmistakable from Release)
    dev_mark = tint_mark(mark, (224, 79, 95))
    dev_master = place_centered(dev_mark, 1024, 0.68, DEV_BG)
    draw = ImageDraw.Draw(dev_master)
    draw.rounded_rectangle((36, 36, 988, 988), radius=190, outline=DEV_RING, width=28)
    dev_master.save(DEV_ICONS / "icon.png")
    for name, sz in [("32x32.png", 32), ("128x128.png", 128), ("128x128@2x.png", 256)]:
        dev_master.resize((sz, sz), Image.Resampling.LANCZOS).save(DEV_ICONS / name)
    dev_master.save(
        DEV_ICONS / "icon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )

    # Android mipmap icons (written to src-tauri/icons/android and copied into gen/android when present)
    android_root = ICONS / "android"
    densities = {
        "mipmap-mdpi": (48, 108),
        "mipmap-hdpi": (72, 162),
        "mipmap-xhdpi": (96, 216),
        "mipmap-xxhdpi": (144, 324),
        "mipmap-xxxhdpi": (192, 432),
    }
    for folder, (legacy_sz, fg_sz) in densities.items():
        d = android_root / folder
        d.mkdir(parents=True, exist_ok=True)
        # Legacy launcher icon
        place_centered(mark, legacy_sz, 0.72, BG_CREAM).save(d / "ic_launcher.png")
        # Round launcher icon
        round_icon = place_centered(mark, legacy_sz, 0.66, BG_CREAM)
        mask = Image.new("L", (legacy_sz, legacy_sz), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, legacy_sz - 1, legacy_sz - 1), fill=255)
        round_out = Image.new("RGBA", (legacy_sz, legacy_sz), (0, 0, 0, 0))
        round_out.paste(round_icon, (0, 0), mask)
        round_out.save(d / "ic_launcher_round.png")
        # Adaptive foreground (kept safely inside 66/108 inner zone)
        place_centered(mark, fg_sz, 0.50, None).save(d / "ic_launcher_foreground.png")

    anydpi = android_root / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    values = android_root / "values"
    values.mkdir(parents=True, exist_ok=True)
    (values / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FBFAF7</color>\n</resources>\n',
        encoding="utf-8",
    )
    adaptive_xml = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background"/>\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
        '</adaptive-icon>\n'
    )
    (anydpi / "ic_launcher.xml").write_text(adaptive_xml, encoding="utf-8")
    (anydpi / "ic_launcher_round.xml").write_text(adaptive_xml, encoding="utf-8")

    # If Tauri Android project already exists, sync launcher icons into both main & debug res
    android_res = ROOT / "src-tauri" / "gen" / "android" / "app" / "src"
    if (android_res / "main" / "res").exists():
        for folder, (legacy_sz, fg_sz) in densities.items():
            main_d = android_res / "main" / "res" / folder
            debug_d = android_res / "debug" / "res" / folder
            main_d.mkdir(parents=True, exist_ok=True)
            debug_d.mkdir(parents=True, exist_ok=True)
            for fname in ("ic_launcher.png", "ic_launcher_round.png", "ic_launcher_foreground.png"):
                src_f = android_root / folder / fname
                Image.open(src_f).save(main_d / fname)
            # Debug variant
            place_centered(dev_mark, legacy_sz, 0.68, DEV_BG).save(debug_d / "ic_launcher.png")
            dround = place_centered(dev_mark, legacy_sz, 0.62, DEV_BG)
            dmask = Image.new("L", (legacy_sz, legacy_sz), 0)
            ImageDraw.Draw(dmask).ellipse((0, 0, legacy_sz - 1, legacy_sz - 1), fill=255)
            dround_out = Image.new("RGBA", (legacy_sz, legacy_sz), (0, 0, 0, 0))
            dround_out.paste(dround, (0, 0), dmask)
            dround_out.save(debug_d / "ic_launcher_round.png")
            place_centered(dev_mark, fg_sz, 0.50, None).save(debug_d / "ic_launcher_foreground.png")
        for sub, color in (("main", "#FBFAF7"), ("debug", "#1C1618")):
            val_d = android_res / sub / "res" / "values"
            val_d.mkdir(parents=True, exist_ok=True)
            (val_d / "ic_launcher_background.xml").write_text(
                f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{color}</color>\n</resources>\n',
                encoding="utf-8",
            )
            any_d = android_res / sub / "res" / "mipmap-anydpi-v26"
            any_d.mkdir(parents=True, exist_ok=True)
            (any_d / "ic_launcher.xml").write_text(adaptive_xml, encoding="utf-8")
            (any_d / "ic_launcher_round.xml").write_text(adaptive_xml, encoding="utf-8")

    print(f"Generated icons from {SOURCE}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
MOV -> MP4 (1080p + 720p) converter and GitHub Releases uploader.
Requirements: Python 3.10+, FFmpeg/ffprobe, GitHub CLI (gh), authenticated with `gh auth login`.
Edit REPO and SOURCE_DIR below before running.
"""
from pathlib import Path
import json
import shutil
import subprocess
import sys

REPO = Path(r"C:\PRAVA TEST + MOBILE\mobile\videos")
SOURCE_DIR = Path(r"C:\PRAVA TEST + MOBILE\mobile\videos\videos")
OUTPUT_DIR = Path(r"C:\PRAVA TEST + MOBILE\mobile\videos_ready")
RELEASE_TAG = "videos-v1"
# -------------------------------------

VIDEO_EXTENSIONS = {".mov", ".mp4", ".m4v", ".avi", ".mkv", ".webm"}
MAX_RELEASE_ASSET_BYTES = 2 * 1024**3  # GitHub release asset must be UNDER 2 GiB

def run(args, capture=False):
    return subprocess.run(
        [str(x) for x in args],
        check=True,
        text=True,
        capture_output=capture
    )

def check_tools():
    for tool in ("ffmpeg", "ffprobe", "gh"):
        if shutil.which(tool) is None:
            raise RuntimeError(f"{tool} topilmadi. Uni o'rnating va PATH ga qo'shing.")
    run(["gh", "auth", "status"])

def safe_stem(name):
    # Keep simple, URL-friendly filenames.
    import re
    stem = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(name).stem).strip("._")
    return stem or "video"

def convert_one(source, out_dir):
    stem = safe_stem(source.name)
    outputs = {}
    for label, max_side in (("1080p", 1920), ("720p", 1280)):
        target = out_dir / f"{stem}_{label}.mp4"
        if target.exists() and target.stat().st_size > 0:
            print(f"Bor, o'tkazib yuborildi: {target.name}")
        else:
            # Preserve landscape/portrait orientation; never upscale.
            scale = (
                f"scale='if(gte(iw,ih),min({max_side},iw),-2)':"
                f"'if(gte(iw,ih),-2,min({max_side},ih))'"
            )
            cmd = [
                "ffmpeg", "-hide_banner", "-y", "-i", str(source),
                "-map", "0:v:0", "-map", "0:a:0?",
                "-vf", scale,
                "-c:v", "libx264", "-preset", "medium", "-crf", "23",
                "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "128k",
                "-movflags", "+faststart",
                "-metadata", "title=" + source.stem,
                str(target)
            ]
            print(f"\nKonvertatsiya: {source.name} -> {target.name}")
            run(cmd)
        size = target.stat().st_size
        if size >= MAX_RELEASE_ASSET_BYTES:
            raise RuntimeError(
                f"{target.name} 2 GiB dan kichik emas. Uni alohida kichik qismlarga "
                "bo'lish yoki boshqa hosting ishlatish kerak."
            )
        outputs[label] = target
    return stem, outputs

def main():
    check_tools()
    if REPO.startswith("YOUR_"):
        raise RuntimeError("Script ichidagi REPO qiymatini GitHub username/repository bilan almashtiring.")
    if not SOURCE_DIR.is_dir():
        raise RuntimeError(f"Video papkasi topilmadi: {SOURCE_DIR}")

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    sources = sorted(
        p for p in SOURCE_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in VIDEO_EXTENSIONS
    )
    if not sources:
        raise RuntimeError("Manba papkasida video topilmadi.")

    print(f"{len(sources)} ta video topildi.")
    manifest = {"release_tag": RELEASE_TAG, "videos": []}
    assets = []

    for index, source in enumerate(sources, 1):
        print(f"\n[{index}/{len(sources)}] {source.name}")
        stem, variants = convert_one(source, OUTPUT_DIR)
        entry = {"id": stem, "title": source.stem, "qualities": {}}
        for quality, path in variants.items():
            filename = path.name
            entry["qualities"][quality] = (
                f"https://github.com/{REPO}/releases/download/{RELEASE_TAG}/{filename}"
            )
            assets.append(path)
        manifest["videos"].append(entry)

    manifest_path = OUTPUT_DIR / "videos.json"
    manifest_path.write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )
    assets.append(manifest_path)

    # Create release if it doesn't exist; otherwise update assets.
    existing = subprocess.run(
        ["gh", "release", "view", RELEASE_TAG, "--repo", REPO],
        text=True, capture_output=True
    )
    if existing.returncode != 0:
        run([
            "gh", "release", "create", RELEASE_TAG,
            "--repo", REPO,
            "--title", "YANGIYER AVTO TEST videos",
            "--notes", "Optimized MP4 videos: 1080p and 720p."
        ])

    print("\nGitHub Releases'ga yuklanmoqda...")
    run(["gh", "release", "upload", RELEASE_TAG, *assets, "--repo", REPO, "--clobber"])
    print("\nTAYYOR!")
    print(f"Release: https://github.com/{REPO}/releases/tag/{RELEASE_TAG}")
    print(f"Manifest: {manifest_path}")
    print("Android dasturidagi URL lar OUTPUT_DIR/videos.json faylida.")

if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        print("\nBUYRUQ XATOSI:", exc)
        if exc.stderr:
            print(exc.stderr)
        sys.exit(1)
    except Exception as exc:
        print("\nXATOLIK:", exc)
        sys.exit(1)

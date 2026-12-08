import os
import re
import subprocess
import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("AVTOTEST_DATA_DIR", BACKEND_DIR.parent / "Data"))
VIDEO_DIR = DATA_DIR / "videos"
POLL_SECONDS = float(os.environ.get("QUESTION_HLS_POLL_SECONDS", "5"))
QUESTION_ID = re.compile(r"^1_(?:[1-9]|1\d|20)$")


def signature(path: Path):
    stat = path.stat()
    return stat.st_mtime_ns, stat.st_size


def main():
    if not os.environ.get("QUESTION_HLS_SECRET") and not os.environ.get("MEDIA_SIGNING_SECRET"):
        raise SystemExit("Set QUESTION_HLS_SECRET or MEDIA_SIGNING_SECRET before starting the watcher")
    if not VIDEO_DIR.is_dir():
        raise SystemExit(f"Video directory not found: {VIDEO_DIR}")

    seen = {}
    print(f"Watching {VIDEO_DIR} for question MP4 changes")
    try:
        while True:
            for mp4 in sorted(VIDEO_DIR.glob("*.mp4")):
                clip_id = mp4.stem
                if not QUESTION_ID.fullmatch(clip_id):
                    continue
                current = signature(mp4)
                if seen.get(clip_id) == current:
                    continue
                seen[clip_id] = current
                subprocess.run(
                    [
                        "npm",
                        "run",
                        "media:encrypt-questions",
                        "--",
                        "--force",
                        "--only",
                        clip_id,
                    ],
                    cwd=BACKEND_DIR,
                    env=os.environ.copy(),
                    check=True,
                    shell=os.name == "nt",
                )
            time.sleep(POLL_SECONDS)
    except KeyboardInterrupt:
        print("Stopped question HLS watcher")


if __name__ == "__main__":
    main()

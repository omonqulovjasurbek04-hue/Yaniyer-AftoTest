import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { spawnSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { transcodeToHls } from "../src/lib/media/hls";
import { deriveHlsKey } from "../src/lib/media/signing";

const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
const available =
  spawnSync(ffmpeg, ["-version"], { stdio: "ignore" }).status === 0 &&
  spawnSync(ffprobe, ["-version"], { stdio: "ignore" }).status === 0;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eavto-hls-enc-"));
const input = path.join(dir, "input.mp4");
const out = path.join(dir, "out");

/** Real packaging with the installed ffmpeg; skipped where the binary is missing. */
describe.skipIf(!available)("AES-128 HLS packaging", () => {
  beforeAll(() => {
    fs.mkdirSync(out, { recursive: true });
    const made = spawnSync(
      ffmpeg,
      ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=640x360:rate=25:duration=2", "-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", input],
      { encoding: "utf8" }
    );
    if (made.status !== 0) throw new Error(made.stderr || "ffmpeg could not create the sample video");
  });

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("encrypts every variant with the key the server derives for that folder", async () => {
    const folder = "0b6f6a52-6f4a-4b6c-9a51-0c6a1f6b7f10";
    const key = deriveHlsKey("s".repeat(32), folder);
    const keyFile = path.join(dir, "k.bin");
    const keyInfo = path.join(dir, "k.info");
    fs.writeFileSync(keyFile, key, { mode: 0o600 });
    fs.writeFileSync(keyInfo, `key.bin\n${keyFile}\n`);

    const info = await transcodeToHls(input, out, keyInfo);
    expect(info.renditions.length).toBeGreaterThan(0);

    const variants = fs.readdirSync(out, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect(variants.length).toBeGreaterThan(0);
    for (const variant of variants) {
      const playlist = fs.readFileSync(path.join(out, variant, "index.m3u8"), "utf8");
      expect(playlist).toMatch(/#EXT-X-KEY:METHOD=AES-128,URI="key\.bin"/);
      const segment = fs.readdirSync(path.join(out, variant)).find((f) => f.endsWith(".ts"))!;
      const bytes = fs.readFileSync(path.join(out, variant, segment));
      // A plain MPEG-TS segment repeats the 0x47 sync byte every 188 bytes; encrypted data does not.
      const looksPlain = bytes[0] === 0x47 && bytes[188] === 0x47 && bytes[376] === 0x47;
      expect(looksPlain).toBe(false);
    }
    expect(fs.readFileSync(keyFile).equals(deriveHlsKey("s".repeat(32), folder))).toBe(true);
  }, 120000);
});

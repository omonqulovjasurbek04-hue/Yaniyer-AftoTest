import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { spawnSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import {
  QUESTION_HLS_ID_RE,
  deriveQuestionHlsKey,
  packageQuestionHls,
  questionHlsFolder,
  questionHlsSecret,
} from "../src/lib/media/questionHls";

const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const ffprobe = process.env.FFPROBE_PATH || "ffprobe";
const available =
  spawnSync(ffmpeg, ["-version"], { stdio: "ignore" }).status === 0 &&
  spawnSync(ffprobe, ["-version"], { stdio: "ignore" }).status === 0;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eavto-question-hls-"));
const input = path.join(dir, "1_1.mp4");
const out = path.join(dir, "hls", "1_1");

describe("question HLS guards", () => {
  it("accepts only 1_1 … 1_20", () => {
    for (let i = 1; i <= 20; i++) expect(QUESTION_HLS_ID_RE.test(`1_${i}`)).toBe(true);
    for (const bad of ["1_0", "1_21", "1_01", "2_1", "1_1/../2_1", "1_1 ", ""]) {
      expect(QUESTION_HLS_ID_RE.test(bad)).toBe(false);
    }
    expect(questionHlsFolder("1_1")).toBe("question/1_1");
    expect(() => questionHlsFolder("1_21")).toThrow();
  });

  it("derives a stable 16-byte key scoped to the clip and secret", () => {
    const secret = "s".repeat(32);
    const key = deriveQuestionHlsKey(secret, "1_1");
    expect(key).toHaveLength(16);
    expect(key.equals(deriveQuestionHlsKey(secret, "1_1"))).toBe(true);
    expect(key.equals(deriveQuestionHlsKey(secret, "1_2"))).toBe(false);
    expect(key.equals(deriveQuestionHlsKey("t".repeat(32), "1_1"))).toBe(false);
    expect(questionHlsSecret().length).toBeGreaterThan(0);
  });

  it("provides an automatic Data/videos watcher that never prints the secret", () => {
    const watcher = fs.readFileSync(path.resolve(__dirname, "../scripts/watchQuestionHls.py"), "utf8");
    expect(watcher).toContain("QUESTION_HLS_SECRET");
    expect(watcher).toContain("--only");
    expect(watcher).not.toContain("print(os.environ");
  });
});

/** Real packaging with the installed ffmpeg; skipped where the binary is missing. */
describe.skipIf(!available)("question HLS AES-128 packaging", () => {
  beforeAll(() => {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const made = spawnSync(
      ffmpeg,
      ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=640x360:rate=25:duration=2", "-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", input],
      { encoding: "utf8" }
    );
    if (made.status !== 0) throw new Error(made.stderr || "ffmpeg could not create the sample video");
  }, 120000);

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("encrypts every variant and leaves no key on disk", async () => {
    const secret = "q".repeat(32);
    const info = await packageQuestionHls(input, out, "1_1", secret);
    expect(info.renditions.length).toBeGreaterThan(0);
    expect(info.renditions).toEqual([1080, 720, 480, 360]);

    expect(fs.existsSync(path.join(out, "key.bin"))).toBe(false);
    for (const entry of fs.readdirSync(out, { withFileTypes: true })) {
      expect(entry.name).not.toBe(".hls-key");
      expect(entry.name).not.toBe(".hls-keyinfo");
      if (!entry.isDirectory()) continue;
      const folder = path.join(out, entry.name);
      const playlist = fs.readFileSync(path.join(folder, "index.m3u8"), "utf8");
      expect(playlist).toMatch(/#EXT-X-KEY:METHOD=AES-128,URI="key\.bin"/);
      expect(fs.existsSync(path.join(folder, "key.bin"))).toBe(false);
      const segment = fs.readdirSync(folder).find((file) => file.endsWith(".ts"))!;
      const bytes = fs.readFileSync(path.join(folder, segment));
      // A plain MPEG-TS segment repeats the 0x47 sync byte every 188 bytes; encrypted data does not.
      expect(bytes[0] === 0x47 && bytes[188] === 0x47 && bytes[376] === 0x47).toBe(false);
    }
  }, 120000);
});

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "fs";
import fsp from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { toWebp } from "../src/lib/media/imageConvert";
import { detectType } from "../src/lib/media/sniff";

const head = async (file: string) => (await fsp.readFile(file)).subarray(0, 32);

describe("image conversion to WebP", () => {
  let dir: string;

  beforeAll(() => {
    // Keep libvips from holding temp files open on Windows.
    sharp.cache(false);
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "eavto-webp-"));
  });

  afterAll(() => {
    // libvips may still hold the file briefly on Windows.
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  });

  it("re-encodes PNG (diagrams, formulas) to lossless WebP and removes the original", async () => {
    const file = path.join(dir, "diagram.png");
    await sharp({ create: { width: 9, height: 7, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 1 } } }).png().toFile(file);

    const result = await toWebp(file, detectType(await head(file))!);

    expect(result).toMatchObject({ ext: "webp", mime: "image/webp", converted: true });
    expect(detectType(await head(result.path))?.mime).toBe("image/webp");
    expect(result).toMatchObject({ width: 9, height: 7 });
    expect(await sharp(result.path).metadata()).toMatchObject({ width: 9, height: 7 });
    expect(fs.existsSync(file)).toBe(false);
  });

  it("re-encodes JPEG (photos) to WebP", async () => {
    const file = path.join(dir, "photo.jpg");
    await sharp({ create: { width: 12, height: 10, channels: 3, background: { r: 120, g: 80, b: 40 } } }).jpeg().toFile(file);

    const result = await toWebp(file, detectType(await head(file))!);

    expect(result).toMatchObject({ ext: "webp", mime: "image/webp", converted: true });
    expect(detectType(await head(result.path))?.mime).toBe("image/webp");
  });

  it("keeps an existing WebP untouched", async () => {
    const file = path.join(dir, "already.webp");
    await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).webp().toFile(file);

    const result = await toWebp(file, detectType(await head(file))!);

    expect(result).toMatchObject({ ext: "webp", mime: "image/webp", converted: false });
    expect(result.path).toBe(file);
    expect(fs.existsSync(file)).toBe(true);
  });

  it("falls back to the original when the bytes cannot be decoded", async () => {
    // Enough of a PNG signature to pass sniffing, but not a real picture.
    const file = path.join(dir, "broken.png");
    await fsp.writeFile(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]));

    const result = await toWebp(file, detectType(await head(file))!);

    expect(result).toMatchObject({ ext: "png", mime: "image/png", converted: false });
    expect(fs.existsSync(file)).toBe(true);
  });
});

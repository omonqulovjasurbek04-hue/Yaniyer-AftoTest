import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import { Readable } from "stream";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eavto-media-"));
process.env.MEDIA_DIR = dir;
process.env.STORAGE_DRIVER = "local";

describe("private storage", () => {
  let storage: typeof import("../src/lib/media/storage");
  beforeAll(async () => {
    storage = await import("../src/lib/media/storage");
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  it("stores a file under a random server-chosen key and reads byte ranges", async () => {
    const { tmpPath, size } = await storage.writeTemp(Readable.from([Buffer.from("0123456789")]), 100);
    expect(size).toBe(10);
    const key = await storage.commit(tmpPath, "pdf", "application/pdf");
    expect(fs.existsSync(tmpPath)).toBe(false);
    expect(key).toMatch(/^[a-f0-9-]{36}\.pdf$/);
    const chunks: Buffer[] = [];
    for await (const c of await storage.openRange(key, 2, 4)) chunks.push(c as Buffer);
    expect(Buffer.concat(chunks).toString()).toBe("234");
    await storage.removeObject(key);
    expect(await storage.statObject(key)).toBeNull();
  });

  it("supports organized R2/S3 folders like tests/<topic> and profiles", async () => {
    const { tmpPath } = await storage.writeTemp(Readable.from([Buffer.from("RIFF1234WEBP")]), 100);
    const key = await storage.commit(tmpPath, "webp", "image/webp", "tests/sign");
    expect(key).toMatch(/^tests\/sign\/[a-f0-9-]{36}\.webp$/);
    expect(await storage.statObject(key)).toEqual({ size: 12 });
    await storage.removeObject(key);

    const badTemp = await storage.writeTemp(Readable.from([Buffer.from("x")]), 10);
    await expect(storage.commit(badTemp.tmpPath, "webp", "image/webp", "../escape")).rejects.toThrow("Invalid storage folder");
    expect(fs.existsSync(badTemp.tmpPath)).toBe(false);
  });

  it("aborts an upload that exceeds the limit and leaves no temp file behind", async () => {
    await expect(storage.writeTemp(Readable.from([Buffer.alloc(50), Buffer.alloc(50)]), 60)).rejects.toBeInstanceOf(storage.UploadTooLargeError);
    expect(fs.readdirSync(dir).filter((f) => f.startsWith(".upload-"))).toHaveLength(0);
  });

  it("refuses keys that could escape the storage directory", async () => {
    const BS = String.fromCharCode(92); // a backslash, built this way so tooling cannot mangle the escape
    for (const bad of ["../secret.pdf", `..${BS}secret.pdf`, `..${BS}..${BS}windows${BS}system32.pdf`, "/etc/passwd", "a.pdf", "x/../../y.mp4"]) {
      await expect(storage.statObject(bad)).resolves.toBeNull();
      await expect(storage.openRange(bad, 0, 1)).rejects.toThrow("Invalid storage key");
      await expect(storage.removeObject(bad)).rejects.toThrow("Invalid storage key");
    }
  });
});

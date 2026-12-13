/** Upload encrypted question HLS to the private S3 bucket. No AES key is uploaded. */
import "dotenv/config";
import crypto from "crypto";
import fsp from "fs/promises";
import path from "path";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const root = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"), "hls");
const dryRun = process.argv.includes("--dry-run");
const idPattern = /^1_(?:[1-9]|1\d|20)$/;
const filePattern = /^(?:master\.m3u8|poster\.jpg|(?:360|480|720|1080)p\/(?:index\.m3u8|seg_\d{1,5}\.ts))$/;
const type = (name: string) => name.endsWith(".m3u8") ? "application/vnd.apple.mpegurl" : name.endsWith(".ts") ? "video/mp2t" : "image/jpeg";

async function files(dir: string): Promise<string[]> {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const result = await Promise.all(entries.map(async entry => {
    const name = path.join(dir, entry.name);
    return entry.isDirectory() ? files(name) : entry.isFile() ? [name] : [];
  }));
  return result.flat();
}

async function main() {
  const paths = await files(root);
  const items = await Promise.all(paths.map(async filePath => {
    const relative = path.relative(root, filePath).replace(/\\/g, "/");
    const [id, ...parts] = relative.split("/");
    const file = parts.join("/");
    if (!idPattern.test(id) || !filePattern.test(file)) throw new Error(`Unexpected HLS file: ${relative}`);
    const size = (await fsp.stat(filePath)).size;
    return { filePath, id, file, size, key: `question/${id}/${file}` };
  }));
  const ids = new Set(items.map(item => item.id));
  if (ids.size !== 20 || !items.every(item => items.some(other => other.id === item.id && other.file === "master.m3u8"))) {
    throw new Error("Expected all 20 encrypted question HLS packages");
  }
  const secret = process.env.QUESTION_HLS_SECRET || process.env.MEDIA_SIGNING_SECRET;
  if (!secret) throw new Error("Set QUESTION_HLS_SECRET or MEDIA_SIGNING_SECRET to the same value used by Render");
  for (const id of ids) {
    const segment = items.find(item => item.id === id && item.file.endsWith("/seg_0.ts"));
    if (!segment) throw new Error(`Missing first segment for ${id}`);
    const key = crypto.createHmac("sha256", secret).update(`hls-aes-128:question/${id}`).digest().subarray(0, 16);
    const handle = await fsp.open(segment.filePath, "r");
    const first = Buffer.alloc(16);
    try { await handle.read(first, 0, 16, 0); } finally { await handle.close(); }
    const decipher = crypto.createDecipheriv("aes-128-cbc", key, Buffer.alloc(16));
    decipher.setAutoPadding(false);
    if (decipher.update(first)[0] !== 0x47) throw new Error(`HLS encryption secret does not match ${id}`);
  }
  const bytes = items.reduce((sum, item) => sum + item.size, 0);
  console.log(`Validated ${ids.size} packages, ${items.length} files, ${(bytes / 1024 ** 3).toFixed(2)} GiB; AES secret matches.`);
  if (dryRun) return;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) throw new Error("S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are required");
  const client = new S3Client({
    maxAttempts: 5,
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: { accessKeyId, secretAccessKey },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  let done = 0;
  let skipped = 0;
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      let head;
      try { head = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: item.key })); }
      catch (error) {
        const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
        if (e.name !== "NotFound" && e.name !== "NoSuchKey" && e.$metadata?.httpStatusCode !== 404) throw error;
      }
      if (Number(head?.ContentLength) === item.size) { skipped++; continue; }
      // Segments are at most a few MiB. A Buffer lets the S3 client replay a
      // request after a transient Neon/network error; a file stream cannot.
      await client.send(new PutObjectCommand({
        Bucket: bucket, Key: item.key, Body: await fsp.readFile(item.filePath),
        ContentLength: item.size, ContentType: type(item.file), CacheControl: "private, no-store",
      }));
      done++;
      if ((done + skipped) % 100 === 0) console.log(`${done + skipped}/${items.length} checked`);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log(`Uploaded ${done}; already present ${skipped}.`);
}

main().catch(error => { console.error(error instanceof Error ? error.message : "HLS sync failed"); process.exitCode = 1; });

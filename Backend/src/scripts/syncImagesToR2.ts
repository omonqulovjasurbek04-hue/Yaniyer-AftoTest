/**
 * Uploads Data/images/* to an S3-compatible bucket (Cloudflare R2 / S3 / MinIO) under organized
 * folders (`tests/` or `tests/<topic>/` and `banners/` for brand assets).
 *
 *   npm run media:sync-r2 -- [--dry-run] [--by-topic] [--force]
 *
 * Requires S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY (and S3_ENDPOINT for Cloudflare R2)
 * unless --dry-run is passed.
 */
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { S3Client, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env";

interface QuestionBankJson {
  q: [string, number, number, string, string[], number, string | 0, string, string | 0, string | 0][];
}

const hasFlag = (name: string) => process.argv.includes(`--${name}`);

const contentTypeFor = (filename: string) => {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".webp") return "image/webp";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  return "application/octet-stream";
};

const isNotFound = (err: unknown) => {
  const e = err as { name?: string; $metadata?: { httpStatusCode?: number } };
  return e?.name === "NotFound" || e?.name === "NoSuchKey" || e?.$metadata?.httpStatusCode === 404;
};

async function main() {
  const dryRun = hasFlag("dry-run");
  const byTopic = hasFlag("by-topic");
  const force = hasFlag("force");

  const dataRoot = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../Data"));
  const imgDir = path.join(dataRoot, "images");
  const bankPath = path.join(dataRoot, "web", "questions.json");
  if (!fs.existsSync(imgDir)) throw new Error(`Images directory not found: ${imgDir}`);

  const topicByImage = new Map<string, string>();
  if (byTopic && fs.existsSync(bankPath)) {
    const bank = JSON.parse(fs.readFileSync(bankPath, "utf8")) as QuestionBankJson;
    for (const row of bank.q) {
      if (typeof row[6] === "string" && row[6] && !topicByImage.has(row[6])) {
        topicByImage.set(row[6], row[7]);
      }
    }
  }

  const extensions = hasFlag("webp-only") ? /\.webp$/i : /\.(webp|png|jpe?g)$/i;
  const files = (await fsp.readdir(imgDir)).filter((name) => extensions.test(name)).sort();
  const plan = files.map((name) => {
    const isBrand = /^(logo|logo2|brand)\.(webp|png|jpe?g)$/i.test(name);
    const topic = topicByImage.get(name);
    const key = isBrand ? `banners/${name}` : byTopic && topic ? `tests/${topic}/${name}` : `tests/${name}`;
    return { name, filePath: path.join(imgDir, name), key, contentType: contentTypeFor(name) };
  });

  if (dryRun) {
    console.log(`Dry run: ${plan.length} image(s) planned (sample: ${plan.slice(0, 5).map((p) => p.key).join(", ")})`);
    return;
  }

  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    throw new Error("S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are required (or pass --dry-run)");
  }

  const client = new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });

  let uploaded = 0;
  let skipped = 0;
  const CONCURRENCY = 8;

  for (let i = 0; i < plan.length; i += CONCURRENCY) {
    const batch = plan.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (item) => {
        const { size } = await fsp.stat(item.filePath);
        if (!force) {
          try {
            const head = await client.send(new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: item.key }));
            if (Number(head.ContentLength ?? -1) === size) {
              skipped += 1;
              return;
            }
          } catch (err) {
            if (!isNotFound(err)) throw err;
          }
        }
        await client.send(
          new PutObjectCommand({
            Bucket: env.S3_BUCKET,
            Key: item.key,
            Body: fs.createReadStream(item.filePath),
            ContentLength: size,
            ContentType: item.contentType,
            CacheControl: "public, max-age=31536000, immutable",
          })
        );
        uploaded += 1;
      })
    );
  }

  console.log(`Done: uploaded ${uploaded}, skipped ${skipped}, total ${plan.length}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});

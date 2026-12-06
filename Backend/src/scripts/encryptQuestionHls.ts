/**
 * Re-packages Data/videos/1_*.mp4 into AES-128 HLS under Data/hls/<id>.
 * The key is derived from the same secret the API uses (`questionHlsSecret`), so run this with the
 * deployment's MEDIA_SIGNING_SECRET (or QUESTION_HLS_SECRET) to make production playback work.
 *
 *   MEDIA_SIGNING_SECRET=<value> npm run media:encrypt-questions -- [--force] [--only 1_1]
 */
import fs from "fs/promises";
import path from "path";
import { env } from "../config/env";
import { QUESTION_HLS_ID_RE, packageQuestionHls, questionHlsSecret } from "../lib/media/questionHls";

const dataDir = process.env.AVTOTEST_DATA_DIR || path.resolve(__dirname, "../../../Data");
const inputDir = path.join(dataDir, "videos");
const outputDir = path.join(dataDir, "hls");
const force = process.argv.includes("--force");
const onlyIndex = process.argv.indexOf("--only");
const only = onlyIndex > 0 ? process.argv[onlyIndex + 1] : undefined;

async function main() {
  const secret = questionHlsSecret();
  if (!env.QUESTION_HLS_SECRET && !env.MEDIA_SIGNING_SECRET) {
    throw new Error("Set QUESTION_HLS_SECRET or MEDIA_SIGNING_SECRET to the same value used by the playback server");
  }

  const files = (await fs.readdir(inputDir))
    .filter((f) => f.endsWith(".mp4") && QUESTION_HLS_ID_RE.test(path.basename(f, ".mp4")))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const selected = only ? files.filter((f) => path.basename(f, ".mp4") === only) : files;
  if (!selected.length) throw new Error(`No matching 1_*.mp4 files in ${inputDir}`);

  await fs.mkdir(outputDir, { recursive: true });
  console.log(`AES-128 HLS: ${selected.length} clip(s) -> ${outputDir}`);
  for (const file of selected) {
    const id = path.basename(file, ".mp4");
    const out = path.join(outputDir, id);
    if (!force && (await fs.stat(path.join(out, "master.m3u8")).catch(() => null))) {
      console.log(`skip ${id} (exists; pass --force to re-encrypt)`);
      continue;
    }
    const temp = path.join(outputDir, `${id}.encrypting-${process.pid}`);
    const backup = path.join(outputDir, `${id}.previous-${process.pid}`);
    await fs.mkdir(temp);
    try {
      const info = await packageQuestionHls(path.join(inputDir, file), temp, id, secret);
      if (force && (await fs.stat(out).catch(() => null))) await fs.rename(out, backup);
      try {
        await fs.rename(temp, out);
      } catch (error) {
        if (await fs.stat(backup).catch(() => null)) await fs.rename(backup, out);
        throw error;
      }
      await fs.rm(backup, { recursive: true, force: true });
      console.log(`done ${id}: ${info.renditions.join("/")}p, ${info.durationSec}s`);
    } finally {
      await fs.rm(temp, { recursive: true, force: true });
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

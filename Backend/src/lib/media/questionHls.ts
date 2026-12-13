import crypto from "crypto";
import fsp from "fs/promises";
import os from "os";
import path from "path";
import { env } from "../../config/env";
import { deriveHlsKey } from "./signing";
import { LADDER, transcodeToHls } from "./hls";

/** Question clips are named 1_1 … 1_20 by the client; anything else is rejected before touching disk. */
export const QUESTION_HLS_ID_RE = /^1_(?:[1-9]|1\d|20)$/;

export const questionHlsFolder = (id: string): string => {
  if (!QUESTION_HLS_ID_RE.test(id)) throw new Error("Invalid question video id");
  return `question/${id}`;
};

/**
 * Same precedence as private lesson media, so one deployment secret protects both: an explicit
 * QUESTION_HLS_SECRET, then MEDIA_SIGNING_SECRET, then a value derived from JWT_SECRET.
 */
export const questionHlsSecret = (): string =>
  env.QUESTION_HLS_SECRET ||
  env.MEDIA_SIGNING_SECRET ||
  crypto.createHmac("sha256", env.JWT_SECRET).update("media-signing-v1").digest("hex");

/** The 16-byte AES-128 key is derived, never stored next to the segments. */
export const deriveQuestionHlsKey = (secret: string, id: string): Buffer => deriveHlsKey(secret, questionHlsFolder(id));

/**
 * Packages one question clip as AES-128 HLS. The temporary key/key-info files live in the OS temp
 * directory and are removed afterwards, so the encrypted output alone cannot be decrypted.
 */
export const packageQuestionHls = async (
  input: string,
  outDir: string,
  id: string,
  secret: string = questionHlsSecret()
) => {
  questionHlsFolder(id);
  const work = await fsp.mkdtemp(path.join(os.tmpdir(), "eavto-question-hls-"));
  const keyFile = path.join(work, ".hls-key");
  const keyInfo = path.join(work, ".hls-keyinfo");
  await fsp.writeFile(keyFile, deriveQuestionHlsKey(secret, id), { mode: 0o600 });
  await fsp.writeFile(keyInfo, `key.bin\n${keyFile}\n`, { mode: 0o600 });
  try {
    return await transcodeToHls(input, outDir, keyInfo, LADDER);
  } finally {
    await fsp.rm(work, { recursive: true, force: true });
  }
};

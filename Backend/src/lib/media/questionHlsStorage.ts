import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { Readable } from "stream";
import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../../config/env";
import { hlsFile } from "./keys";
import { QUESTION_HLS_ID_RE } from "./questionHls";

const root = path.resolve(process.env.AVTOTEST_DATA_DIR || path.join(__dirname, "../../../../Data"), "hls");
let client: S3Client | undefined;
const s3 = () => client ??= new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT || undefined,
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

const location = (id: string, file: string) => {
  if (!QUESTION_HLS_ID_RE.test(id) || !hlsFile(file) || file.endsWith("key.bin")) throw new Error("Invalid question HLS path");
  return { key: `question/${id}/${file}`, local: path.join(root, id, file) };
};

const missing = (error: unknown) => {
  const e = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return e.name === "NotFound" || e.name === "NoSuchKey" || e.$metadata?.httpStatusCode === 404;
};

export const questionHlsStorage = {
  async size(id: string, file: string): Promise<number | null> {
    const { key, local } = location(id, file);
    if (env.STORAGE_DRIVER === "local") {
      try { return (await fsp.stat(local)).size; }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    }
    try {
      const head = await s3().send(new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return Number(head.ContentLength ?? 0);
    } catch (error) {
      if (missing(error)) return null;
      throw error;
    }
  },
  async text(id: string, file: string): Promise<string | null> {
    const { key, local } = location(id, file);
    if (env.STORAGE_DRIVER === "local") return fsp.readFile(local, "utf8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    try {
      const result = await s3().send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return result.Body ? result.Body.transformToString() : null;
    } catch (error) {
      if (missing(error)) return null;
      throw error;
    }
  },
  async stream(id: string, file: string): Promise<Readable | null> {
    const { key, local } = location(id, file);
    if (env.STORAGE_DRIVER === "local") {
      if (await this.size(id, file) === null) return null;
      return fs.createReadStream(local);
    }
    try {
      const result = await s3().send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      return result.Body as Readable || null;
    } catch (error) {
      if (missing(error)) return null;
      throw error;
    }
  },
};

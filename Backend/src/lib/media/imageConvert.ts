import fsp from "fs/promises";
import sharp from "sharp";
import type { DetectedType } from "./sniff";

export interface ConvertedImage {
  path: string;
  size: number;
  ext: string;
  mime: string;
  converted: boolean;
  width: number;
  height: number;
}

/**
 * Re-encodes a verified PNG/JPEG upload as WebP (smaller files, same quality) before it is stored.
 * WebP input is kept unchanged. PNG (screenshots, diagrams, formulas) is encoded lossless so thin
 * lines and text stay crisp; JPEG (photos) uses quality 82. If the bytes cannot be decoded, the
 * original file is kept so an unusual but valid picture is never lost.
 */
export const toWebp = async (tmpPath: string, detected: DetectedType): Promise<ConvertedImage> => {
  const original = {
    path: tmpPath,
    size: (await fsp.stat(tmpPath)).size,
    ext: detected.ext,
    mime: detected.mime,
    converted: false,
    width: 0,
    height: 0,
  };
  if (detected.ext === "webp") {
    try {
      const metadata = await sharp(tmpPath).metadata();
      return { ...original, width: metadata.width ?? 0, height: metadata.height ?? 0 };
    } catch {
      return original;
    }
  }

  const outPath = `${tmpPath}.webp`;
  try {
    const image = sharp(tmpPath, { failOn: "error" }).rotate().resize({
      width: 1200,
      withoutEnlargement: true,
    });
    const result =
      detected.ext === "png"
        ? image.webp({ lossless: true, effort: 4 })
        : image.webp({ quality: 82, effort: 4 });
    await result.toFile(outPath);
    const [stat, metadata] = await Promise.all([
      fsp.stat(outPath),
      sharp(outPath).metadata(),
    ]);
    await fsp.rm(tmpPath, { force: true });
    return {
      path: outPath,
      size: stat.size,
      ext: "webp",
      mime: "image/webp",
      converted: true,
      width: metadata.width ?? 0,
      height: metadata.height ?? 0,
    };
  } catch {
    await fsp.rm(outPath, { force: true });
    return original;
  }
};

import { readFile } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { prisma } from "../config/database";
import { conflict } from "../utils/errors";
import { writeAudit } from "./audit.service";
import { questionBankDocumentSchema, questionBankUpdateSchema, type QuestionBankDocument } from "../validators/avtotestQuestionBank";

const SETTING_KEY = "avtotest.question-bank";

const summarize = (bank: QuestionBankDocument | null) =>
  bank ? { version: bank.ver, topicCount: bank.topics.length, questionCount: bank.q.length } : null;

const parseStoredBank = (value: Prisma.JsonValue): QuestionBankDocument => {
  try {
    return questionBankDocumentSchema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) throw new Error("Stored Avtotest question bank is invalid");
    throw error;
  }
};

export const getStoredQuestionBank = async (): Promise<QuestionBankDocument | null> => {
  const stored = await prisma.siteSetting.findUnique({ where: { key: SETTING_KEY }, select: { value: true } });
  return stored ? parseStoredBank(stored.value) : null;
};

export async function readQuestionBank(): Promise<QuestionBankDocument> {
  const stored = await getStoredQuestionBank();
  if (stored) return stored;
  const root = process.env.AVTOTEST_DATA_DIR || path.resolve(__dirname, "../../../Data");
  return questionBankDocumentSchema.parse(JSON.parse(await readFile(path.join(root, "web/questions.json"), "utf8")));
}

export const updateQuestionBank = async (actorId: string, input: unknown): Promise<QuestionBankDocument> => {
  const update = questionBankUpdateSchema.parse(input);

  return prisma.$transaction(async (tx) => {
    const stored = await tx.siteSetting.findUnique({ where: { key: SETTING_KEY }, select: { value: true } });
    const previous = stored ? parseStoredBank(stored.value) : null;
    if (previous && previous.ver !== update.expectedVersion) {
      throw conflict("Question bank changed since it was opened. Reload it before saving.");
    }

    const bank: QuestionBankDocument = {
      ver: Math.max(Date.now(), update.expectedVersion + 1),
      built: new Date().toISOString().slice(0, 10),
      topics: update.topics,
      q: update.q,
    };
    const value: Prisma.InputJsonValue = JSON.parse(JSON.stringify(bank));

    try {
      await tx.siteSetting.upsert({
        where: { key: SETTING_KEY },
        create: { key: SETTING_KEY, value },
        update: { value },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw conflict("Question bank was saved by another admin. Reload it before saving.");
      }
      throw error;
    }

    await writeAudit(
      {
        actorId,
        action: "avtotest.question_bank.update",
        entity: "SiteSetting",
        entityId: SETTING_KEY,
        before: summarize(previous),
        after: summarize(bank),
      },
      tx
    );
    return bank;
  });
};

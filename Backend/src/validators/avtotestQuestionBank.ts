import { z } from "zod";

const topicSchema = z.tuple([
  z.string().trim().regex(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/).max(80),
  z.string().trim().min(1).max(200),
  z.string().trim().min(1).max(200),
]);

const scalarSchema = z.union([z.number().int().nonnegative(), z.string().max(2000)]);

const questionSchema = z
  .tuple([
    z.string().trim().min(1).max(100),
    z.number().int().min(1).max(999),
    z.number().int().min(1).max(10000),
    z.string().trim().min(1).max(1000),
    z.array(z.string().trim().min(1).max(500)).min(2).max(8),
    z.number().int().min(0).max(7),
    scalarSchema,
    z.string().trim().min(1).max(80),
    scalarSchema,
    scalarSchema,
  ])
  .superRefine((row, ctx) => {
    if (row[5] >= row[4].length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [5], message: "Correct answer must match an existing option" });
    }
  });

const contentShape = {
  topics: z.array(topicSchema).min(1).max(100),
  q: z.array(questionSchema).min(1).max(10000),
};

const validateReferences = ({ topics, q }: { topics: [string, string, string][]; q: z.infer<typeof questionSchema>[] }, ctx: z.RefinementCtx) => {
  const topicKeys = new Set<string>();
  topics.forEach(([key], index) => {
    if (topicKeys.has(key)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["topics", index, 0], message: "Topic keys must be unique" });
    topicKeys.add(key);
  });

  const questionIds = new Set<string>();
  q.forEach((question, index) => {
    if (questionIds.has(question[0])) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["q", index, 0], message: "Question IDs must be unique" });
    questionIds.add(question[0]);
    if (!topicKeys.has(question[7])) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["q", index, 7], message: "Question references an unknown topic" });
  });
};

export const questionBankUpdateSchema = z
  .object({ ...contentShape, expectedVersion: z.number().int().positive() })
  .superRefine(validateReferences);

export const questionBankDocumentSchema = z
  .object({ ...contentShape, ver: z.number().int().positive(), built: z.string().min(1).max(40) })
  .superRefine(validateReferences);

export type QuestionBankUpdate = z.infer<typeof questionBankUpdateSchema>;
export type QuestionBankDocument = z.infer<typeof questionBankDocumentSchema>;

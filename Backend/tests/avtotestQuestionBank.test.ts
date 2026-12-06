import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { questionBankUpdateSchema } from "../src/validators/avtotestQuestionBank";

const bundledBank = JSON.parse(readFileSync(resolve(process.cwd(), "../Data/web/questions.json"), "utf8")) as {
  ver: number;
  topics: [string, string, string][];
  q: unknown[][];
};

describe("Avtotest question-bank validation", () => {
  it("accepts the bundled topics and test questions", () => {
    const parsed = questionBankUpdateSchema.safeParse({
      expectedVersion: bundledBank.ver,
      topics: bundledBank.topics,
      q: bundledBank.q,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects a question whose correct answer has no option", () => {
    const first = bundledBank.q[0];
    const invalid = [...first.slice(0, 5), (first[4] as unknown[]).length, ...first.slice(6)];
    const parsed = questionBankUpdateSchema.safeParse({
      expectedVersion: bundledBank.ver,
      topics: bundledBank.topics,
      q: [invalid, ...bundledBank.q.slice(1)],
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects questions assigned to a missing topic", () => {
    const first = bundledBank.q[0];
    const invalid = [...first.slice(0, 7), "missing-topic", ...first.slice(8)];
    const parsed = questionBankUpdateSchema.safeParse({
      expectedVersion: bundledBank.ver,
      topics: bundledBank.topics,
      q: [invalid, ...bundledBank.q.slice(1)],
    });
    expect(parsed.success).toBe(false);
  });
});

import { afterAll, beforeAll, expect, it, vi } from "vitest";
import request from "supertest";
import { prisma } from "../src/config/database";
import app from "../src/app";
import { generateToken } from "../src/utils/jwt";

const bank = { ver: 12, built: "2026-01-01", topics: [["road", "Yo‘l", "Дорога"]],
  q: [1, 99].map(ticket => [String(ticket), ticket, 1, "Savol?", ["A", "B"], 1, 0, "road", "Private explanation", 0]) };
const bearer = (role: "USER" | "ADMIN") => ({
  Authorization: "Bearer " + generateToken({ userId: role === "ADMIN" ? "editor" : "student", role, tv: 0, sid: "session" }),
});
beforeAll(() => {
  vi.spyOn(prisma.siteSetting, "findUnique").mockResolvedValue({ value: bank } as never);
  vi.spyOn(prisma.user, "findUnique").mockImplementation((async ({ where }: { where: { id: string } }) =>
    ({ role: where.id === "editor" ? "ADMIN" : "USER", isActive: true, tokenVersion: 0, totpEnabledAt: new Date() })) as never);
  vi.spyOn(prisma.refreshToken, "findFirst").mockResolvedValue({ id: "session" } as never);
  vi.spyOn(prisma.enrollment, "findMany").mockResolvedValue([]);
});
afterAll(() => { vi.restoreAllMocks(); });

it("publishes navigation metadata without question text, options or solutions", async () => {
  const res = await request(app).get("/api/content/questions.json").expect(200);
  expect(res.body.q[0]).toEqual({ id: "1", ticket: 1, n: 1, optionCount: 2, image: 0, topic: "road", video: 0 });
});
it("restricts full bank to an authenticated editor", async () => {
  const path = "/api/admin/avtotest/question-bank";
  await request(app).get(path).expect(401);
  await request(app).get(path).set(bearer("USER")).expect(403);
  expect((await request(app).get(path).set(bearer("ADMIN")).expect(200)).body.data).toEqual(bank);
});
it("serves one question and grades a selection without returning the solution", async () => {
  const path = "/api/content/quiz/1";
  await request(app).get(path).expect(401);
  const auth = bearer("USER");
  expect((await request(app).get(path).set(auth).expect(200)).body.data).toEqual({ text: "Savol?", options: ["A", "B"], ver: 12 });
  for (const selected of [0, 1]) {
    const res = await request(app).post(path + "/answer").set(auth).send({ selected, version: 12 }).expect(200);
    expect(res.body.data).toEqual({ correct: selected === 1 });
  }
  await request(app).post(path + "/answer").set(auth).send({ selected: 0, version: 11 }).expect(409);
  await request(app).post(path + "/answer").set(auth).send({ selected: 2, version: 12 }).expect(400);
});
it("checks premium access on both reads and grading", async () => {
  const path = "/api/content/quiz/99";
  await request(app).get(path).set(bearer("USER")).expect(403);
  await request(app).post(path + "/answer").set(bearer("USER")).send({ selected: 1, version: 12 }).expect(403);
});

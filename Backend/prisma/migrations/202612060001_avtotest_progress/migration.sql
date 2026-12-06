CREATE TABLE "avtotest_progress" (
  "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  PRIMARY KEY ("userId", "key")
);

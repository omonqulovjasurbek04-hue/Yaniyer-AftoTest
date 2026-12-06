ALTER TABLE "users" ADD COLUMN "nickname" TEXT;
CREATE UNIQUE INDEX "users_nickname_key" ON "users" ("nickname");

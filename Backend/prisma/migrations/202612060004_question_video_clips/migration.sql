CREATE TABLE "question_video_clips" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL DEFAULT 'video/mp4',
  "sizeBytes" INTEGER NOT NULL,
  "durationSec" INTEGER NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "question_video_clips_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "question_video_clips_filename_key" ON "question_video_clips"("filename");
CREATE INDEX "question_video_clips_isPublished_idx" ON "question_video_clips"("isPublished");

INSERT INTO "question_video_clips" ("id", "filename", "sizeBytes", "durationSec", "updatedAt") VALUES
  ('1_1', '1_1.mp4', 3558350, 115, CURRENT_TIMESTAMP),
  ('1_2', '1_2.mp4', 6854174, 214, CURRENT_TIMESTAMP),
  ('1_3', '1_3.mp4', 5541865, 201, CURRENT_TIMESTAMP),
  ('1_4', '1_4.mp4', 2369114, 76, CURRENT_TIMESTAMP),
  ('1_5', '1_5.mp4', 11703099, 190, CURRENT_TIMESTAMP),
  ('1_6', '1_6.mp4', 7197207, 118, CURRENT_TIMESTAMP),
  ('1_7', '1_7.mp4', 2322628, 79, CURRENT_TIMESTAMP),
  ('1_8', '1_8.mp4', 1393804, 51, CURRENT_TIMESTAMP),
  ('1_9', '1_9.mp4', 795554, 27, CURRENT_TIMESTAMP),
  ('1_10', '1_10.mp4', 4772410, 82, CURRENT_TIMESTAMP),
  ('1_11', '1_11.mp4', 5016164, 77, CURRENT_TIMESTAMP),
  ('1_12', '1_12.mp4', 7119482, 133, CURRENT_TIMESTAMP),
  ('1_13', '1_13.mp4', 4066532, 84, CURRENT_TIMESTAMP),
  ('1_14', '1_14.mp4', 13499868, 262, CURRENT_TIMESTAMP),
  ('1_15', '1_15.mp4', 11828309, 235, CURRENT_TIMESTAMP),
  ('1_16', '1_16.mp4', 3038495, 60, CURRENT_TIMESTAMP),
  ('1_17', '1_17.mp4', 3789215, 78, CURRENT_TIMESTAMP),
  ('1_18', '1_18.mp4', 6436695, 135, CURRENT_TIMESTAMP),
  ('1_19', '1_19.mp4', 5560684, 104, CURRENT_TIMESTAMP),
  ('1_20', '1_20.mp4', 6605664, 109, CURRENT_TIMESTAMP);

CREATE TYPE "SquarePostKind" AS ENUM ('TEXT', 'IMAGE', 'POLL');
CREATE TABLE "square_posts" (
  "id" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "sectionId" TEXT NOT NULL,
  "kind" "SquarePostKind" NOT NULL,
  "body" TEXT NOT NULL,
  "imageBytes" BYTEA,
  "imageMime" TEXT,
  "closedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "square_posts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "square_posts_image_check" CHECK (("kind" = 'IMAGE' AND "imageBytes" IS NOT NULL AND "imageMime" IN ('image/jpeg','image/png','image/webp') AND octet_length("imageBytes") BETWEEN 1 AND 1048576) OR ("kind" <> 'IMAGE' AND "imageBytes" IS NULL AND "imageMime" IS NULL)),
  CONSTRAINT "square_posts_closed_check" CHECK ("kind" = 'POLL' OR "closedAt" IS NULL),
  CONSTRAINT "square_posts_body_check" CHECK (char_length("body") <= 2000 AND ("kind" = 'IMAGE' OR char_length(btrim("body")) > 0)),
  FOREIGN KEY ("teacherId") REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("sectionId") REFERENCES "sections"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "square_posts_sectionId_createdAt_id_idx" ON "square_posts"("sectionId","createdAt","id");
CREATE INDEX "square_posts_teacherId_createdAt_idx" ON "square_posts"("teacherId","createdAt");
CREATE TABLE "square_options" (
  "postId" TEXT NOT NULL,
  "position" INTEGER NOT NULL CHECK ("position" BETWEEN 0 AND 3),
  "text" TEXT NOT NULL CHECK (char_length(btrim("text")) BETWEEN 1 AND 160),
  PRIMARY KEY ("postId","position"),
  FOREIGN KEY ("postId") REFERENCES "square_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "square_likes" (
  "postId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  PRIMARY KEY ("postId","studentId"),
  FOREIGN KEY ("postId") REFERENCES "square_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "square_likes_studentId_idx" ON "square_likes"("studentId");
CREATE TABLE "square_votes" (
  "postId" TEXT NOT NULL,
  "studentId" TEXT NOT NULL,
  "position" INTEGER NOT NULL,
  PRIMARY KEY ("postId","studentId"),
  FOREIGN KEY ("postId") REFERENCES "square_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("postId","position") REFERENCES "square_options"("postId","position") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "square_votes_postId_position_idx" ON "square_votes"("postId","position");
CREATE INDEX "square_votes_studentId_idx" ON "square_votes"("studentId");

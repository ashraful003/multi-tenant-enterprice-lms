-- The website's catalogue is copied into these tables, so that the phone app lists the same courses.
ALTER TABLE "courses" ADD COLUMN "web_listed" BOOLEAN NOT NULL DEFAULT false;
-- A lesson keeps its row (and the progress recorded against it) when the website edits its course.
ALTER TABLE "lessons" ADD COLUMN "external_ref" VARCHAR(160);

-- A course on the website names its instructor even when that person has no account.
ALTER TABLE "courses" ADD COLUMN "instructor_name" VARCHAR(191);

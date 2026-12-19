-- Phone app data lives in PostgreSQL: a per-person record store, the organization community, and the code a
-- learner types to join an organization.

-- A join code for every organization (an administrator can read it; the public directory never shows it).
ALTER TABLE "tenants" ADD COLUMN "join_code" TEXT;
UPDATE "tenants" SET "join_code" = upper(substr(md5(random()::text || id::text), 1, 8)) WHERE "join_code" IS NULL;
CREATE UNIQUE INDEX "tenants_join_code_key" ON "tenants"("join_code");

-- CreateTable
CREATE TABLE "user_records" (
    "user_id" UUID NOT NULL,
    "collection" VARCHAR(40) NOT NULL,
    "record_id" VARCHAR(120) NOT NULL,
    "data" JSONB NOT NULL,
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "client_at" TIMESTAMPTZ(6) NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_records_pkey" PRIMARY KEY ("user_id","collection","record_id")
);

CREATE INDEX "user_records_user_id_updated_at_idx" ON "user_records"("user_id", "updated_at");

ALTER TABLE "user_records" ADD CONSTRAINT "user_records_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A person reads and writes only their own records, even if the code asks for more.
ALTER TABLE "user_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_records" FORCE ROW LEVEL SECURITY;
CREATE POLICY user_isolation_user_records ON "user_records"
  FOR ALL
  USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid)
  WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::uuid);

-- CreateTable
CREATE TABLE "community_posts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "author_name" VARCHAR(150) NOT NULL,
    "type" VARCHAR(20) NOT NULL DEFAULT 'question',
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "course_id" VARCHAR(120),
    "is_answered" BOOLEAN NOT NULL DEFAULT false,
    "liked_by" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "reply_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "community_posts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "community_posts_tenant_id_created_at_idx" ON "community_posts"("tenant_id", "created_at");

ALTER TABLE "community_posts" ADD CONSTRAINT "community_posts_tenant_id_fkey"
  FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "community_posts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "community_posts" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_community_posts ON "community_posts"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

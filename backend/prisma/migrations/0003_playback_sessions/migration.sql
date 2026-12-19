CREATE TABLE "playback_sessions" (
    "tenant_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "segment_id" UUID NOT NULL,
    "allowance_sec" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "playback_sessions_pkey" PRIMARY KEY ("tenant_id","user_id")
);

ALTER TABLE "playback_sessions" ADD CONSTRAINT "playback_sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "playback_sessions" ADD CONSTRAINT "playback_sessions_segment_id_fkey"
    FOREIGN KEY ("segment_id") REFERENCES "module_segments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "playback_sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "playback_sessions" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_playback_sessions ON "playback_sessions"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

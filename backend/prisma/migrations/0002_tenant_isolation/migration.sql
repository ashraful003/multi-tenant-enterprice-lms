-- Row-Level Security: every tenant-scoped table is readable and writable only inside its own
-- tenant (SET LOCAL app.current_tenant_id). FORCE applies the policy to the table owner too.

ALTER TABLE "job_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "job_roles" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_job_roles ON "job_roles"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "user_job_roles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_job_roles" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_user_job_roles ON "user_job_roles"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "role_module_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "role_module_assignments" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_role_module_assignments ON "role_module_assignments"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "user_enrollments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_enrollments" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_user_enrollments ON "user_enrollments"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "media_assets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "media_assets" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_media_assets ON "media_assets"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "module_segments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "module_segments" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_module_segments ON "module_segments"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "document_slides" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "document_slides" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_document_slides ON "document_slides"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "segment_progress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "segment_progress" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_segment_progress ON "segment_progress"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "playback_audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "playback_audit_logs" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_playback_audit_logs ON "playback_audit_logs"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "section_quizzes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "section_quizzes" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_section_quizzes ON "section_quizzes"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "quiz_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quiz_questions" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_quiz_questions ON "quiz_questions"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "quiz_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quiz_attempts" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_quiz_attempts ON "quiz_attempts"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "quiz_responses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quiz_responses" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_quiz_responses ON "quiz_responses"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "certificates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "certificates" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_certificates ON "certificates"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "offline_devices" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "offline_devices" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_offline_devices ON "offline_devices"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

ALTER TABLE "offline_sync_batches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "offline_sync_batches" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_offline_sync_batches ON "offline_sync_batches"
  FOR ALL
  USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

-- Public certificate verification reads exactly the one certificate whose number was asked for
CREATE POLICY public_verification ON "certificates"
  FOR SELECT
  USING ("certificateCode" = NULLIF(current_setting('app.verify_code', true), ''));

-- Constraints from the proposal that Prisma cannot express
ALTER TABLE "role_module_assignments" ADD CONSTRAINT chk_target_scope CHECK (job_role_id IS NOT NULL OR department_id IS NOT NULL);
ALTER TABLE "module_segments" ADD CONSTRAINT chk_video_slice_bounds CHECK (segment_type <> 'video_slice' OR (end_sec > start_sec AND start_sec >= 0));
ALTER TABLE "module_segments" ADD CONSTRAINT chk_doc_slide_bounds CHECK (segment_type <> 'doc_slide_group' OR (slide_start_page >= 1 AND slide_end_page >= slide_start_page));
CREATE INDEX idx_grading_queue ON "quiz_responses" (tenant_id, grading_status, id) WHERE grading_status = 'pending';

-- The API signs in as these roles; neither owns any table
GRANT USAGE ON SCHEMA public TO proshikhon_app, proshikhon_platform;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO proshikhon_app, proshikhon_platform;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO proshikhon_app, proshikhon_platform;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO proshikhon_app, proshikhon_platform;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO proshikhon_app, proshikhon_platform;
-- audit logs are append-only for the application
REVOKE UPDATE, DELETE ON "playback_audit_logs" FROM proshikhon_app;

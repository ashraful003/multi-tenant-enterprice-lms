-- One certificate per completed enrolment, so a repeated job or claim can never mint a second.
CREATE UNIQUE INDEX "uq_certificate_enrollment" ON "certificates"("enrollmentId");

-- The daily recertification job looks for active certificates by expiry date.
CREATE INDEX "certificates_status_expires_at_idx" ON "certificates"("status", "expires_at");

-- A written answer that has waited past the 48 hour grading SLA alerts the trainer once.
ALTER TABLE "quiz_responses" ADD COLUMN "sla_alerted_at" TIMESTAMPTZ(6);

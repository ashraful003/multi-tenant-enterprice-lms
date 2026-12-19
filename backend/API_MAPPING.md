# PROSHIKHON — Feature-to-API Mapping

This document maps all user-facing flows across the **Mobile Application (Flutter)** and **Web Platform (Next.js)** to their corresponding centralized backend endpoints.

---

## 1. Authentication & Session Management

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| User Sign-up | `POST` | `/api/v1/auth/register` | Public | Creates learner account & issues JWT tokens |
| User Sign-in | `POST` | `/api/v1/auth/login` | Public | Validates credentials, issues JWT & rotating refresh tokens |
| Refresh Access Token | `POST` | `/api/v1/auth/refresh` | Public / Cookie | Rotates refresh token with reuse detection |
| User Logout | `POST` | `/api/v1/auth/logout` | Authenticated | Revokes current session & refresh token |
| Logout from All Devices | `POST` | `/api/v1/auth/logout-all` | Authenticated | Revokes all active user sessions |
| Authenticated User Info | `GET` | `/api/v1/auth/me` | Authenticated | Retrieves current user identity, role & memberships |
| Change Password | `POST` | `/api/v1/auth/change-password` | Authenticated | Updates password & terminates other sessions |
| Forgot Password | `POST` | `/api/v1/auth/forgot-password` | Public | Generates reset token & sends recovery email |
| Reset Password | `POST` | `/api/v1/auth/reset-password` | Public | Sets new password via token |

---

## 2. Learner Profile & Account Preferences

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| View My Profile | `GET` | `/api/v1/users/profile` | Authenticated | Returns profile, bio, education, skills, interests |
| Update Profile | `PATCH` | `/api/v1/users/profile` | Authenticated | Updates personal info, bio, skills, social links |
| Update Preferences | `PATCH` | `/api/v1/users/settings` | Authenticated | Updates language, timezone, theme, notification prefs |

---

## 3. Course Catalog & Curriculum

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Browse Course Categories | `GET` | `/api/v1/courses/categories` | Public | Lists all course categories with counts |
| Search / Filter Catalog | `GET` | `/api/v1/courses` | Public | Supports `category`, `level`, `search`, pagination |
| View Course Details | `GET` | `/api/v1/courses/:idOrSlug` | Public | Returns curriculum overview, instructor bio, modules |
| Create Course | `POST` | `/api/v1/courses` | Trainer / Admin | Creates course in Draft state |
| Edit Course | `PATCH` | `/api/v1/courses/:id` | Author / Admin | Edits course metadata, requirements, objectives |
| Publish Course | `POST` | `/api/v1/courses/:id/publish` | Author / Admin | Publishes course to catalog |

---

## 4. Modules, Lessons & Learning Materials

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Create Module | `POST` | `/api/v1/modules` | Trainer / Admin | Adds a module chapter to a course |
| Update Module | `PATCH` | `/api/v1/modules/:id` | Trainer / Admin | Updates module metadata and target dates |
| Delete Module | `DELETE` | `/api/v1/modules/:id` | Trainer / Admin | Removes a module and child lessons |
| Create Lesson | `POST` | `/api/v1/lessons` | Trainer / Admin | Adds video, reading, quiz, or assignment lesson |
| View Lesson Content | `GET` | `/api/v1/lessons/:id` | Enrolled / Preview | Fetches video URL, article content, or quiz questions |
| Update Lesson | `PATCH` | `/api/v1/lessons/:id` | Trainer / Admin | Modifies lesson content, video, or resources |
| Delete Lesson | `DELETE` | `/api/v1/lessons/:id` | Trainer / Admin | Deletes lesson |
| Attach Resource Material | `POST` | `/api/v1/materials` | Trainer / Admin | Attaches PDF, ZIP, code file, or external link |

---

## 5. Enrollments & Learning Progress

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Self-Enroll in Course | `POST` | `/api/v1/enrollments/enroll` | Learner | Enrolls current learner in course |
| Assign Course to Users | `POST` | `/api/v1/enrollments/assign` | HR / Org Admin | Bulk assigns course to employees |
| My Enrolled Courses | `GET` | `/api/v1/enrollments/my` | Learner | Lists active/completed courses with progress |
| Course Enrollment Status | `GET` | `/api/v1/enrollments/courses/:courseId` | Learner | Details on completed lessons, certificate, dates |
| Record Lesson Progress | `POST` | `/api/v1/progress/lesson` | Learner | Syncs playback seconds & calculates course % |
| Learner Dashboard Stats | `GET` | `/api/v1/progress/dashboard` | Learner | Returns learning hours, streak, points, counts |

---

## 6. Assessments, Quizzes & Assignments

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Create Assessment | `POST` | `/api/v1/assessments` | Trainer / Admin | Adds quiz questions or assignment rubric |
| View Assessment | `GET` | `/api/v1/assessments/:id` | Enrolled / Staff | Hides correct answers from learners until submission |
| Submit Quiz Answers | `POST` | `/api/v1/assessments/:id/attempt` | Learner | Auto-grades attempt and returns score & pass/fail |
| View Past Attempts | `GET` | `/api/v1/assessments/:id/attempts` | Learner / Staff | Lists attempt history, score, and timestamps |
| Submit Assignment | `POST` | `/api/v1/assessments/:id/submit-assignment` | Learner | Submits project ZIP/PDF solution or text |
| Grade Assignment | `POST` | `/api/v1/assessments/submissions/:id/grade` | Trainer / Admin | Records points, feedback, and rubric score |

---

## 7. Certificates

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Claim Certificate | `POST` | `/api/v1/certificates/courses/:courseId/claim` | Learner | Validates 100% completion & issues certificate code |
| My Certificates | `GET` | `/api/v1/certificates/my` | Learner | Lists earned certificates with verification URLs |
| Public Verification | `GET` | `/api/v1/certificates/verify/:code` | Public | Publicly verifies recipient, course, and date |

---

## 8. Multi-Tenant Organization & HR/L&D Management

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Create Organization | `POST` | `/api/v1/organizations` | Platform Admin | Sets up new tenant with seat limit |
| List Organizations | `GET` | `/api/v1/organizations` | Platform Admin | Lists all tenants |
| View Organization | `GET` | `/api/v1/organizations/:id` | Org Admin / Super | Returns branding, seat usage, departments |
| Update Organization | `PATCH` | `/api/v1/organizations/:id` | Org Admin / Super | Updates logo, brand colors, custom domain |
| List Departments | `GET` | `/api/v1/organizations/:id/departments` | Staff | Lists departments within tenant |
| Create Department | `POST` | `/api/v1/organizations/:id/departments` | Org Admin | Adds a department (e.g. Engineering, HR) |
| List Employees / Members | `GET` | `/api/v1/organizations/:id/members` | HR / Org Admin | Lists employees, roles, and status |
| Invite Employee / Member | `POST` | `/api/v1/organizations/:id/members/invite` | HR / Org Admin | Enforces seat limits and sends invite |
| Update Member Role / Status | `PATCH` | `/api/v1/organizations/:id/members/:membershipId` | HR / Org Admin | Updates department, role, or status |

---

## 9. Trainer & Instructor Studio

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Studio Dashboard | `GET` | `/api/v1/trainers/dashboard` | Trainer | Courses count, enrolled learners, pending grading |
| My Authored Courses | `GET` | `/api/v1/trainers/courses` | Trainer | Courses authored by the trainer |

---

## 10. Notifications & Real-Time Events

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Get User Notifications | `GET` | `/api/v1/notifications` | Authenticated | Lists notifications with unread counter |
| Mark Notification as Read | `POST` | `/api/v1/notifications/:id/read` | Authenticated | Sets read flag and timestamp |
| Mark All as Read | `POST` | `/api/v1/notifications/read-all` | Authenticated | Marks all unread alerts as read |
| Create Notification | `POST` | `/api/v1/notifications` | Admin / Staff | Sends broadcast or targeted role/tenant alert |
| Notification Preferences | `GET` | `/api/v1/notifications/preferences` | Authenticated | Gets channel settings |
| Update Preference | `PATCH` | `/api/v1/notifications/preferences` | Authenticated | Toggles specific alert categories |
| Real-Time Connection | `WS` | `/realtime` | Socket.IO (JWT) | Emits `notification:new`, `progress:sync` |

---

## 11. S3 File Storage

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Request Upload Ticket | `POST` | `/api/v1/files/upload-ticket` | Authenticated | Returns presigned S3 upload URL & metadata |
| Get File Metadata | `GET` | `/api/v1/files/:id` | Public | Returns file name, size, MIME type, public URL |
| Get Download URL | `GET` | `/api/v1/files/:id/download` | Authenticated | Returns signed download URL for private assets |

---

## 12. Meta / Facebook & Webhooks

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Connect Facebook Page | `POST` | `/api/v1/meta/connect-page` | Org / Platform Admin | Validates token via Meta Graph API & connects |
| Check Meta Status | `GET` | `/api/v1/meta/status` | Org / Platform Admin | Returns Page connection health |
| Send Messenger Message | `POST` | `/api/v1/meta/pages/:pageId/send-message` | Admin | Sends message via Messenger Platform API |
| Meta Webhook Challenge | `GET` | `/api/v1/webhooks/meta` | Public | Validates `hub.verify_token` & returns challenge |
| Meta Webhook Ingestion | `POST` | `/api/v1/webhooks/meta` | Public (HMAC verified) | Verifies `X-Hub-Signature-256`, deduplicates, queues |

---

## 13. System Administration & Health

| Feature / UI Action | HTTP Method | Endpoint | Access Level | Description |
|---|---|---|---|---|
| Platform Overview | `GET` | `/api/v1/admin/dashboard` | Platform Admin | Global stats: orgs, users, courses, health |
| Audit Logs | `GET` | `/api/v1/admin/audit-logs` | Platform / Org Admin | Audit history for logins, edits, and actions |
| Org Compliance Report | `GET` | `/api/v1/admin/reports/organizations/:orgId` | HR / Org Admin | Completion rates, hours, compliance score |
| Liveness Probe | `GET` | `/api/v1/health` | Public | Container health check |
| Readiness Probe | `GET` | `/api/v1/health/ready` | Public | Verifies MySQL database connectivity |

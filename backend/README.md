# PROSHIKHON — Multi-Tenant Enterprise LMS Backend API

> Production-ready, modular, and scalable NestJS backend powering the **PROSHIKHON Mobile Application (Flutter)**, **Learner Web**, **Trainer Studio**, **Org Admin (HR-L&D)**, and **Platform Admin** portals.

---

## 🏗️ Architecture & Technology Stack

- **Runtime & Framework:** Node.js 20+ & NestJS 10 (TypeScript)
- **Database & ORM:** MySQL 8.0 & Prisma ORM 5
- **Authentication:** JWT Access Tokens (15m) + Rotating Refresh Tokens (7d) with reuse detection & family tracking
- **Background Jobs & Cache:** Redis 7 & BullMQ
- **Real-Time Communication:** Socket.IO Gateway (`/realtime`)
- **Validation:** Zod Schemas with NestJS Pipe
- **File Storage:** AWS S3 / MinIO S3-Compatible Object Storage
- **Logging & Monitoring:** Pino Structured Logger & Sentry Exception Tracking
- **API Documentation:** Swagger / OpenAPI (`/docs`)
- **Testing:** Jest & Supertest
- **Deployment:** Docker Multi-stage, Docker Compose, Nginx, GitHub Actions

---

## 📁 Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma              # Database models & relationships
│   └── seed.ts                    # Demo database seeding script
├── src/
│   ├── config/                    # Zod-validated environment config
│   ├── common/                    # Guards, interceptors, filters, decorators, pipes
│   │   ├── decorators/            # @CurrentUser(), @Roles(), @Public()
│   │   ├── filters/               # AllExceptionsFilter (standard error envelope)
│   │   ├── guards/                # JwtAuthGuard, RolesGuard, TenantGuard
│   │   ├── interceptors/          # TransformResponseInterceptor, LoggingInterceptor
│   │   ├── middleware/            # CorrelationIdMiddleware (x-request-id)
│   │   └── pipes/                 # ZodValidationPipe
│   ├── database/                  # Prisma service & lifecycle module
│   ├── queues/                    # BullMQ queues & background job processors
│   ├── integrations/              # S3 object storage & external APIs
│   ├── modules/                   # Independent feature modules
│   │   ├── auth/                  # JWT auth, refresh token rotation, password reset
│   │   ├── users/                 # Profile, preferences, account settings
│   │   ├── organizations/         # Multi-tenancy, departments, memberships, seat limits
│   │   ├── courses/               # Catalog, categories, course lifecycle (Draft/Published)
│   │   ├── modules-lessons/       # Modules, lessons (video/reading/quiz), materials
│   │   ├── enrollments/           # Self-enrollment & HR employee course assignments
│   │   ├── progress/              # Server-side progress tracking & dashboard metrics
│   │   ├── assessments/           # Quizzes, auto-grading, assignments & rubric grading
│   │   ├── certificates/          # Eligibility validation, code generation, verification
│   │   ├── trainers/              # Studio dashboard & grading queue
│   │   ├── notifications/         # Centralized alerts & notification preferences
│   │   ├── files/                 # S3 presigned upload tickets & download URLs
│   │   ├── realtime/              # Socket.IO gateway with isolated rooms
│   │   ├── meta/                  # Meta Graph API & Messenger messaging
│   │   ├── webhooks/              # Meta Webhooks HMAC-SHA256 signature verification
│   │   ├── admin/                 # Platform overview, audit logs, and compliance reports
│   │   └── health/                # Liveness & database readiness probes
│   ├── app.module.ts              # Root application module
│   └── main.ts                    # Entrypoint with Helmet, CORS, Swagger, Sentry
├── nginx/
│   └── nginx.conf                 # Nginx reverse proxy & WebSocket configuration
├── .github/
│   └── workflows/
│       └── backend-ci.yml         # GitHub Actions automated CI/CD pipeline
├── Dockerfile                     # Multi-stage production container
├── docker-compose.yml             # Local environment orchestration
├── .env.example                   # Environment configuration template
├── API_MAPPING.md                 # Complete Feature-to-Endpoint mapping
└── IMPLEMENTATION_STATUS.md       # Implementation status report
```

---

## 🚀 Quick Start Guide (Local Development)

### Prerequisites

- Node.js 20+ and npm
- Docker and Docker Compose (recommended for MySQL, Redis, and MinIO)

### 1. Clone & Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Adjust the values as needed (default ports: MySQL `3306`, Redis `6379`, API `4000`).

### 3. Start Infrastructure (Docker Compose)

Start MySQL, Redis, MinIO, and Nginx with one command:

```bash
docker-compose up -d mysql redis minio
```

### 4. Run Database Migrations & Seed

```bash
# Push schema to MySQL database
npx prisma db push

# Seed demo users, Acme Corp organization, courses, lessons, and quizzes
npm run prisma:seed
```

### 5. Start NestJS Development Server

```bash
npm run start:dev
```

- API Base URL: `http://localhost:4000/api/v1`
- Swagger Documentation: `http://localhost:4000/docs`
- Health Probe: `http://localhost:4000/api/v1/health`

---

## 🔑 Demo Accounts (Seeded)

All demo accounts share the password: `Demo@1234`

| Role | Email | Description |
|---|---|---|
| **Platform Admin** | `admin@proshikhon.com` | Super Administrator with global platform access |
| **Org Admin / HR** | `hr.manager@acmecorp.com` | HR & L&D Manager for Acme Corp (860 seats) |
| **Trainer / Lead** | `ahmad.rahman@example.com` | Lead Instructor for Data Science & Web Courses |
| **Learner** | `niloy.debnath@example.com` | Full-stack learner with sample progress & enrollments |
| **Mobile Demo** | `demo@proshikhon.com` | Dedicated mobile learner account |

---

## 🔒 Security & Standards

1. **Strict Multi-Tenant Isolation:**
   - Resources belonging to an organization cannot be queried or updated by users of another organization. Cross-tenant access is forbidden at the server level via `TenantGuard`.
2. **Rotating Refresh Tokens & Reuse Detection:**
   - Every refresh generates a new refresh token and revokes the old one. If an expired or already-revoked token is presented, the system detects a compromise, invalidates the entire token family, and terminates all sessions.
3. **Zod Runtime Validation:**
   - Every request body, query parameter, and route param is validated against Zod schemas using `ZodValidationPipe`.
4. **Standardized Response Envelope:**
   - All successful responses follow `{ success: true, message: string, data: T, meta: { requestId: string } }`.
   - All error responses follow `{ success: false, message: string, error: { code: string, details?: any }, meta: { requestId: string } }`.
5. **Meta Webhook Signature Verification:**
   - Incoming Meta webhooks require a valid `X-Hub-Signature-256` HMAC-SHA256 signature calculated with `META_APP_SECRET` and the raw request buffer.

---

## 🧪 Testing

```bash
# Run unit tests
npm run test

# Run unit tests with coverage
npm run test:cov

# Run end-to-end integration tests
npm run test:e2e
```

---

## 🐳 Production Deployment with Docker

Build and run the entire production stack:

```bash
docker-compose up --build -d
```

Services started:
- `proshikhon-api`: NestJS API container running on port `4000`
- `proshikhon-worker`: BullMQ background queue consumer
- `proshikhon-mysql`: MySQL 8.0 relational database
- `proshikhon-redis`: Redis 7.0 caching and queue store
- `proshikhon-minio`: MinIO S3 object storage
- `proshikhon-nginx`: Nginx reverse proxy on port `80` with WebSocket support

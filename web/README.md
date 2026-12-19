# Proshikhon LMS — Web (Next.js)

Organization Admin / HR-L&D web screens recreated from the design reference, built with Next.js 14 (App Router), React, TypeScript and Tailwind CSS.

## Screens

| Route | Screen |
| --- | --- |
| `/dashboard` | Screen 1 — Organization Dashboard |
| `/employees` | Screen 2 — Employees |
| `/training-programs` | Screen 3 — Manage Training Programs (own dark-sidebar shell) |
| `/departments` | Screen 4 — Departments |
| `/learning-plans` | Screen 5 — Learning Plans |

Screens 1, 2, 4 and 5 share the light "Organization Dashboard" shell (`AppShell`, Acme Corp). Screen 3 uses its own distinct shell (`TrainingProgramsShell`, dark sidebar, ABC Textiles Ltd) because that's what its reference mockup shows.

All other sidebar destinations (Courses, Trainers, Sessions, Assessments, Certificates, Reports, Announcements, Settings) render a lightweight placeholder so navigation never 404s.

## Shared / System screens

Common screens used by all four roles (Learner, Trainer, Org Admin, Platform Admin). The UI is shared; the sidebar and the data are scoped to the signed-in role.

| Route | Screen |
| --- | --- |
| `/login` | 1 — Login: email/password, Google or Microsoft (simulated account picker) |
| `/signup` | Sign Up — new Learner joins an organization with a code (`ACME-2024`, `ABC-TEX`, `NORTHWIND`) |
| `/forgot-password` | 2 — Forgot Password → goes straight to Reset Password for that account |
| `/reset-password` | 3 — Reset Password (sets the new password, then back to Login) |
| `/profile` | 4 — My Profile |
| `/account-settings` | 5 — Account Settings (preferences, notifications, privacy, security, data) |
| `/account-settings/change-password` | 6 — Change Password |
| `/notifications` | 7 — Notifications |
| `/search` | 8 — Search (role- and tenant-scoped results) |
| `/files/[fileId]` | 9 — File / Media Viewer |
| `/learn/courses/[courseId]/lectures/[lectureId]` | 10 — Lecture player |
| `/learn/courses/[courseId]/assignments/[assignmentId]` | 11 — Assignment |
| `/learn/courses/[courseId]/quizzes/[quizId]` | 12 — Quiz |
| `/403`, any unknown URL, `/maintenance` | Access Denied, Not Found, System Maintenance |

**Demo accounts** (password `Demo@1234`): `niloy.debnath@example.com` (Learner), `ahmad.rahman@example.com` (Trainer), `hr.manager@acmecorp.com` (Org Admin), `admin@proshikhon.com` (Platform Admin). The same accounts and passwords work in the phone app.

**Demo session & RBAC.** Signing in stores the role in a `proshikhon_role` cookie. `src/middleware.ts` then renders the 403 screen for another role's area (e.g. a Learner opening `/employees`). With nobody signed in, every screen stays browsable. The "Demo — viewing as" bar on shared screens switches roles. Set `MAINTENANCE_MODE=true` to serve the Maintenance screen (HTTP 503) for every route. This is a front-end demo only: real authorization belongs in the backend (RBAC + PostgreSQL RLS).

**Database.** The site stores accounts, sign-in sessions, settings, notifications, platform and organization records, trainer studio documents, tickets and messages in PostgreSQL, schema `web` of the project database (on the installed PostgreSQL server, port 5432; see `backend/scripts/move-to-server.mjs`). On a new project-only server, create the role and schema once with `npm run db:local -- web` in `../backend` (it writes `WEB_DATABASE_URL` into `web/.env.local`); the tables are created and seeded with the demo accounts on first request. `WEB_DB_SCHEMA` selects another schema. To bring over an older `data/proshikhon.db` run `npm run db:import-sqlite` once (the file is only read). `npm run db:check` prepares every SQL statement in the code against PostgreSQL. Uploaded files are still kept on disk under `data/uploads`. The signed-in account is identified by the signed session cookie. `WEB_DB=sqlite` keeps the old file-based mode (`node:sqlite`, Node.js 22.3+) for a computer without PostgreSQL.

## Getting started

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

### The API is required

Passwords are kept by the API in `../backend` (one account for the website and the phone app), and so are lesson completion, watch time and everything shared with the phone app (profile, progress, bookmarks, settings, notifications), so it must be running: without it nobody can sign in. The web server calls it with a shared key: put the same random value (32 characters or more) in `LEARNING_SERVICE_KEY` in both `backend/.env` and `web/.env.local`. `BACKEND_API_URL` in `web/.env.local` defaults to `http://localhost:4000/api/v1`.

After pulling this change, run `npx prisma db push` in `backend` to add the tables. Without the API or the key, nobody can sign in.

The local `lesson_progress` table is only a copy for rendering screens. Quiz results and assignments are still stored locally. Course-completion certificates are kept by the API, and the courses listed here are sent to it, so the phone app lists the same ones.

## Project structure

```
src/
├── app/                  # App Router routes, one folder per screen
├── components/
│   ├── layout/           # AppShell, Sidebar, Header, PageBanner, Logo
│   ├── common/            # Button, Badge, Input, Select, Tabs, Pagination, Card, EmptyState...
│   ├── cards/             # StatCard, FeedCard, ProgressListCard, QuickActionsCard...
│   ├── charts/            # DonutChart, MiniBarChart (dependency-free SVG charts)
│   └── tables/            # EmployeeTable, DepartmentTable, ProgramsTable + their directory cards
└── lib/
    ├── data/              # Per-screen mock data (typed)
    ├── nav.ts             # Sidebar navigation config
    ├── types.ts           # Shared UI types
    └── utils.ts           # cn() class helper
```

## Notes

- No backend: all data is local, typed mock data in `src/lib/data/*`.
- Charts are hand-rolled SVG (no charting library) to avoid an unnecessary dependency.
- Icons: `lucide-react`. Styling: Tailwind CSS only (no CSS Modules / styled-components mixed in).
- Responsive down to 320px: sidebar becomes a drawer under `lg`, stat/card grids reflow, tables scroll horizontally on small screens.

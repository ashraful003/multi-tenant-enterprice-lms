# Proshikhon LMS — Master UI Build Prompt

> Source: 100 reference designs in `D:\DI\Desh It\Web` (Shared 12 · Learner 22 · Trainer/Instructor Studio 24 · Organization Admin / HR-L&D 27 · Platform Admin 15).
> Use this prompt with an AI coding/design assistant to build a pixel-faithful version of the screens.

---

## 1. Role & Objective

You are a **senior product designer and senior front-end engineer** building **Proshikhon**, a multi-tenant enterprise Learning Management System (tagline **"Learn • Grow • Perform"**, brand line **"People Learn, Organizations Grow"**).

Build a production-quality, responsive web app UI that serves **four roles in four shells plus a shared set of system screens**:

| Role / App | Persona | Purpose |
|---|---|---|
| **Learner Web** | Niloy Debnath — *Learner* | Take courses, lessons (video/audio/reading), quizzes, assignments, earn certificates |
| **Trainer / Instructor Studio** | Dr. Arif Hossain — *Instructor* | Author courses, modules, lessons, question banks, exams; run live sessions; grade |
| **Organization Admin (HR-L&D)** | HR-L&D Manager — *Acme Corp (860 employees, 12 departments)* | Run the L&D program of one tenant: people, plans, compliance, budget, reporting |
| **Platform Admin** | Platform Admin — *Super Administrator* | Run the SaaS: tenants, seats, billing, infra health, support, audit |
| **Shared System Screens** | All roles | Auth, profile, settings, notifications, search, file viewer, players |

**Tech stack:** Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS 3 + `lucide-react` icons. Charts with lightweight SVG components or Recharts. Do not add other UI kits. Use reusable components and design tokens. Do not hard-code one-off styles.

---

## 2. Visual Language

**Overall feel:** calm, bright, corporate-friendly, **"blue mountain"** aesthetic. Use white cards on a very pale blue canvas, generous rounded corners, soft shadows, one strong royal-blue accent, and pastel status colors. The UI should feel aspirational: snowy blue mountains, pine forests, and motivational micro-copy.

### 2.1 Color tokens

```
--brand-900  #0B1B5C   headings / navy text
--brand-700  #1E3A8A   secondary headings
--brand-600  #1D4ED8   primary (buttons, active nav, links)
--brand-500  #2563EB   primary hover / charts series 1
--brand-300  #93C5FD   charts series 2 / light bars
--brand-100  #DBEAFE   selected rows, chips, search field bg
--brand-50   #EFF6FF   page canvas / soft panels
--surface    #FFFFFF   cards
--border     #E5EAF3   card & input borders
--text       #1F2A44   body
--muted      #64748B   captions, meta

success  #16A34A / bg #DCFCE7      (Published, Completed, Active, Approved, Graded, Passed, Verified)
warning  #D97706 / bg #FEF3C7      (Pending, Draft, In Progress, Due Soon, Medium)
danger   #DC2626 / bg #FEE2E2      (Overdue, Failed, Late, Rejected, High, Not Submitted, To Do)
info     #2563EB / bg #DBEAFE      (In Review, Scheduled, Upcoming)
purple   #7C3AED / bg #EDE9FE      (Exam, Reading, Enterprise plan, Org Admin role)
orange   #EA580C / bg #FFEDD5      (Instructor role, tasks, external)
neutral  #475569 / bg #F1F5F9      (Archived, Not Started, Locked, Inactive)
gold     #F59E0B                   (ratings ★, trophies, certificate seals)
```

The dark mode token set is optional. Settings screens offer **Light / Dark / System**, so define the tokens as CSS variables.

### 2.2 Typography
- Font: **Inter** (or "Source Sans 3"). Headings are heavy (700–800) and navy.
- Page title (H1): 32–40px / 800, color `brand-900`. One key word may be colored `brand-600`, as in "Brighter **Tomorrow**".
- Subtitle under H1: 16–18px, `brand-600` or `muted`.
- Card title: 18–20px / 700 navy. Most cards place a **small blue icon before the title**.
- KPI number: 28–32px / 800. Label 13–14px muted. Delta line 12px: green `↑ 12% vs. last month`, red `↓`.
- Table text: 13–14px. Header row: 12–13px semibold on `brand-50`.
- Use a handwritten script accent (e.g. *Caveat*) **only** for decorative quotes such as "People Learn Organizations Grow" or "Learning today for a better tomorrow."

### 2.3 Shape, depth, spacing
- Card radius 14–16px. Inputs and buttons use 8–10px. Pills use full radius.
- Shadow: `0 1px 2px rgba(16,24,40,.04), 0 4px 16px rgba(30,64,175,.06)` with a 1px `--border`.
- Grid gap 20–24px. Card padding 20–24px. Content max width is fluid (designed at 1440–1680px).
- Icon tiles: 40–48px rounded squares or circles with a pastel background and a colored glyph.

### 2.4 Illustration & imagery
- **Blue snowy mountains + pine trees** illustration. It appears in sidebar footers, page hero banners (right side, fading into white), and quote cards.
- Flat character illustrations (person with laptop, books, green plant, paper plane with dashed trail) for auth and success states.
- Trophy + confetti for completions. Green check-in-circle with confetti for submissions.
- Course thumbnails are dark-blue tech art (Python logo, `</>`, AI brain, HTML5 shield).

---

## 3. App Shell (all authenticated screens)

### 3.1 Sidebar (left, ~220–240px, white or very light blue)
- Top: **Proshikhon** hexagon/cube logo (blue gradient) + wordmark + "Learn • Grow • Perform".
- Nav items: 20px outline icon + label. The **active item is a solid `brand-600` pill with white text** (radius 10px). Red count badges go on the right (e.g. Notifications **3**, Messages **3**).
- Bottom: mountain illustration + "People / Learn / Organizations Grow" + "© 2024 Proshikhon. All rights reserved."

**Nav per role**
- **Learner:** Dashboard · My Tasks · My Courses · My Assignments · My Exams · My Certificates · Notifications · Messages · My Profile · Account Settings · Help & Support
- **Instructor:** Dashboard · My Courses · Create Course · Course Builder · Media Library · Live Sessions · Assignments · Assessments · Learners · Performance · Certificates · Messages · Settings
- **Org Admin:** Dashboard · Employees · Departments · Learning Plans · Courses · Trainers · Sessions · Assessments · Certificates · Compliance · Feedback · Skills & Competencies · Enrollments · Career Development · Calendar · Approvals · Budget & Spend · Vendors · Seat Allocation · Reports · Announcements · Audit Reports · Roles & Access · Organization Profile · Branding · Settings
- **Platform Admin:** Dashboard · Organizations · Add Organization · Seat Management · Tenant Branding · User Overview · Infrastructure Health · Transcoding Queue · Global Reports · Support Sessions · Audit Logs · Notifications · Billing & Revenue · Settings

Long admin navs scroll inside the sidebar and can be grouped under small uppercase section labels.

### 3.2 Top bar (sticky, ~64px)
- Wide pill search (bg `brand-100`, search icon) with role-specific placeholders:
  - Learner: "Search courses, lessons, assignments, or anything…"
  - Instructor: "Search courses, learners, content, or anything…"
  - Org Admin: "Search for employees, courses, trainers, or anything…"
  - Platform Admin: "Search organizations, users, reports…" with a `⌘K` hint
- Right side: bell with red count badge, round blue `?` help button, divider, avatar (photo or initials) + name + role caption + chevron (opens the profile menu).

### 3.3 Page header patterns
1. **Simple:** breadcrumb (`Learner Web > My Courses > …`, links in `brand-600`) → H1 → subtitle → right-aligned page actions (outline + solid buttons).
2. **Hero:** used on Instructor, Org Admin and Platform Admin dashboards and list pages. The left side holds a small label ("Trainer / Instructor Studio — Screen 3"), H1, subtitle, and a meta row (icons + "Acme Corp · 860 employees · 12 departments"). The right side holds the mountain/pine illustration bleeding to the edge plus a stacked slogan in blue, e.g. "Teach / Inspire / Empower / a Brighter Tomorrow", "Invest in People Today, Build a Stronger Tomorrow", or "More Learners. A Brighter Tomorrow."
3. **Entity header card:** thumbnail + title + meta chips (category, format, duration, status pill) + description + action buttons (Preview · Save · Publish · `•••`). Reuse it at the top of every course, module, lesson and assessment editor.

### 3.4 Page footer
"© 2024 Proshikhon. All rights reserved." on the left. "Privacy · Terms · Support" or "Learn · Grow · Perform" on the right.

---

## 4. Component Library (build once, reuse everywhere)

| Component | Spec |
|---|---|
| **Button** | `primary` (solid brand-600, white), `secondary` (white + brand border/text), `soft` (brand-50 bg, brand text), `success` (green, e.g. "Publish Exam", "Finalize Grade"), `warning-outline` ("Request Revision"), `danger-outline` ("Suspend / Deactivate"), `ghost/link`. Sizes sm/md/lg. Optional leading icon and trailing `→`/`›`. Disabled is grey. |
| **KPI Stat Card** | Icon tile + label + big number + delta line (↑ green / ↓ red "vs. last month"), or a caption ("Keep learning!"), or a mini progress bar. Variants: white, or **pastel full-tint** (blue/orange/purple/green) used on Learner dashboard and results pages. Usually shown 4–6 per row. |
| **Status Pill** | Rounded, tinted bg + colored text, optional leading dot/check icon. Map every status in §2.1. |
| **Data Table Card** | Title + subtitle, primary "+ Add X" button, toolbar (search input + 2–4 filter dropdowns + sort + filter icon button), optional checkbox column, sortable headers, avatar+name+email cells, inline **progress bar + %**, status pills, `•••` or icon actions (view/edit/duplicate/delete in red), selected-row highlight, footer "Showing 1–10 of N" + numbered pagination (active = solid blue square) + "Rows per page". |
| **Tabs** | (a) Underline tabs with counts "All (12) · Unread (3)". (b) **Pill/segmented tabs**: active is solid blue, others white-bordered. (c) Tabs with leading icons. |
| **Donut Chart** | Center total + label ("650 Employees", "89% Compliant"), legend with dot, label, count and % at the right. |
| **Bar / Grouped Bar / Line / Area / Combo charts** | Series 1 `brand-600`, series 2 `brand-300`. Optional dashed target line, highlighted last-point value tag, hover tooltip card. |
| **Ranked list** | Numbered colored circles (1 blue, 2 green, 3 orange…) + thumbnail + title + meta ("320 learners · 4.8 ★") or a progress bar. |
| **Activity feed** | Avatar/initials or icon tile + bold actor + action + target + relative time ("2 hours ago"). |
| **Date block** | Small stacked "DEC / 20" tile, used in upcoming sessions and deadlines lists, with "In 12 days" / "3 days left" chips. |
| **Quick Actions** | Either a 2×2 tile grid (icon, title, subtitle, chevron) or a vertical list of link rows. The first row may be a solid blue CTA. |
| **Right rail cards** | "Need Help?" (`?` icon + copy + "Go to Help & Support" button), "Quick Links", "Tips", "Pro Tip"/"Key Takeaway" callouts (light-blue bg + bulb icon), info callouts (`i` icon). |
| **Progress** | Linear bar (blue or green), ring/radial (%, center label), step list (✓ done green, ● current blue highlighted row, ○ upcoming, 🔒 locked grey). |
| **Stepper** | Horizontal numbered steps with title + caption and connector lines (Create Course 4 steps, Add Organization 5 steps). |
| **Form controls** | Label + required `*`, input with leading icon, char counter "0/250", select, date and time pickers with icons, toggle switches with title + helper text, radio cards, checkbox lists with counts, tag/chip input with `×`, color picker with hex + swatch, phone input with country flag, password input with eye toggle, **rich-text editor toolbar** (Paragraph ▾, B I U, lists, align, link, image, table, code, undo/redo), **dashed drag-and-drop upload zone** (cloud icon, "Drag & drop… or click to browse", constraints line), uploaded-file row (file-type icon, name, size, ✓, ×). |
| **Media players** | Video (dark, scrubber in brand blue, play/pause, time, volume, speed `1x`, CC, settings, theater, fullscreen). Audio (dark-blue card, big mic tile, glowing waveform, −10s / ⏯ / +10s, speed, volume slider). PDF viewer (dark toolbar: file name, page `1 / 24`, zoom `−100%+`, rotate, fullscreen, download; thumbnail strip). |
| **Quiz components** | Option rows A–D (bordered; selected = blue border + brand-50 fill + filled radio), type chip ("Single Choice", "Multiple Choice"), points chip, feedback panel (green "Correct!" / red), question navigator grid (current solid blue, answered green tint, not answered grey, flagged), countdown timer card with bar. |
| **Empty / Success states** | Centered illustration + bold title + copy + primary CTA. Examples: "Assignment Submitted Successfully!", "Grades Submitted Successfully!", "No upcoming Tasks. Great job! You're all caught up." |
| **Certificate render** | Framed certificate (blue geometric corners or gold frame), logo, "CERTIFICATE OF COMPLETION", recipient name, course, date, signature, gold seal ribbon. Exportable to PNG/PDF (`html-to-image` + `jspdf`). |

---

## 5. Screen Inventory

Use realistic sample data exactly in this spirit (Bangladeshi names, Acme Corp, BDT/USD, Dhaka GMT+6).

### 5.1 Shared System Screens (all roles)
1. **Login.** Split layout. Left: "Learning Today for a **Brighter Tomorrow**" with underline swoosh, 3 feature rows (Flexible Learning / Track Progress / Achieve More), illustration, script quote. Right card: "Welcome Back!", Email, Password (eye), Forgot Password?, **Log In**, OR, Continue with Google, Continue with Microsoft, "Don't have an account? Sign Up". Top bar: logo + "← Back to Home". Footer links.
2. **Forgot Password.** Mail icon circle, email field, **Send Reset Link**, "← Back to Login", info callout "Link expires in 30 minutes".
3. **Create New Password.** New + Confirm (eye toggles), **live checklist** (8+ chars, upper, lower, number, special) with green checks, **Reset Password**.
4. **My Profile.** Light-blue profile hero (large photo + camera badge, name, role, email/phone/location/member-since, handwritten quote). Tabs Personal Information / Education / Skills / Interests / Social Links. 2-col form + bio counter. Right rail: Profile Completion ring 80%, Quick Links, Need Help.
5. **Account Settings.** Icon-led section cards: Account Information (read-only + Edit), Preferences (language, timezone, theme radios), Privacy toggles, Data Management (Download My Data). Right rail: "Your Account is Secure" + 2FA status "Enable Now", Tips, Need Help.
6. **Change Password.** Current/New/Confirm + checklist + Update Password. Right rail: Why Change, Password Tips, Need Help.
7. **Notifications.** Type tabs with counts. Rows with large pastel type-icon circles, title, description, relative time, unread dot and tint, `⋮` menu. Right rail: filter list with counts, Email Notifications toggle, Quick Actions (Mark All as Read, Settings, Archived).
8. **Global Search.** Big search + Search button + Advanced Search. Result-type pills with counts. Left facet filters (Content Type, Category, Level, Duration with counts, Clear All). Result cards (thumbnail, type chip, title, desc, meta, rating, CTA + bookmark). Sort "Most Relevant". Pagination.
9. **File / Media Viewer.** PDF viewer + thumbnail strip. Right rail: File Details, Actions (Download / Share / Add to Favorites), Related Files.
10. **Lecture Video Player.** Video, tabs Overview/Notes/Discussions/Resources/Transcript, About + meta + tags. Right rail: Course Content list (current playing, rest locked), Your Progress ring, Mark as Completed.
11. **Assignment Details.** Description, Objectives, numbered Instructions, Resources with Download. Right rail: details key-value (due date red), Submission card (Upload File / Text Submission tabs, dropzone, Submit), Grading Rubric.
12. **Quiz Taking.** Question card, options, Next. Right rail: Time Remaining countdown, Quiz Navigation grid + legend, Flag for Review. Bottom: Quiz Information strip + Tip callout.

### 5.2 Learner Web (22)
1. **Dashboard.** Photographic mountain hero ("Learner Dashboard / Small steps. Big possibilities." + serif quote). 4 pastel KPIs (Active Courses, Pending Tasks, Upcoming Exams, Certificates Earned). Continue Learning course cards (image, In Progress badge, progress %, "2h 30m left", Continue →). Today's Tasks (Due Today / Today / Upcoming chips). Learning Progress (68% ring + weekly activity bars + stats). Achievements & Streak (🔥 12-day streak + badges, locked badge greyed). Recommended Courses. Recent Notifications.
2. **My Tasks.** Tabs All/To Do/In Progress/Completed + type filter. Task rows (type icon, title + course, type pill, date + "N days left" red, status pill, ›). Right rail: mini calendar with colored event dots, Task Overview 2×2, Upcoming Deadlines.
3. **Notifications** (learner variant): per-type notification setting toggles in the rail.
4. **My Courses** (grid): status tabs + search + category. 3-col cards (thumbnail, status badge, instructor avatar, % complete green bar, Continue/Start/Review Course + View Details). Rail: Course Overview counts, Categories with counts, Need Help.
5. **Course Details.** Video thumb + meta list. Tabs Overview/Modules/Instructors/Reviews/Resources. What You Will Learn ✓, Requirements. Rail: Your Progress (modules/lessons/assignments/exam fractions), Continue Learning, View Learning Path, Quick Actions, Certificate card.
6. **Module Details.** Prev/Next Module, module banner, lesson rows (Completed / current with Continue / Locked / Not Started). Rail: Module Progress, Learning Objectives, Pro Tip, Module Resources, Join Discussion.
7. **Video Lesson** · 8. **Audio Lesson** (playlist rail) · 9. **Reading Lesson.** Reader toolbar A−/A/A+, contrast, Download PDF. Key Takeaway callout. Code block with line numbers + Copy Code. Tables. Rail: lesson content progress list.
10. **Quiz with instant feedback** ("Correct!" panel, Submit Quiz) · 11. **Quiz Result** (trophy, score ring, correct/incorrect/time, per-question ✓/✗ tiles, Review / Continue) · 12. **Module Completed** (congrats, 3 check stat cards, What You Learned, Next Module card).
13. **Course Learning Path** (course header + module rows: completed green-tinted "Review Module", next "Start Module", future "Locked"). Rail: Overall Progress ring + fractions, Recent Activity.
14. **Module Overview (sequential unlock)** · 15. **Quiz (Pause / Flag / Exit actions)** · 16. **Quiz Result with "Passed!" pill + Performance by Topic bars.**
17. **Assignment (in-course)** with pill tabs Instructions / Submission / Grading Rubric / Resources and a status rail ("Not Submitted", attempts 0/3).
18. **Assignment Submission** (dropzone, file row, comments 0/500) · 19. **Submitted Successfully** (submission ID, status) · 20. **Next Steps** (next lesson card, Explore More 3 cards, empty Upcoming Tasks).
21. **My Certificates.** Achievement hero, tabs All/Course/Exam, certificate rows with thumbnail + Download + View. Rail: Summary, Quick Links (Verify a Certificate), quote card.
22. **Certificate Details.** Render + Open in Full Screen + info table. Rail: **Verification Status** (Verified, link + Copy Link), Download / Share / Print.

### 5.3 Trainer / Instructor Studio (24)
1. **Dashboard.** Hero. 6 KPIs (Courses, Active Learners, Upcoming Sessions, Pending Reviews, Completion Rate, Avg Rating). My Courses table. Upcoming Live Sessions (date blocks, Live Online/Webinar, registered). Quick Actions (Create New Course, Upload Video/Media, Start Live Session, Create Assessment). Content Production Progress 2×2. Course Performance grouped bars. Top Performing Courses. Recent Learner Interactions. Pending Tasks / Review Queue chip strip.
2. **My Courses.** KPIs + Course Directory table (category, format, enrolled, completion bar, Published/Draft/Review/Archived, last updated). Recent Course Activity, Upcoming Course Deadlines, Performance Trend, Learner Feedback Summary (4.7 + star distribution).
3. **Course Details.** Entity header + 3 stats. Icon pill tabs Overview/Curriculum/Learners/Assessments/Reviews/Analytics/Settings. Curriculum list, Enrollment Trends, Instructor Notes & Announcements (pinned), Performance Metrics, Upcoming Deadlines with red counters.
4. **Create Course.** 4-step stepper. Basic info form with counters + rich text. Cover dropzone + preview. Learning Objectives repeater. Tags chip input. Instructor / Co-instructor. Target Audience / Prerequisites. Certification toggle. Rail: live Course Preview card, Status Draft, Visibility, Completion Requirements, **Save Draft / Continue to Curriculum →**, Creation Tips, Recent Drafts.
5. **Course Builder.** Accordion modules with drag handles, lesson tables (type icons Video/Reading/Quiz/Live Session, status, edit/duplicate/delete), dashed "+ Add Module". Builder Tools grid. Lesson Type donut. Progress Snapshot. Content Checklist. Recent Edits.
6. **Module Builder.** Fields + Completion Criteria radios (all lessons / N lessons / min quiz score / all required). Lessons table. Module Checklist. Resources with upload. Rail: Module Tools, Summary, **Learner Readiness donut**, Recent Edits.
7. **Lesson Builder.** Context bar (Back to Module | Module | Lesson 3 of 5 | Prev/Next). Rich-text content. Learning objectives. Completion Settings radios with helper text. Resources table. Rail: Lesson Tools, Summary.
8. **Video Lesson Editor.** Player + Video File (Uploaded, 245 MB · MP4 · 1920×1080, Replace) + "Processing Complete". Tabs Overview/Chapters/Captions/Resources/Settings. Rail: Video Tools (Add Chapter, Upload Captions SRT/VTT, Generate Transcript), Allow Downloads / Discussion toggles.
9. **Audio Lesson Editor.** Waveform player, Transcript Preview with timestamps, Chapters/Markers table + Add Chapter.
10. **Lesson Player (instructor preview).** Playlist, tabs, Your Progress 100%, Edit Lesson / View Analytics.
11. **Live Session Analytics.** Session header (LIVE tag, Completed). 5 KPIs. Audience Engagement area + bars over time. Device Breakdown donut. Top Engagement Moments. Learner Feedback distribution. Recent Feedback. Green "Session Completed Successfully!" bar with Download Report / Share Summary.
12. **Create Assignment.** Form (due date/time, marks, type, instructions, attach). Rail: Assignment Settings toggles (late submission w/ penalty, show immediately, plagiarism check, multiple submissions), Grading Rubric + Add Rubric, Recent Assignments.
13. **Learner Submissions.** Tabs All/Graded/Pending/Late, table with marks. **Split-pane grading panel** (files, live-link preview, marks, feedback, Save as Draft / Request Revision / Submit Grade).
14. **Submission Detail.** Live website preview, feedback editor, rubric score table with total, Quick Feedback chips.
15. **Grades Submitted** confirmation.
16. **Assessment Results.** "Grading Completed – Results are final". 6 pastel KPIs. Score Distribution colored bars. Performance donut. Learner Results table + Export.
17. **Certificate Management.** KPIs, Create Certificate Template, tabs Issued/Templates/Pending Requests, table (ID PRSH-CERT-0001), live Certificate Preview + Download.
18. **Submission Review (3-pane).** Submissions list ↔ details ↔ Grade & Feedback with Quick Feedback chips + rubric select.
19. **Rubric Grading.** 3-pane with Preview / Code View / Comments and rubric table (criteria, description, max, score, feedback) + live total.
20. **Question Bank.** KPIs, pill tabs All/Draft/Approved/Archived, filters, table (type, difficulty Easy/Medium/Hard, topic, usage, status). Rail: Type donut, Topic bars, Recently Used, Tag cloud. Import Questions / Create Question.
21. **Create Question.** Type, title, rich text, options A–D with correct radio + image + delete, Add Option, Explanation. Rail: Subject/Topic, Difficulty, Tags, toggles (Question Bank / Public / Randomize), live Preview. Cancel / Save as Draft / Save Question.
22. **Question Details.** Tabs Preview/Usage/Version History, correct answer highlighted, Notes for Instructors, Used In table, Usage Analytics (correct rate, avg time, attempts), Recent Activity.
23. **Exam Builder.** Exam info (duration, marks, passing %, attempts, availability window). Collapsible draggable Sections with question tables. Add Section / Add from Bank / Create New. Rail: Exam Settings toggles (randomize, one-at-a-time, auto-submit, show result), Summary tiles, Type donut. Preview / Save Draft / **Publish Exam** (green).
24. **Exam Results & Grading Queue.** 6 KPIs, attempts table with tabs, **Manual Grading Queue** panel (per-question score "0 / 10", overall feedback, Save Draft / Finalize Grade), Score Distribution, Result Breakdown donut.

### 5.4 Organization Admin — HR-L&D (27)
Every page follows this template: **hero header → 5–6 KPI cards → [2/3 directory table | 1/3 rail: distribution donut + Recent Updates + Quick Actions 2×2] → bottom row of 3–4 insight widgets.**

1. Dashboard ("Welcome back, HR-L&D Manager 👋"; Department progress, Compliance table, Learning Plan donut, Sessions, Pending Approvals with priority, Top Departments, Announcements)
2. Employees (invitations, onboarding ring, bulk CSV import)
3. Training Programs (dark-navy sidebar variant with org switcher card)
4. Departments
5. Learning Plans (Due Soon / Overdue)
6. Courses (format Video/Blended/Live/Reading)
7. Trainers (Internal/External/Guest, ratings)
8. Sessions (Virtual/In-person/Hybrid, attendance vs target)
9. Assessments
10. Certificates (expiry tracking, verification)
11. Reports (filter bar, combo charts, Export/Schedule)
12. Announcements (channels Email/In-App, engagement)
13. Settings (org, security MFA/SSO/IP allowlist, branding, connected apps Microsoft 365/Google Workspace/Slack/Zoom/LinkedIn Learning/Salesforce, notifications)
14. Compliance & Mandatory Training (policy acknowledgements, Send Reminder, at-risk departments)
15. Feedback & Surveys
16. Skills & Competencies (**competency matrix** with Beginner/Intermediate/Advanced pills, skill gaps)
17. Enrollments & Assignments (assignment source, approve requests)
18. Career Development Paths (succession readiness)
19. Learning Calendar (Month/Week/Agenda, colored event chips, room utilization)
20. Approval Center (SLA, urgent requests)
21. Budget & Training Spend ($ KPIs, budget vs actual)
22. Vendors & Training Partners (vendor logos, renewals)
23. Roles & Access Control (**permission matrix** ✓/–)
24. Audit Reports & Exports (severity, export jobs)
25. Organization Profile (completion ring, locations, contacts)
26. Branding Settings (live preview tabs Login/Course Card/Certificate/Email, theme presets)
27. Seat Allocation & License Usage

### 5.5 Platform Admin (15)
Uses a **lighter, calmer variant**: page title can sit in the top bar with a "Platform Admin — Screen N" pill, the hero is a rounded blue-gradient banner card with a mountain and a 2-line slogan, and avatars use colored initials (AC, GT, IS…).

1. **Dashboard.** "All systems operational" green dot. KPIs (Orgs, Learners, Seats with utilization bar, Growth). System Health 2×2 (API uptime, DB latency, Storage, Workers). Org Growth chart. Seat allocation by org. Recent Organizations. Alerts & Support tabs. Transcoding Queue. Background Jobs.
2. **Organizations.** Plan pills Enterprise purple / Business blue / Growth green; seat usage "860 / 1,000" + bar; Active/Pending/Trial/Suspended; Tenant Health donut.
3. **Add Organization.** 5-step stepper: Basic Info → Admin Account → Subscription & Seats → Branding & Domain (`acme`**.proshikhon.com**, SSO SAML/OAuth) → Review. Sticky **Setup Summary** rail with estimated cost and compliance badges (GDPR, SOC 2).
4. **Organization Details.** Header actions Edit / Manage Branding / Allocate Seats / **Suspend–Deactivate**. Profile, Primary Admin, Seat Utilization, Subscription & Billing (VISA ••••4242), Usage Analytics, Tenant Health & Compliance, Users, Support Tickets.
5. **Tenant Branding.** Org selector, color pickers, typography, sidebar/button style, custom domain + DNS, email and login page branding. **Live Preview** Web/Mobile/Certificate. Validation checklist (AA contrast). Publish Branding.
6. **License / Seat Management.** Auto-Renew toggles, Seat Adjustment History "+300 seats (2,200 → 2,500)", Upgrade Requests, Renewal Alerts.
7. **User Overview.** Role pills Org Admin/Learner/Instructor/Manager, invite user.
8. **Infrastructure Health.** Service status table (Operational/Degraded/Incident/Maintenance), 30-day uptime, CPU/memory/storage sparklines, regions with flags, incidents, maintenance.
9. **Transcoding Queue.** Jobs with resolution, progress, priority, Retry Failed. Worker nodes. Output formats.
10. **Global Reports.** Cross-tenant analytics, Key Insights, Top Organizations.
11. **Support Sessions.** Ticket IDs #SS-1042, priority incl. Critical, Active Live Support with Join, Agent Workload.
12. **Audit Logs.** IP address, severity, Suspicious Activity, Compliance Snapshot.
13. **Platform Settings.** General, Security (MFA enforced, password policy, SSO, retention), Notifications, Branding Defaults, Integrations & API (API keys, webhooks, AWS S3, Cloudflare Stream), Billing & Compliance.
14. **Notifications & Alerts.** Priority, delivery channel performance Email/In-App/SMS/Webhook, Mark All Read.
15. **Billing & Revenue.** MRR $124,500, ARR $1.49M, ARPO, revenue trend, revenue by plan donut, collections vs outstanding, invoices, transactions, overdue balances, renewals.

---

## 6. Interaction & State Requirements
- **Every list:** loading skeletons, empty state (illustration + CTA), error state with retry, and a filtered "no results" state.
- **Forms:** inline validation, required markers, live character counters, disabled submit until valid, unsaved-changes guard, and success toasts ("Changes saved").
- **Sequential learning:** lessons and modules unlock in order. Locked items show 🔒 and a grey "Locked" button and are not clickable. "Go to Quiz" stays disabled until the lessons are done.
- **Quiz:** countdown timer (warn under 1 min), question navigator, flag, pause/exit with confirmation, review-before-submit, auto-submit on timeout.
- **Grading:** draft vs final, Request Revision, rubric totals auto-sum, Quick Feedback chips insert text.
- **Tables:** sorting, multi-filter, search with debounce, bulk select, row `•••` menu (View, Edit, Duplicate, Archive, Delete with confirm modal), CSV/PDF export.
- **Notifications:** unread dot, mark read on open, mark all read, per-type toggles; the bell badge stays in sync.
- **Hover/focus:** cards lift slightly, rows tint `brand-50`, visible 2px focus ring in `brand-500`.
- **Motion:** 150–200ms ease. Confetti only on success screens. Respect `prefers-reduced-motion`.

## 7. Responsive Rules
- ≥1280px: full layout (sidebar + main + right rail).
- 1024–1279px: the right rail drops below the main content and KPI rows wrap to 3.
- 768–1023px: sidebar collapses to an icon rail or drawer, and tables scroll horizontally inside their card.
- <768px: hamburger drawer, KPI cards go 2-up then 1-up, tables turn into stacked cards, the auth split becomes a single column (illustration hidden or on top), and media players go full-width.
- Keep a 16px side gutter. The page itself must never scroll horizontally.

## 8. Accessibility
WCAG 2.1 AA contrast (check pastel pills). Use semantic landmarks (`nav`, `main`, `aside`). Charts need text alternatives or a data table. All icon buttons get `aria-label`. Keyboard-navigable tabs, menus, quiz options and drag-and-drop (with a keyboard reorder fallback). Form errors are announced.

## 9. Multi-tenancy & Branding
Tenant branding (logo, primary/secondary/accent color, button style, login cover, certificate footer/signature, custom subdomain) must flow through CSS variables, so that Org/Platform branding screens restyle the app live. Keep strict role-based routing (`/learn`, `/studio`, `/org-admin`, `/platform-admin`), and show only the data of the current tenant.

## 10. Deliverables
1. `tailwind.config` theme extension + `globals.css` CSS variables for every token in §2.
2. Shared components in `components/ui/*` (Button, Card, StatCard, Pill, Tabs, DataTable, Donut, BarChart, LineChart, ProgressRing, Stepper, Dropzone, RichTextToolbar, Toggle, EmptyState, etc.).
3. Four role layouts (sidebar + top bar + footer) and the auth layout.
4. Every screen listed in §5, populated from typed mock data in `lib/mock/*`.
5. Fidelity: match the reference images in spacing, hierarchy, colors, copy and iconography. When the references disagree with each other, follow the spec in this prompt.

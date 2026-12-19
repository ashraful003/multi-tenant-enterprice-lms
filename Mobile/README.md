# Proshikhon

**Proshikhon** (প্রশিক্ষণ, "training") is a professional e-learning and training app for Bangladesh, built with Flutter.

The app has no database of its own to trust: **PostgreSQL, behind the NestJS API in `backend/`, holds all of the data** (accounts, progress, bookmarks, certificates, community, settings, company training). The phone keeps a cache so it opens at once and works offline, and everything is loaded from the server when someone signs in on a new phone. See "Where the phone app keeps its data" in `docs/PROPOSAL_IMPLEMENTATION.md`.

| On the phone | Used for |
|---|---|
| **Secure storage** | the two sign-in tokens only |
| **Hive** | a cache of the person's data and of the course list, and the outbox of changes not yet sent to the server |
| **SharedPreferences** | first launch, onboarding, remember login, language and theme (also saved to the server), the last email used |
| **SQLCipher** | watching done without a connection, until it is sent to the server |

## Run

Start the API first (`backend`: `npm run start:dev`). PostgreSQL has to be running: on this computer it is the installed server on port 5432, which starts by itself (a project-only server needs `npm run db:local -- start`). On this computer the API is on port **4100**.

```bash
flutter pub get
flutter run --dart-define=API_URL=http://10.0.2.2:4100/api/v1      # Android emulator
flutter run --dart-define=API_URL=http://<computer-address>:4100/api/v1   # a real phone on the same network
```

Without `API_URL` the app uses port 4000 (`localhost`, or `10.0.2.2` on the emulator).

**Sign in** with an account of the server, by email. Demo accounts of the development database use the password `Demo@1234`
(the login screen's one-tap button uses `niloy.debnath@example.com`). **Register** creates the account on the server; to join an
organization you then type its join code (in development: `node scripts/show-join-codes.mjs` in `backend` lists them), which the organization's admin reads from `GET /organizations/:id` (field
`joinCode`) or replaces with `POST /organizations/:id/join-code`.

```bash
flutter analyze
flutter test
# against a running API (see docs/PROPOSAL_IMPLEMENTATION.md for the join code):
flutter test test/phone_data_live_test.dart --dart-define=LIVE_API_URL=http://localhost:4100/api/v1 --dart-define=LIVE_JOIN_CODE=<code>
```

## Architecture

Clean Architecture with MVVM. Dependencies point inward:

```
UI (screens/widgets) → Riverpod (controllers = view models, providers)
   → Use cases (domain) → Repository interfaces (domain)
   → Repository implementations (data) → API client + sync engine → PostgreSQL
                                          └→ Local data sources (cache) → Hive / SharedPreferences
```

```
lib/
├── core/            constants, theme (design system), routes (GoRouter),
│                    utils, errors, shared widgets
├── domain/          entities, repository interfaces, use cases (business rules)
├── data/            Hive models + hand-written TypeAdapters (the cache), local data
│                    sources, the API client, sync engine (data/sync), repositories
├── presentation/
│   ├── controllers/ Riverpod Notifiers (view models): auth, learning, quiz,
│   │                bookmarks, notifications, settings, course query
│   ├── providers/   repository_providers.dart (composition root),
│   │                use-case providers, read providers
│   ├── screens/     one folder per feature, with its own widgets/
│   └── widgets/     widgets shared between features
├── app.dart
└── main.dart
```

Key points:

- **No Hive, SharedPreferences or network access from the UI.** Only `data/` touches storage and the API. `presentation/providers/repository_providers.dart` is the single composition root that wires data implementations to domain interfaces.
- **Business rules live in use cases.** For example, `CompleteLesson` marks the lesson done, detects when a module or course is completed, issues the certificate and adds notifications. `SubmitQuiz` scores answers, keeps the best score and passes at 60%. `SearchCourses` handles search, filter and sort. `GetDashboardData` assembles the home screen.
- **Errors.** Data sources throw `LocalStorageException` / `RecordNotFoundException`. Repositories convert these to domain `Failure`s via `guardStorage`. The UI shows them with the shared `LoadingView`, `EmptyView`, `ErrorView` and `AsyncValueView`.
- **Hive adapters are hand-written** (`data/models/*_model.dart`) in the same field-indexed format `hive_generator` produces, so fields can be added later without breaking stored data. No `build_runner` step is needed.
- **Sync.** A repository saves on the phone first, then `SyncEngine.put` queues the change in the outbox; it is sent to `PUT /me/records` and loaded back with `GET /me/records` (`data/sync/`). The newest change wins; a change waiting in the outbox is never overwritten by a load.
- **Nothing is made up on the phone.** Courses come from `GET /courses`, notifications from the API; the old demo catalogue lives in `test/fixtures/` for tests only.
- **Passwords** are checked by the server (bcrypt); the phone never stores one.

## Features

- Splash (checks onboarding and session state) → 3-page onboarding → login / register / forgot password (the server creates the reset code; it is shown on screen in development)
- Home dashboard: greeting, search, featured carousel, quick actions, continue learning, progress summary, categories, popular and recommended courses
- Courses: debounced search, category and difficulty filters, 5 sort orders, list layout on phones and grid on tablets
- Course details: stats, outcomes, audience, curriculum grouped by module, bookmark, enroll / continue / view-certificate button
- Lesson: simulated video player (play, seek, speed) or reading header; overview, notes and resources tabs; previous / next; mark as complete
- Quiz: per-question feedback and explanations, result screen with answer review, retake
- My Learning (All / In Progress / Completed / Not Started), Saved courses, Notifications (swipe to delete, mark all read)
- Certificates list and a printable-style certificate view; course-completed celebration screen
- Profile, edit profile, change password with a live strength meter
- Settings: light / dark / system theme, English / বাংলা, notifications, learning preferences, remember login, clear data on this phone (the server keeps it), About / Privacy / Terms / Help
- Responsive: bottom navigation on phones, navigation rail on tablets; content width is capped on large screens

## Notes and limitations

- **Artwork.** Course images and illustrations are drawn in code (gradients plus Material icons). `CourseThumbnail` also accepts an `assets/...` path.
- **Bangla** translation currently covers navigation and the main headings (`core/constants/app_strings.dart`). Full localisation would move to ARB files.
- Social sign-in and phone-number sign-in are not supported by the server; community needs a connection; the app has not been run on a device or emulator in this environment (code is analysed and tested on a computer against the real API).

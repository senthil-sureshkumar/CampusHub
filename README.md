# CampusHub — College Club & Society Management System

[![CI](https://github.com/senthil-sureshkumar/Campushub/actions/workflows/ci.yml/badge.svg)](https://github.com/senthil-sureshkumar/Campushub/actions/workflows/ci.yml)

CampusHub is a full-stack web app that helps a college manage its student clubs and societies in one place.
Each club's **faculty coordinator** records activities, meetings, grants and achievements and submits
quarterly reports. A college **administrator** sees every club at a glance, ranks their performance and
approves or rejects each quarterly submission.

> Internship project. All data in this repository is demo data, and no third-party logos or trademarks are used.

![CampusHub landing page](public/screenshots/landing.png)

## What it does

| | Faculty coordinator | College administrator |
|---|---|---|
| Sees | Only their own club | Every club |
| Can | Maintain vision/mission/SWOC, log activities, meetings, grants and achievements, import member lists, submit quarterly reports | View live totals and club rankings, review Q1–Q4 submissions, track grants and achievements |

**Highlights**
- Role-based access: a faculty account is bound to one club and can never read or change another club's data (enforced on the server, not just hidden in the UI)
- JWT authentication with BCrypt-hashed passwords, short-lived (15 min) access tokens and single-use, rotating refresh tokens
- Proof files (PDF, Word, Excel, images) are uploaded to the server, type-checked by content rather than file name, and readable only by the owning club and the administrator
- Quarterly review workflow: submit → pending → approved / rejected with comments → resubmit
- Verification queues for achievements, grants (applied and received), establishment year, development activities and SCOPE / MAGIC team sheets. The admin sees every club in one list, opens the attached proof, and verifies or rejects with remarks. Editing a verified record sends it back for review
- Bulk member import: the browser parses Excel, CSV, PDF and Word files, and the API saves the rows in one validated, all-or-nothing request
- Brute-force protection: five wrong passwords lock that account out of that address for 15 minutes (`429` with `Retry-After`)
- Uploaded files that nothing refers to any more are cleaned up automatically every night
- Responsive UI with a dashboard, ranking table and printable PDF reports

## Screenshots

| Admin dashboard & club ranking | Quarterly review |
|---|---|
| ![Admin rankings](public/screenshots/admin-rankings.png) | ![Quarterly review](public/screenshots/admin-review.png) |

| Achievements verification queue | Establishment year |
|---|---|
| ![Achievements queue](public/screenshots/admin-achievements.png) | ![Establishment year](public/screenshots/admin-establishment.png) |

| SCOPE / MAGIC team sheets |
|---|
| ![Society progress](public/screenshots/admin-members-progress.png) |

| Faculty home | Society activities |
|---|---|
| ![Faculty dashboard](public/screenshots/faculty-dashboard.png) | ![Activities](public/screenshots/faculty-activities.png) |

| Faculty quarterly submission |
|---|
| ![Faculty quarterly submission](public/screenshots/faculty-quarterly.png) |

| Meetings | Member lists (bulk import) |
|---|---|
| ![Meetings](public/screenshots/faculty-meetings.png) | ![Members](public/screenshots/faculty-members.png) |

| Admin members directory | Sign in |
|---|---|
| ![Admin members](public/screenshots/admin-members.png) | ![Sign in](public/screenshots/login-faculty.png) |

### On a phone

The whole app is responsive: the sidebar becomes a menu, cards stack, and the data tables keep their key columns (club, item, status, action) on screen.

| Landing | Faculty sign in | Faculty home | Activities |
|---|---|---|---|
| <img src="public/screenshots/mobile-landing.png" alt="Landing page on a phone" width="180"> | <img src="public/screenshots/mobile-login.png" alt="Faculty sign in on a phone" width="180"> | <img src="public/screenshots/mobile-faculty-home.png" alt="Faculty home on a phone" width="180"> | <img src="public/screenshots/mobile-activities.png" alt="Activities on a phone" width="180"> |

| Quarterly review | Admin home | Achievements queue | SCOPE / MAGIC sheets |
|---|---|---|---|
| <img src="public/screenshots/mobile-quarterly.png" alt="Quarterly review on a phone" width="180"> | <img src="public/screenshots/mobile-admin-home.png" alt="Admin home on a phone" width="180"> | <img src="public/screenshots/mobile-achievements.png" alt="Achievements queue on a phone" width="180"> | <img src="public/screenshots/mobile-progress.png" alt="Society progress on a phone" width="180"> |

## Architecture

```
 React 19 + TypeScript (Vite)            Spring Boot 3 (Java 17)              Database
┌─────────────────────────────┐  REST  ┌───────────────────────────┐        ┌────────────┐
│ Pages: Faculty · Admin      │ ─────► │ Controllers (REST + auth) │  JPA   │ H2 (dev)   │
│ Zustand stores + API client │  JWT   │ Spring Security (JWT)     │ ─────► │ PostgreSQL │
│ Tailwind + shadcn/ui        │ ◄───── │ Services / repositories   │        │ (prod)     │
└─────────────────────────────┘        └───────────────────────────┘        └────────────┘
                                          Flyway migrations · JUnit tests
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), Zustand, React Router, Recharts, Framer Motion |
| File handling | SheetJS, PapaParse, pdf.js, Mammoth, Tesseract.js, jsPDF |
| Backend | Java 17, Spring Boot 3, Spring Security (JWT), Spring Data JPA, Flyway, Bean Validation, springdoc (Swagger) |
| Database | H2 in memory for development, PostgreSQL for production |
| Tooling | Maven, Docker / docker-compose, JUnit 5 + MockMvc, Vitest + Testing Library, ESLint, GitHub Actions |
| Hosting | Cloudflare Workers (static assets) for the frontend |

## Getting started

Run the API and the frontend in two terminals:

```bash
# 1. Backend — http://localhost:8080 (Swagger UI at /swagger-ui.html)
cd backend
mvn spring-boot:run

# 2. Frontend — http://localhost:5173
npm install
npm run dev
```

The frontend calls the API at `VITE_API_URL` (default `http://localhost:8080`, see `.env.example`).
More detail, including the Docker + PostgreSQL setup, is in [`backend/README.md`](backend/README.md).

**Demo logins** (seeded by the backend's `dev` profile only):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campushub.local` | `Admin@12345` |
| Faculty (one per club) | `faculty.csc@campushub.local` (also `rac`, `elx`, `aif`, `csy`, `wit`, `ecell`, `pmc`, `lds`, `sus`, `swc`, `soc`) | `Faculty@12345` |

A faculty account is bound to one club, so there is no club picker on the faculty login.

## Tests

```bash
cd backend && mvn test     # 32 integration tests: auth, refresh tokens, rate limiting, role access, per-club isolation,
                           # validation, file access control, pagination, admin verification, quarterly review
npm test                   # 67 frontend tests: API client (token refresh), stores, mappers, file helpers, pages
npm run lint               # ESLint
npm run build              # type-check + production build
```

GitHub Actions runs lint, tests and builds for both halves on every push (`.github/workflows/ci.yml`).

## Project layout

```
backend/                     Spring Boot API
  src/main/java/com/triumph/
    domain/                  JPA entities (society-owned records, review status, users, tokens)
    repository/              Spring Data repositories
    security/                JWT, refresh tokens, login rate limiter, current-user helper
    storage/                 file storage, content sniffing, orphan clean-up
    web/                     controllers, DTOs, error handling
  src/main/resources/db/migration/   Flyway migrations V1 to V4
src/                         React app
  pages/Faculty, pages/Admin, pages/Login, pages/Landing
  store/                     Zustand stores; every change is written through to the API
  lib/                       API client (token refresh), file helpers, admin review hook
```

## Design notes

- **One source of truth.** Everything a faculty member enters is saved through the API. The browser keeps a copy only so the UI is instant and works while the request is in flight; a failed request rolls the change back with an error message.
- **Verification is part of the data model.** Records the admin verifies carry a status, remarks and a timestamp, and any faculty edit resets them to pending.
- **Uploads** are stored on local disk (a Docker volume in compose) behind `FileStorageService`. Running several API instances needs shared storage, and the rate limiter's counters are per instance too.
- **Behind a reverse proxy**, configure forwarded headers so the login limiter sees the client's address rather than the proxy's.

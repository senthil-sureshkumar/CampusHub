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
- Bulk member import: the browser parses Excel, CSV, PDF and Word files, and the API saves the rows in one validated, all-or-nothing request
- Responsive UI with a dashboard, ranking table and printable PDF reports

## Screenshots

| Admin dashboard & club ranking | Quarterly review |
|---|---|
| ![Admin rankings](public/screenshots/admin-rankings.png) | ![Quarterly review](public/screenshots/admin-review.png) |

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

<p align="center"><img src="public/screenshots/landing-mobile.png" alt="Mobile layout" width="280"></p>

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
cd backend && mvn test     # 22 integration tests: auth and refresh tokens, role access, per-club isolation,
                           # validation, file access control, pagination, quarterly review flow
npm test                   # 56 frontend tests: API client (token refresh), stores, mappers, file helpers, pages
npm run lint               # ESLint
npm run build              # type-check + production build
```

GitHub Actions runs lint, tests and builds for both halves on every push (`.github/workflows/ci.yml`).

## What is connected to the API

| Area | Status |
|---|---|
| Login, JWT access + refresh tokens, logout, change password | API |
| Vision/mission, SWOC, establishment year (with proof file) | API |
| Activities, meetings, grants, achievements | API (optimistic UI, rolled back on error) |
| Minutes of meeting, development activities, records | API |
| MAGIC and SCOPE teams (with photos) | API |
| Student and staff member lists, bulk import from a parsed file, clear all | API |
| Proof files (activities, grants, achievements, MOM, records, team photos, quarterly reports) | API, stored on the server |
| Quarterly reports: faculty submit, admin approve / reject | API |
| Admin members directory, dashboard stats and club ranking | API |
| Admin report pages (grants, achievements, establishment years, development activities, member progress) | Not connected yet: these still read the browser-only demo store |

## Roadmap
- [x] API for student and staff members (with bulk import)
- [x] API for MOM, development activities, teams and records
- [x] File uploads (local disk or a mounted volume; swap `FileStorageService` for S3 in production)
- [x] Faculty UI to submit quarterly reports
- [x] DTOs, pagination, refresh tokens
- [x] CI pipeline and frontend tests
- [ ] Admin read endpoints so the admin report pages use real data instead of the browser demo store
- [ ] Object storage (S3) backend and cleanup of orphaned uploads
- [ ] Rate limiting on login
- [ ] End-to-end browser tests in CI

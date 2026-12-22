# CampusHub — College Club & Society Management System

A web portal for colleges to manage student clubs and societies. Each club's
faculty coordinator records activities, meetings, members and grants, and
submits quarterly reviews. College administrators review submissions, track
progress across all clubs and generate consolidated reports.

> Internship project. All data in this repository is demo data and no
> third-party logos or trademarks are used.

## Features

**Faculty / club coordinator**
- Vision & mission, SWOC analysis, establishment details
- Activities (events, workshops, webinars, symposiums) and development activities
- Meetings and minutes of meeting (MOM), with Google Calendar links
- Student and staff member lists (bulk import from Excel, CSV, PDF or DOCX)
- Office-bearer teams, grants, achievements and document records
- Quarterly (Q1–Q4) report submission and PDF export

**Admin**
- Dashboard with club ranking and status overview
- Per-club quarterly review (approve / reject with comments)
- Consolidated views of grants, achievements, events, members and reports

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix), Zustand, React Router, Recharts, Framer Motion |
| File handling | SheetJS, PapaParse, pdf.js, Mammoth, Tesseract.js, jsPDF |
| Backend | Java 17, Spring Boot 3, Spring Security (JWT), Spring Data JPA, Flyway, H2 / PostgreSQL — see [`backend/`](backend) |
| Hosting | Cloudflare Workers (static assets) |

## Getting started

Run the API and the frontend (two terminals):

```bash
# 1. Backend — http://localhost:8080 (Swagger UI at /swagger-ui.html)
cd backend
mvn spring-boot:run

# 2. Frontend — http://localhost:5173
npm install
npm run dev
```

The frontend calls the API at `VITE_API_URL` (default `http://localhost:8080`, see `.env.example`).

Demo logins (seeded by the backend's `dev` profile only):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campushub.local` | `Admin@12345` |
| Faculty (one per club) | `faculty.csc@campushub.local` (also `rac`, `elx`, `aif`, `csy`, `wit`, `ecell`, `pmc`, `lds`, `sus`, `swc`, `soc`) | `Faculty@12345` |

A faculty account is bound to one club, so there is no club picker on the faculty login.

## What is connected to the API

| Area | Status |
|---|---|
| Login, JWT sessions, change password | API |
| Vision/mission, SWOC, establishment year | API |
| Activities, meetings, grants, achievements | API (optimistic UI, rolled back on error) |
| Admin dashboard stats and club ranking | API |
| Quarterly review (approve / reject) | API |
| Members, MOM, development activities, SCOPE/MAGIC teams, records, uploaded proofs | Still stored in the browser only |

## Roadmap
- [ ] API for members (with bulk import), MOM, development activities, teams and records
- [ ] File uploads to object storage (proofs are not sent to the server yet)
- [ ] Faculty UI to submit quarterly reports (the endpoint exists)
- [ ] DTOs, pagination, refresh tokens
- [ ] CI pipeline and frontend tests

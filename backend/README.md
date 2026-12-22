# CampusHub API

Spring Boot 3 / Java 17 REST API for the CampusHub club management portal.

## Run locally (H2 in-memory, demo data)

```bash
mvn spring-boot:run
```

- API: http://localhost:8080
- Swagger UI: http://localhost:8080/swagger-ui.html
- H2 console: http://localhost:8080/h2-console (JDBC URL `jdbc:h2:mem:triumph`, user `sa`)

The `dev` profile seeds demo users (development only):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campushub.local` | `Admin@12345` |
| Faculty | `faculty.csc@campushub.local` (also `rac`, `elx`, `aif`) | `Faculty@12345` |

Override with `SEED_ADMIN_PASSWORD` / `SEED_FACULTY_PASSWORD`.

## Run with PostgreSQL (Docker)

```bash
cp .env.example .env   # then edit the values
docker compose up --build
```

Uses the `prod` profile: no seed data, schema managed by Flyway, secrets from the environment.

## Tests

```bash
mvn test
```

32 integration tests cover login, login rate limiting, refresh-token rotation and reuse detection, admin verification queues, orphan-file clean-up, role-based access, per-society data isolation, validation errors, file upload access control, pagination and the quarterly review flow. They run against H2 and write uploads to `target/test-uploads`.

## API overview

Send `Authorization: Bearer <access token>` from `POST /api/auth/login`. Access tokens last 15 minutes; renew them with the refresh token.

| Area | Endpoints | Role |
|---|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout` (public); `GET /api/auth/me`, `POST /api/auth/change-password` | any |
| Faculty CRUD | `/api/faculty/{activities,meetings,grants,achievements,mom,development-activities,records}`: `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | FACULTY |
| Members | `/api/faculty/{student-members,staff-members}`: same CRUD, plus `POST /bulk` (up to 5000 validated rows in one transaction; one invalid row rejects the whole import) and `DELETE` to clear the list | FACULTY |
| Teams | `GET/PUT/DELETE /api/faculty/teams/{MAGIC,SCOPE}`: up to 5 seats, one per role letter | FACULTY |
| Faculty profile | `GET/PUT /api/faculty/society` (vision, mission, SWOC, establishment year and proof) | FACULTY |
| Files | `POST /api/files` (multipart, returns a `key`); `GET /api/files/{key}` | upload: FACULTY; download: owning club or ADMIN |
| Quarterly | `GET /api/faculty/quarters`, `POST /api/faculty/quarters/{Q1..Q4}/submit` with `{fileName, fileKey}` | FACULTY |
| Admin | `GET /api/admin/stats`, `/societies` (with member counts), `/societies/{id}`, `/societies/{id}/quarters` | ADMIN |
| Admin directory | `GET /api/admin/student-members`, `/api/admin/staff-members` (grouped by society id) | ADMIN |
| Quarterly review | `POST /api/admin/societies/{id}/quarters/{Q1..Q4}/review` | ADMIN |
| Verification queues | `GET /api/admin/{achievements,development-activities,establishment}`, `GET /api/admin/grants?type=APPLIED\|RECEIVED`, `GET /api/admin/member-reports?category=MAGIC_MEMBERS\|SCOPE_MEMBERS` | ADMIN |
| Decide | `POST /api/admin/reviews/{achievements,grants,development-activities,member-reports,establishment}/{id}` with `{status: VERIFIED\|REJECTED, remarks}` | ADMIN |

**Pagination.** The list endpoints return every row by default. Add `?page=0&size=20` (size 1 to 200) to page; the response body is still a plain array and the totals come in the `X-Total-Count` and `X-Total-Pages` headers.

**Verification.** Achievements, grants, development activities, SCOPE/MAGIC team sheets and each club's establishment year have a review status (`PENDING`, `VERIFIED`, `REJECTED`) with remarks and a timestamp. A faculty edit puts the record back to `PENDING`.

**Login protection.** After `APP_LOGIN_MAX_FAILURES` (default 5) wrong passwords for one account from one address within `APP_LOGIN_WINDOW_MINUTES` (default 15), `POST /api/auth/login` answers `429` with a `Retry-After` header. A correct login clears the count.

**Configuration.** `JWT_SECRET` (required in `prod`), `JWT_EXPIRATION_MINUTES` (default 15), `JWT_REFRESH_DAYS` (default 7), `UPLOAD_DIR` (default `./uploads`; docker-compose mounts a volume at `/data/uploads`), `CORS_ALLOWED_ORIGINS`.

## Design notes

- **Tenant isolation:** faculty are bound to one society. The society is always taken from the authenticated user, never from the request body, and every lookup is scoped by it (see `SocietyCrudController`).
- **DTOs:** controllers accept and return records from `Dtos.java`, never entities, so a client cannot set ids, owners or other internal fields.
- **Auth:** stateless JWT access tokens, BCrypt password hashes, role checks in `SecurityConfig`. Refresh tokens are random, stored only as SHA-256 hashes, single use, and rotated on every refresh. Presenting an already-used token revokes all of that user's sessions, and changing the password does too.
- **Files:** stored under random names, with the type decided by sniffing the content (SVG, HTML and executables are refused). Downloads are scoped to the owning club or an admin and sent with `nosniff` and a sandboxing CSP. A record that references a file key is rejected unless that file belongs to the same club.
- **Schema:** versioned with Flyway (`src/main/resources/db/migration`); Hibernate only validates.

## Operations

- **File clean-up:** a nightly job (`app.upload-cleanup-cron`, default 03:30) deletes uploads that no record refers to and that are more than 24 hours old, so replaced proofs and abandoned uploads do not pile up.
- **Scaling out:** uploads and the login limiter's counters live on the instance. Use shared storage and a shared counter store before running more than one.
- **Reverse proxy:** set `server.forward-headers-strategy=framework` only behind a proxy you control, so the limiter sees real client addresses.

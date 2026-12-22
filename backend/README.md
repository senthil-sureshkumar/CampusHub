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

22 integration tests cover login, refresh-token rotation and reuse detection, role-based access, per-society data isolation, validation errors, file upload access control, pagination and the quarterly review flow. They run against H2 and write uploads to `target/test-uploads`.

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
| Review | `POST /api/admin/societies/{id}/quarters/{Q1..Q4}/review` | ADMIN |

**Pagination.** The list endpoints return every row by default. Add `?page=0&size=20` (size 1 to 200) to page; the response body is still a plain array and the totals come in the `X-Total-Count` and `X-Total-Pages` headers.

**Configuration.** `JWT_SECRET` (required in `prod`), `JWT_EXPIRATION_MINUTES` (default 15), `JWT_REFRESH_DAYS` (default 7), `UPLOAD_DIR` (default `./uploads`; docker-compose mounts a volume at `/data/uploads`), `CORS_ALLOWED_ORIGINS`.

## Design notes

- **Tenant isolation:** faculty are bound to one society. The society is always taken from the authenticated user, never from the request body, and every lookup is scoped by it (see `SocietyCrudController`).
- **DTOs:** controllers accept and return records from `Dtos.java`, never entities, so a client cannot set ids, owners or other internal fields.
- **Auth:** stateless JWT access tokens, BCrypt password hashes, role checks in `SecurityConfig`. Refresh tokens are random, stored only as SHA-256 hashes, single use, and rotated on every refresh. Presenting an already-used token revokes all of that user's sessions, and changing the password does too.
- **Files:** stored under random names, with the type decided by sniffing the content (SVG, HTML and executables are refused). Downloads are scoped to the owning club or an admin and sent with `nosniff` and a sandboxing CSP. A record that references a file key is rejected unless that file belongs to the same club.
- **Schema:** versioned with Flyway (`src/main/resources/db/migration`); Hibernate only validates.

## Known gaps / next steps
- Uploads go to local disk. For several instances, move `FileStorageService` to S3 or similar, and delete orphaned files.
- Admin read endpoints for other clubs' activities, grants and achievements (the admin report pages still use browser demo data).
- Rate limiting on login.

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

Integration tests cover login, role-based access, per-society data isolation, validation errors and the quarterly review flow.

## API overview

Send `Authorization: Bearer <token>` from `POST /api/auth/login`.

| Area | Endpoints | Role |
|---|---|---|
| Auth | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password` | any |
| Faculty CRUD | `/api/faculty/{activities,meetings,grants,achievements}` — `GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` | FACULTY |
| Members | `/api/faculty/{student-members,staff-members}` — same CRUD as above, plus `POST /bulk` (import up to 5000 validated rows in one transaction; any invalid row rejects the whole import) and `DELETE` (clear the list) | FACULTY |
| Faculty profile | `GET/PUT /api/faculty/society` (vision, mission, SWOC) | FACULTY |
| Quarterly | `GET /api/faculty/quarters`, `POST /api/faculty/quarters/{Q1..Q4}/submit` | FACULTY |
| Admin | `GET /api/admin/stats`, `/societies` (includes member counts), `/societies/{id}`, `/societies/{id}/quarters` | ADMIN |
| Admin directory | `GET /api/admin/student-members`, `/api/admin/staff-members` (grouped by society id) | ADMIN |
| Review | `POST /api/admin/societies/{id}/quarters/{Q1..Q4}/review` | ADMIN |

## Design notes

- **Tenant isolation:** faculty are bound to one society. The society is always taken from the authenticated user, never from the request body, and every lookup is scoped by it (see `SocietyCrudController`).
- **Auth:** stateless JWT, BCrypt password hashes, role checks in `SecurityConfig`.
- **Schema:** versioned with Flyway (`src/main/resources/db/migration`); Hibernate only validates.

## Known gaps / next steps
- Entities are returned directly from the CRUD endpoints; introduce DTOs.
- File upload endpoint (proofs are currently stored as file names only).
- MAGIC/SCOPE teams, MOM, development activities.
- Pagination, rate limiting on login, refresh tokens.

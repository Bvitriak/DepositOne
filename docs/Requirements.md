# Requirements and implementation

This document maps the assignment requirements to their implementation in DepositOne.

## Tools

| Requirement | Implementation |
| --- | --- |
| Backend (Python, Flask, FastAPI) | Core uses FastAPI, and Supporting uses Flask |
| Frontend (HTML, CSS, JavaScript) | Static [frontend pages](../frontend) with browser scripts compiled from strict TypeScript |
| Database (PostgreSQL 18) | The `postgres:18` image in [docker-compose.yml](../docker-compose.yml) |

## Functional requirements

### Web application that implements the project idea

The application tracks depositors, deposits, and contracts and provides
analytics, reports, and repayment plans. [ANNOTATION.md](ANNOTATION.md)
describes the idea, and [UserGuide.md](UserGuide.md) covers the workflows.

### User registration and login with JWT

- Registration and login are implemented in [auth_service.py](../backend/supporting/services/auth_service.py) and exposed through [auth_routes.py](../backend/supporting/routes/auth_routes.py).
- Both services issue or verify `HS256` JWTs with a one-hour lifetime. [supporting/utils/auth.py](../backend/supporting/utils/auth.py), [core/utils/auth.py](../backend/core/utils/auth.py)
- The database stores bcrypt password hashes.

### At least three related entities normalized to third normal form

The main entities are `depositors`, `deposits`, and `contracts`. The schema
also includes `countries`, `currencies`, and `users`. The schema meets third
normal form (3NF). [Database.md](Database.md) explains the design.

### Fallback responses when services are unavailable

- Database unavailable – `503 {"error": "database unavailable", "fallback": true}`. [core/utils/db.py](../backend/core/utils/db.py), [supporting/utils/db.py](../backend/supporting/utils/db.py)
- Unhandled error – `500 {"error": "internal server error", "fallback": true}`. [main.py](../backend/core/main.py), [app.py](../backend/supporting/app.py)
- The frontend displays fallback states such as `Service Unavailable`, `N/A`, and built-in About text.

### Two services on different frameworks

1. Core / Business (FastAPI) handles business logic and the main entities.
2. Supporting (Flask) provides a JSON API gateway for reports, analytics, authentication, and notifications.

[Architecture.md](Architecture.md) describes the service boundaries.

### Search, filters, sorting, and pagination in database queries

Repositories use `ILIKE`, `WHERE`, an `ORDER BY` allowlist, `LIMIT` and
`OFFSET`, and a separate count query. [Database.md](Database.md) includes examples.

### CRUD module

The Core services and repositories implement full CRUD for depositors,
deposits, and contracts. [Api.md](Api.md) lists the endpoints.

### User entity with user_name and password_hash fields

The `users` table contains `username` and `password_hash`. [Database.md](Database.md)

### Route protection for unauthenticated users

- Supporting uses the `token_required` decorator.
- Core uses the `require_user` dependency.
- Registration, login, password reset, `/api/about`, and `/api/hash/{str}` are public routes.

### SQL-only data access

Repositories in `backend/*/repositories` use parameterized SQL queries through psycopg.
The assignment requires SQL without an ORM.

### Primary and standby replication

PostgreSQL uses physical streaming replication from the primary `db` container
to the standby `db_replica` container. [master/replication.sh](../database/master/replication.sh)
and [replica/entrypoint.sh](../database/replica/entrypoint.sh) configure replication.
[Database.md](Database.md) describes the setup.

### Dashboard endpoint with Highcharts charts

The protected `/dashboard` page renders charts with Highcharts.
[dashboard.ts](../frontend/js/dashboard/dashboard.ts), [dashboard.html](../frontend/pages/dashboard/dashboard.html)

### Protected user profile with a token renewal button

Nginx serves the profile page at `/<username>`. The page loads data from the
protected `GET /api/profile` endpoint. The **Release Token** button calls
`POST /api/profile/token`. [profile.ts](../frontend/js/profile/profile.ts)

### About endpoints for HTML and JSON

`/about` serves the custom project description page.
[about.html](../frontend/pages/about/about.html)

`/api/about` serves JSON from [about.json](../backend/supporting/about.json).
[about_service.py](../backend/supporting/services/about_service.py)

### String hashing endpoint

`/api/hash/{str}` returns `{"request": ..., "result": ...}` with a SHA-256 hash.
[hash_service.py](../backend/supporting/services/hash_service.py)

## Full-stack developer tasks

| Task | Implementation |
| --- | --- |
| User interfaces (HTML, CSS, browser scripts) | [frontend/](../frontend) |
| Web frameworks | FastAPI (Core), Flask (Supporting) |
| Browser and server communication | [js/shared/request.ts](../frontend/js/shared/request.ts), Nginx |
| Server logic and APIs | Controllers, Services, and Routes |
| Database access | Repositories and [init.sql](../database/init.sql) |
| Technology stack selection | [ANNOTATION.md](ANNOTATION.md) |
| Frontend and backend integration design | [Architecture.md](Architecture.md) |
| Code quality across layers | Shared layered structure and straightforward code |

## Database engineer tasks

| Task | Implementation |
| --- | --- |
| Schema design, normalization, and relationships | [Database.md](Database.md), [init.sql](../database/init.sql) |
| Complex queries, procedures, and triggers | Age validation function and trigger, and report aggregates |
| Query optimization and indexing | Indexes for sorting and filtering |
| Replication setup | Primary and standby replication scripts in [database/](../database) |

## Repository organization and Git

| Requirement | Implementation |
| --- | --- |
| `main` branch with a README | [English README](../README.md) |
| `dev` branch for integration | The `dev` branch integrates changes |
| `feature/<username>/<task-name>` branches | Example `feature/bvitriak/backend` |
| `release/vX.Y` branches | Format documented in [CONTRIBUTING](../.github/CONTRIBUTING.md) |
| One logical change per commit | See [CONTRIBUTING](../.github/CONTRIBUTING.md) |
| English commit messages in `<type>: <short description>` format | Examples include `feat`, `fix`, `docs`, and `refactor` |

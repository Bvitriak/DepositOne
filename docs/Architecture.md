# Architecture

DepositOne consists of a static frontend, an Nginx gateway, two layered backend
services, and a replicated PostgreSQL database. This document describes their
responsibilities, how requests move between them, and how they handle failures.

## System overview

The browser connects to Nginx on port 8080. Nginx serves the frontend files and
proxies `/api/*` requests to the appropriate service. Core (FastAPI, port 8002)
and Supporting (Flask, port 8001) read and write PostgreSQL data. The primary
database on port 5432 replicates to a read-only standby on port 5433.

The five containers are defined in [docker-compose.yml](../docker-compose.yml).

- `frontend` serves the static files and proxies API requests through Nginx.
- `core` runs the main business service on FastAPI.
- `supporting` runs the Supporting service on Flask.
- `db` runs the primary PostgreSQL database.
- `db_replica` runs the read-only standby.

## Backend services

The assignment requires two services built on different frameworks. DepositOne
divides their responsibilities as follows.

### Core / Business (FastAPI, port 8002)

Core implements the business rules for the main entities.

- CRUD for depositors, deposits, and contracts.
- Country and currency reference data.
- Calculation of deposit terms, accrued interest, and interest at maturity.
- Portfolio summary (`/api/portfolio`).
- Repayment plans and payment priorities (`/api/plans`).

The entry point is [backend/core/main.py](../backend/core/main.py). The
application registers FastAPI routers and uses the `require_user` dependency on
protected routes.

### Supporting (Flask, port 8001)

Supporting provides a JSON API gateway for reports, analytics, authentication,
and notifications.

- Registration, login, and password reset (`/api/register`, `/api/login`, `/api/reset-password/*`).
- User profile and token renewal (`/api/profile`, `/api/profile/token`).
- Dashboard data structure (`/api/dashboard`).
- Reports and cash flow (`/api/reports`, `/api/reports/cash-flow`).
- Notifications (`/api/notifications`).
- Project description (`/api/about`), API directory (`/api/apis`), and string hashing (`/api/hash/{str}`).

The entry point is [backend/supporting/app.py](../backend/supporting/app.py).
Flask Blueprints register the routes, and the `token_required` decorator
protects routes that require authentication.

## Backend layers

Both services use five layers. Requests pass through Routes, Controllers,
Services, Repositories, and Models. Each layer has a distinct responsibility.

| Layer | Responsibility |
| --- | --- |
| Routes | Define URLs and HTTP methods, apply authentication, and provide database connections |
| Controllers | Read request bodies and parameters, check required fields, and set response status codes |
| Services | Enforce business rules, validate values, calculate results, and serialize responses |
| Repositories | Run SQL queries against PostgreSQL through psycopg without an ORM |
| Models | Define data classes for table rows and aggregates |

The depositor feature in Core spans these files.

- [routes/depositor_routes.py](../backend/core/routes/depositor_routes.py)
- [controllers/depositor_controller.py](../backend/core/controllers/depositor_controller.py)
- [services/depositor_service.py](../backend/core/services/depositor_service.py)
- [repositories/depositor_repository.py](../backend/core/repositories/depositor_repository.py)
- [models/depositor.py](../backend/core/models/depositor.py)

## Request flow

Creating a deposit with `POST /api/deposits` follows these steps.

1. The browser sends the request with the `Authorization: Bearer <token>` header.
2. Nginx matches the `/api/deposits` prefix and proxies the request to Core.
3. The route verifies the token through `require_user` and opens a database connection through `get_connection`.
4. The controller builds the payload from the request body and checks required fields.
5. The service checks that the depositor and currency exist, validates the amount, interest rate, and dates, and calls the repository.
6. The repository runs an `INSERT` and returns the new record.
7. The service serializes the record, adds calculated fields, and returns it to the controller.
8. The controller responds with JSON and status `201`.

## Nginx gateway and routing

The rules in [nginx.conf](../nginx.conf) serve the static frontend and proxy
`/api/*` requests to the appropriate service.

- Core receives `/api/depositors`, `/api/countries`, `/api/deposits`, `/api/currencies`, `/api/contracts`, `/api/plans`, and `/api/portfolio`.
- Supporting receives all other requests that begin with `/api/`.

Page routes are defined as follows.

- `/about` serves the project description page.
- `/dashboard` serves the dashboard.
- `/<username>` serves the profile page and matches `^/[a-zA-Z0-9_]+$`.
- Status codes `404` and `5xx` redirect to the error page with the code as a query parameter.

## Frontend and backend integration

The TypeScript compiler emits classic browser scripts into `dist/js/`. Docker
copies the built frontend into the Nginx image. Shared logic lives in
[frontend/js/shared](../frontend/js/shared).

- `request.ts` wraps `fetch`, adds the access token, redirects to login on
  `401`, and handles network failures.
- `list.ts` provides shared search, sorting, filtering, pagination, and a fallback state.
- `layout.ts` provides the shared header, menu, and footer.
- `language.ts` switches the interface between English and Russian.
- `currency.ts` and `format.ts` handle currency selection and formatting.

The browser stores the access token in `localStorage` and sends it with each
protected request.

## JWT authentication and route protection

- Supporting issues JWTs at registration and sign-in. Tokens use `HS256` and
  expire after one hour.
- Both services read the signing secret from the `JWT_SECRET` environment variable.
- The database stores bcrypt password hashes.
- Protected routes verify the `Authorization: Bearer <token>` header.
  Supporting uses the `token_required` decorator, and Core uses the `require_user` dependency.
- Public routes include registration, login, password reset, `/api/about`, and `/api/hash/{str}`.

[Api.md](Api.md) lists the endpoints and their authentication requirements.

## Fallback responses

The application gives consistent responses when a database or service is unavailable.

Backend behavior

- If a database connection fails, both services return
  `503 {"error": "database unavailable", "fallback": true}`.
- Unhandled errors return `500 {"error": "internal server error", "fallback": true}`.

Frontend behavior

- A failed list request displays "Service Unavailable" in place of the records.
- The dashboard, profile, and reports display `N/A` for missing values.
- The project description page displays built-in fallback text when `/api/about` is unavailable.
- Network errors and `5xx` responses lead to the error page with the corresponding code.

## Infrastructure and local setup

- The [Dockerfile](../Dockerfile) defines a multi-stage build with the
  `frontend`, `supporting`, and `core` targets.
- [docker-compose.yml](../docker-compose.yml) defines the containers, health
  checks, and data volumes.
- The `.env` file sets environment variables. Use [.env.example](../.env.example) as the template.

| Service | Internal port | Published port |
| --- | --- | --- |
| frontend (Nginx) | 80 | 8080 |
| core (FastAPI) | 8002 | 8002 |
| supporting (Flask) | 8001 | 8001 |
| db (primary) | 5432 | 5432 |
| db_replica (standby) | 5432 | 5433 |

## Database replication

PostgreSQL uses physical streaming replication from the primary database
(`db`) to the read-only standby (`db_replica`).

1. During initialization, the primary creates the `replicator` role with
   replication privileges and adds an access rule in `pg_hba.conf`.
   [database/master/replication.sh](../database/master/replication.sh)
2. The primary starts with `wal_level=replica`, `max_wal_senders=10`, and
   `max_replication_slots=10`.
3. On its first startup, the replica waits for the primary, runs
   `pg_basebackup --wal-method stream --write-recovery-conf`, and starts in
   standby mode. [database/replica/entrypoint.sh](../database/replica/entrypoint.sh)

[Database.md](Database.md) describes the schema, indexes, triggers, and queries.

## Repository structure

- `backend/core` contains the Core service (FastAPI), with controllers, models,
  repositories, routes, services, utils, `config.py`, `database.py`, and `main.py`.
- `backend/supporting` contains the Supporting service (Flask) with the same
  layers, plus `about.json` and `app.py`.
- `database` contains `init.sql`, `seed.sql`, `master/replication.sh`, and `replica/entrypoint.sh`.
- `frontend` contains assets, CSS, browser scripts, pages, and `index.html`.
- `docs` contains the project documentation.
- `.github` contains CI workflows, templates, and policies.
- `docker-compose.yml`, `Dockerfile`, and `nginx.conf` define the infrastructure.

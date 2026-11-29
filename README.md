![DepositOne](frontend/assets/img/thumbnail.png)

# DepositOne

[Project website](https://bvitriak.github.io/DepositOne/) · [Run the full app locally](#quick-start)

**DepositOne** is a full-stack application for bank staff to manage depositors, deposits, and contracts, analyze portfolios, report on cash flow, and schedule repayments.

Author: Bogdan Vitriak, group OKBI-204B, Moscow Technology Institute.

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Frontend checks](#frontend-checks)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [Ports](#ports)
- [Seed data](#seed-data)
- [Verify replication](#verify-replication)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Design](#design)
- [Branches and commits](#branches-and-commits)
- [Documentation](#documentation)
- [License](#license)

## Features

- Staff registration and sign-in with JWT authentication.
- Create, read, update, and delete depositors, deposits, and contracts.
- Database-level search, filtering, sorting, and pagination.
- Automatic calculation of deposit terms, accrued interest, and total interest.
- Amount conversion to USD, EUR, or RUB.
- Analytics dashboard at `/dashboard` with Highcharts.
- Cash flow and depositor returns reports.
- Repayment plans with schedules and priorities.
- User profiles at `/<username>` with JWT renewal.
- Public project information at `/about` (HTML) and `/api/about` (JSON), plus a hashing endpoint at `/api/hash/{str}`.
- Fallback responses when the database or a service is unavailable.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, CSS, TypeScript, Highcharts |
| Core service | Python, FastAPI (business logic) |
| Supporting service | Python, Flask (API gateway, reports, authentication) |
| Database | PostgreSQL 18 with primary–replica replication |
| Authentication | JWT (HS256) |
| Data access | SQL via psycopg |
| Infrastructure | Docker, Docker Compose, Nginx |

## Architecture

The application runs in five containers. Nginx (port 8080) serves static assets and proxies requests under `/api/`. The Core service (FastAPI, port 8002) and the Supporting service (Flask, port 8001) use PostgreSQL with a primary on port 5432 and a read-only replica on port 5433. Both services use layers for routes, controllers, services, repositories, and models.

- Core (FastAPI) handles depositors, deposits, contracts, reference data, portfolios, and repayment plans.
- Supporting (Flask) handles authentication, profiles, reports, notifications, the dashboard, project information, and hashing.

See [Architecture](docs/Architecture.md) for details.

## Frontend checks

Use Node.js 24 or newer for local frontend work. Docker Compose builds the same static files in its frontend image.

```sh
npm ci
npm run typecheck
npm run lint
npm test
```

`npm run build` writes the deployable HTML, CSS, assets, and browser scripts to `dist/`.

## Quick start

Use Docker Compose to build and run the full application locally.

### 1. Install Docker

Install Docker and Docker Compose. Docker Desktop includes both and must be running if you use it. Check the installed versions.

```bash
docker --version
docker compose version
```

### 2. Clone the repository

```bash
git clone https://github.com/Bvitriak/DepositOne.git
cd DepositOne
```

### 3. Create the environment file

```bash
cp .env.example .env
```

Compose uses this file to configure PostgreSQL and the application services.

### 4. Configure the environment

Replace every `change-me` value in `.env` with a local value. See [Environment variables](#environment-variables) for each setting.

```dotenv
POSTGRES_DB=depositone
POSTGRES_USER=depositone
POSTGRES_PASSWORD=<local database password>
REPLICATION_PASSWORD=<local replication password>
JWT_SECRET=<generated signing secret>
```

Generate a random value for `JWT_SECRET` with this command.

```bash
openssl rand -hex 32
```

### 5. Build and start

```bash
docker compose up --build
```

On the first run, Compose builds the images, starts the primary database, and loads the schema and sample data from `init.sql` and `seed.sql`. The replica takes a base backup with `pg_basebackup` and starts in standby mode. Allow one to two minutes and watch the logs until the services are ready.

### 6. Open the application

Open `http://localhost:8080`, create an account, and sign in.

### Useful commands

```bash
docker compose up --build -d   # Start in the background
docker compose ps              # Show container status
docker compose logs -f         # Follow service logs
docker compose down            # Stop the stack
docker compose down -v         # Stop the stack and delete its database volumes
```

## Environment variables

Use [.env.example](.env.example) as the template for `.env`.

| Variable | Purpose |
| --- | --- |
| POSTGRES_DB | Database name |
| POSTGRES_USER | Database user |
| POSTGRES_PASSWORD | Database user password |
| REPLICATION_PASSWORD | Replication role password |
| JWT_SECRET | JWT signing secret shared by the services |

## Ports

| Service | Host port | Purpose |
| --- | --- | --- |
| frontend (Nginx) | 8080 | Web UI and API gateway |
| core (FastAPI) | 8002 | Business logic |
| supporting (Flask) | 8001 | Supporting service |
| db (primary) | 5432 | Primary database |
| db_replica (standby) | 5433 | Read-only replica |

## Seed data

On first startup, [database/seed.sql](database/seed.sql) adds an `admin` user (`admin@depositone.com`) with a bcrypt password hash, five depositors, six deposits, and three contracts. Register your own account to sign in.

## Verify replication

```bash
# Check active replication connections on the primary
docker compose exec db psql -U depositone -d depositone -c "SELECT client_addr, state FROM pg_stat_replication;"

# Check that the replica is in recovery mode
docker compose exec db_replica psql -U depositone -d depositone -c "SELECT pg_is_in_recovery();"
```

## Project structure

- `backend/core` – Core service (FastAPI) with controllers, services, repositories, routes, and models.
- `backend/supporting` – Supporting service (Flask) with the same layers.
- `database` – schema, indexes, reference data, sample data, and replication scripts.
- `frontend` – HTML, CSS, TypeScript, and assets.
- `docs` – project documentation.
- `.github` – CI, templates, and policies.
- `docker-compose.yml`, `Dockerfile`, and `nginx.conf` – local infrastructure.

## Requirements

The full requirements matrix is in [Requirements](docs/Requirements.md).

- Two backend services using different frameworks – FastAPI for Core and Flask for Supporting.
- Three related entities – depositors, deposits, and contracts – in a schema normalized to 3NF.
- Registration, sign-in, and route protection with JWT.
- Direct SQL access through psycopg.
- Database-level search, filtering, sorting, and pagination.
- CRUD operations for the main entities.
- PostgreSQL primary–replica replication.
- Routes at `/dashboard`, `/<username>`, `/about`, `/api/about`, and `/api/hash/{str}`.
- Fallback responses during outages.

## Design

The interface design is available in Figma Community. [DepositOne in Figma](https://www.figma.com/community/file/1683550893869879528)

## Branches and commits

- `main` contains the stable project and README.
- `dev` integrates completed changes.
- `feature/<username>/<task-name>` branches off `dev` for individual tasks and merges back into `dev`.
- `release/vX.Y.Z` is used to prepare a release.

Keep each commit focused on one logical change. Use English commit messages in the form `<type>: <short description>`, with types such as `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `seed`, and `test`. See [Contributing](.github/CONTRIBUTING.md).

## Documentation

- [Project overview](docs/ANNOTATION.md)
- [Requirements and implementation](docs/Requirements.md)
- [Architecture](docs/Architecture.md)
- [Database](docs/Database.md)
- [API reference](docs/Api.md)
- [User guide](docs/UserGuide.md)

## License

[MIT](LICENSE)

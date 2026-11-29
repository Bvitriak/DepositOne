# Project overview

## About the project

**DepositOne** is a full-stack web application for managing bank deposits,
developed as a student project by Bogdan Vitriak (group OKBI-204B) for the
Moscow Technology Institute.

The application is an internal platform for bank operators and analysts. It
covers the full deposit agreement workflow, from creating a customer record to
generating a repayment schedule and reviewing portfolio analytics.

## Problem

Small finance departments often track deposits in separate spreadsheets.
Customer details, deposit amounts, interest rates, and signed contracts are
stored separately and have no links between them. This creates several problems.

- Customer details are duplicated across records.
- Interest and deposit terms are calculated inconsistently.
- Staff cannot quickly assess the portfolio or upcoming payments.
- Staff must manually find contracts awaiting signature.

## Proposed solution

DepositOne connects three main entities in a single data model.

1. A **depositor** is a customer record with passport and contact details.
2. A **deposit** is an opened bank deposit that belongs to a single depositor.
3. A **contract** is an agreement for exactly one deposit.

Each deposit belongs to a depositor, and each contract belongs to one deposit.
Repayment plans and reports use the deposit amount, interest rate, and term.
This model removes duplication and gives calculations one source of truth.

The application builds these workflows on top of the data model.

- **Dashboard** provides a portfolio summary and charts.
- **Reports** show cash flow and depositor returns.
- **Return Plan** shows scheduled repayments and their priorities.
- **Notifications** show upcoming repayments and contracts awaiting signature.

## Application features

- Employee registration and sign-in with JWT issuance.
- Create, read, update, and delete operations for depositors, deposits, and contracts.
- Search, filtering, sorting, and pagination in database queries.
- Automatic calculation of deposit terms, accrued interest, and interest at maturity.
- Conversion of amounts into the selected currency (USD, EUR, or RUB).
- Dashboard with Highcharts pie charts.
- Reports on cash flow by period and depositor returns.
- Public project description page and a utility endpoint for hashing strings.
- Fallback responses when a database or service is unavailable.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML, CSS, JavaScript, Highcharts |
| Core service | Python, FastAPI |
| Supporting service | Python, Flask |
| Database | PostgreSQL 18 with physical streaming replication |
| Authentication | JWT |
| Data access | SQL without an ORM |
| Infrastructure | Docker, Docker Compose, Nginx |

## Project roles

The project covers two roles.

- **Full-stack developer** designs the interfaces, backend logic, and APIs,
  integrates the frontend and backend, selects the stack, and checks code
  quality across all layers.
- **Database engineer** designs the schema and relationships, normalizes the
  data, writes complex queries and triggers, and configures indexes and replication.

The other files in [docs](.) cover the architecture, database, API, and user workflows.

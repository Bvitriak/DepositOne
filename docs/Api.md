# API Reference

All responses use JSON. Protected endpoints require the `Authorization: Bearer <token>` header. The endpoint list is available on the API page and through `GET /api/apis`.

## Base URLs

- Nginx gateway (recommended) at `http://localhost:8080/api/...`.
- Core service directly at `http://localhost:8002/api/...`.
- Supporting service directly at `http://localhost:8001/api/...`.

## Status Codes and Fallback Responses

| Status | Meaning |
| --- | --- |
| 200 | Success |
| 201 | Resource created |
| 400 | Validation failed or data is incomplete |
| 401 | Token is missing, invalid, or expired |
| 404 | Resource not found |
| 409 | Conflict due to a duplicate or a deletion restriction |
| 500 | Internal error with body `{"error": ..., "fallback": true}` |
| 503 | Database unavailable with body `{"error": ..., "fallback": true}` |

## Supporting Service (Flask, Port 8001)

| Method | Path | Authentication | Description |
| --- | --- | --- | --- |
| POST | /api/register | None | Register a user and return a token |
| POST | /api/login | None | Sign in and return a token |
| POST | /api/reset-password/check | None | Check the account before resetting its password |
| POST | /api/reset-password/confirm | None | Save the new password |
| GET | /api/about | None | Return project information from about.json |
| GET | /api/hash/{str} | None | Return the SHA-256 hash of a string |
| GET | /api/dashboard | JWT | Return the base dashboard data |
| GET | /api/apis | JWT | List the available endpoints |
| GET | /api/notifications | JWT | List upcoming payments and contracts awaiting signature |
| GET | /api/profile | JWT | Return the current user's profile |
| POST | /api/profile/token | JWT | Issue a new access token |
| GET | /api/reports | JWT | Report by depositor with search, sorting, and pagination |
| GET | /api/reports/cash-flow | JWT | Return cash flow by period |

## Core Service (FastAPI, Port 8002)

All endpoints require a JWT.

### Depositors

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/depositors | List depositors with search, sorting, and pagination |
| POST | /api/depositors | Create a depositor record |
| GET | /api/depositors/options | List depositor options for dropdowns |
| GET | /api/depositors/{id} | Get one depositor record |
| PUT | /api/depositors/{id} | Update a depositor record |
| DELETE | /api/depositors/{id} | Delete a depositor with no deposits |

### Deposits

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/deposits | List deposits with search, filtering, sorting, and pagination |
| POST | /api/deposits | Open a new deposit |
| GET | /api/deposits/options | List deposit options for contract forms |
| GET | /api/deposits/stats | Return counts and totals by status and currency |
| GET | /api/deposits/{id} | Get one deposit with its calculated term and interest |
| PUT | /api/deposits/{id} | Update deposit details |
| DELETE | /api/deposits/{id} | Delete a deposit with no contract |

### Contracts

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/contracts | List contracts with search, filtering, sorting, and pagination |
| POST | /api/contracts | Create a contract for a deposit |
| GET | /api/contracts/{id} | Get one contract with its deposit details |
| PUT | /api/contracts/{id} | Update contract terms |
| DELETE | /api/contracts/{id} | Delete a contract |

### Repayment Plans

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/plans | List repayment plans with search and pagination |
| GET | /api/plans/summary | Return monthly totals and priority payments |
| GET | /api/plans/{deposit_id} | Get the repayment plan and schedule for one deposit |

### Other Core Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/portfolio | Return portfolio and contract activity totals |
| GET | /api/countries | List countries for depositor forms |
| GET | /api/currencies | List currencies for deposit forms |

## Common List Parameters

List endpoints accept query parameters.

| Parameter | Meaning |
| --- | --- |
| search | Case-insensitive search term |
| sort | Sort key, with options specific to each list |
| order | `asc` or `desc` |
| page | Page number, starting at 1 |
| page_size | 10, 25, or 50 items per page |
| status | Status filter for deposits and contracts |
| currency | Display currency for amounts in reports and summaries, either USD, EUR, or RUB |

A list response contains an array of items and the fields `total`, `page`, `pages`, and `page_size`.

## Required Endpoints

### Registration and Login

```
POST /api/register
{ "username": "operator", "email": "op@example.com", "password": "secret" }
-> 201 { "access_token": "<JWT>" }

POST /api/login
{ "email": "op@example.com", "password": "secret" }
-> 200 { "access_token": "<JWT>" }
```

### User Profile at `/<username>` and Token Renewal

The protected `/<username>` page redirects visitors without a token to the login page. It loads data through the protected `GET /api/profile` endpoint. The **Release Token** button calls `POST /api/profile/token` to issue a new JWT.

```
GET /api/profile           (JWT)
-> 200 {
  "account_id": "U-0001",
  "nickname": "admin",
  "email": "admin@depositone.com",
  "status": "Active",
  "created": "18.09.2026",
  "last_visit": "20.09.2026"
}

POST /api/profile/token    (JWT)
-> 200 { "access_token": "<new JWT>" }
```

### Project Information at `/about` and `/api/about`

The `/about` route serves a styled HTML page. The `/api/about` route returns JSON loaded from [backend/supporting/about.json](../backend/supporting/about.json).

```
GET /api/about
-> 200 {
  "name": "DepositOne",
  "summary": "...",
  "description": "...",
  "author": "Bogdan Vitriak",
  "group": "OKBI-204B",
  "organization": "Moscow Technology Institute",
  "version": "1.1.0",
  "license": "MIT",
  "stack": [ ... ],
  "features": [ ... ]
}
```

### String Hash at `/api/hash/{str}`

The endpoint accepts a string and returns its SHA-256 hash.

```
GET /api/hash/hello
-> 200 {
  "request": "hello",
  "result": "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
}
```

### Analytics Dashboard at `/dashboard`

The protected `/dashboard` page renders charts with Highcharts. It gets its data from `GET /api/dashboard`, `GET /api/deposits/stats`, and `GET /api/depositors`.

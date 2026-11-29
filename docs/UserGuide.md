# User Guide

This guide covers the DepositOne interface and its workflows.

## Start the Application and Sign In

1. Start the project with Docker Compose by following the [README](../README.md).
2. Open `http://localhost:8080`.
3. On the home page, select **Get Started** to register or **Welcome Back** to sign in.

After you sign in, the browser stores your access token. Protected pages redirect you to the login page if the browser has no token.

## Interface Settings

- **Language**. Switch between English and Russian on your profile page. Your choice applies to the entire interface.
- **Currency**. Select USD, EUR, or RUB on your profile page. The server converts amounts at a fixed exchange rate.

## Home Page

The home page introduces the dashboard, depositors, deposits, contracts, reports, and repayment plans. The navigation menu and footer link to these sections and to the About, API, and Support pages.

## Registration, Login, and Password Reset

- **Registration**. Enter your username, email, and password. After registration, the app issues an access token and opens the workspace.
- **Login**. Enter your email and password. Select the eye icon to show or hide the password.
- **Password reset**. The app checks for an account using the email address. You can then set a new password.

## Dashboard

Sign in to open `/dashboard`. The page shows the following information.

- Summary cards for the total number of depositors, total deposits, active deposits, portfolio value, and accrued interest.
- Highcharts pie charts for deposits by status and portfolio value by currency.
- A list of top depositors with links to their records.

If a service is unavailable, the affected figures appear as `N/A`.

## Depositors (Depositor)

- **List**. Search by name, email, country, address, or date of birth. Sort by creation date, name, country, or date of birth. Choose 10, 25, or 50 results per page.
- **Create**. Enter the first and last names, date of birth using the calendar, country, passport number, tax identification number (TIN), phone, email, and address. Depositors must be at least 18 years old. The passport number, TIN, and email must each be unique.
- **Record**. View and edit the depositor's details. The page also shows the active deposit count and record creation date. Deletion is available only when the depositor has no deposits.

## Deposits (Deposit)

- **List**. Search by depositor name, deposit number, status, currency, or amount. Filter by **Active**, **Pending**, **Closed**, or **Blocked**. Sort by creation date, depositor name, amount, interest rate, or end date. Use pagination to browse results.
- **Create**. Select a depositor and currency. Enter the status, amount, interest rate (0–100), and start and end dates. The end date must be later than the start date.
- **Record**. See the calculated term in months, interest accrued to date, interest at maturity, and the amount due. You can delete a deposit only if it has no contract.

## Contracts (Contract)

- **List**. Search by contract number, deposit number, depositor name, signing status, or date. Filter by **Signed**, **Pending**, or **Rejected**. Use sorting and pagination to browse results.
- **Create**. Select a deposit, then enter the contract date, signing status, description, and special conditions. Each deposit can have one contract. The app generates the contract number.
- **Record**. View the contract and related deposit details. Edit or delete the contract from this page.

## Reports (Report)

The page shows cash flow and reports by depositor.

- Cash flow cards show opening balance, inflow, outflow, and net cash flow for today, the month, the year, and five years.
- The searchable depositor report list shows the number of deposits, total amount, and income for each depositor.

Amounts use your selected currency.

## Repayment Plans (Return Plan)

- **Plan list**. Browse active deposits with their payout dates, amounts due, and interest rates. Use search, sorting, and pagination.
- **Summary**. See the total amount due this month, the number of repayments, the liquidity reserve, and payments due tomorrow or this week. The priority list highlights deposits with the nearest payout dates.
- **Plan details**. View the monthly accrual schedule with capitalization and the total repayment amount.

## Profile at `/<username>`

Sign in to open your profile at `/<username>`.

- The profile card shows your account ID, nickname, email, status, creation date, and last sign-in date.
- The portfolio summary shows portfolio figures and contract activity.
- The settings area contains the language and currency switches.
- Select **Release Token** to issue a new JWT or **Copy** to copy it to the clipboard. The new token becomes active immediately.

## About

The `/about` page shows the project description, features, technology stack, author, group, organization, version, and license. It loads data from `/api/about` and displays built-in text if the service is unavailable.

## API Page

The API page lists application endpoints with their HTTP methods, paths, modules, services, and authentication requirements. Select an endpoint path to copy it.

## Support

The public support form prepares an email to the support address. Select **Send Ticket** to open it in your email client. The form has no separate backend.

## Error Page

The error page displays the status code from the `?code=` query parameter. The app opens this page after a `404` or `5xx` response. Forms display validation errors (`4xx`) directly.

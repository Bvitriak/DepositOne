# Database

DepositOne uses PostgreSQL 18 and runs SQL directly through psycopg. [database/init.sql](../database/init.sql) defines the schema, indexes, trigger, and reference data. [database/seed.sql](../database/seed.sql) adds sample data.

## Entities and Relationships

The database has six tables. Three store the main entities (`depositors`, `deposits`, and `contracts`), two hold reference data (`countries` and `currencies`), and one stores user accounts (`users`).

- `depositors.country_id -> countries.id` – Each depositor has one country.
- `deposits.depositor_id -> depositors.id` – Each deposit belongs to one depositor.
- `deposits.currency_id -> currencies.id` – Each deposit has one currency.
- `contracts.deposit_id -> deposits.id` – Each contract references one deposit. The `UNIQUE` constraint allows at most one contract per deposit.
- `depositors.created_by`, `deposits.created_by`, and `contracts.created_by` reference `users.id` for the user who created each record.

## Table Definitions

### users

The user entity requires a `username` and a `password_hash`.

| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | PRIMARY KEY |
| username | TEXT | UNIQUE, NOT NULL |
| email | TEXT | UNIQUE, NOT NULL |
| password_hash | TEXT | NOT NULL (bcrypt hash) |
| status | TEXT | NOT NULL, DEFAULT 'Active' |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |
| last_visit_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

### countries (Reference Table)

| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | PRIMARY KEY |
| name | TEXT | UNIQUE, NOT NULL |

### currencies (Reference Table)

| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | PRIMARY KEY |
| code | TEXT | UNIQUE, NOT NULL |

### depositors

| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | PRIMARY KEY |
| first_name | TEXT | NOT NULL |
| last_name | TEXT | NOT NULL |
| date_of_birth | DATE | NOT NULL, age checked by trigger |
| country_id | INTEGER | NOT NULL, FK -> countries(id) |
| passport | TEXT | UNIQUE, NOT NULL |
| tin | TEXT | UNIQUE, NOT NULL (tax identification number) |
| phone | TEXT | NOT NULL |
| email | TEXT | UNIQUE, NOT NULL |
| address | TEXT | NOT NULL |
| created_by | INTEGER | FK -> users(id) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

### deposits

| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | PRIMARY KEY |
| depositor_id | INTEGER | NOT NULL, FK -> depositors(id) |
| currency_id | INTEGER | NOT NULL, FK -> currencies(id) |
| status | TEXT | NOT NULL (Active, Pending, Closed, and Blocked in the app) |
| amount | NUMERIC(15,2) | NOT NULL, CHECK (amount > 0) |
| interest_rate | NUMERIC(5,2) | NOT NULL, CHECK (0..100) |
| start_date | DATE | NOT NULL |
| end_date | DATE | NOT NULL, CHECK (end_date > start_date) |
| created_by | INTEGER | FK -> users(id) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

### contracts

| Column | Type | Constraints |
| --- | --- | --- |
| id | SERIAL | PRIMARY KEY |
| deposit_id | INTEGER | NOT NULL, UNIQUE, FK -> deposits(id) |
| contract_date | DATE | NOT NULL |
| signing_status | TEXT | NOT NULL (Signed, Pending, and Rejected in the app) |
| description | TEXT | NOT NULL |
| special_conditions | TEXT | NOT NULL |
| created_by | INTEGER | FK -> users(id) |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT now() |

## Normalization

The schema is in third normal form (3NF).

First normal form (1NF). Each table has a primary key, and its attributes store atomic values without repeating groups. For example, a depositor's first and last names are stored in separate columns.

Second normal form (2NF). The table is in 1NF, and every non-key attribute depends on the entire primary key. Each primary key consists of a single surrogate `id` column (`SERIAL`), so partial dependencies are impossible. Foreign keys link each record to shared country and currency reference data.

Third normal form (3NF). The table is in 2NF and has no transitive dependencies between non-key attributes. `countries` stores country names and `currencies` stores currency codes. The entity tables reference those values through `depositors.country_id` and `deposits.currency_id`. The service layer or queries calculate derived values such as deposit terms, interest, and record numbers as needed.

## Indexes

The indexes support the application's sorting and filtering queries.

```sql
-- depositors
CREATE INDEX depositors_created_at_index ON depositors (created_at DESC);
CREATE INDEX depositors_country_id_index ON depositors (country_id);

-- deposits
CREATE INDEX deposits_created_at_index ON deposits (created_at DESC);
CREATE INDEX deposits_depositor_id_index ON deposits (depositor_id);
CREATE INDEX deposits_status_index ON deposits (status);
CREATE INDEX deposits_start_date_index ON deposits (start_date);
CREATE INDEX deposits_end_date_index ON deposits (end_date);

-- contracts
CREATE INDEX contracts_created_at_index ON contracts (created_at DESC);
CREATE INDEX contracts_signing_status_index ON contracts (signing_status);
```

- Indexes on `created_at DESC` speed up the default list order.
- Indexes on the `country_id` and `depositor_id` foreign keys speed up joins.
- Indexes on `status`, `signing_status`, `start_date`, and `end_date` speed up filtering and queries for reports and repayment plans.

The unique constraints on `username`, `email`, `passport`, `tin`, and `contracts.deposit_id` also create unique indexes.

## Age Validation Trigger

A PL/pgSQL function and a `BEFORE INSERT OR UPDATE` trigger enforce a minimum depositor age of 18.

```sql
CREATE FUNCTION check_depositor_age() RETURNS trigger AS $$
BEGIN
    IF NEW.date_of_birth > CURRENT_DATE - INTERVAL '18 years' THEN
        RAISE EXCEPTION 'depositor must be at least 18 years old';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER depositors_min_age
    BEFORE INSERT OR UPDATE ON depositors
    FOR EACH ROW
    EXECUTE FUNCTION check_depositor_age();
```

The service layer checks the rule to give users immediate feedback. The trigger enforces it in the database.

## Database Constraints

- `amount > 0` – The deposit amount must be positive.
- `interest_rate BETWEEN 0 AND 100` – The interest rate must be within the allowed range.
- `end_date > start_date` – The end date must be later than the start date.
- `contracts.deposit_id UNIQUE` – A deposit can have at most one contract.
- Each depositor's `passport`, `tin`, and `email` must be unique.

## Search, Filtering, Sorting, and Pagination

SQL handles these operations.

- Search uses case-insensitive `ILIKE` conditions across multiple columns.
- Filters use the deposit status or contract signing status.
- An allowlist limits the columns and directions accepted by `ORDER BY`.
- Pagination uses `LIMIT` and `OFFSET` with a separate query for the total row count. Page sizes are 10, 25, and 50.

The following query searches and paginates depositor records.

```sql
SELECT d.id, d.first_name, d.last_name, d.date_of_birth, d.country_id, c.name,
       d.passport, d.tin, d.phone, d.email, d.address, d.created_at
FROM depositors d
JOIN countries c ON c.id = d.country_id
WHERE (d.first_name || ' ' || d.last_name) ILIKE %s
   OR d.email ILIKE %s
   OR c.name ILIKE %s
ORDER BY d.created_at DESC
LIMIT %s OFFSET %s;
```

The query binds all values through `%s` parameters.

## Portfolio Report Query Example

The depositor report sums principal and income from active deposits. It converts amounts to rubles with a `CASE` expression on the currency code and calculates income using simple interest.

```sql
SELECT dep.id, dep.first_name, dep.last_name,
       count(d.id),
       COALESCE(sum(d.amount * CASE c.code
              WHEN 'USD' THEN 87 WHEN 'EUR' THEN 100 WHEN 'RUB' THEN 1 ELSE 1 END), 0),
       COALESCE(sum(d.amount * CASE c.code
              WHEN 'USD' THEN 87 WHEN 'EUR' THEN 100 WHEN 'RUB' THEN 1 ELSE 1 END
              * d.interest_rate / 100 * (d.end_date - d.start_date) / 365), 0)
FROM depositors dep
JOIN deposits d   ON d.depositor_id = dep.id
JOIN currencies c ON c.id = d.currency_id
WHERE d.status = 'Active'
GROUP BY dep.id, dep.first_name, dep.last_name
ORDER BY 5 DESC
LIMIT %s OFFSET %s;
```

The cash flow endpoint (`/api/reports/cash-flow`) calculates several periods in one query with `sum(...) FILTER (WHERE ...)`.

## Currency Conversion

Amounts are stored in the deposit's original currency. SQL converts them to rubles at fixed rates for comparison and aggregation (1 USD = 87 RUB, 1 EUR = 100 RUB, and 1 RUB = 1 RUB). The service layer converts the result to the user's selected currency.

## Reference and Sample Data

The reference tables contain 27 countries and three currencies (USD, EUR, and RUB).

`seed.sql` adds the `admin` user (`admin@depositone.com`) with a bcrypt password hash, five depositors, six deposits across several currencies and statuses, and three contracts with Signed, Pending, and Rejected statuses.

## Primary and Replica

The database uses PostgreSQL physical streaming replication.

The primary's setup script creates the replication role and configures authentication. [database/master/replication.sh](../database/master/replication.sh)

```bash
psql ... <<-EOSQL
    CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD '$REPLICATION_PASSWORD';
EOSQL
echo "host replication replicator all scram-sha-256" >> "$PGDATA/pg_hba.conf"
```

The `db` container starts with `wal_level=replica`, `max_wal_senders=10`, and `max_replication_slots=10`.

The replica starts through its own entrypoint. [database/replica/entrypoint.sh](../database/replica/entrypoint.sh)

```bash
if [ ! -s "$PGDATA/PG_VERSION" ]; then
    until pg_isready --host db ...; do sleep 2; done
    rm -rf "${PGDATA:?}"/*
    PGPASSWORD="$REPLICATION_PASSWORD" pg_basebackup --host db --username replicator \
        --pgdata "$PGDATA" --wal-method stream --write-recovery-conf --progress
fi
exec docker-entrypoint.sh postgres
```

On its first start, the replica waits for the primary, takes a base backup, and starts as a read-only standby. The replica's external port is 5433.

Run the following commands to verify replication after startup.

```bash
# List replication connections on the primary.
docker compose exec db psql -U depositone -d depositone -c "SELECT client_addr, state FROM pg_stat_replication;"

# Expect true on the replica, which runs in read-only recovery mode.
docker compose exec db_replica psql -U depositone -d depositone -c "SELECT pg_is_in_recovery();"
```

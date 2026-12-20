-- Synthetic ledger for PostgreSQL. Tables are scoped to this session.
CREATE TEMP TABLE account(id integer PRIMARY KEY, name text NOT NULL);
INSERT INTO account SELECT n, 'Account ' || n FROM generate_series(1,201) AS n;

CREATE TEMP TABLE movement(
  id integer PRIMARY KEY,
  account_id integer NOT NULL REFERENCES account(id),
  booked_at timestamp NOT NULL,
  amount_cents integer NOT NULL,
  status text NOT NULL
);
INSERT INTO movement
SELECT n, 1 + (n-1)%200,
       timestamp '2025-01-01' + ((n-1)/400) * interval '1 hour',
       CASE WHEN n%7=0 THEN -1 ELSE 1 END * (1000 + (n*37)%12000),
       CASE WHEN n%11=0 THEN 'pending' ELSE 'posted' END
FROM generate_series(1,40000) AS n;
ANALYZE movement;

SELECT id, booked_at, amount_cents
FROM movement WHERE account_id = 42
ORDER BY booked_at DESC, id DESC LIMIT 5;

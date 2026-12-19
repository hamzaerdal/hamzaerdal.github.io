-- PostgreSQL | Örnek hesap hareketleri. Yalnızca bu oturumda var olan geçici tablolar.
CREATE TEMP TABLE hesap(id integer PRIMARY KEY, ad text NOT NULL);
INSERT INTO hesap SELECT n, 'Hesap ' || n FROM generate_series(1,201) AS n;

CREATE TEMP TABLE hareket(
  id integer PRIMARY KEY,
  hesap_id integer NOT NULL REFERENCES hesap(id),
  zaman timestamp NOT NULL,
  kurus integer NOT NULL,
  durum text NOT NULL
);
INSERT INTO hareket
SELECT n, 1 + (n-1)%200,
       timestamp '2025-01-01' + ((n-1)/400) * interval '1 hour',
       CASE WHEN n%7=0 THEN -1 ELSE 1 END * (1000 + (n*37)%12000),
       CASE WHEN n%11=0 THEN 'bekliyor' ELSE 'tamam' END
FROM generate_series(1,40000) AS n;
ANALYZE hareket;

-- Sonraki adımlarda bu indeksi açıp kapatın.
-- CREATE INDEX son_hareket ON hareket(hesap_id, zaman DESC, id DESC);
-- EXPLAIN (ANALYZE, BUFFERS) SELECT id, zaman, kurus FROM hareket
-- WHERE hesap_id = 42 ORDER BY zaman DESC, id DESC LIMIT 5;

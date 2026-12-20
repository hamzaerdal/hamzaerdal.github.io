import { PGlite } from "/pg/index.js";
const db = new PGlite("memory://");
const ready = (async () => {
  const r = await fetch("/ornekler/ledger.sql");
  if (!r.ok) throw Error("Örnek veri okunamadı.");
  await db.exec(await r.text());
})();
self.onmessage = async ({ data: { query, index } }) => {
  try {
    await ready;
    await db.exec(
      index
        ? "CREATE INDEX IF NOT EXISTS movement_account_recent ON movement(account_id,booked_at DESC,id DESC)"
        : "DROP INDEX IF EXISTS movement_account_recent",
    );
    const plan = await db.query(
      "EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) " + query,
    );
    const details = plan.rows[0]["QUERY PLAN"][0];
    const nodes = [];
    function walk(p, depth = 0) {
      nodes.push([
        depth,
        p["Node Type"],
        p["Actual Rows"],
        p["Rows Removed by Filter"] || 0,
        p["Index Name"] || "",
      ]);
      for (const child of p.Plans || []) walk(child, depth + 1);
    }
    walk(details.Plan);
    const result = await db.query(query, [], { rowMode: "array" });
    postMessage({
      nodes,
      ms: details["Execution Time"],
      columns: result.fields.map((f) => f.name),
      rows: result.rows.map((row) =>
        row.map((x) =>
          x instanceof Date
            ? x.toISOString().slice(0, 16).replace("T", " ")
            : (x ?? "NULL"),
        ),
      ),
    });
  } catch (e) {
    postMessage({ error: e.message });
  }
};

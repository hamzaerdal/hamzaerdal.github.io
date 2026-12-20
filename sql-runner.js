import { PGlite } from "/pg/index.js";
self.onmessage = async ({ data: { code, seed } }) => {
  try {
    const database = new PGlite("memory://");
    if (seed) {
      const response = await fetch("/ornekler/ledger.sql");
      if (!response.ok) throw Error("ledger.sql: HTTP " + response.status);
      await database.exec(await response.text());
    }
    const results = await database.exec(code, { rowMode: "array" });
    const cell = (value) =>
      value == null
        ? "NULL"
        : value instanceof Date
          ? value.toISOString()
          : typeof value === "object"
            ? JSON.stringify(value)
            : String(value);
    const blocks = results.map(({ rows, fields }, index) => {
      if (!fields?.length) return "#" + (index + 1) + "   OK";
      const lines = rows.slice(0, 250).map((row) => row.map(cell));
      const titles = fields.map((field) => field.name);
      const sizes = titles.map((name, i) =>
        Math.min(
          70,
          Math.max(name.length, ...lines.map((row) => row[i].length)),
        ),
      );
      const format = (row) =>
        row.map((item, i) => item.padEnd(sizes[i])).join("  │  ");
      return [
        format(titles),
        sizes.map((n) => "─".repeat(n)).join("──┼──"),
        ...lines.map(format),
        lines.length + " / " + rows.length + " rows",
      ].join("\n");
    });
    postMessage({ output: blocks.join("\n\n").slice(0, 60000) });
  } catch (error) {
    const position = Number(error.position);
    postMessage({
      error: [error.code, error.message, error.detail, error.hint]
        .filter(Boolean)
        .join("\n"),
      line: position ? code.slice(0, position - 1).split("\n").length : 0,
    });
  }
};

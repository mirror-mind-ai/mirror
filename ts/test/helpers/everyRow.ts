// Every row of every table, as one string: how a test shows that a refusal, a
// preview, or a help flag wrote nothing to the database.
//
// The FTS shadow tables are left out. They are the search index's own pages,
// and they move whenever the rows they index do.

import { DatabaseSync } from "node:sqlite";

export function everyRow(dbPath: string): string {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'memories_fts%' ORDER BY name",
      )
      .all()
      .map((row) => String(row.name));
    return JSON.stringify(
      tables.map((table) => [table, db.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all()]),
      (_key, value) => (typeof value === "bigint" ? Number(value) : value),
    );
  } finally {
    db.close();
  }
}

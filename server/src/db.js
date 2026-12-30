// PostgreSQL. With DATABASE_URL a normal server is used, without it
// an embedded PostgreSQL (PGlite) starts, so nothing has to be installed.
import fs from 'node:fs';
import path from 'node:path';

const schema = fs.readFileSync(path.join(import.meta.dirname, 'schema.sql'), 'utf8');

export async function openDb({ url, dir } = {}) {
  let db;
  if (url) {
    const { default: pg } = await import('pg');
    pg.types.setTypeParser(1082, (v) => v); // keep dates as YYYY-MM-DD
    const pool = new pg.Pool({ connectionString: url });
    db = { query: (q, p) => pool.query(q, p), exec: (q) => pool.query(q), close: () => pool.end() };
  } else {
    const { PGlite, types } = await import('@electric-sql/pglite');
    if (dir) fs.mkdirSync(path.dirname(dir), { recursive: true });
    const lite = await PGlite.create({ dataDir: dir, parsers: { [types.DATE]: (v) => v } });
    db = { query: (q, p) => lite.query(q, p), exec: (q) => lite.exec(q), close: () => lite.close() };
  }
  await db.exec(schema);
  return db;
}

// Real dates of the 2026-2027 academic calendar for the third year.
export async function seedCalendars(db) {
  const { rows } = await db.query('SELECT count(*)::int AS n FROM calendars');
  if (rows[0].n) return;
  for (const c of [
    [3, 'Fall', '2026-09-07', 10, [5, 10], '2026-11-16', '2026-11-28'],
    [3, 'Winter', '2026-12-07', 10, [5, 10], '2027-02-15', '2027-02-27'],
  ]) await db.query('INSERT INTO calendars (study_year, trimester, start, weeks, control_weeks, exam_start, exam_end) VALUES ($1,$2,$3,$4,$5,$6,$7)', c);
}

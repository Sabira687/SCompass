// Core scenario: upload -> reading -> review -> calendar.
// Sign-in and roles (B-02) are not here yet, so index.js listens on localhost only.
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { openPdf, createReader } from './reading.js';
import { extractItems } from './extract.js';
import { estimate } from './dates.js';

const MAX_SIZE = 10 * 1024 * 1024;
const fail = (status, message) => Object.assign(new Error(message), { status });
const toCalendar = (r) => r.cal_start && {
  start: r.cal_start, weeks: r.weeks, controlWeeks: r.control_weeks,
  exams: { start: r.exam_start, end: r.exam_end }, breaks: r.breaks,
};

export function createApp(db, { extract = extractItems } = {}) {
  const app = express();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SIZE, files: 1 } });
  let queue = Promise.resolve(); // syllabi are read one at a time
  app.use(express.json());

  async function readSyllabus(id, courseId) {
    let reader;
    try {
      const { rows: [file] } = await db.query('SELECT content FROM syllabi WHERE id=$1', [id]);
      const pdf = await openPdf(file.content);
      await db.query('UPDATE syllabi SET pages=$2 WHERE id=$1', [id, pdf.numPages]);
      reader = await createReader();
      const pages = [];
      for (let n = 1; n <= pdf.numPages; n++) {
        pages.push(await reader.readPage(pdf, n));
        await db.query('UPDATE syllabi SET pages_done=$2 WHERE id=$1', [id, n]);
      }
      const items = await extract(pages);
      for (const it of items) {
        const { rows: [row] } = await db.query(
          'INSERT INTO items (course_id, syllabus_id, title, type, points, attestation, calculated, quote, page) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
          [courseId, id, it.title, it.type, it.points, it.attestation, it.calculated, it.quote, it.page]);
        await db.query('INSERT INTO deadlines (item_id, kind, week, quote, page) VALUES ($1,$2,$3,$4,$5)', [row.id, 'submission', it.week, it.weekQuote, it.weekPage]);
        if (it.defenceWeek) await db.query('INSERT INTO deadlines (item_id, kind, week, quote, page) VALUES ($1,$2,$3,$4,$5)', [row.id, 'defence', it.defenceWeek, it.weekQuote, it.weekPage]);
      }
      const unread = pages.filter((p) => p.words.length === 0).map((p) => p.page);
      await db.query("UPDATE syllabi SET status='ready', unread_pages=$2 WHERE id=$1", [id, unread]);
    } catch (e) {
      console.error('Reading failed:', e.message);
      await db.query("UPDATE syllabi SET status='failed', error=$2 WHERE id=$1", [id, 'The file could not be read']);
    } finally {
      await reader?.close();
    }
  }
  app.locals.idle = () => queue;

  async function loadItems(where, params) {
    const { rows } = await db.query(`
      SELECT i.*, c.name AS course, d.id AS deadline_id, d.kind, d.week, d.exact_at, d.quote AS week_quote, d.page AS week_page,
             k.start AS cal_start, k.weeks, k.control_weeks, k.exam_start, k.exam_end, k.breaks
      FROM items i JOIN courses c ON c.id = i.course_id
      LEFT JOIN calendars k ON k.id = c.calendar_id
      LEFT JOIN deadlines d ON d.item_id = i.id
      WHERE ${where} ORDER BY i.id, d.kind DESC`, params);
    const items = new Map();
    for (const r of rows) {
      if (!items.has(r.id)) items.set(r.id, { id: r.id, course: r.course, title: r.title, type: r.type, points: r.points, attestation: r.attestation, calculated: r.calculated, status: r.status, quote: r.quote, page: r.page, deadlines: [] });
      if (!r.deadline_id) continue;
      const calendar = toCalendar(r);
      items.get(r.id).deadlines.push({
        kind: r.kind, week: r.week, exact: r.exact_at && new Date(r.exact_at).toISOString(),
        estimated: calendar ? estimate(calendar, { type: r.type, week: r.week, attestation: r.attestation }) : null,
        quote: r.week_quote, page: r.week_page,
      });
    }
    return [...items.values()];
  }

  app.get('/api/calendars', async (req, res) => {
    res.json((await db.query('SELECT id, study_year, trimester, start, weeks FROM calendars ORDER BY start')).rows);
  });

  app.post('/api/syllabi', upload.single('file'), async (req, res) => {
    const name = String(req.body.course ?? '').trim();
    if (!name) throw fail(400, 'Enter the course name');
    if (!req.file) throw fail(400, 'Choose a file');
    if (req.file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw fail(415, 'Only PDF files are supported for now');
    const calendarId = Number(req.body.calendarId);
    const known = Number.isInteger(calendarId) && (await db.query('SELECT 1 FROM calendars WHERE id=$1', [calendarId])).rows.length;
    if (!known) throw fail(400, 'Choose a year and a trimester');
    const { rows: [course] } = await db.query('INSERT INTO courses (name, calendar_id) VALUES ($1,$2) RETURNING id', [name, calendarId]);
    const { rows: [syllabus] } = await db.query('INSERT INTO syllabi (course_id, file_name, content) VALUES ($1,$2,$3) RETURNING id', [course.id, req.file.originalname, req.file.buffer]);
    queue = queue.then(() => readSyllabus(syllabus.id, course.id));
    res.status(202).json({ id: syllabus.id });
  });

  app.get('/api/syllabi/:id', async (req, res) => {
    const { rows: [s] } = await db.query('SELECT id, file_name, status, pages, pages_done, unread_pages, error FROM syllabi WHERE id=$1', [Number(req.params.id) || 0]);
    if (!s) throw fail(404, 'Not found');
    res.json({ ...s, items: await loadItems('i.syllabus_id=$1', [s.id]) });
  });

  app.get('/api/syllabi/:id/file', async (req, res) => {
    const { rows: [s] } = await db.query('SELECT content FROM syllabi WHERE id=$1', [Number(req.params.id) || 0]);
    if (!s) throw fail(404, 'Not found');
    res.type('application/pdf').send(Buffer.from(s.content));
  });

  app.patch('/api/items/:id', async (req, res) => {
    const id = Number(req.params.id) || 0;
    const { title, points, week, status, exact } = req.body ?? {};
    if (!(await db.query('SELECT 1 FROM items WHERE id=$1', [id])).rows.length) throw fail(404, 'Not found');
    if (title !== undefined && !String(title).trim()) throw fail(400, 'The title is empty');
    if (points != null && !(Number.isInteger(points) && points >= 0 && points <= 100)) throw fail(400, 'Points must be from 0 to 100');
    if (week != null && !(Number.isInteger(week) && week >= 1 && week <= 20)) throw fail(400, 'Week must be from 1 to 20');
    if (status !== undefined && !['draft', 'confirmed'].includes(status)) throw fail(400, 'Unknown status');
    if (exact != null && Number.isNaN(Date.parse(exact))) throw fail(400, 'Wrong date');
    if (title !== undefined) await db.query('UPDATE items SET title=$2 WHERE id=$1', [id, String(title).trim()]);
    if (points !== undefined) await db.query('UPDATE items SET points=$2 WHERE id=$1', [id, points]);
    if (week !== undefined) await db.query("UPDATE deadlines SET week=$2 WHERE item_id=$1 AND kind='submission'", [id, week]);
    if (exact !== undefined) await db.query("UPDATE deadlines SET exact_at=$2 WHERE item_id=$1 AND kind='submission'", [id, exact]);
    if (status !== undefined) await db.query('UPDATE items SET status=$2 WHERE id=$1', [id, status]);
    res.json((await loadItems('i.id=$1', [id]))[0]);
  });

  app.delete('/api/items/:id', async (req, res) => {
    await db.query('DELETE FROM items WHERE id=$1', [Number(req.params.id) || 0]);
    res.status(204).end();
  });

  app.get('/api/calendar', async (req, res) => {
    const events = [], undated = [];
    for (const item of await loadItems("i.status='confirmed' AND NOT i.calculated", [])) {
      const dated = item.deadlines.filter((d) => d.exact || d.estimated);
      if (!dated.length) undated.push(item);
      for (const d of dated) {
        events.push({ itemId: item.id, course: item.course, title: item.title, kind: d.kind, points: item.points, exact: Boolean(d.exact), start: d.exact ?? d.estimated.start, end: d.exact ?? d.estimated.end });
      }
    }
    res.json({ events, undated });
  });

  app.use(express.static(path.join(import.meta.dirname, '../../web/dist')));
  app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') err = fail(413, 'The file is larger than 10 MB');
    if (!err.status) console.error(err);
    res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Something went wrong' });
  });
  return app;
}

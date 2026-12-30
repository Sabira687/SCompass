import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createApp } from '../src/app.js';
import { openDb, seedCalendars } from '../src/db.js';

const file = fs.readFileSync(new URL('../../samples/demo-syllabus.pdf', import.meta.url));
let db, app, server, base, winter;
before(async () => {
  db = await openDb();
  await seedCalendars(db);
  app = createApp(db);
  server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
  winter = (await get('/api/calendars')).find((c) => c.trimester === 'Winter').id;
});
after(async () => { server.close(); await db.close(); });

const get = async (url) => (await fetch(base + url)).json();
const patch = (id, body) => fetch(`${base}/api/items/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
function upload(content, { course = 'Databases', calendarId = winter } = {}) {
  const form = new FormData();
  form.set('course', course); form.set('calendarId', String(calendarId));
  if (content) form.set('file', new Blob([content]), 'syllabus.pdf');
  return fetch(`${base}/api/syllabi`, { method: 'POST', body: form });
}

test('AT-08 wrong files are rejected with a reason', async () => {
  const png = await upload(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]));
  assert.equal(png.status, 415);
  const big = await upload(Buffer.alloc(11 * 1024 * 1024, '%PDF-'));
  assert.equal(big.status, 413);
  assert.match((await big.json()).error, /10 MB/);
  assert.equal((await upload(null)).status, 400);
  assert.equal((await upload(file, { calendarId: 999 })).status, 400);
});

test('AT-12 (part) a damaged file ends with an error, the file is kept', async () => {
  const { id } = await (await upload(Buffer.from('%PDF-1.4 broken'))).json();
  await app.locals.idle();
  assert.equal((await get(`/api/syllabi/${id}`)).status, 'failed');
  assert.equal((await fetch(`${base}/api/syllabi/${id}/file`)).status, 200);
});

test('AT-14 core scenario: upload, review, calendar', async () => {
  const res = await upload(file);
  assert.equal(res.status, 202);
  const { id } = await res.json();
  await app.locals.idle();
  const syllabus = await get(`/api/syllabi/${id}`);
  assert.equal(syllabus.status, 'ready');
  assert.deepEqual(syllabus.unread_pages, [2]);
  assert.equal(syllabus.items.length, 6);

  // nothing gets into the calendar before the review
  assert.deepEqual(await get('/api/calendar'), { events: [], undated: [] });

  const [first, second] = syllabus.items;
  await patch(first.id, { status: 'confirmed' });
  await patch(second.id, { status: 'confirmed', title: 'Assignment 2, SQL queries', week: 5 });
  let { events } = await get('/api/calendar');
  assert.deepEqual(events.map((e) => [e.title, e.kind, e.start, e.end]), [
    ['Assignment 1, Data model', 'submission', '2026-12-14', '2026-12-19'],
    ['Assignment 1, Data model', 'defence', '2026-12-21', '2026-12-26'],
    ['Assignment 2, SQL queries', 'submission', '2027-01-04', '2027-01-09'],
    ['Assignment 2, SQL queries', 'defence', '2027-01-04', '2027-01-09'],
  ]);
  const changed = (await get(`/api/syllabi/${id}`)).items.find((i) => i.id === second.id);
  assert.equal(changed.quote, second.quote); // BR-08

  // AT-16 (part): an exact date replaces the range
  await patch(first.id, { exact: '2026-12-18T18:59:00Z' });
  ({ events } = await get('/api/calendar'));
  assert.equal(events[0].exact, true);
  assert.equal(events[0].start, '2026-12-18T18:59:00.000Z');

  // AT-05 (part): a corrected calendar moves estimated dates, exact ones stay
  await db.query("UPDATE calendars SET start='2026-12-14' WHERE id=$1", [winter]);
  ({ events } = await get('/api/calendar'));
  assert.equal(events[0].start, '2026-12-18T18:59:00.000Z');
  assert.equal(events[2].start, '2027-01-11');
});

test('wrong edits are rejected', async () => {
  const { rows: [{ id }] } = await db.query('SELECT id FROM items LIMIT 1');
  for (const body of [{ week: 0 }, { points: 101 }, { title: ' ' }, { status: 'done' }, { exact: 'soon' }]) assert.equal((await patch(id, body)).status, 400);
  assert.equal((await patch(99999, { week: 2 })).status, 404);
});

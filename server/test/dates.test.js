import test from 'node:test';
import assert from 'node:assert/strict';
import { weekRange, estimate, checkCalendar } from '../src/dates.js';

const fall = { start: '2026-09-07', weeks: 10, controlWeeks: [5, 10], exams: { start: '2026-11-16', end: '2026-11-28' }, breaks: [] };
const winter = { ...fall, start: '2026-12-07', exams: { start: '2027-02-15', end: '2027-02-27' } };

test('AT-06 week 2 of fall is 14-19 September (BR-01)', () => {
  assert.deepEqual(weekRange(fall, 2), { start: '2026-09-14', end: '2026-09-19' });
});
test('AT-06 week 1 starts on Monday even if teaching starts on Wednesday (BR-01)', () => {
  assert.deepEqual(weekRange({ ...fall, start: '2026-09-09' }, 1), { start: '2026-09-07', end: '2026-09-12' });
});
test('AT-06 a break moves the weeks after it (BR-02)', () => {
  const c = { ...fall, breaks: [{ start: '2026-10-12', end: '2026-10-17' }] };
  assert.deepEqual(weekRange(c, 5), { start: '2026-10-05', end: '2026-10-10' });
  assert.deepEqual(weekRange(c, 6), { start: '2026-10-19', end: '2026-10-24' });
});
test('AT-06 weeks 3-4 are one range (BR-03)', () => {
  assert.deepEqual(estimate(fall, { week: 3, weekEnd: 4 }), { start: '2026-09-21', end: '2026-10-03' });
});
test('AT-06 winter week 4 crosses the new year', () => {
  assert.deepEqual(weekRange(winter, 4), { start: '2026-12-28', end: '2027-01-02' });
});
test('AT-06 midterm, end-term, final and attestation periods (BR-11)', () => {
  assert.deepEqual(estimate(fall, { type: 'midterm' }), { start: '2026-10-05', end: '2026-10-10' });
  assert.deepEqual(estimate(fall, { type: 'endterm' }), { start: '2026-11-09', end: '2026-11-14' });
  assert.deepEqual(estimate(fall, { type: 'final' }), { start: '2026-11-16', end: '2026-11-28' });
  assert.deepEqual(estimate(fall, { type: 'task', attestation: 2 }), { start: '2026-10-12', end: '2026-11-14' });
});
test('AT-07 nothing is made up when there is no usable week', () => {
  assert.equal(estimate(fall, { type: 'task' }), null);
  assert.equal(estimate(fall, { type: 'task', week: 12 }), null);
  assert.equal(weekRange(fall, 0), null);
});
test('AT-04 a wrong calendar is rejected', () => {
  assert.deepEqual(checkCalendar(fall), []);
  assert.ok(checkCalendar({ ...fall, start: '2026-02-30' }).length);
  assert.ok(checkCalendar({ ...fall, controlWeeks: [10, 5] }).length);
  assert.ok(checkCalendar({ ...fall, exams: { start: '2026-11-28', end: '2026-11-16' } }).length);
});

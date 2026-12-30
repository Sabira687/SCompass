// Turns weeks and periods from a syllabus into dates (BR-01 to BR-04, BR-11).
// No database, network or AI here, so it can be tested on its own (NFR-08).
const DAY = 86400000;
const parse = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== s) throw new Error(`Not a date: ${s}`);
  return d;
};
const format = (d) => new Date(d).toISOString().slice(0, 10);
const monday = (s) => { const d = parse(s); return +d - ((d.getUTCDay() + 6) % 7) * DAY; };

export function weekRange(calendar, week) {
  if (!Number.isInteger(week) || week < 1 || week > calendar.weeks) return null;
  const skipped = new Set();
  for (const b of calendar.breaks ?? []) {
    for (let m = monday(b.start); m <= +parse(b.end); m += 7 * DAY) skipped.add(m);
  }
  let start = monday(calendar.start);
  for (let n = 1; ; start += 7 * DAY) {
    if (skipped.has(start)) continue;
    if (n === week) return { start: format(start), end: format(start + 5 * DAY) };
    n++;
  }
}

// item: { type, week, weekEnd, attestation }
export function estimate(calendar, item) {
  if (item.week != null) {
    const a = weekRange(calendar, item.week), b = weekRange(calendar, item.weekEnd ?? item.week);
    return a && b && b.end >= a.end ? { start: a.start, end: b.end } : null;
  }
  const [mid, end] = calendar.controlWeeks;
  if (item.type === 'midterm') return weekRange(calendar, mid);
  if (item.type === 'endterm') return weekRange(calendar, end);
  if (item.type === 'final') return calendar.exams ?? null;
  if (item.attestation === 1) return { start: weekRange(calendar, 1).start, end: weekRange(calendar, mid).end };
  if (item.attestation === 2) return { start: weekRange(calendar, mid + 1).start, end: weekRange(calendar, end).end };
  return null;
}

export function checkCalendar(c) {
  const errors = [];
  const ok = (s) => { try { parse(s); return true; } catch { return false; } };
  if (!ok(c.start)) errors.push('First teaching day is missing or wrong');
  if (!Number.isInteger(c.weeks) || c.weeks < 1 || c.weeks > 20) errors.push('Number of weeks must be from 1 to 20');
  if (!Array.isArray(c.controlWeeks) || c.controlWeeks.length !== 2 || !(c.controlWeeks[0] >= 1 && c.controlWeeks[0] < c.controlWeeks[1] && c.controlWeeks[1] <= c.weeks)) errors.push('Control weeks are wrong');
  for (const p of [c.exams, ...(c.breaks ?? [])]) if (!p || !ok(p.start) || !ok(p.end) || p.end < p.start) errors.push('A period has wrong dates');
  return errors;
}

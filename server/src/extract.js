// Finds graded tasks in the pages of a syllabus.
// This is a rule-based version for tables like the ones in the samples.
// It has the same output as the planned AI version, so it can be replaced
// without changing the rest of the system (see docs/adr/0001).
import { toLines } from './reading.js';

const ROW = /^(assignment|(?:lab|project|quiz|homework)\s+#?\d|pa\s?\d|mid-?\s?term|end-?\s?(of-)?\s?term)/i;
const clean = (s) => s.replace(/^[^A-Za-z0-9]+/, '').replace(/\bPA[Il]\b/g, 'PA1').replace(/\s+/g, ' ').trim();
const textOf = (words) => clean(words.map((w) => w.text).join(' '));
const wholeNumber = (w) => (/^\d{1,3}$/.test(w.text) && +w.text > 0 && +w.text <= 100 ? +w.text : null);

// Short name used to match the same task in two tables.
export function taskKey(title) {
  const t = title.replace(/#/g, '');
  if (/^mid-?\s?term/i.test(t)) return 'Midterm';
  if (/^end-?\s?(of-)?\s?term/i.test(t)) return 'End term';
  if (/^final/i.test(t)) return 'Final exam';
  const pa = t.match(/^PA\s?(\d)/i);
  if (pa) return `PA${pa[1]}`;
  const n = t.match(/^(assignment|lab|project|quiz|homework)\s+(\d+)/i);
  return n ? `${n[1][0].toUpperCase()}${n[1].slice(1).toLowerCase()} ${n[2]}` : t;
}

function gradingHeader(lines) {
  for (let i = 0; i < lines.length; i++) {
    const find = (re) => lines[i].words.find((w) => re.test(w.text));
    const period = find(/^Period$/i), title = find(/^Assignments/i), number = find(/^Num/i);
    if (period && title && number) {
      const form = find(/^Form/i), total = find(/^Total$/i);
      return { index: i, titleX: period.x1, pointsX: number.x0 - 20, formX: form?.x0 ?? number.x1 + 150, totalX: total ? total.x0 - 20 : Infinity };
    }
  }
  return null;
}

export function readGradingTable(pages) {
  const rows = [];
  let cols = null;
  for (const { page, words } of pages) {
    const lines = toLines(words);
    let from = 0;
    if (!cols) {
      cols = gradingHeader(lines);
      if (!cols) continue;
      from = cols.index + 1;
    } else if (!lines.slice(0, 8).some((l) => ROW.test(textOf(l.words.filter((w) => w.x0 > cols.titleX && w.x0 < cols.pointsX))))) {
      break; // the table did not continue on this page
    }
    let row = null;
    for (const line of lines.slice(from)) {
      const left = line.words.filter((w) => w.x0 <= cols.titleX);
      const title = textOf(line.words.filter((w) => w.x0 > cols.titleX && w.x0 < cols.pointsX));
      const leftText = textOf(left);
      if (/^total/i.test(leftText) || /^\*/.test(line.text)) return rows;
      const isFinal = /^final\b/i.test(leftText) && !rows.some((r) => r.final);
      if (isFinal || ROW.test(title)) {
        row = { title: isFinal ? 'Final exam' : title, points: null, week: null, calculated: false, final: isFinal, page, quote: [] };
        rows.push(row);
      }
      if (!row) continue;
      row.quote.push(line.text);
      const inPoints = line.words.filter((w) => w.x0 >= cols.pointsX && w.x0 < cols.formX - 20).map(wholeNumber).find(Boolean);
      const inTotal = row.final ? line.words.filter((w) => w.x0 >= cols.totalX).map(wholeNumber).find(Boolean) : null;
      row.points ??= inPoints ?? inTotal ?? null;
    }
  }
  return rows;
}

// Text of the "Form of submission" column in the independent study table.
export function readDeadlineColumn(pages) {
  const out = [];
  let x = null;
  for (const { page, words } of pages) {
    const lines = toLines(words);
    let from = 0;
    if (x === null) {
      from = lines.findIndex((l) => /Hours.*Form/i.test(l.text) && !/Period/i.test(l.text));
      if (from < 0) continue;
      x = lines[from].words.find((w) => /^Form/i.test(w.text)).x0 - 70;
    }
    for (const line of lines.slice(from)) {
      if (/Period.*Assignments/i.test(line.text) || /performance evaluation/i.test(line.text)) return out;
      out.push({ page, title: textOf(line.words.filter((w) => w.x0 < x)), text: textOf(line.words.filter((w) => w.x0 >= x)) });
    }
  }
  return out;
}

function deadlinesFromColumn(column) {
  const found = new Map();
  const all = column.map((l) => l.text).join(' ');
  for (const m of all.matchAll(/\b(PA\d)\b(?:(?!week)[^.]){0,60}week\s+(\d+)/gi)) {
    found.set(m[1].toUpperCase(), { submission: +m[2], quote: m[0], page: column.find((l) => l.text.includes(m[1]))?.page });
  }
  column.forEach((line, i) => {
    const m = line.title.match(/\bAssignment\s+(\d+)\b/i);
    if (!m) return;
    let end = column.findIndex((l, j) => j > i && /\bAssignment\s+\d+\b/i.test(l.title));
    if (end < 0) end = column.length;
    const text = column.slice(i, end).map((l) => l.text).join(' ').replace(/\s+/g, ' ');
    const w = text.match(/submission week (\d+),? defence week (\d+)/i);
    if (w) found.set(`Assignment ${m[1]}`, { submission: +w[1], defence: +w[2], quote: w[0], page: line.page });
  });
  return found;
}

export function extractItems(pages) {
  const rows = readGradingTable(pages);
  const deadlines = deadlinesFromColumn(readDeadlineColumn(pages));
  const midterm = rows.findIndex((r) => taskKey(r.title) === 'Midterm');
  return rows.map((r, i) => {
    const key = taskKey(r.title);
    const quote = r.quote.join(' ').replace(/\s+/g, ' ').trim();
    const calculated = /average of|average .*assignments/i.test(quote);
    const inRow = quote.match(/\(week\s*(\d+)\)/i) ?? (calculated ? quote.match(/week\s+(\d+)/i) : null);
    const listed = deadlines.get(key);
    const attestation = r.final ? null : midterm < 0 ? null : i <= midterm ? 1 : 2;
    return {
      title: r.title.replace(/\s*\(week\s*\d+\)/i, ''), key, points: r.points, attestation, calculated,
      type: r.final ? 'final' : key === 'Midterm' ? 'midterm' : key === 'End term' ? 'endterm' : 'task',
      week: inRow ? +inRow[1] : listed?.submission ?? null,
      defenceWeek: listed?.defence ?? null,
      page: r.page, quote,
      weekPage: listed?.page ?? null, weekQuote: listed?.quote ?? null,
    };
  });
}

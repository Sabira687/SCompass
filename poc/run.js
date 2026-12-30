// Proof of concept: can local OCR read weeks and points from scanned syllabi?
// Usage: node poc/run.js <folder with the PDF files> [name of one setting]
//        node poc/run.js --demo   (made-up scan from samples/, no private files)
import fs from 'node:fs';
import path from 'node:path';
import { createReader, openPdf } from '../server/src/reading.js';
import { extractItems, readDeadlineColumn } from '../server/src/extract.js';

const SETTINGS = {
  A: { name: '1200 px, no rotation', height: 1200, rotateAuto: false, removeLines: false },
  B: { name: '2400 px, no rotation', height: 2400, rotateAuto: false, removeLines: false },
  C: { name: '2400 px, page straightened', height: 2400, rotateAuto: true, removeLines: false },
  D: { name: '3200 px, page straightened', height: 3200, rotateAuto: true, removeLines: false },
  E: { name: '2400 px, page straightened, table lines erased', height: 2400, rotateAuto: true, removeLines: true },
};
const here = import.meta.dirname;
const demo = process.argv[2] === '--demo';
const folder = demo ? path.join(here, '../samples') : process.argv[2];
if (!folder) { console.error('Usage: node poc/run.js <folder> [A|B|C|D|E]   or   node poc/run.js --demo'); process.exit(2); }
const { documents } = JSON.parse(fs.readFileSync(path.join(here, demo ? '../samples/labels.json' : 'labels.json'), 'utf8'));
const chosen = process.argv[3] ? [process.argv[3]] : demo ? ['E'] : Object.keys(SETTINGS);

// How many expected numbers appear in the right order.
function inOrder(expected, got) {
  const t = Array.from({ length: expected.length + 1 }, () => Array(got.length + 1).fill(0));
  expected.forEach((e, i) => got.forEach((g, j) => { t[i + 1][j + 1] = e === g ? t[i][j] + 1 : Math.max(t[i][j + 1], t[i + 1][j]); }));
  return t[expected.length][got.length];
}

for (const id of chosen) {
  const reader = await createReader(SETTINGS[id]);
  const result = { setting: id, ...SETTINGS[id], documents: [], correct: 0, total: 0, wrong: 0, missing: 0, msPerPage: 0 };
  let ms = 0, count = 0;
  for (const d of documents) {
    const pdf = await openPdf(fs.readFileSync(path.join(folder, d.file)));
    const numbers = [...new Set([...(d.deadlines?.pages ?? []), ...d.grading.pages])].sort((a, b) => a - b);
    const pages = [];
    for (const n of numbers) { const t = Date.now(); pages.push(await reader.readPage(pdf, n)); ms += Date.now() - t; count++; }
    const items = new Map(extractItems(pages).map((i) => [i.key, i]));
    const doc = { id: d.id, correct: 0, total: 0, errors: [] };
    const check = (what, want, got) => {
      doc.total++;
      if (want === got) doc.correct++;
      else { result[got == null ? 'missing' : 'wrong']++; doc.errors.push(`${what}: expected ${want}, got ${got ?? 'nothing'}`); }
    };
    for (const [key, points, week] of d.grading.rows) {
      const item = items.get(key);
      check(`${key} points`, points, item?.points);
      if (week) check(`${key} week`, week, item?.week);
    }
    if (d.deadlines) {
      const text = readDeadlineColumn(pages).map((l) => l.text).join(' ');
      const got = [...text.matchAll(/week\s+(\d+)/gi)].map((m) => +m[1]);
      const n = inOrder(d.deadlines.weeks, got);
      doc.total += d.deadlines.weeks.length; doc.correct += n; result.missing += d.deadlines.weeks.length - n;
      if (n < d.deadlines.weeks.length || got.length !== n) doc.errors.push(`week list: expected ${d.deadlines.weeks}, got ${got}`);
    }
    result.documents.push(doc); result.correct += doc.correct; result.total += doc.total;
  }
  await reader.close();
  result.accuracy = +(100 * result.correct / result.total).toFixed(1);
  result.msPerPage = Math.round(ms / count); result.pages = count;
  console.log(`${id} (${SETTINGS[id].name}): ${result.correct}/${result.total} = ${result.accuracy}%, ${result.msPerPage} ms per page`);
  for (const d of result.documents) console.log(`  ${d.id}: ${d.correct}/${d.total}${d.errors.length ? '\n    ' + d.errors.join('\n    ') : ''}`);
  if (!demo) { fs.mkdirSync(path.join(here, 'results'), { recursive: true }); fs.writeFileSync(path.join(here, `results/${id}.json`), JSON.stringify(result, null, 1)); }
}

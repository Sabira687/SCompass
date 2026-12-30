import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createReader, openPdf, toLines } from '../src/reading.js';
import { extractItems, taskKey } from '../src/extract.js';

const file = fs.readFileSync(new URL('../../samples/demo-syllabus.pdf', import.meta.url));

test('AT-09 a scanned page is read, a blank page is reported as empty', async () => {
  const pdf = await openPdf(file);
  const reader = await createReader();
  const pages = [await reader.readPage(pdf, 1), await reader.readPage(pdf, 2)];
  await reader.close();
  assert.equal(pages[0].method, 'ocr');
  assert.equal(pages[1].words.length, 0);

  const items = extractItems(pages);
  assert.deepEqual(items.map((i) => [i.key, i.points, i.week, i.defenceWeek]), [
    ['Assignment 1', 30, 2, 3], ['Assignment 2', 30, 4, 5], ['Midterm', 40, null, null],
    ['Assignment 3', 60, 7, 8], ['End term', 40, null, null], ['Final exam', 100, null, null],
  ]);
  // AT-11: the quote really is on the page it points to
  const text = toLines(pages[0].words).map((l) => l.text).join(' ').replace(/\s+/g, ' ');
  for (const i of items) assert.ok(text.includes(i.quote), `quote of ${i.key}`);
});

test('the same task gets the same name in different tables', () => {
  for (const [title, key] of [['Assignment #1, Software', 'Assignment 1'], ['Mid-term quiz', 'Midterm'], ['End-of-term quiz', 'End term'], ['Endterm (week 10)', 'End term'], ['PA2, Project Plan', 'PA2']]) assert.equal(taskKey(title), key);
});
test('a page without tables gives no items', () => {
  assert.deepEqual(extractItems([{ page: 1, words: [] }]), []);
});

// Both cases were found on real files and fixed.
const line = (y, ...cells) => cells.map(([text, x]) => ({ text, x0: x, x1: x + text.length * 10, y0: y, y1: y + 20, conf: 90 }));
const header = line(300, ['Period', 0], ['Assignments', 200], ['Number', 600], ['Form', 800], ['Total', 1000]);
test('a missed week is left empty and not taken from the next row', () => {
  const words = [
    ...line(0, ['Hours', 500], ['Form', 800], ['of', 850], ['submission', 880]),
    ...line(40, ['PA4', 800], ['report;', 840], ['LMS,', 920], ['Week', 970]),
    ...line(80, ['Draft', 800], ['package;', 860], ['LMS,', 950], ['Week', 1000], ['9.', 1050]),
    ...header, ...line(340, ['PA4,', 200], ['Report', 250], ['30', 610]),
  ];
  const [item] = extractItems([{ page: 1, words }]);
  assert.equal(item.points, 30);
  assert.equal(item.week, null);
});
test('a description that starts with "Project" is not a new task', () => {
  const words = [...header, ...line(340, ['Assignment', 200], ['4', 310], ['10', 610]), ...line(380, ['Project', 200], ['financial', 280], ['analysis', 380])];
  assert.deepEqual(extractItems([{ page: 1, words }]).map((i) => i.key), ['Assignment 4']);
});

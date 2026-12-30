// Draws a made-up syllabus and saves it as a tilted, image-only PDF, like a real scan.
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from '@napi-rs/canvas';

const W = 1654, H = 2339;
function table(ctx, x, y, widths, rows) {
  ctx.lineWidth = 3;
  for (const row of rows) {
    const height = Math.max(...row.map((c) => c.split('\n').length)) * 36 + 24;
    let cx = x;
    row.forEach((cell, i) => {
      ctx.strokeRect(cx, y, widths[i], height);
      cell.split('\n').forEach((line, n) => ctx.fillText(line, cx + 14, y + 40 + n * 36));
      cx += widths[i];
    });
    y += height;
  }
  return y;
}
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#fcfcfa'; ctx.fillRect(0, 0, W, H);
ctx.translate(W / 2, H / 2); ctx.rotate(-0.012); ctx.translate(-W / 2, -H / 2);
ctx.fillStyle = '#222'; ctx.strokeStyle = '#333';
ctx.font = 'bold 34px "Times New Roman", serif';
ctx.fillText('DEMO SYLLABUS: Introduction to Databases (made up for tests)', 150, 150);
ctx.fillText('3.4 List of assignments for Student Independent Study', 150, 240);
ctx.font = '28px "Times New Roman", serif';
let y = table(ctx, 150, 270, [70, 620, 130, 540], [
  ['No', 'Assignments (topics)', 'Hours', 'Form of submission'],
  ['1', 'Assignment 1. Data model', '9', 'Report (PDF); submission\nweek 2, defence week 3'],
  ['2', 'Assignment 2. Queries', '9', 'Report (PDF); submission\nweek 4, defence week 5'],
  ['3', 'Assignment 3. Transactions', '9', 'Report (PDF); submission\nweek 7, defence week 8'],
]);
ctx.font = 'bold 34px "Times New Roman", serif';
ctx.fillText('4. Student performance evaluation system for the course', 150, y + 80);
ctx.font = '28px "Times New Roman", serif';
table(ctx, 150, y + 110, [230, 520, 230, 220, 160], [
  ['Period', 'Assignments', 'Number of\npoints', 'Form of\nassessment', 'Total'],
  ['1st attestation', 'Assignment 1, Data model', '30', 'defence', '100'],
  ['', 'Assignment 2, Queries', '30', 'defence', ''],
  ['', 'Midterm', '40', 'Quiz', ''],
  ['2nd attestation', 'Assignment 3, Transactions', '60', 'defence', '100'],
  ['', 'End term', '40', 'Quiz', ''],
  ['Final exam', 'Written exam', '', '', '100'],
  ['Total', '0.3 * 1st Att + 0.3 * 2nd Att + 0.4 * Final', '', '', '100'],
]);
const jpeg = canvas.toBuffer('image/jpeg', 80);

const parts = [], offsets = [];
let size = 0;
const add = (b) => { const buf = Buffer.isBuffer(b) ? b : Buffer.from(b, 'latin1'); parts.push(buf); size += buf.length; };
const object = (n, ...body) => { offsets[n] = size; add(`${n} 0 obj\n`); body.forEach(add); add('\nendobj\n'); };
add('%PDF-1.4\n');
object(1, '<< /Type /Catalog /Pages 2 0 R >>');
object(2, '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>');
object(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>');
object(4, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream');
const draw = 'q 595 0 0 842 0 0 cm /I Do Q';
object(5, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
object(6, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << >> >>'); // blank page
const xref = size;
add(`xref\n0 7\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
fs.writeFileSync(path.join(import.meta.dirname, 'demo-syllabus.pdf'), Buffer.concat(parts));
console.log('samples/demo-syllabus.pdf', Math.round(size / 1024), 'KB');

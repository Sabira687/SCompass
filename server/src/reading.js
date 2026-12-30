// Reads a PDF page by page. Pages with a text layer are read directly,
// scanned pages go through local OCR. Both give the same result:
// words with their position on the page.
import path from 'node:path';
import { createRequire } from 'node:module';
import { createCanvas } from '@napi-rs/canvas';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createWorker } from 'tesseract.js';

const require = createRequire(import.meta.url);
const langPath = path.join(path.dirname(require.resolve('@tesseract.js-data/eng/package.json')), '4.0.0_best_int');

export const DEFAULT_OPTIONS = { height: 2400, rotateAuto: true, removeLines: true, psm: '3' };

export async function openPdf(bytes) {
  return getDocument({ data: new Uint8Array(bytes), verbosity: 0, isEvalSupported: false }).promise;
}

// Table borders are often read as letters and hide the numbers next to them,
// so long straight dark lines are painted white before OCR.
function eraseLines(ctx, w, h, minRun) {
  const image = ctx.getImageData(0, 0, w, h);
  const px = image.data;
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < dark.length; i++) dark[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11 < 160 ? 1 : 0;
  const erase = new Uint8Array(w * h);
  const scan = (outer, inner, at) => {
    for (let o = 0; o < outer; o++) {
      for (let i = 0, start = -1; i <= inner; i++) {
        if (i < inner && dark[at(o, i)]) { if (start < 0) start = i; continue; }
        if (start >= 0 && i - start >= minRun) {
          for (let k = start; k < i; k++) for (let d = -1; d <= 1; d++) if (o + d >= 0 && o + d < outer) erase[at(o + d, k)] = 1;
        }
        start = -1;
      }
    }
  };
  scan(h, w, (y, x) => y * w + x);
  scan(w, h, (x, y) => y * w + x);
  for (let i = 0; i < erase.length; i++) if (erase[i]) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
  ctx.putImageData(image, 0, 0);
}

async function renderPage(page, { height, removeLines }) {
  const scale = height / page.getViewport({ scale: 1 }).height;
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  const ctx = canvas.getContext('2d');
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  if (removeLines) eraseLines(ctx, canvas.width, canvas.height, Math.round(height / 35));
  return canvas.toBuffer('image/png');
}

async function textLayer(page) {
  const viewport = page.getViewport({ scale: 1 });
  const { items } = await page.getTextContent();
  const words = [];
  for (const item of items) {
    const h = item.height || 10;
    const x = item.transform[4];
    const y = viewport.height - item.transform[5];
    const step = item.width / Math.max(item.str.length, 1);
    for (const m of item.str.matchAll(/\S+/g)) {
      words.push({ text: m[0], x0: x + m.index * step, x1: x + (m.index + m[0].length) * step, y0: y - h, y1: y, conf: 100 });
    }
  }
  return words;
}

export async function createReader(options = {}) {
  const opt = { ...DEFAULT_OPTIONS, ...options };
  let worker;
  async function ocr(image) {
    if (!worker) {
      worker = await createWorker('eng', 1, { langPath, cacheMethod: 'none' });
      await worker.setParameters({ tessedit_pageseg_mode: opt.psm });
    }
    const { data } = await worker.recognize(image, { rotateAuto: opt.rotateAuto }, { blocks: true });
    const words = [];
    for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) for (const w of l.words) {
      words.push({ text: w.text, x0: w.bbox.x0, x1: w.bbox.x1, y0: w.bbox.y0, y1: w.bbox.y1, conf: w.confidence });
    }
    return words;
  }
  return {
    async readPage(pdf, number) {
      const page = await pdf.getPage(number);
      const direct = await textLayer(page);
      if (direct.length > 5) return { page: number, method: 'text', words: direct };
      const words = await ocr(await renderPage(page, opt));
      return { page: number, method: 'ocr', words };
    },
    async close() { await worker?.terminate(); },
  };
}

// Joins words into lines, top to bottom and left to right.
export function toLines(words) {
  const lines = [];
  for (const w of words.filter((x) => /[\p{L}\p{N}*]/u.test(x.text)).sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1))) {
    const mid = (w.y0 + w.y1) / 2;
    const line = lines.findLast((l) => Math.abs(l.mid - mid) < Math.max(l.h, w.y1 - w.y0) * 0.5);
    if (line) line.words.push(w);
    else lines.push({ mid, h: w.y1 - w.y0, words: [w] });
  }
  for (const l of lines) {
    l.words.sort((a, b) => a.x0 - b.x0);
    l.text = l.words.map((w) => w.text).join(' ');
  }
  return lines;
}

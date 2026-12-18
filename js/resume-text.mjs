// Reads the text of a resume (PDF, DOCX or DOC) in the staff browser, so the filter can use it as evidence.
// Nothing is uploaded anywhere: the file is downloaded from the private resumes bucket with the staff
// member's own session, read here, and only the text is kept in memory until sign-out.
export const MAX_TEXT = 30000;
const MAX_PDF_PAGES = 8;
const PDFJS = '/js/vendor/pdfjs/pdf.min.mjs';
const PDF_WORKER = '/js/vendor/pdfjs/pdf.worker.min.mjs';

const tidy = value => String(value || '').replace(/\u0000/g, ' ').replace(/[ \t\r\f\v]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().slice(0, MAX_TEXT);
const bytesOf = async blob => new Uint8Array(blob instanceof Uint8Array ? blob : await blob.arrayBuffer());
const startsWith = (bytes, sig) => sig.every((b, i) => bytes[i] === b);
const kindOf = (bytes, name = '') =>
  startsWith(bytes, [0x25, 0x50, 0x44, 0x46]) ? 'pdf'                    // %PDF
  : startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) ? 'docx'                 // PK zip
  : startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0]) ? 'doc'                  // old Word (OLE)
  : /\.pdf$/i.test(name) ? 'pdf' : /\.docx$/i.test(name) ? 'docx' : /\.doc$/i.test(name) ? 'doc' : null;

async function pdfText(bytes, pdfjs) {
  const lib = pdfjs || await import(PDFJS);
  if (!pdfjs) lib.GlobalWorkerOptions.workerSrc = PDF_WORKER;
  const doc = await lib.getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: true, disableFontFace: true }).promise;
  try {
    const parts = [];
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PDF_PAGES); n++) {
      const page = await doc.getPage(n), content = await page.getTextContent();
      parts.push(content.items.map(i => i.str + (i.hasEOL ? '\n' : '')).join(' '));
      if (parts.join('\n').length >= MAX_TEXT) break;
    }
    return parts.join('\n');
  } finally { doc.destroy(); }
}

// A DOCX is a zip. Find word/document.xml in the central directory and inflate just that entry.
async function docxText(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw Error('Not a readable DOCX');
  const count = view.getUint16(end + 10, true);
  let p = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  for (let n = 0; n < count && p + 46 <= bytes.length; n++) {
    const method = view.getUint16(p + 10, true), size = view.getUint32(p + 20, true);
    const nameLength = view.getUint16(p + 28, true), extra = view.getUint16(p + 30, true), comment = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true), name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    p += 46 + nameLength + extra + comment;
    if (name !== 'word/document.xml') continue;
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);
    let xml;
    if (method === 0) xml = decoder.decode(data);
    else if (method === 8) xml = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    else throw Error('Unsupported DOCX compression');
    return xml.replace(/<\/w:p>/g, '\n').replace(/<w:(?:tab|br)\b[^>]*\/>/g, ' ').replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }
  throw Error('DOCX has no document text');
}

// An old binary .doc keeps its text as plain 8-bit or UTF-16 runs. Pull out the readable runs.
function docText(bytes) {
  const runs = [];
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 32 && b < 127) || b === 9 || b === 10 || b === 13) current += String.fromCharCode(b);
    else { if (current.length >= 4) runs.push(current); current = ''; }
  }
  if (current.length >= 4) runs.push(current);
  const wide = [];
  current = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const c = bytes[i] | (bytes[i + 1] << 8);
    if ((c >= 32 && c < 127) || c === 10 || c === 13 || (c >= 0xa0 && c < 0x250)) current += String.fromCharCode(c);
    else { if (current.length >= 4) wide.push(current); current = ''; }
  }
  if (current.length >= 4) wide.push(current);
  return [...runs, ...wide].join('\n');
}

export async function extractResumeText(blob, name = '', { pdfjs } = {}) {
  const bytes = await bytesOf(blob);
  const kind = kindOf(bytes, name);
  if (kind === 'pdf') return tidy(await pdfText(bytes, pdfjs));
  if (kind === 'docx') return tidy(await docxText(bytes));
  if (kind === 'doc') return tidy(docText(bytes));
  throw Error('Unsupported resume file');
}

const timeout = (promise, ms) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(Error('Resume took too long to read')), ms))]);

// Downloads and reads resumes a few at a time. Each path is read once per session; a file that cannot be read
// gives '' (no resume evidence), never an error, so one bad file cannot stop a job's review.
export function createResumeReader({ download, extract = extractResumeText, concurrency = 5, limitMs = 20000 }) {
  let cache = new Map(), generation = 0;
  const readOne = path => {
    if (!cache.has(path)) {
      cache.set(path, (async () => {
        try {
          const blob = await timeout(download(path), limitMs);
          if (!blob) return '';
          return await timeout(extract(blob, path.split('/').pop()), limitMs);
        } catch { return ''; }
      })());
    }
    return cache.get(path);
  };
  return {
    async readAll(paths, onProgress = () => {}) {
      const unique = [...new Set(paths.filter(p => typeof p === 'string' && p))];
      const pending = unique.filter(p => !cache.has(p));
      let done = 0, next = 0;
      const work = async () => {
        while (next < pending.length) {
          await readOne(pending[next++]);
          onProgress(`Reading resumes: ${++done} of ${pending.length}…`);
        }
      };
      if (pending.length) await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, work));
      const texts = new Map();
      for (const p of unique) texts.set(p, await readOne(p));
      return texts;
    },
    reset() { generation++; cache = new Map(); }
  };
}

import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadDir); },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = path.basename(file.originalname, ext).replace(/[^a-z0-9_-]/gi, '_');
    cb(null, `${name}-${Date.now()}${ext}`);
  }
});

// Resume upload: allow PDF, DOCX, TXT up to 5MB
export const resumeUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const ok = ['.pdf', '.docx', '.txt'].includes(ext);
    if (!ok) return cb(new Error('Unsupported file type. Use PDF, DOCX, or TXT.'));
    cb(null, true);
  }
});

// Audio upload: allow webm/ogg up to 25MB
export const audioUpload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    const ok = mime === 'audio/webm' || mime === 'audio/ogg' || mime === 'audio/mpeg' || mime === 'audio/wav';
    if (!ok) return cb(new Error('Unsupported audio type. Use webm/ogg/mpeg/wav.'));
    cb(null, true);
  }
});

async function extractFromPdf(filePath) {
  const { default: pdfParse } = await import('pdf-parse');
  const data = await pdfParse(fs.readFileSync(filePath));
  return data.text || '';
}

async function extractFromDocx(filePath) {
  const { default: mammoth } = await import('mammoth');
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value || '';
}

async function extractFromTxt(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

export async function extractResume(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') return extractFromPdf(filePath);
  if (ext === '.docx') return extractFromDocx(filePath);
  if (ext === '.txt') return extractFromTxt(filePath);
  throw new Error('Unsupported file type. Use PDF, DOCX, or TXT.');
}

function cleanExtractedText(raw){
  if (!raw) return '';
  let text = String(raw);
  // Normalize unicode
  try { text = text.normalize('NFKC'); } catch {}
  // Replace non-breaking spaces and weird whitespace with normal spaces
  text = text.replace(/[\u00A0\u2000-\u200F\u2028\u2029\u202F\u205F\u3000]/g, ' ');
  // Collapse repeated spaces and tabs
  text = text.replace(/[\t ]+/g, ' ');
  // Normalize line endings
  text = text.replace(/\r\n?/g, '\n');
  // Remove lines that are just page numbers or single separators
  const lines = text.split(/\n/);
  const freq = new Map();
  for (const ln of lines){
    const k = ln.trim().toLowerCase();
    if (!k) continue;
    freq.set(k, (freq.get(k) || 0) + 1);
  }
  const isBoiler = (ln) => {
    const k = ln.trim();
    if (!k) return true;
    // page headers/footers repeated on many pages
    const lower = k.toLowerCase();
    if ((freq.get(lower) || 0) >= Math.max(3, Math.floor(lines.length * 0.1))) return true;
    // lines that are mostly separators
    if (/^[\-_=~*]{3,}$/.test(k)) return true;
    // bare page numbers
    if (/^page\s*\d+\s*(of\s*\d+)?$/i.test(k)) return true;
    if (/^\d{1,3}$/.test(k)) return false; // keep small numbers in case of dates/years
    return false;
  };
  const filtered = lines.filter(ln => !isBoiler(ln));
  // Collapse multiple blank lines
  let out = filtered.join('\n').replace(/\n{3,}/g, '\n\n');
  // Trim overly long runs of spaces
  out = out.replace(/ {2,}/g, ' ');
  // Final trim
  out = out.trim();
  return out;
}

export async function uploadResume(req, res) {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });
    let text = '';
    try {
      const raw = await extractResume(file.path);
      text = cleanExtractedText(raw);
    } catch (e) {
      return res.status(415).json({ error: 'Unsupported file type. Use PDF, DOCX, or TXT.' });
    }

    // Optionally delete file after extraction
    try { fs.unlinkSync(file.path); } catch {}

    res.json({ text, bytes: text.length });
  } catch (e) {
    console.error('Upload parse error', e);
    res.status(500).json({ error: 'Failed to parse resume', details: e?.message });
  }
}

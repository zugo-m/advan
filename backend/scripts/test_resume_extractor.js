// Usage: node scripts/test_resume_extractor.js <path-to-file>
// Evaluates resume extraction quality across sample files by reporting length and simple heuristics.

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractResume } from '../src/controllers/uploadController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main(){
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Provide a file path: node scripts/test_resume_extractor.js <file>');
    process.exit(1);
  }
  const abs = path.resolve(process.cwd(), inputPath);
  if (!fs.existsSync(abs)) {
    console.error(`File not found: ${abs}`);
    process.exit(1);
  }

  try {
    const text = await extractResume(abs);
    const bytes = text.length;

    // Simple heuristic scoring
    const lines = text.split(/\r?\n/).filter(Boolean);
    const tokens = text.split(/\s+/).filter(Boolean);
    const hasEmail = /[\w.-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text);
    const hasPhone = /(\+?\d[\s-]?){7,}/.test(text);
    const hasEducation = /\b(B\.?Tech|B\.?Sc|M\.?Tech|M\.?Sc|Bachelor|Master|Diploma|Class\s?1[0-2])\b/i.test(text);
    const hasExperience = /\b(Experience|Intern|Project|Work|Employment)\b/i.test(text);
    const hasSkills = /\b(Skills|Technologies|Tools|Programming)\b/i.test(text);

    const score = [hasEmail, hasPhone, hasEducation, hasExperience, hasSkills].reduce((a, b) => a + (b ? 1 : 0), 0);

    console.log('--- Resume Extraction Report ---');
    console.log(`File: ${abs}`);
    console.log(`Characters: ${bytes}`);
    console.log(`Lines: ${lines.length}`);
    console.log(`Tokens: ${tokens.length}`);
    console.log(`Signals: email=${hasEmail}, phone=${hasPhone}, education=${hasEducation}, experience=${hasExperience}, skills=${hasSkills}`);
    console.log(`Heuristic Score (0-5): ${score}`);

    // Print a snippet for manual inspection
    console.log('\n--- Snippet (first 500 chars) ---');
    console.log(text.slice(0, 500));
  } catch (e) {
    console.error('Extraction failed:', e.message);
    process.exit(2);
  }
}

main();

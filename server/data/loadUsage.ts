import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeUsage } from './normalizeUsage.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export function loadUsage(file = path.join(root, 'data/service-usage.json')) {
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (error) { throw new Error(`Unable to load usage dataset at ${file}: ${(error as Error).message}`); }
  if (!Array.isArray(raw)) throw new Error('Usage dataset must contain a top-level JSON array.');
  return normalizeUsage(raw);
}

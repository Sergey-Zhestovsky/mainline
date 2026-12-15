// Fails when the initial JS (what index.html loads up front) exceeds the budget: 250 KB gzipped.
// Run after `pnpm build`. Use `pnpm analyze` to find what grew.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 250;
const dist = 'dist';
const html = readFileSync(join(dist, 'index.html'), 'utf8');

const entries = [...html.matchAll(/<script[^>]+type="module"[^>]+src="\/([^"]+)"/g)].map(
  (m) => m[1],
);
const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="\/([^"]+)"/g)].map(
  (m) => m[1],
);
const files = [...new Set([...entries, ...preloads])];

if (entries.length === 0) {
  console.error('No entry script found in dist/index.html. Run `pnpm build` first.');
  process.exit(1);
}

let total = 0;

for (const file of files) {
  const size = gzipSync(readFileSync(join(dist, file))).length;
  total += size;
  console.log(`${(size / 1024).toFixed(1).padStart(8)} KB  ${file}`);
}

const totalKb = total / 1024;
console.log(`${totalKb.toFixed(1).padStart(8)} KB  initial JS, gzipped (budget ${BUDGET_KB} KB)`);

if (totalKb > BUDGET_KB) {
  console.error(`Initial JS is over budget by ${(totalKb - BUDGET_KB).toFixed(1)} KB.`);
  process.exit(1);
}

import { readFile } from 'node:fs/promises';

const metricIds = [
  'largest-contentful-paint',
  'cumulative-layout-shift',
  'total-blocking-time',
  'speed-index',
  'interactive',
];

for (const path of process.argv.slice(2)) {
  const report = JSON.parse(await readFile(path, 'utf8'));
  const categories = report.categories ?? {};
  console.log('\n' + path);
  for (const id of ['performance', 'accessibility', 'best-practices', 'seo']) {
    const score = categories[id]?.score;
    console.log(id.padEnd(18) + (score === null || score === undefined ? 'n/a' : Math.round(score * 100) + '/100'));
  }
  for (const id of metricIds) {
    const audit = report.audits?.[id];
    if (audit) console.log((audit.title ?? id).padEnd(36) + (audit.displayValue ?? 'n/a'));
  }
}

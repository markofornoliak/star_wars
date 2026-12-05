import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";

await mkdir("evidence", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
const entry = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
if (!entry) throw new Error("Missing built entry script");
const bytes = gzipSync(await readFile("dist/" + entry)).length;
const limit = 8260;
await writeFile(
  "evidence/bundle-size.json",
  JSON.stringify({ entry, gzipBytes: bytes, limit, pass: bytes <= limit }, null, 2),
);
console.log("ENTRY_GZIP_BYTES", bytes);
if (bytes > limit) process.exitCode = 1;

if (process.argv.includes("--timing")) {
  const directory = "test-results/cinema-live";
  const files = await readdir(directory);
  if (!files.includes("public-timing.json")) throw new Error("Missing timing evidence");
  const timing = JSON.parse(await readFile(directory + "/public-timing.json", "utf8"));
  const p95 = timing.destinations.Navigation.p95Ms;
  const longTasks = timing.longTasks.count;
  console.log("NAVIGATION_P95", p95, "LONG_TASKS", longTasks);
  if (p95 === null || p95 > 15 || longTasks !== 0) process.exitCode = 1;
}

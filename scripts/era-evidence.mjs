import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import { gzipSync } from "node:zlib";

await mkdir("evidence", { recursive: true });
const html = await readFile("dist/index.html", "utf8");
const entry = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
if (!entry) throw new Error("Missing built entry script");
const bytes = gzipSync(await readFile("dist/" + entry)).length;
const limit = 8260;
const baseline = 8255;
const startupLimit = baseline + 500;
const preloads = [
  ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g),
].map((match) => match[1]);
const startupBytes =
  bytes +
  (
    await Promise.all(
      [...new Set(preloads)].map(
        async (path) => gzipSync(await readFile("dist/" + path)).length,
      ),
    )
  ).reduce((sum, size) => sum + size, 0);
const pass = bytes <= limit && startupBytes <= startupLimit;
await writeFile(
  "evidence/bundle-size.json",
  JSON.stringify(
    {
      entry,
      gzipBytes: bytes,
      limit,
      preloads,
      startupBytes,
      baseline,
      startupLimit,
      pass,
    },
    null,
    2,
  ),
);
console.log("ENTRY_GZIP_BYTES", bytes, "STARTUP_GZIP_BYTES", startupBytes);
if (!pass) process.exitCode = 1;

const comparison = process.argv.indexOf("--compare");
if (comparison >= 0) {
  const directory = process.argv[comparison + 1];
  const growthLimit = Number(process.argv[comparison + 2]);
  const html = await readFile(directory + "/index.html", "utf8");
  const file = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
  if (!file || !Number.isFinite(growthLimit))
    throw new Error("Missing comparison build or limit");
  const baselineBytes = gzipSync(await readFile(directory + "/" + file)).length;
  const deltaBytes = bytes - baselineBytes;
  await writeFile(
    "evidence/phase-bundle-size.json",
    JSON.stringify(
      {
        baselineBytes,
        candidateBytes: bytes,
        deltaBytes,
        growthLimit,
      },
      null,
      2,
    ),
  );
  if (deltaBytes > growthLimit) process.exitCode = 1;
}

if (process.argv.includes("--timing")) {
  const directory = "test-results/cinema-live";
  const files = await readdir(directory);
  if (!files.includes("public-timing.json"))
    throw new Error("Missing timing evidence");
  const timing = JSON.parse(
    await readFile(directory + "/public-timing.json", "utf8"),
  );
  const p95 = timing.destinations.Navigation.p95Ms;
  const longTasks = timing.longTasks.count;
  console.log("NAVIGATION_P95", p95, "LONG_TASKS", longTasks);
  if (p95 === null || p95 > 15 || longTasks !== 0) process.exitCode = 1;
}

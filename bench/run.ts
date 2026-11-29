// Build the benchmark app, run it in headless Chrome, compare with the saved baseline.
//   npm run bench                     the current KIX vs your saved baseline (fails when slower; use after every change)
//   npm run bench -- --save-baseline  save the current KIX as the baseline (bench/.out/, not in git:
//                                     timings only compare on the same machine)
//   --rounds N                        browser runs (default 5)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import kix from "../dist/plugin/esbuild.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = root + "bench/.out/";
mkdirSync(out, { recursive: true });
const args = process.argv.slice(2);
const rounds = Number(args[args.indexOf("--rounds") + 1]) || 5;
const baselineFile = out + "baseline.json";
const chrome = process.env.CHROME ?? "google-chrome-stable";

const result = await esbuild.build({
  entryPoints: [root + "bench/app.tsx"],
  bundle: true,
  minify: true,
  format: "iife",
  write: false,
  alias: { kix: root + "dist/runtime/index.js" },
  plugins: [kix()],
});
const page = out + "kix.html";
writeFileSync(page, `<!doctype html><html><body><script>${result.outputFiles![0]!.text}</script></body></html>`);

/** Times per operation, all rounds. */
const all: Record<string, number[]> = {};
function measure(times: number): void {
  for (let r = 0; r < times; r++) {
    const dom = execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--virtual-time-budget=120000", "--dump-dom", `file://${page}`], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
    const json = JSON.parse(dom.match(/<pre id="out">(.*?)<\/pre>/s)![1]!.replace(/&quot;/g, '"')) as { results: Record<string, number> };
    for (const [k, t] of Object.entries(json.results)) (all[k] ??= []).push(t);
  }
}
measure(rounds);

/** Noise only ever adds time, so the fastest round is the most stable estimate for comparisons. */
const best = (a: number[]): number => Math.min(...a);
const now = Object.fromEntries(Object.entries(all).map(([k, t]) => [k, best(t)]));
if (args.includes("--save-baseline")) {
  writeFileSync(baselineFile, JSON.stringify(now, null, 2) + "\n");
  console.log("saved", baselineFile);
  console.table(now);
  process.exit(0);
}
if (!existsSync(baselineFile)) throw new Error("No baseline yet: npm run bench -- --save-baseline");
const base = JSON.parse(readFileSync(baselineFile, "utf8")) as Record<string, number>;
const isSlower = (k: string, b: number) => !k.startsWith("text") && b / base[k]! > 1.1 && b - base[k]! > 0.3;
// Noise only adds time: anything that looks slower is measured again before it counts.
if (Object.keys(now).some((k) => isSlower(k, now[k]!))) {
  console.log("Something looks slower: measuring again to confirm…");
  measure(rounds);
  for (const k of Object.keys(now)) now[k] = best(all[k]!);
}
let slower = 0;
const rows = Object.keys(now).map((k) => {
  const [a, b] = [base[k]!, now[k]!];
  const isCount = k.startsWith("text");
  if (isSlower(k, b)) slower++;
  return { op: k, baseline: isCount ? a : a.toFixed(1) + " ms", now: isCount ? b : b.toFixed(1) + " ms", change: ((b / a - 1) * 100).toFixed(0) + "%" };
});
console.table(rows);
console.log(slower ? `${slower} operation(s) more than 10% slower than the baseline.` : "No operation slower than the baseline (10%).");
process.exit(slower ? 1 : 0);

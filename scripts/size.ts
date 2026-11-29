// Runtime size (minified + gzip).
//   --check  fail when the runtime is bigger than bench/size-baseline.json
//   --save   save the current size as the baseline
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const size = async (entry: string): Promise<{ min: number; gzip: number }> => {
  const r = await esbuild.build({ entryPoints: [entry], bundle: true, minify: true, format: "esm", write: false, logLevel: "silent" });
  const code = r.outputFiles![0]!.contents;
  return { min: code.length, gzip: gzipSync(code, { level: 9 }).length };
};
const current = await size(root + "dist/runtime/index.js");
console.log(`runtime ${(current.min / 1024).toFixed(1)} KB min, ${(current.gzip / 1024).toFixed(2)} KB gzip`);

const baseline = root + "bench/size-baseline.json";
if (process.argv.includes("--save")) {
  writeFileSync(baseline, JSON.stringify(current) + "\n");
  console.log("saved", baseline);
} else if (process.argv.includes("--check")) {
  if (!existsSync(baseline)) throw new Error("No size baseline yet: npm run size -- --save");
  const base = JSON.parse(readFileSync(baseline, "utf8")) as { gzip: number };
  const diff = current.gzip - base.gzip;
  console.log(`gzip vs baseline: ${diff >= 0 ? "+" : ""}${diff} bytes`);
  if (diff > 0) process.exit(1);
}

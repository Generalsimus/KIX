// Build: tsc for the compiler, plugin, CLI and all type declarations; esbuild for the browser
// runtime, as one file with internal property names shortened (users' minifiers can't do that).
import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, readdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
rmSync(root + "dist", { recursive: true, force: true });
execFileSync(process.execPath, [root + "node_modules/typescript/bin/tsc", "-p", root + "tsconfig.build.json"], { stdio: "inherit" });

/**
 * Internal properties of the runtime's own classes. Only names that never appear on DOM objects,
 * built-ins, public props or string keys read through `read(obj, "key")`.
 */
export const INTERNAL = [
  "first", "last", "prev", "next", "active", "owner", "depIndex", "tail", "head", "entry", "cache",
  "block", "runs", "running", "nodes", "names", "entries", "deps", "comps", "seenRun", "seenBy",
  "resume", "release", "pause", "comp", "sig", "stop", "memo", "detach", "attach", "fn", "ns",
  "start", "end", "kids", "parent", "dropFrom", "mountItem", "update", "context", "provide",
];

for (const f of readdirSync(root + "dist/runtime")) if (f.endsWith(".js")) rmSync(root + "dist/runtime/" + f);
await esbuild.build({
  entryPoints: [root + "src/runtime/index.ts"],
  outfile: root + "dist/runtime/index.js",
  bundle: true,
  format: "esm",
  target: "es2022",
  platform: "browser",
  mangleProps: new RegExp(`^(${INTERNAL.join("|")})$`),
  sourcemap: true,
  legalComments: "none",
  logLevel: "warning",
});

cpSync(root + "src/cli/templates", root + "dist/cli/templates", { recursive: true });
chmodSync(root + "dist/cli/index.js", 0o755);
console.log("built dist/");

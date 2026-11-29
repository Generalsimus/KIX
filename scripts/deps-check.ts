// List packages with newer versions on npm: KIX's own dependencies and the `kix new` templates.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const pkg = JSON.parse(readFileSync(root + "package.json", "utf8")) as PackageJson;
const templates = Object.fromEntries(
  [...readFileSync(root + "src/cli/versions.ts", "utf8").matchAll(/"?([@\w/-]+)"?:\s*"([^"]+)"/g)].map((m) => [m[1]!, m[2]!]),
);
const groups: Record<string, Record<string, string> | undefined> = { dependencies: pkg.dependencies, devDependencies: pkg.devDependencies, templates };
let outdated = 0;
for (const [group, deps] of Object.entries(groups)) {
  for (const [name, range] of Object.entries(deps ?? {})) {
    if (range.startsWith("npm:")) continue;
    let latest: string;
    try {
      latest = execFileSync("npm", ["view", name, "version"], { encoding: "utf8" }).trim();
    } catch {
      latest = "?";
    }
    const current = range.replace(/^[\^~]/, "");
    if (latest !== current) {
      outdated++;
      console.log(`${group.padEnd(16)} ${name.padEnd(24)} ${range.padEnd(10)} → ${latest}`);
    }
  }
}
console.log(outdated ? `\n${outdated} package(s) can be updated.` : "Everything is up to date.");

// @vitest-environment node
/**
 * Golden output: the compiled code for a corpus of real files must not change by accident.
 * After an intended output change, update with `npx vitest run test/compiler/corpus -u` and
 * review the diff.
 */
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { transform } from "../../src/compiler/index";
import { svgToComponent } from "../../src/plugin/svg";

const root = fileURLToPath(new URL("../..", import.meta.url));
const files: [name: string, code: string, id: string][] = [];
const add = (name: string, file: string) => files.push([name, readFileSync(root + file, "utf8"), file]);

for (const f of readdirSync(root + "test/behavior")) add(`behavior-${basename(f, ".test.tsx")}`, `test/behavior/${f}`);
add("example-app", "examples/app/src/index.tsx");
add("bench-app", "bench/app.tsx");
add("template-index", "src/cli/templates/shared/src/index.tsx");
for (const svg of ["examples/app/src/logo.svg", "src/cli/templates/shared/src/logo.svg"]) {
  files.push([`svg-${svg.split("/")[0]}`, svgToComponent(readFileSync(root + svg, "utf8")), svg + ".jsx"]);
}
const readme = readFileSync(root + "README.md", "utf8");
[...readme.matchAll(/```(jsx|tsx)\n([\s\S]*?)```/g)].forEach(([, lang, code], i) => files.push([`readme-${i}`, code!, `readme-${i}.${lang}`]));

describe("compiled output corpus", () => {
  for (const [name, code, id] of files) {
    it(name, async () => {
      const out = transform(code, id, { sourceMap: false });
      await expect(out === null ? "// no JSX" : out.code).toMatchFileSnapshot(join(root, "test/compiler/__corpus__", `${name}.js`));
    });
  }
});

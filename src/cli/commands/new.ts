/** `kix new [name]`: create a project from a template (asks for anything not given). */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { styleText } from "node:util";
import * as p from "@clack/prompts";
import { type Builder, copyTemplate, packageJson, tsconfig } from "../project.js";

const templates = fileURLToPath(new URL("../templates/", import.meta.url));

export interface NewOptions {
  name?: string;
  language?: "ts" | "js";
  builder?: Builder;
  install?: boolean;
  cwd?: string;
}

const validName = (name: string | undefined): string | undefined =>
  !name ? "Enter a name" : /^[a-z0-9][a-z0-9._-]*$/i.test(name) ? undefined : "Use letters, numbers, '-', '_' and '.'";

export async function createProject(options: NewOptions = {}): Promise<string | null> {
  const interactive = options.name === undefined || options.language === undefined || options.builder === undefined;
  if (interactive) p.intro(styleText("bold", "Create a KIX project"));
  const name = options.name ?? (await p.text({ message: "Project name", placeholder: "my-app", defaultValue: "my-app", validate: validName }));
  if (p.isCancel(name)) return null;
  const language = options.language ?? (await p.select({ message: "Language", options: [{ value: "ts" as const, label: "TypeScript" }, { value: "js" as const, label: "JavaScript" }] }));
  if (p.isCancel(language)) return null;
  const builder = options.builder ?? (await p.select({ message: "Bundler", options: [{ value: "vite" as const, label: "Vite", hint: "recommended" }, { value: "webpack" as const, label: "Webpack" }] }));
  if (p.isCancel(builder)) return null;

  const problem = validName(name);
  if (problem) throw new Error(problem);
  const dir = resolve(options.cwd ?? process.cwd(), name);
  if (existsSync(dir) && readdirSync(dir).length !== 0) throw new Error(`The folder "${name}" already exists and is not empty.`);
  mkdirSync(dir, { recursive: true });

  const ts = language === "ts";
  const ext = ts ? "tsx" : "jsx";
  copyTemplate(join(templates, "shared"), dir, { name, ext });
  copyTemplate(join(templates, builder), dir, { name, ext });
  renameSync(join(dir, "gitignore"), join(dir, ".gitignore"));
  if (!ts) {
    renameSync(join(dir, "src/index.tsx"), join(dir, "src/index.jsx"));
    rmSync(join(dir, "src/env.d.ts"));
  }
  writeFileSync(join(dir, "package.json"), JSON.stringify(packageJson(name, builder, ts), null, 2) + "\n");
  writeFileSync(join(dir, ts ? "tsconfig.json" : "jsconfig.json"), JSON.stringify(tsconfig(ts), null, 2) + "\n");

  if (options.install !== false) {
    const s = interactive ? p.spinner() : null;
    s?.start("Installing dependencies");
    const r = spawnSync("npm", ["install", "--no-fund", "--no-audit"], { cwd: dir, stdio: interactive ? "pipe" : "inherit", shell: process.platform === "win32" });
    s?.stop(r.status === 0 ? "Dependencies installed" : "npm install failed; run it yourself");
  }
  const next = `cd ${name}\nkix start`;
  if (interactive) p.outro(`${styleText("green", `Project "${name}" created.`)}\n\n${next}`);
  else console.log(`Project "${name}" created in ${dir}\n\n${next}`);
  return dir;
}

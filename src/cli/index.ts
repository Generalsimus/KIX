#!/usr/bin/env node
/**
 * The `kix` command.
 *
 *   kix new [name] [--ts|--js] [--vite|--webpack] [--no-install]
 *   kix start [--port 2206]      dev server
 *   kix build [--outDir dist]    production build
 *   kix <script> [...]           runs `npm run <script>`
 */

import { parseArgs, styleText } from "node:util";
import { createProject } from "./commands/new.js";
import { runScript } from "./commands/run.js";
import { checkForUpdate } from "./update-check.js";
import { version } from "./version.js";

const HELP = `kix ${version}

Usage:
  kix new [name]          Create a project (asks for anything not given)
      --ts | --js           language
      --vite | --webpack    bundler
      --no-install          don't run npm install
  kix start [--port N]    Start the dev server
  kix build [--outDir D]  Build for production
  kix <script> [args]     Run an npm script of the project
  kix --version | --help
`;

async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  if (command === undefined || command === "--help" || command === "-h") {
    console.log(HELP);
    return 0;
  }
  if (command === "--version" || command === "-v") {
    console.log(version);
    return 0;
  }
  if (command !== "new") return runScript(command, rest);
  const { values, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: { ts: { type: "boolean" }, js: { type: "boolean" }, vite: { type: "boolean" }, webpack: { type: "boolean" }, "no-install": { type: "boolean" } },
  });
  const notice = checkForUpdate();
  const dir = await createProject({
    name: positionals[0],
    language: values.ts ? "ts" : values.js ? "js" : undefined,
    builder: values.vite ? "vite" : values.webpack ? "webpack" : undefined,
    install: !values["no-install"],
  });
  await notice;
  return dir === null ? 1 : 0;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (e: Error) => {
    console.error(styleText("red", e.message));
    process.exit(1);
  },
);

/** `kix start` / `kix build` / `kix <script>`: run an npm script, passing --port / --outDir the way each bundler expects. */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

export function runScript(script: string, args: string[]): Promise<number> {
  const webpack = existsSync("webpack.config.js");
  const pass: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    const [flag, inline] = a.split("=", 2) as [string, string | undefined];
    const value = inline ?? (flag === "--port" || flag === "--outDir" ? args[++i] : undefined);
    if (flag === "--port" && value !== undefined) pass.push(...(webpack ? ["--env", `port=${value}`] : ["--port", value]));
    else if (flag === "--outDir" && value !== undefined) pass.push(...(webpack ? ["--env", `outDir=${value}`] : ["--outDir", value]));
    else pass.push(a);
  }
  return new Promise((resolve) => {
    const child = spawn("npm", ["run", script, ...(pass.length ? ["--", ...pass] : [])], { stdio: "inherit", shell: process.platform === "win32" });
    child.on("error", (e) => {
      console.error(e.message);
      resolve(1);
    });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

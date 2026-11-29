// Check the public types with TypeScript 5.9, 6 and 7 (skipLibCheck: false).
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../test/types", import.meta.url));
let failed = 0;
for (const version of ["5.9", "6.0", "7.0"]) {
  try {
    execFileSync("npx", ["-y", "-p", `typescript@${version}`, "tsc", "-p", dir], { stdio: "pipe", encoding: "utf8" });
    console.log(`✓ TypeScript ${version}`);
  } catch (e) {
    failed++;
    const out = e as { stdout?: string; stderr?: string };
    console.log(`✗ TypeScript ${version}\n${out.stdout ?? ""}${out.stderr ?? ""}`);
  }
}
process.exit(failed ? 1 : 0);

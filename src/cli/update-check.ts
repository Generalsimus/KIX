/** Tell the user when a newer KIX exists. It never updates anything by itself. */

import { styleText } from "node:util";
import { isNewer, version } from "./version.js";

export async function checkForUpdate(): Promise<void> {
  try {
    const res = await fetch("https://registry.npmjs.org/kix/latest", { signal: AbortSignal.timeout(2000) });
    const latest = ((await res.json()) as { version?: string }).version;
    if (latest && isNewer(latest, version)) {
      console.log(styleText("yellow", `KIX ${latest} is available (you have ${version}): npm i -g kix@latest`));
    }
  } catch {
    // offline or slow registry: say nothing
  }
}

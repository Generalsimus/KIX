/** The installed KIX version, and comparing versions. */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const version: string = (JSON.parse(readFileSync(fileURLToPath(new URL("../../package.json", import.meta.url)), "utf8")) as { version: string }).version;

/** `a` is newer than `b` (semver: 5.0.0 > 5.0.0-beta.2 > 5.0.0-beta.1 > 4.9.9). */
export function isNewer(a: string, b: string): boolean {
  const [ma, pa] = a.split("-", 2) as [string, string | undefined];
  const [mb, pb] = b.split("-", 2) as [string, string | undefined];
  const na = ma.split(".").map(Number);
  const nb = mb.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((na[i] ?? 0) !== (nb[i] ?? 0)) return (na[i] ?? 0) > (nb[i] ?? 0);
  if (pa === undefined || pb === undefined) return pa === undefined && pb !== undefined;
  const xa = pa.split(".");
  const xb = pb.split(".");
  for (let i = 0; i < Math.max(xa.length, xb.length); i++) {
    const [p, q] = [xa[i], xb[i]];
    if (p === q) continue;
    if (p === undefined) return false;
    if (q === undefined) return true;
    const [np, nq] = [Number(p), Number(q)];
    return !Number.isNaN(np) && !Number.isNaN(nq) ? np > nq : p > q;
  }
  return false;
}

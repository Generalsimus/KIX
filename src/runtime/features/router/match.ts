/**
 * Route patterns, compiled once per pattern.
 *
 * `unique`: the whole path must match; `:param`, `(optional)` and `*splat` are supported.
 * Otherwise the path must start with the pattern at a `/` boundary (`/user/:id` matches
 * `/user/5` and `/user/5/edit`, not `/users`). `/` matches every path.
 */

export interface Pattern {
  re: RegExp;
  names: string[];
}

const patterns = new Map<string, Pattern>();
const escape = (ch: string): string => (/[-[\]{}()*+!<=?.\/\\^$|#\s,]/.test(ch) ? "\\" + ch : ch);

export function compile(pattern: string, unique: boolean): Pattern {
  const key = (unique ? "1" : "0") + pattern;
  let p = patterns.get(key);
  if (p !== undefined) return p;
  const names: string[] = [];
  let src = "";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]!;
    if (ch === ":" || (unique && ch === "*")) {
      let j = i + 1;
      while (j < pattern.length && /\w/.test(pattern[j]!)) j++;
      if (ch === ":" && j === i + 1) {
        src += escape(ch);
        continue;
      }
      names.push(pattern.slice(i + 1, j));
      src += ch === ":" ? "([^/]+)" : "(.*?)";
      i = j - 1;
    } else if (unique && ch === "(") {
      src += "(?:";
    } else if (unique && ch === ")") {
      src += ")?";
    } else {
      src += escape(ch);
    }
  }
  const re = unique ? "^" + src + "$" : pattern.endsWith("/") ? "^" + src : "^" + src + "(?=/|$)";
  p = { re: new RegExp(re, "i"), names };
  patterns.set(key, p);
  return p;
}

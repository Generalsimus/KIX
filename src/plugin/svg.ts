/**
 * `.svg` file → KIX component source (JSX). KIX uses real attribute names (`class`,
 * `stroke-width`, `xlink:href`), so SVG markup is almost valid KIX JSX already. Props passed to
 * the component override the attributes of the root `<svg>`.
 */
export function svgToComponent(svg: string): string {
  let s = svg
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE[\s\S]*?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();
  const start = s.search(/<svg[\s>]/i);
  if (start === -1) throw new Error("Not an SVG file: no <svg> element found.");
  s = s.slice(start);

  // Escape `{` and `}` outside of tags (JSX would read them as expressions).
  let out = "";
  let inTag = false;
  let quote = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (inTag) {
      if (quote !== "") {
        if (ch === quote) quote = "";
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === ">") inTag = false;
      out += ch;
    } else if (ch === "<") {
      inTag = true;
      out += ch;
    } else if (ch === "{") out += "&#123;";
    else if (ch === "}") out += "&#125;";
    else out += ch;
  }

  // Add `{...props}` at the end of the root tag.
  let end = 0;
  quote = "";
  for (let i = 4; i < out.length; i++) {
    const ch = out[i]!;
    if (quote !== "") {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === ">") {
      end = out[i - 1] === "/" ? i - 1 : i;
      break;
    }
  }
  out = out.slice(0, end) + " {...props}" + out.slice(end);
  return `export default function SvgComponent(props) {\n  return (${out});\n}\n`;
}

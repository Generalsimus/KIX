/** `style={{ color: "red", "--size": "2px", marginTop: "1px" }}`. */

export function setStyle(el: HTMLElement, style: Record<string, unknown>): void {
  const s = el.style;
  s.cssText = "";
  for (const key in style) {
    const v = style[key];
    if (v == null || v === false) continue;
    if (key.includes("-")) s.setProperty(key, String(v));
    else (s as any)[key] = v;
  }
}

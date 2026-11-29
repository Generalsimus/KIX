/** Values shown as text. */

export const text = (s: string): Text => document.createTextNode(s);

/** Strings, numbers, booleans, bigints, null and undefined are shown as one text node. */
export const isText = (v: unknown): boolean => {
  const t = typeof v;
  return t === "string" || t === "number" || t === "boolean" || t === "bigint" || v == null;
};

/** The text for a value where `isText(value)` (booleans and null / undefined show nothing). */
export const toText = (v: unknown): string => {
  const t = typeof v;
  return t === "string" ? (v as string) : t === "number" || t === "bigint" ? String(v) : "";
};

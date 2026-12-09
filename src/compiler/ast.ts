/** AST type and small helpers shared by the compiler stages. */

/** An ESTree / TS-ESTree node from oxc-parser (offsets are UTF-16, like JavaScript strings). */
export type AstNode = { type: string; start: number; end: number; [key: string]: any };

/** Lowercase names, names with `-`, and `a:b` are elements; anything else is a component. */
export const isIntrinsicTag = (name: AstNode): boolean =>
  name.type === "JSXNamespacedName" ||
  (name.type === "JSXIdentifier" && (/^[a-z]/.test(name.name) || name.name.includes("-")));

export const isEventName = (name: string): boolean => /^on[A-Z]/.test(name);

/** `name` or `ns:name` of a JSX attribute / tag. */
export const jsxName = (n: AstNode): string =>
  n.type === "JSXNamespacedName" ? `${n.namespace.name}:${n.name.name}` : n.name;

/** A function written in place (type assertions around it are ignored). */
export function isFunction(n: AstNode): boolean {
  while (n.type === "TSAsExpression" || n.type === "TSSatisfiesExpression" || n.type === "TSNonNullExpression") n = n.expression;
  return n.type === "ArrowFunctionExpression" || n.type === "FunctionExpression";
}

/** A value that is the same every time: string, number, boolean, null, `-1`, `` `text` ``. */
export function isLiteral(n: AstNode): boolean {
  switch (n.type) {
    case "Literal":
      return !(n.regex || n.value instanceof RegExp);
    case "TemplateLiteral":
      return n.expressions.length === 0;
    case "UnaryExpression":
      return (n.operator === "-" || n.operator === "+" || n.operator === "!") && n.argument.type === "Literal";
  }
  return false;
}

/** End of the directive prologue ("use strict"; …) of a statement list. */
export function directivesEnd(list: AstNode[], fallback = 0): number {
  let end = fallback;
  for (const st of list) {
    if (st.type === "ExpressionStatement" && typeof st.directive === "string") end = st.end;
    else break;
  }
  return end;
}

/**
 * Starts of the expression statements that sit in a statement list (a block, the program, a
 * `switch` case). Code put in front of such a statement may start with `(`.
 */
export function statementStarts(program: AstNode): Set<number> {
  const starts = new Set<number>();
  const visit = (n: unknown): void => {
    if (Array.isArray(n)) return n.forEach(visit);
    if (n === null || typeof n !== "object" || typeof (n as AstNode).type !== "string") return;
    const node = n as AstNode;
    const list = node.type === "SwitchCase" ? node.consequent : node.type === "Program" || node.type === "BlockStatement" || node.type === "StaticBlock" ? node.body : null;
    if (list !== null) for (const st of list) if (st.type === "ExpressionStatement") starts.add(st.start);
    for (const key in node) if (key !== "parent") visit(node[key]);
  };
  visit(program);
  return starts;
}

/**
 * True when a statement starting at `at` needs a `;` in front once it begins with `(`: the code
 * before it doesn't end with `;`, `{` or `}`, so JavaScript would read `a()\n(b)` as `a()(b)`.
 * (A comment before it counts as "doesn't end with": an extra `;` there is harmless.)
 */
export function needsSemicolonBefore(code: string, at: number): boolean {
  let i = at - 1;
  while (i >= 0 && /\s/.test(code[i]!)) i--;
  return i >= 0 && code[i] !== ";" && code[i] !== "{" && code[i] !== "}";
}

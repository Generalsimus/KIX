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

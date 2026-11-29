/** Classes: methods and static blocks are host scopes; field values get their own host. */

import { Scope } from "../scope.js";
import type { State, Visitor } from "../walk.js";
import { visitFunction } from "./functions.js";

const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

const visitClass: Visitor = (node, s, w) => {
  if (node.declare) return;
  if (node.decorators) for (const d of node.decorators) w.expr(d, s);
  const scope = new Scope(s.scope, "block", node, -1);
  const inner: State = { ...s, scope };
  if (node.type === "ClassExpression" && node.id) w.declare(node.id.name, "other", scope);
  w.expr(node.superClass, inner);
  const body: State = { ...inner, ctx: null };
  for (const el of node.body.body) {
    if (el.decorators) for (const d of el.decorators) w.expr(d, body);
    if (el.computed) w.expr(el.key, body);
    if (el.type === "StaticBlock") {
      w.statements(el.body, { ...body, scope: w.host(el, el.start, scope) });
    } else if (el.value) {
      if (FUNCTIONS.has(el.value.type)) visitFunction(el.value, body, w);
      else w.expr(el.value, { ...body, scope: w.host({ type: "FieldInit", start: el.value.start, end: el.value.end }, -1, scope, "field") });
    }
  }
};

export const classes: Record<string, Visitor> = {
  ClassDeclaration: visitClass,
  ClassExpression: visitClass,
  // members are handled by the class visitor
  PropertyDefinition: () => {},
  MethodDefinition: () => {},
};

/** Run the scope walker over a program and return what it finds (then `resolve` it). */

import type { AstNode } from "../ast.js";
import type { ScopeAnalysis } from "./analysis.js";
import { resolve } from "./resolve.js";
import { Scope } from "./scope.js";
import { Walker } from "./walk.js";
import { assignments } from "./visitors/assignments.js";
import { blocks } from "./visitors/blocks.js";
import { classes } from "./visitors/classes.js";
import { declarations } from "./visitors/declarations.js";
import { functions } from "./visitors/functions.js";
import { identifiers } from "./visitors/identifiers.js";
import { jsx } from "./visitors/jsx.js";
import { loops } from "./visitors/loops.js";
import { members } from "./visitors/members.js";

const visitors = {
  ...blocks,
  ...declarations,
  ...classes,
  ...functions,
  ...loops,
  ...assignments,
  ...members,
  ...identifiers,
  ...jsx,
};

export function analyzeScopes(program: AstNode): ScopeAnalysis {
  const module = new Scope(null, "module", program, 0);
  const out: ScopeAnalysis = {
    module,
    hosts: [],
    loopBodies: new Map(),
    reads: [],
    writes: [],
    members: [],
    methodCalls: [],
    calls: [],
    comparisons: [],
    contexts: new Map(),
    jsxRoots: [],
    forTargets: [],
  };
  new Walker(out, visitors).visit(program, { scope: module, ctx: null, depth: 0, statement: false, valueUsed: true });
  resolve(out);
  return out;
}

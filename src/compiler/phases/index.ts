/**
 * The whole compiler, in order. Each phase is one rule in its own file.
 *
 * JSX phases change the JSX IR; source phases add edits to the rest of the file.
 * To add a rule: write `phases/my-rule.ts`, add one line here, add a test.
 */

import type { Job } from "../job.js";
import { directBindings } from "./direct-bindings.js";
import { events } from "./events.js";
import { hoist } from "./hoist.js";
import { jsxText } from "./jsx-text.js";
import { memoMap } from "./memo-map.js";
import { namespaces } from "./namespaces.js";
import { reactiveReads } from "./reactive-reads.js";
import { selectors } from "./selectors.js";
import { spreads } from "./spreads.js";
import { stateObjects } from "./state-objects.js";
import { staticValues } from "./static-values.js";
import { trackedWrites } from "./tracked-writes.js";

export type Phase = (job: Job) => void;

export const phases: Phase[] = [
  // JSX phases
  jsxText, //       whitespace rules + HTML entities
  namespaces, //    xmlns → element namespace info
  events, //        on* → direct or lazy handlers
  staticValues, //  plain value or dynamic
  directBindings, // one plain read → bound straight to the property (no computation)
  spreads, //       attribute order with {...spread}
  hoist, //         static JSX → module constants
  // source phases (the order of their edits matters)
  selectors, //     watched === value → _$k (only the old and new value's rows wake up)
  reactiveReads, // reads in JSX → _$r / _$q
  memoMap, //       list.map(item => <jsx/>) → _$m
  trackedWrites, // writes copied to state objects
  stateObjects, //  state objects + initial values
];

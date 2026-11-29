# The KIX compiler

JSX → code that makes the KIX runtime fast. Compile speed is not a goal; the code it writes is.
The output format (the helpers compiled code calls) is defined in `src/runtime/nodes.ts` and
`src/runtime/compiled.ts`; `test/compiler/__corpus__/` shows real examples.

```
transform(code, id)
  parse.ts         oxc-parser → AST (the only file that knows the parser)
  scope/           understand the file: scopes, bindings, reads, writes, JSX expressions
  ingest.ts        each JSX tree → IR (ir.ts)
  phases/          small rules, run in the order of phases/index.ts
  print/           apply the source edits, print the JSX IR as code, add imports / header
```

## Stages

**`scope/`** walks the AST once (`walk.ts`: visitors by node type, the state is passed to every
visitor). The visitors are grouped by topic in `scope/visitors/`. It finds every scope and binding,
every read and write, every JSX expression (with its `ReactiveContext`) and every JSX root.
`resolve.ts` then decides which bindings are **tracked** (read in JSX and written somewhere) and
gives them a key on their host's state object. The result (`ScopeAnalysis`) is read-only after this.

**`ingest.ts`** turns each JSX root into IR: elements, components, fragments, text, expressions,
attributes. It only copies the syntax; it decides nothing.

**`phases/`** are the rules. Each is a function `(job) => void` in its own file:

- **JSX phases** change the IR: `jsx-text`, `namespaces`, `events`, `static-values`,
  `direct-bindings`, `spreads`, `hoist`.
- **Source phases** add edits (`edits.ts`) to the rest of the file: `selectors`, `reactive-reads`,
  `memo-map`, `tracked-writes`, `state-objects`. The order of their edits matters (several can
  land on one position), so keep their order in `phases/index.ts`.

The rules that exist only to make the runtime do less: `static-values` (no work for values that
can't change), `direct-bindings` (no computation for plain reads), `selectors` (two rows wake up
instead of all), `memo-map` (one DOM per list item), `hoist` (static JSX built once), `events`
(handlers written in place are used directly).

**`print/`** applies the edits (overwrites first, then insertions; insertions at the edges of a
JSX root wait until that root is printed), prints each JSX tree innermost first, and adds the
header: helper imports, the module state object, hoisted JSX.

## The Job

`job.ts`: everything one compilation works on: the source, the AST, the scope analysis, the JSX
roots (IR), the edits, the names (`names.ts`: helper prefix, state objects, hoisted constants) and
the header. Phases communicate only through the Job.

## Adding a rule

1. Write `phases/my-rule.ts` with a header comment: what it does and what the engine saves.
2. Add one line to `phases/index.ts`, in the right place.
3. Add a test to `test/compiler/phases.test.ts`.
4. If the output changes, update the golden files on purpose and review the diff:
   `npx vitest run test/compiler/corpus -u`.

## Tests

- `test/compiler/corpus.test.ts`: golden output for real files (every behaviour test, the examples,
  the benchmark app, the CLI template, the README examples). Any output change shows up here.
- `test/compiler/phases.test.ts`: one test per phase.
- `test/compiler/transform.test.ts`: the public `transform()`.

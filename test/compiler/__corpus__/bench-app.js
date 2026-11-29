import { _$b, _$c, _$d, _$e, _$k, _$m, _$r } from "kix";
const _$s0 = {};
const _$h0 = /* @__PURE__ */ _$e("i", void 0, void 0, void 0, ["hidden"]);
const _$h1 = /* @__PURE__ */ _$e("h2", void 0, void 0, void 0, ["Panel"]);
const _$h2 = /* @__PURE__ */ _$e("span", ["class", "remove", "aria-hidden", "true"], void 0, void 0, ["x"]);
const _$h3 = /* @__PURE__ */ _$e("td", ["class", "col-md-6"]);
// Benchmark app: built with the current KIX and run in headless Chrome by bench/run.ts.
import kix from "kix";

const A = ["pretty", "large", "big", "small", "tall", "short", "long", "handsome", "plain", "quaint", "clean", "elegant"];
const C = ["red", "yellow", "blue", "green", "pink", "brown", "purple", "white", "black", "orange"];
const N = ["table", "chair", "house", "bbq", "desk", "car", "pony", "cookie", "sandwich", "burger", "pizza", "mouse"];
let seed = 1;
const rnd = (n: number) => ((seed = (seed * 16807) % 2147483647), seed % n);
let nextId = 1;
const build = (count: number) => {
  const out = new Array(count);
  for (let i = 0; i < count; i++) out[i] = { id: nextId++, label: `${A[rnd(A.length)]} ${C[rnd(C.length)]} ${N[rnd(N.length)]}` };
  return out;
};

let rows: { id: number; label: string }[] = [];;_$s0.d = rows;
let selected = 0;;_$s0.a = selected;
let counter = 0;;_$s0.b = counter;
let show = true;;_$s0.c = show;

const Row = (props: { row: { id: number; label: string } }) => (
  _$e("tr", void 0, ["class", () => (_$k(_$s0, "a", _$r(props, "row", "id")) ? "danger" : "")], void 0, [_$e("td", ["class", "col-md-1"], void 0, void 0, [_$b(props, "row", "id")]), _$e("td", ["class", "col-md-4"], void 0, void 0, [_$e("a", void 0, void 0, ["onClick", () => ((_$s0.a = selected = props.row.id))], [_$b(props, "row", "label")])]), _$e("td", ["class", "col-md-1"], void 0, void 0, [_$e("a", void 0, void 0, ["onClick", () => ((_$s0.d = rows = rows.filter((r) => r !== props.row)))], [_$h2])]), _$h3])
);

const app = (
  _$e("div", void 0, void 0, void 0, [_$e("p", void 0, void 0, void 0, [_$b(_$s0, "b")]), _$e("div", void 0, void 0, void 0, [_$d(() => (_$r(_$s0, "c") ? _$e("section", void 0, void 0, void 0, [_$h1, _$e("p", void 0, void 0, void 0, [_$b(_$s0, "b")])]) : _$h0))]), _$e("table", void 0, void 0, void 0, [_$e("tbody", void 0, void 0, void 0, [_$d(() => (_$m(_$r(_$s0, "d"), (row) => _$c(Row, {"row": row}), 0)))])])])
);
kix(document.body, app);

const flush = () => document.body.offsetHeight;
const ops: [string, () => void, () => void][] = [
  ["create 1k", () => {}, () => ((_$s0.d = rows = build(1000)))],
  ["create 10k", () => {}, () => ((_$s0.d = rows = build(10000)))],
  ["replace 1k", () => ((_$s0.d = rows = build(1000))), () => ((_$s0.d = rows = build(1000)))],
  ["update every 10th (1k)", () => ((_$s0.d = rows = build(1000))), () => { for (let i = 0; i < rows.length; i += 10) rows[i]!.label += " !!!"; }],
  ["select row (1k)", () => ((_$s0.d = rows = build(1000))), () => ((_$s0.a = selected = rows[5]!.id))],
  ["swap rows (1k)", () => ((_$s0.d = rows = build(1000))), () => { const r = rows.slice(); const t = r[1]!; r[1] = r[998]!; r[998] = t; (_$s0.d = rows = r); }],
  ["remove row (1k)", () => ((_$s0.d = rows = build(1000))), () => ((_$s0.d = rows = rows.filter((_, i) => i !== 500)))],
  ["append 1k to 1k", () => ((_$s0.d = rows = build(1000))), () => ((_$s0.d = rows = rows.concat(build(1000))))],
  ["clear 1k", () => ((_$s0.d = rows = build(1000))), () => ((_$s0.d = rows = []))],
  ["counter x10k", () => ((_$s0.d = rows = [])), () => { for (let i = 0; i < 10000; i++) (counter++, _$s0.b = counter); }],
  ["toggle x1k + counter", () => ((_$s0.d = rows = [])), () => { for (let i = 0; i < 1000; i++) (_$s0.c = show = !show); (counter++, _$s0.b = counter); }],
];

const RUNS = 20, WARM = 3;
const results: Record<string, number> = {};
for (const [name, setup, op] of ops) {
  const times: number[] = [];
  for (let r = 0; r < RUNS + WARM; r++) {
    (_$s0.d = rows = []);
    flush();
    setup();
    flush();
    const t = performance.now();
    op();
    flush();
    if (r >= WARM) times.push(performance.now() - t);
  }
  times.sort((a, b) => a - b);
  results[name] = times[times.length >> 1]!;
}
(_$s0.d = rows = build(1000));
flush();
const textNodes = (() => { let c = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) c++; return c; })();
(results as any)["text nodes (1k rows)"] = textNodes;
const pre = document.createElement("pre");
pre.id = "out";
pre.textContent = JSON.stringify({ results });
document.documentElement.appendChild(pre);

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

let rows: { id: number; label: string }[] = [];
let selected = 0;
let counter = 0;
let show = true;

const Row = (props: { row: { id: number; label: string } }) => (
  <tr class={selected === props.row.id ? "danger" : ""}>
    <td class="col-md-1">{props.row.id}</td>
    <td class="col-md-4"><a onClick={() => (selected = props.row.id)}>{props.row.label}</a></td>
    <td class="col-md-1"><a onClick={() => (rows = rows.filter((r) => r !== props.row))}><span class="remove" aria-hidden="true">x</span></a></td>
    <td class="col-md-6"></td>
  </tr>
);

const app = (
  <div>
    <p>{counter}</p>
    <div>{show ? <section><h2>Panel</h2><p>{counter}</p></section> : <i>hidden</i>}</div>
    <table><tbody>{rows.map((row) => <Row row={row} />)}</tbody></table>
  </div>
);
kix(document.body, app);

const flush = () => document.body.offsetHeight;
const ops: [string, () => void, () => void][] = [
  ["create 1k", () => {}, () => (rows = build(1000))],
  ["create 10k", () => {}, () => (rows = build(10000))],
  ["replace 1k", () => (rows = build(1000)), () => (rows = build(1000))],
  ["update every 10th (1k)", () => (rows = build(1000)), () => { for (let i = 0; i < rows.length; i += 10) rows[i]!.label += " !!!"; }],
  ["select row (1k)", () => (rows = build(1000)), () => (selected = rows[5]!.id)],
  ["swap rows (1k)", () => (rows = build(1000)), () => { const r = rows.slice(); const t = r[1]!; r[1] = r[998]!; r[998] = t; rows = r; }],
  ["remove row (1k)", () => (rows = build(1000)), () => (rows = rows.filter((_, i) => i !== 500))],
  ["append 1k to 1k", () => (rows = build(1000)), () => (rows = rows.concat(build(1000)))],
  ["clear 1k", () => (rows = build(1000)), () => (rows = [])],
  ["counter x10k", () => (rows = []), () => { for (let i = 0; i < 10000; i++) counter++; }],
  ["toggle x1k + counter", () => (rows = []), () => { for (let i = 0; i < 1000; i++) show = !show; counter++; }],
];

const RUNS = 20, WARM = 3;
const results: Record<string, number> = {};
for (const [name, setup, op] of ops) {
  const times: number[] = [];
  for (let r = 0; r < RUNS + WARM; r++) {
    rows = [];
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
rows = build(1000);
flush();
const textNodes = (() => { let c = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) c++; return c; })();
(results as any)["text nodes (1k rows)"] = textNodes;
const pre = document.createElement("pre");
pre.id = "out";
pre.textContent = JSON.stringify({ results });
document.documentElement.appendChild(pre);

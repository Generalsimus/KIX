import { _$b, _$c, _$d, _$e, _$k, _$m, _$r } from "kix";
import { describe, expect, it } from "vitest";
import { mount } from "../helpers";

describe("lists from list.map(item => <jsx/>)", () => {
  it("same item → same DOM: swapping, removing and appending keep the other rows", () => {const _$s0 = {};
    let rows = [{ id: 1, label: "a" }, { id: 2, label: "b" }, { id: 3, label: "c" }];;_$s0.a = rows;
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$d(() => (_$m(_$r(_$s0, "a"), (r) => _$e("li", void 0, void 0, void 0, [_$b(r, "label")]), 0)))]));
    const [a, b, c] = root.querySelectorAll("li");
    (_$s0.a = rows = [rows[2]!, rows[1]!, rows[0]!]);
    const after = root.querySelectorAll("li");
    expect([after[0], after[1], after[2]]).toEqual([c, b, a]);
    (_$s0.a = rows = rows.filter((r) => r.id !== 2));
    expect(root.textContent).toBe("ca");
    (_$s0.a = rows = [...rows, { id: 4, label: "d" }]);
    expect(root.querySelectorAll("li")[0]).toBe(c);
    expect(root.textContent).toBe("cad");
  });

  it("reactive parts of each row stay live", () => {
    const rows = [{ label: "a" }, { label: "b" }];
    const s = { rows };
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$d(() => (_$m(_$r(s, "rows"), (r) => _$e("li", void 0, ["class", _$b(r, "label")], void 0, [_$b(r, "label")]), 1)))]));
    rows[1]!.label = "B";
    expect(root.innerHTML).toBe('<ul><li class="a">a</li><li class="B">B</li></ul>');
  });

  it("components per row", () => {const _$s1 = {};
    let selected = 0;;_$s1.a = selected;
    const Row = (p: { row: { id: number } }) => _$e("tr", void 0, ["class", () => (_$k(_$s1, "a", _$r(p, "row", "id")) ? "on" : "")], void 0, [_$e("td", void 0, void 0, void 0, [_$b(p, "row", "id")])]);
    let rows = [{ id: 1 }, { id: 2 }];;_$s1.b = rows;
    const root = mount(_$e("table", void 0, void 0, void 0, [_$e("tbody", void 0, void 0, void 0, [_$d(() => (_$m(_$r(_$s1, "b"), (row) => _$c(Row, {"row": row}), 2)))])]));
    (_$s1.a = selected = 2);
    expect(root.querySelectorAll("tr")[1]!.className).toBe("on");
    const first = root.querySelector("tr");
    (_$s1.b = rows = [...rows, { id: 3 }]);
    expect(root.querySelector("tr")).toBe(first);
    expect(root.querySelectorAll("tr").length).toBe(3);
  });

  it("callbacks that use the index are not cached (the index stays right)", () => {const _$s2 = {};
    let items = ["x", "y"];;_$s2.a = items;
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$d(() => (_$r(_$s2, "a").map((v, i) => _$e("li", void 0, void 0, void 0, [i, ":", v]))))]));
    (_$s2.a = items = ["y", "x"]);
    expect(root.textContent).toBe("0:y1:x");
  });

  it("primitive items and the same item twice", () => {const _$s3 = {};
    const o = { v: "o" };
    let items: any[] = ["a", o, o, "a"];;_$s3.a = items;
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$d(() => (_$m(_$r(_$s3, "a"), (x) => _$e("li", void 0, void 0, void 0, [_$d(() => (typeof x === "string" ? x : _$r(x, "v")))]), 3)))]));
    expect(root.textContent).toBe("aooa");
    (_$s3.a = items = [o]);
    expect(root.textContent).toBe("o");
  });
});

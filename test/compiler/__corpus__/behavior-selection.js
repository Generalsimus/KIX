import { _$b, _$d, _$e, _$k, _$m, _$r } from "kix";
import { describe, expect, it } from "vitest";
import { mount } from "../helpers";

describe("selection (watched === value)", () => {
  it("only the old and the new row run again", () => {const _$s0 = {};
    let selected = 0;;_$s0.a = selected;
    let runs = 0;
    const count = (v: string) => (runs++, v);
    const rows = Array.from({ length: 100 }, (_, i) => ({ id: i + 1 }));
    const root = mount(_$e("ul", void 0, void 0, void 0, [_$m(rows, (r) => _$e("li", void 0, ["class", () => (count(_$k(_$s0, "a", _$r(r, "id")) ? "on" : ""))], void 0, [_$b(r, "id")]), 0)]));
    expect(root.querySelectorAll(".on").length).toBe(0);
    runs = 0;
    (_$s0.a = selected = 5);
    expect(runs).toBe(1);
    expect(root.querySelector(".on")!.textContent).toBe("5");
    runs = 0;
    (_$s0.a = selected = 7);
    expect(runs).toBe(2);
    expect([...root.querySelectorAll(".on")].map((e) => e.textContent)).toEqual(["7"]);
    runs = 0;
    (_$s0.a = selected = 7); // every assignment notifies: the selected row runs again
    expect(runs).toBe(1);
  });

  it("!==, object properties, and the other side still updates", () => {
    const state = { sel: "a" };
    const item = { key: "a" };
    const root = mount(_$e("p", void 0, ["class", () => (!_$k(state, "sel", _$r(item, "key")) ? "off" : "on")], void 0, ["x"]));
    const p = root.querySelector("p")!;
    expect(p.className).toBe("on");
    state.sel = "b";
    expect(p.className).toBe("off");
    item.key = "b";
    expect(p.className).toBe("on");
  });

  it("works outside lists and with values that are not watchable", () => {const _$s1 = {};
    let mode = "x";;_$s1.a = mode;
    const frozen = Object.freeze({ v: 1 });
    const root = mount(_$e("div", void 0, void 0, void 0, [_$e("b", void 0, void 0, void 0, [_$d(() => (_$k(_$s1, "a", "x") ? "X" : "Y"))]), _$e("i", void 0, void 0, void 0, [_$d(() => (_$k(frozen, "v", 1) ? "one" : "?"))])]));
    (_$s1.a = mode = "y");
    expect(root.textContent).toBe("Yone");
  });
});

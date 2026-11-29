import { describe, expect, it } from "vitest";
import { mount } from "../helpers";

describe("selection (watched === value)", () => {
  it("only the old and the new row run again", () => {
    let selected = 0;
    let runs = 0;
    const count = (v: string) => (runs++, v);
    const rows = Array.from({ length: 100 }, (_, i) => ({ id: i + 1 }));
    const root = mount(<ul>{rows.map((r) => <li class={count(selected === r.id ? "on" : "")}>{r.id}</li>)}</ul>);
    expect(root.querySelectorAll(".on").length).toBe(0);
    runs = 0;
    selected = 5;
    expect(runs).toBe(1);
    expect(root.querySelector(".on")!.textContent).toBe("5");
    runs = 0;
    selected = 7;
    expect(runs).toBe(2);
    expect([...root.querySelectorAll(".on")].map((e) => e.textContent)).toEqual(["7"]);
    runs = 0;
    selected = 7; // every assignment notifies: the selected row runs again
    expect(runs).toBe(1);
  });

  it("!==, object properties, and the other side still updates", () => {
    const state = { sel: "a" };
    const item = { key: "a" };
    const root = mount(<p class={state.sel !== item.key ? "off" : "on"}>x</p>);
    const p = root.querySelector("p")!;
    expect(p.className).toBe("on");
    state.sel = "b";
    expect(p.className).toBe("off");
    item.key = "b";
    expect(p.className).toBe("on");
  });

  it("works outside lists and with values that are not watchable", () => {
    let mode = "x";
    const frozen = Object.freeze({ v: 1 });
    const root = mount(<div><b>{mode === "x" ? "X" : "Y"}</b><i>{frozen.v === 1 ? "one" : "?"}</i></div>);
    mode = "y";
    expect(root.textContent).toBe("Yone");
  });
});

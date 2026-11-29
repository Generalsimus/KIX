import { describe, expect, it } from "vitest";
import { mount } from "../helpers";

describe("lists from list.map(item => <jsx/>)", () => {
  it("same item → same DOM: swapping, removing and appending keep the other rows", () => {
    let rows = [{ id: 1, label: "a" }, { id: 2, label: "b" }, { id: 3, label: "c" }];
    const root = mount(<ul>{rows.map((r) => <li>{r.label}</li>)}</ul>);
    const [a, b, c] = root.querySelectorAll("li");
    rows = [rows[2]!, rows[1]!, rows[0]!];
    const after = root.querySelectorAll("li");
    expect([after[0], after[1], after[2]]).toEqual([c, b, a]);
    rows = rows.filter((r) => r.id !== 2);
    expect(root.textContent).toBe("ca");
    rows = [...rows, { id: 4, label: "d" }];
    expect(root.querySelectorAll("li")[0]).toBe(c);
    expect(root.textContent).toBe("cad");
  });

  it("reactive parts of each row stay live", () => {
    const rows = [{ label: "a" }, { label: "b" }];
    const s = { rows };
    const root = mount(<ul>{s.rows.map((r) => <li class={r.label}>{r.label}</li>)}</ul>);
    rows[1]!.label = "B";
    expect(root.innerHTML).toBe('<ul><li class="a">a</li><li class="B">B</li></ul>');
  });

  it("components per row", () => {
    let selected = 0;
    const Row = (p: { row: { id: number } }) => <tr class={selected === p.row.id ? "on" : ""}><td>{p.row.id}</td></tr>;
    let rows = [{ id: 1 }, { id: 2 }];
    const root = mount(<table><tbody>{rows.map((row) => <Row row={row} />)}</tbody></table>);
    selected = 2;
    expect(root.querySelectorAll("tr")[1]!.className).toBe("on");
    const first = root.querySelector("tr");
    rows = [...rows, { id: 3 }];
    expect(root.querySelector("tr")).toBe(first);
    expect(root.querySelectorAll("tr").length).toBe(3);
  });

  it("callbacks that use the index are not cached (the index stays right)", () => {
    let items = ["x", "y"];
    const root = mount(<ul>{items.map((v, i) => <li>{i}:{v}</li>)}</ul>);
    items = ["y", "x"];
    expect(root.textContent).toBe("0:y1:x");
  });

  it("primitive items and the same item twice", () => {
    const o = { v: "o" };
    let items: any[] = ["a", o, o, "a"];
    const root = mount(<ul>{items.map((x) => <li>{typeof x === "string" ? x : x.v}</li>)}</ul>);
    expect(root.textContent).toBe("aooa");
    items = [o];
    expect(root.textContent).toBe("o");
  });
});

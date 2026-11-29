import { describe, expect, it } from "vitest";
import { Component } from "kix";
import { mount, nodeCount } from "../helpers";

describe("direct bindings ({obj.key}, {count})", () => {
  it("update the text node in place", () => {
    const row = { label: "a" };
    let count = 1;
    const root = mount(<p>{row.label}-{count}</p>);
    row.label = "b";
    count = 2;
    expect(root.textContent).toBe("b-2");
    expect(nodeCount(root.firstChild!)).toBe(3);
  });

  it("a value that becomes JSX becomes a region, and keeps updating", () => {
    const s: { v: any } = { v: "text" };
    const root = mount(<div>{s.v}</div>);
    s.v = <b>bold</b>;
    expect(root.innerHTML).toBe("<div><b>bold</b></div>");
    s.v = "again";
    expect(root.textContent).toBe("again");
    s.v = [<i>1</i>, <i>2</i>];
    expect(root.innerHTML).toBe("<div><i>1</i><i>2</i></div>");
  });

  it("starts as JSX too", () => {
    const s: { v: any } = { v: <b>x</b> };
    const root = mount(<div>{s.v}</div>);
    expect(root.innerHTML).toBe("<div><b>x</b></div>");
    s.v = "t";
    expect(root.textContent).toBe("t");
  });

  it("inside a hidden part: paused, then shows the latest value", () => {
    let show = true;
    const row = { label: "a" };
    const root = mount(<div>{show ? <p>{row.label}</p> : null}</div>);
    show = false;
    row.label = "changed while hidden";
    show = true;
    expect(root.textContent).toBe("changed while hidden");
    row.label = "live again";
    expect(root.textContent).toBe("live again");
  });

  it("frozen objects and this.prop in class components", () => {
    const f = Object.freeze({ v: "frozen" });
    class C extends Component<{ t: string }> {
      render() {
        return <b>{this.t}</b>;
      }
    }
    let t = "x";
    const root = mount(<div>{f.v}<C t={t} /></div>);
    t = "y";
    expect(root.textContent).toBe("frozeny");
  });
});

describe("direct bindings on read chains ({props.row.label})", () => {
  it("re-links when an object in the middle changes", () => {
    const Row = (p: { row: { label: string } }) => <b>{p.row.label}</b>;
    let row = { label: "a" };
    const root = mount(<Row row={row} />);
    const old = row;
    row = { label: "b" };
    expect(root.textContent).toBe("b");
    old.label = "stale";
    expect(root.textContent).toBe("b");
    row.label = "c";
    expect(root.textContent).toBe("c");
  });

  it("a missing link throws like JavaScript", () => {
    const s: any = { a: undefined };
    expect(() => mount(<p>{s.a.b}</p>)).toThrow(TypeError);
  });

  it("tracked variable as the root", () => {
    let cfg = { title: "x" };
    const root = mount(<p>{cfg.title}</p>);
    cfg = { title: "y" };
    expect(root.textContent).toBe("y");
    cfg.title = "z";
    expect(root.textContent).toBe("z");
  });

  it("attributes: a plain read chain is bound directly and follows the chain", () => {
    const p = { pt: { x: 1, label: "a" } };
    const root = mount(<svg><circle cx={p.pt.x} data-l={p.pt.label} /></svg>);
    const c = root.querySelector("circle")!;
    expect(c.getAttribute("cx")).toBe("1");
    p.pt.x = 2;
    expect(c.getAttribute("cx")).toBe("2");
    p.pt = { x: 3, label: "b" };
    expect([c.getAttribute("cx"), c.getAttribute("data-l")]).toEqual(["3", "b"]);
  });

  it("attributes: value / checked stay live, false / null remove", () => {
    const s = { text: "a", done: false, title: "t" as string | null };
    const root = mount(<div><input value={s.text} /><input type="checkbox" checked={s.done} title={s.title} /></div>);
    const [text, box] = root.querySelectorAll("input");
    text!.value = "typed";
    s.text = "typed";
    s.text = "b";
    expect(text!.value).toBe("b");
    s.done = true;
    expect(box!.checked).toBe(true);
    s.title = null;
    expect(box!.hasAttribute("title")).toBe(false);
  });

  it("attributes: a function value is called with the element, a new one replaces it", () => {
    const p = { fn: (el: Element) => el.tagName };
    const root = mount(<p class={p.fn}>x</p>);
    expect(root.firstElementChild!.className).toBe("P");
    p.fn = () => "other";
    expect(root.firstElementChild!.className).toBe("other");
  });
});

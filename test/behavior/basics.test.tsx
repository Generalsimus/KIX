import { describe, expect, it } from "vitest";
import kix from "kix";
import { html, mount, nodeCount } from "../helpers";

describe("static JSX", () => {
  it("renders elements, text and attributes", () => {
    const root = mount(<div class="a" id="b"><p>Hello</p><span>x</span></div>);
    expect(html(root)).toBe('<div class="a" id="b"><p>Hello</p><span>x</span></div>');
  });

  it("decodes HTML entities in text and attribute strings", () => {
    const root = mount(<p title="a &amp; b">x &amp; y &lt;z&gt; &#169; &#xA9;</p>);
    expect(root.firstElementChild!.getAttribute("title")).toBe("a & b");
    expect(root.textContent).toBe("x & y <z> © ©");
  });

  it("follows the JSX whitespace rules", () => {
    const root = mount(
      <p>
        Hello
        world
      </p>,
    );
    expect(root.textContent).toBe("Hello world");
    const name = "x";
    const inline = mount(<p>a {name} b</p>);
    expect(inline.textContent).toBe("a x b");
  });

  it("renders fragments, arrays, numbers, null and booleans", () => {
    const list = [1, 2];
    const root = mount(<>{list}{null}{false}{true}{undefined}<b>{0}</b></>);
    expect(html(root)).toBe("12<b>0</b>");
  });

  it("renders DOM nodes and calls function children with the parent", () => {
    const node = document.createElement("i");
    let parent: Node | null = null;
    const fn = (p: Node) => ((parent = p), "fn");
    const root = mount(<div>{node}{fn}</div>);
    expect(html(root)).toBe("<div><i></i>fn</div>");
    expect(parent).toBe(root.firstChild);
  });

  it("renders a promise when it resolves", async () => {
    const p = Promise.resolve(<b>done</b>);
    const root = mount(<div>{p}</div>);
    await p;
    await Promise.resolve();
    expect(root.textContent).toBe("done");
  });

  it("a value that can never change is plain text: no marker nodes", () => {
    const c = "x";
    let never = 1;
    const root = mount(<p>{c}{never}</p>);
    expect(nodeCount(root.firstChild!)).toBe(2);
  });

  it("kix() returns the created nodes and works without a parent", () => {
    const one = kix(null, <b>x</b>);
    expect((one as Element).outerHTML).toBe("<b>x</b>");
    const many = kix(null, <><b /><i /></>);
    expect((many as Node[]).length).toBe(2);
  });
});

describe("reactive text", () => {
  it("updates a `let` in place (one text node, no markers)", () => {
    let count = 0;
    const root = mount(<h1>Count: {count}</h1>);
    count++;
    count += 2;
    expect(html(root)).toBe("<h1>Count: 3</h1>");
    expect(nodeCount(root.firstChild!)).toBe(2);
  });

  it("updates from closures", () => {
    let n = 0;
    const inc = () => {
      n = n + 1;
    };
    const root = mount(<b>{n}</b>);
    inc();
    inc();
    expect(root.textContent).toBe("2");
  });

  it("updates object properties and nested paths", () => {
    const s = { user: { name: "a" } };
    const root = mount(<i>{s.user.name}</i>);
    s.user.name = "b";
    expect(root.textContent).toBe("b");
    const old = s.user;
    s.user = { name: "c" };
    expect(root.textContent).toBe("c");
    old.name = "OLD";
    expect(root.textContent).toBe("c");
  });

  it("a text value can become JSX and back", () => {
    let v: any = "text";
    const root = mount(<div>{v}</div>);
    v = <b>bold</b>;
    expect(html(root)).toBe("<div><b>bold</b></div>");
    v = 5;
    expect(root.textContent).toBe("5");
    v = [<i>1</i>, <i>2</i>];
    expect(html(root)).toBe("<div><i>1</i><i>2</i></div>");
  });

  it("counter updated 200k times keeps memory flat (bug #1)", () => {
    let count = 0;
    const root = mount(<h1>{count}</h1>);
    for (let i = 0; i < 200000; i++) count++;
    expect(root.textContent).toBe("200000");
    expect(nodeCount(root.firstChild!)).toBe(1);
  });
});

describe("events", () => {
  it("handlers get (event, element)", () => {
    let got: [Event, Element] | null = null;
    const root = mount(<button onClick={(e, el) => (got = [e, el])}>x</button>);
    const b = root.querySelector("button")!;
    b.dispatchEvent(new Event("click"));
    expect(got![1]).toBe(b);
  });

  it("event names: `on` + the DOM event name in any case (onDblClick → dblclick, onMousedown / onMouseDown → mousedown)", () => {
    const got: string[] = [];
    const root = mount(<b onDblClick={() => got.push("dbl")} onMousedown={() => got.push("down1")} onMouseDown={() => got.push("down2")}>x</b>);
    const b = root.querySelector("b")!;
    b.dispatchEvent(new Event("dblclick"));
    b.dispatchEvent(new Event("mousedown"));
    expect(got).toEqual(["dbl", "down1", "down2"]);
  });

  it("non-literal handlers are read when the event fires (always the latest)", () => {
    const calls: string[] = [];
    const handlers: Record<string, () => void> = { a: () => calls.push("a"), b: () => calls.push("b") };
    let mode = "a";
    const root = mount(<button onClick={handlers[mode]}>x</button>);
    const b = root.querySelector("button")!;
    b.dispatchEvent(new Event("click"));
    mode = "b";
    b.dispatchEvent(new Event("click"));
    expect(calls).toEqual(["a", "b"]);
  });

  it("an input bound both ways", () => {
    let value = "a";
    const root = mount(<input value={value} onInput={(e, el) => { value = (el as HTMLInputElement).value; }} />);
    const input = root.querySelector("input")!;
    expect(input.value).toBe("a");
    input.value = "typed";
    input.dispatchEvent(new Event("input"));
    expect(value).toBe("typed");
    value = "";
    expect(input.value).toBe("");
  });
});

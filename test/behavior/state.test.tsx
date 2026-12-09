import { describe, expect, it } from "vitest";
import kix from "kix";
import { html, mount } from "../helpers";

describe("tracked variables", () => {
  it("`for (let …)` keeps one copy per iteration", () => {
    const setters: ((x: number) => void)[] = [];
    const root = document.createElement("div");
    for (let i = 0; i < 3; i++) {
      let v = i;
      setters.push((x) => (v = x));
      kix(root, <p>{v}</p>);
    }
    setters[1]!(9);
    expect(html(root)).toBe("<p>0</p><p>9</p><p>2</p>");
  });

  it("loop variables declared in the head", () => {
    const setters: ((x: number) => void)[] = [];
    const root = document.createElement("div");
    for (let i = 0; i < 3; i++) {
      setters.push((x) => (i = x));
      kix(root, <b>{i}</b>);
    }
    setters[2]!(7);
    expect(root.textContent).toBe("017");
    for (const item of ["a", "b"]) kix(root, <i>{item}</i>);
    expect(root.textContent).toBe("017ab");
  });

  it("reassigned function parameters (bug #12)", () => {
    let bump!: () => void;
    function F(x: number) {
      bump = () => x++;
      return <p>{x}</p>;
    }
    const root = mount(F(1));
    bump();
    bump();
    expect(root.textContent).toBe("3");
  });

  it("parameters of arrow functions with an expression body", () => {
    let set!: (v: string) => void;
    const F = (x: string) => ((set = (v) => (x = v)), <p>{x}</p>);
    const root = mount(F("a"));
    set("b");
    expect(root.textContent).toBe("b");
  });

  it("destructuring assignment and for…of into an existing variable (bug #13)", () => {
    let n = 0;
    let m = 0;
    const root = mount(<p>{n}-{m}</p>);
    [n, m] = [5, 6];
    expect(root.textContent).toBe("5-6");
    ({ n } = { n: 7 });
    expect(root.textContent).toBe("7-6");
    for (n of [8, 9]) {
      /* last value wins */
    }
    expect(root.textContent).toBe("9-6");
  });

  it("destructured declarations (bug #4)", () => {
    let { a } = { a: 1 };
    let [b] = [1];
    const root = mount(<p>{a}-{b}</p>);
    a = 5;
    b = 6;
    expect(root.textContent).toBe("5-6");
  });

  it("var, catch and switch scopes", () => {
    var x = 1;
    const root = mount(<p>{x}</p>);
    x = 2;
    expect(root.textContent).toBe("2");
    let setE!: (v: string) => void;
    try {
      throw "err";
    } catch (e) {
      setE = (v) => (e = v);
      kix(root, <i>{e as string}</i>);
    }
    setE("caught");
    expect(root.querySelector("i")!.textContent).toBe("caught");
    switch (1) {
      case 1: {
        let s = "a";
        kix(root, <u>{s}</u>);
        s = "b";
      }
    }
    expect(root.querySelector("u")!.textContent).toBe("b");
  });

  it("does not confuse a shadowed name with the outer variable", () => {
    let n = 0;
    const root = mount(<p>{n}</p>);
    function f() {
      let n = 100;
      n++;
      return n;
    }
    expect(f()).toBe(101);
    expect(root.textContent).toBe("0");
    n = 1;
    expect(root.textContent).toBe("1");
  });

  it("keeps the value of write expressions", () => {
    let n = 1;
    mount(<p>{n}</p>);
    expect(n++).toBe(1);
    expect(++n).toBe(3);
    expect((n += 2)).toBe(5);
    expect((n ||= 9)).toBe(5);
    let big = 1n;
    mount(<p>{big}</p>);
    expect(big++).toBe(1n);
    expect(big).toBe(2n);
    let s: string | undefined;
    const root = mount(<p>{s}</p>);
    expect((s ??= "set")).toBe("set");
    expect(root.textContent).toBe("set");
  });

  it("module-level `let` changed from another function", () => {
    expect(moduleCounter()).toBe("1");
  });
});

let moduleCount = 0;
function bumpModule() {
  moduleCount++;
}
function moduleCounter() {
  const root = mount(<b>{moduleCount}</b>);
  bumpModule();
  return root.textContent;
}

describe("code without semicolons", () => {
  it("a write after a line without `;` still works", () => {
    const calls: string[] = []
    const log = (s: string) => calls.push(s)
    let count = 1
    let view = <b>Count {count}</b>
    const root = mount(<p onClick={() => {
      log("click")
      count++
      view = <b>Count {count}</b>
    }}>{view}</p>)
    ;(root.firstChild as HTMLElement).click()
    expect(calls).toEqual(["click"])
    expect(root.textContent).toBe("Count 2")
  })
})

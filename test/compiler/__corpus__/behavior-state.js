import { _$a, _$b, _$d, _$e, _$r } from "kix";
const _$s9 = {};
import { describe, expect, it } from "vitest";
import kix from "kix";
import { html, mount } from "../helpers";

describe("tracked variables", () => {
  it("`for (let …)` keeps one copy per iteration", () => {
    const setters: ((x: number) => void)[] = [];
    const root = document.createElement("div");
    for (let i = 0; i < 3; i++) {const _$s0 = {};
      let v = i;;_$s0.a = v;
      setters.push((x) => ((_$s0.a = v = x)));
      kix(root, _$e("p", void 0, void 0, void 0, [_$b(_$s0, "a")]));
    }
    setters[1]!(9);
    expect(html(root)).toBe("<p>0</p><p>9</p><p>2</p>");
  });

  it("loop variables declared in the head", () => {
    const setters: ((x: number) => void)[] = [];
    const root = document.createElement("div");
    for (let i = 0; i < 3; i++) {const _$s1 = {};_$s1.a = i;
      setters.push((x) => ((_$s1.a = i = x)));
      kix(root, _$e("b", void 0, void 0, void 0, [_$b(_$s1, "a")]));
    }
    setters[2]!(7);
    expect(root.textContent).toBe("017");
    for (const item of ["a", "b"]) kix(root, _$e("i", void 0, void 0, void 0, [item]));
    expect(root.textContent).toBe("017ab");
  });

  it("reassigned function parameters (bug #12)", () => {
    let bump!: () => void;
    function F(x: number) {const _$s2 = {a: x};
      bump = () => _$a(x++, _$s2, "a", x);
      return _$e("p", void 0, void 0, void 0, [_$b(_$s2, "a")]);
    }
    const root = mount(F(1));
    bump();
    bump();
    expect(root.textContent).toBe("3");
  });

  it("parameters of arrow functions with an expression body", () => {
    let set!: (v: string) => void;
    const F = (x: string) =>{const _$s3 = {a: x};return ( ((set = (v) => ((_$s3.a = x = v))), _$e("p", void 0, void 0, void 0, [_$b(_$s3, "a")])))};
    const root = mount(F("a"));
    set("b");
    expect(root.textContent).toBe("b");
  });

  it("destructuring assignment and for…of into an existing variable (bug #13)", () => {const _$s4 = {};
    let n = 0;;_$s4.a = n;
    let m = 0;;_$s4.b = m;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(_$s4, "a"), "-", _$b(_$s4, "b")]));
    ([n, m] = [5, 6], _$s4.a = n, _$s4.b = m);
    expect(root.textContent).toBe("5-6");
    (({ n } = { n: 7 }, _$s4.a = n));
    expect(root.textContent).toBe("7-6");
    for (n of [8, 9]) {_$s4.a = n;
      /* last value wins */
    }
    expect(root.textContent).toBe("9-6");
  });

  it("destructured declarations (bug #4)", () => {const _$s5 = {};
    let { a } = { a: 1 };;_$s5.a = a;
    let [b] = [1];;_$s5.b = b;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(_$s5, "a"), "-", _$b(_$s5, "b")]));
    (_$s5.a = a = 5);
    (_$s5.b = b = 6);
    expect(root.textContent).toBe("5-6");
  });

  it("var, catch and switch scopes", () => {const _$s6 = {};
    var x = 1;;_$s6.a = x;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(_$s6, "a")]));
    (_$s6.a = x = 2);
    expect(root.textContent).toBe("2");
    let setE!: (v: string) => void;
    try {
      throw "err";
    } catch (e) {_$s6.b = e;
      setE = (v) => ((_$s6.b = e = v));
      kix(root, _$e("i", void 0, void 0, void 0, [_$d(() => (_$r(_$s6, "b") as string))]));
    }
    setE("caught");
    expect(root.querySelector("i")!.textContent).toBe("caught");
    switch (1) {
      case 1: {
        let s = "a";;_$s6.c = s;
        kix(root, _$e("u", void 0, void 0, void 0, [_$b(_$s6, "c")]));
        (_$s6.c = s = "b");
      }
    }
    expect(root.querySelector("u")!.textContent).toBe("b");
  });

  it("does not confuse a shadowed name with the outer variable", () => {const _$s7 = {};
    let n = 0;;_$s7.a = n;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(_$s7, "a")]));
    function f() {
      let n = 100;
      n++;
      return n;
    }
    expect(f()).toBe(101);
    expect(root.textContent).toBe("0");
    (_$s7.a = n = 1);
    expect(root.textContent).toBe("1");
  });

  it("keeps the value of write expressions", () => {const _$s8 = {};
    let n = 1;;_$s8.a = n;
    mount(_$e("p", void 0, void 0, void 0, [_$b(_$s8, "a")]));
    expect(_$a(n++, _$s8, "a", n)).toBe(1);
    expect((_$s8.a = ++n)).toBe(3);
    expect(((_$s8.a = n += 2))).toBe(5);
    expect(((_$s8.a = n ||= 9))).toBe(5);
    let big = 1n;;_$s8.b = big;
    mount(_$e("p", void 0, void 0, void 0, [_$b(_$s8, "b")]));
    expect(_$a(big++, _$s8, "b", big)).toBe(1n);
    expect(big).toBe(2n);
    let s: string | undefined;;_$s8.c = s;
    const root = mount(_$e("p", void 0, void 0, void 0, [_$b(_$s8, "c")]));
    expect(((_$s8.c = s ??= "set"))).toBe("set");
    expect(root.textContent).toBe("set");
  });

  it("module-level `let` changed from another function", () => {
    expect(moduleCounter()).toBe("1");
  });
});

let moduleCount = 0;;_$s9.a = moduleCount;
function bumpModule() {
  (moduleCount++, _$s9.a = moduleCount);
}
function moduleCounter() {
  const root = mount(_$e("b", void 0, void 0, void 0, [_$b(_$s9, "a")]));
  bumpModule();
  return root.textContent;
}

describe("code without semicolons", () => {
  it("a write after a line without `;` still works", () => {const _$s10 = {};
    const calls: string[] = []
    const log = (s: string) => calls.push(s)
    let count = 1;_$s10.a = count;
    let view = _$e("b", void 0, void 0, void 0, ["Count ", _$b(_$s10, "a")]);_$s10.b = view;
    const root = mount(_$e("p", void 0, void 0, ["onClick", () => {
      log("click")
      ;(count++, _$s10.a = count)
      ;(_$s10.b = view = _$e("b", void 0, void 0, void 0, ["Count ", _$b(_$s10, "a")]))
    }], [_$b(_$s10, "b")]))
    ;(root.firstChild as HTMLElement).click()
    expect(calls).toEqual(["click"])
    expect(root.textContent).toBe("Count 2")
  })
})

import { describe, expect, it } from "vitest";
import { Component } from "kix";
import { html, mount } from "../helpers";

describe("components", () => {
  it("function and class components with live props", () => {
    function F(p: { v: number }) {
      return <span>{p.v}</span>;
    }
    class C extends Component<{ v: number }> {
      render() {
        return <em>{this.v}</em>;
      }
    }
    let v = 1;
    const root = mount(<><F v={v} /><C v={v} /></>);
    v = 2;
    expect(html(root)).toBe("<span>2</span><em>2</em>");
  });

  it("children: one child or an array", () => {
    const Box = (p: { children?: any }) => <div>{p.children}</div>;
    const root = mount(<><Box>one</Box><Box><b>a</b><i>b</i></Box><Box /></>);
    expect(html(root)).toBe("<div>one</div><div><b>a</b><i>b</i></div><div></div>");
  });

  it("spread props, in source order (bug #14)", () => {
    const rest = { id: "x", title: "t" };
    const F = (p: any) => <i>{p.id}-{p.title}</i>;
    const root = mount(<><F {...rest} /><F {...rest} title="own" /><F title="own" {...rest} /></>);
    expect(root.textContent).toBe("x-tx-ownx-t");
  });

  it("class props are set after the constructor (field defaults never override props)", () => {
    class C extends Component<{ v?: number }> {
      v = 0;
      render() {
        return <b>{this.v}</b>;
      }
    }
    expect(mount(<C v={5} />).textContent).toBe("5");
    expect(mount(<C />).textContent).toBe("0");
  });

  it("components can return arrays, null, strings", () => {
    const A = () => [<b>1</b>, <b>2</b>];
    const N = () => null;
    const S = () => "s";
    const root = mount(<div><A /><N /><S /></div>);
    expect(html(root)).toBe("<div><b>1</b><b>2</b>s</div>");
  });

  it("member expression tags", () => {
    const ui = { Button: (p: any) => <button>{p.label}</button> };
    expect(html(mount(<ui.Button label="ok" />))).toBe("<button>ok</button>");
  });
});

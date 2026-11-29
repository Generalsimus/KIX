import { describe, expect, it } from "vitest";
import { html, mount } from "../helpers";

describe("attributes", () => {
  it("boolean attributes (bug #2)", () => {
    let off = false;
    const root = mount(<button disabled={off} hidden>x</button>);
    const b = root.querySelector("button")!;
    expect(b.disabled).toBe(false);
    expect(b.hasAttribute("hidden")).toBe(true);
    off = true;
    expect(b.disabled).toBe(true);
    expect(b.getAttribute("disabled")).toBe("");
  });

  it("aria-*, data-* and enumerated attributes write true / false as text", () => {
    const root = mount(<div aria-hidden={true} data-on={false} draggable={true} />);
    const d = root.firstElementChild!;
    expect(d.getAttribute("aria-hidden")).toBe("true");
    expect(d.getAttribute("data-on")).toBe("false");
    expect(d.getAttribute("draggable")).toBe("true");
  });

  it("value and checked are DOM properties (bug #3)", () => {
    let value = "a";
    let checked = false;
    const root = mount(<><input value={value} /><input type="checkbox" checked={checked} /></>);
    const [text, box] = root.querySelectorAll("input");
    text!.value = "typed";
    value = "";
    expect(text!.value).toBe("");
    checked = true;
    expect(box!.checked).toBe(true);
  });

  it("null / undefined / false remove the attribute", () => {
    let cls: string | undefined = "a";
    const root = mount(<p class={cls}>x</p>);
    cls = undefined;
    expect(html(root)).toBe("<p>x</p>");
  });

  it("style objects", () => {
    const root = mount(<p style={{ color: "red", "--size": "2px", marginTop: "1px" }}>x</p>);
    const p = root.querySelector("p")!;
    expect(p.style.color).toBe("red");
    expect(p.style.getPropertyValue("--size")).toBe("2px");
    expect(p.style.marginTop).toBe("1px");
  });

  it("function attribute values are called with the element", () => {
    const root = mount(<p class={(el: Element) => el.tagName.toLowerCase()}>x</p>);
    expect(root.querySelector("p")!.className).toBe("p");
  });

  it("spread attributes in source order; on* keys become events", () => {
    let clicked = 0;
    const rest = { id: "r", title: "spread", onClick: () => clicked++ };
    const root = mount(<><p {...rest} title="own">a</p><i title="own" {...rest}>b</i></>);
    const p = root.querySelector("p")!;
    expect(p.id).toBe("r");
    expect(p.title).toBe("own");
    expect(root.querySelector("i")!.title).toBe("spread");
    p.dispatchEvent(new Event("click"));
    expect(clicked).toBe(1);
  });

  it("SVG: elements in the SVG namespace, also dynamic ones and from components (bug #6)", () => {
    let r = true;
    const Shape = () => <circle r="2" />;
    const root = mount(<svg>{r ? <rect /> : <line />}<Shape /><use xlink:href="#a" /></svg>);
    const ns = [...root.querySelectorAll("svg *")].map((e) => e.namespaceURI);
    expect(ns.every((n) => n === "http://www.w3.org/2000/svg")).toBe(true);
    r = false;
    expect(root.querySelector("line")!.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(root.querySelector("use")!.getAttributeNS("http://www.w3.org/1999/xlink", "href")).toBe("#a");
  });

  it("foreignObject switches back to HTML", () => {
    const root = mount(<svg><foreignObject><div>x</div></foreignObject></svg>);
    expect(root.querySelector("div")!.namespaceURI).toBe("http://www.w3.org/1999/xhtml");
  });
});

// Type tests: must compile with skipLibCheck: false on TypeScript 5.9, 6 and 7.
import kix, { Component, createAttribute, createElement, Router, useListener, useObjectListener, type ComponentProps } from "kix";
import Logo from "./logo.svg";

class Title extends Component<{ text: string; size?: number }> {
  render() {
    return <h1 style={{ fontSize: this.size ?? 12 }}>{this.text}</h1>;
  }
}
function Button(props: { label: string; onPress?: () => void; children?: any }) {
  return <button onClick={(event, element) => { event.clientX; element.disabled; props.onPress?.(); }}>{props.label}</button>;
}
type ButtonProps = ComponentProps<typeof Button>;
const p: ButtonProps = { label: "x" };

const state = { n: 1 };
useListener(state, "n", (value) => value.toFixed()).addCallback((v) => v + 1).close();
useObjectListener(state, (_o, key, value) => [key, value], ["n"]).initEach();
createElement("my-tag", (s, tag) => <i>{s[tag]}</i>);
createAttribute("isError", (el, _name, value, set) => set(el, "data-error", value), true);
const params = Router.getPathParams("/user/:id");

kix(document.body, <>
  <Title text="a" />
  <Button {...p}>child</Button>
  <Logo width="24" />
  <input value="x" onInput={(e, el) => el.value} disabled={false} />
  <svg><circle r="1" /></svg>
  <route-link href="/" routeScroll={false}>Home</route-link>
  <route-switch path="/user/:id" component={<b>{params.id}</b>} />
  <route-block ifEmptyComponent={<i>404</i>}><route-switch path="/" component="h" /></route-block>
  <my-tag anything={1} />
</>);

// @ts-expect-error: wrong prop type
<Title text={1} />;
// @ts-expect-error: missing required prop
<Button />;
// @ts-expect-error: route-switch needs path
<route-switch component="x" />;

import { _$a, _$b, _$c, _$e, _$m } from "kix";
const _$h0 = /* @__PURE__ */ _$e("p", void 0, void 0, void 0, ["About page"]);
const _$h1 = /* @__PURE__ */ _$e("route-link", ["href", "/about"], void 0, void 0, ["About"]);
import kix, { Component } from "kix";
import Logo from "./logo.svg";
import { greet } from "./util";

interface Props {
  start: number;
}

class Title extends Component<{ text: string }> {
  render() {
    return _$e("h1", void 0, void 0, void 0, [_$b(this, "text")]);
  }
}

function Counter(props: Props) {const _$s0 = {};
  let count: number = props.start;;_$s0.a = count;
  const items = [{ name: "a" }, { name: "b" }];
  return (
    _$e("section", void 0, void 0, void 0, [_$c(Title, {"text": "KIX example"}), _$e("p", void 0, void 0, void 0, [greet("ts")]), _$c(Logo, {"width": "48"}), _$e("button", void 0, void 0, ["onClick", () => _$a(count++, _$s0, "a", count)], ["Count: ", _$b(_$s0, "a")]), _$e("ul", void 0, void 0, void 0, [_$m(items, (item) => _$e("li", void 0, void 0, void 0, [_$b(item, "name")]), 0)]), _$h1, _$e("route-switch", ["path", "/about", "component", _$h0])])
  );
}

kix(document.getElementById("app")!, _$c(Counter, {"start": 1}));

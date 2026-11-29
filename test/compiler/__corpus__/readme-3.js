import { _$a, _$b, _$c, _$e, _$r } from "kix";
const _$s0 = {};
import kix, { Component } from "kix";

interface Props {
  index: number;
}

function ShowIndex(props: Props) {
  return _$e("h1", void 0, void 0, void 0, ["INDEX: ", _$b(props, "index")]);
}

// In class components, props are on `this` (use them in render() and methods)
class ShowIndexClass extends Component<{ index: number }> {
  render() {
    return _$e("h1", void 0, void 0, void 0, ["INDEX: ", _$b(this, "index")]);
  }
}

let increment = 0;;_$s0.a = increment;
setInterval(() => _$a(increment++, _$s0, "a", increment), 1000);

kix(document.body, _$c(ShowIndex, void 0, ["index", () => (_$r(_$s0, "a"))]));

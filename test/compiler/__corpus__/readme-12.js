import { _$a, _$b, _$e } from "kix";
const _$s0 = {};
import kix, { createElement } from "kix";

createElement("counter-view", (state, tagName) => {
  // state[tagName] is the children, other keys are the attributes
  return _$e("h1", void 0, void 0, void 0, ["INDEX: ", _$b(state, "index")]);
});

let index = 0;;_$s0.a = index;
setInterval(() => _$a(index++, _$s0, "a", index), 1000);

kix(document.body, _$e("counter-view", void 0, ["index", _$b(_$s0, "a")]));

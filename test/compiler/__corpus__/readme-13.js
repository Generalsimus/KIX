import { _$b, _$e } from "kix";
const _$s0 = {};
import kix, { createAttribute } from "kix";

createAttribute("isError", (element, attributeName, value, setAttribute) => {
  element.style.color = value ? "red" : "blue";
});

// With `true` as the third argument, the value returned by the handler
// is set on the element as the attribute
createAttribute("upper", (element, attributeName, value) => String(value).toUpperCase(), true);

let error = false;;_$s0.a = error;
setInterval(() => ((_$s0.a = error = !error)), 1000);

kix(document.body, _$e("h3", void 0, ["isError", _$b(_$s0, "a")], void 0, ["Element"]));

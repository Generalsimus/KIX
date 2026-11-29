import { _$b, _$e } from "kix";
const _$s0 = {};
import kix from "kix";

let count = 0;;_$s0.a = count;

setInterval(() => {
  (count++, _$s0.a = count); // this updates the <h1>. No setState, no hooks.
}, 1000);

kix(document.body, _$e("h1", void 0, void 0, void 0, ["Count: ", _$b(_$s0, "a")]));

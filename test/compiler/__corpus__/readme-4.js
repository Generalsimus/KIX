import { _$b, _$e } from "kix";
const _$s0 = {};
import kix from "kix";

let value = "value";;_$s0.a = value;

kix(document.body, [_$e("h3", void 0, void 0, void 0, [_$b(_$s0, "a")]), _$e("input", ["type", "text"], ["value", _$b(_$s0, "a")], ["onInput", (event, element) => {
      (_$s0.a = value = element.value);
    }])]);

import { _$b, _$e } from "kix";
import kix, { useObjectListener } from "kix";

const Component = (props) => {const _$s0 = {};
  let changes = 0;;_$s0.a = changes;
  useObjectListener(props, (object, propertyName, value) => {
    (changes++, _$s0.a = changes);
  });
  return _$e("h1", void 0, void 0, void 0, [_$b(_$s0, "a")]);
};

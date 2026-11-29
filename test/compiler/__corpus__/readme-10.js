import { _$b, _$e } from "kix";
import kix, { useListener } from "kix";

function Counter() {
  const state = { increment: 0 };

  const listener = useListener(state, "increment", (value, propertyName, object) => {
    console.log("changed to", value);
  });

  return [_$e("button", void 0, void 0, ["onClick", () => state.increment++], ["Click"]), _$e("button", void 0, void 0, ["onClick", () => listener.close()], ["Pause"]), _$e("button", void 0, void 0, ["onClick", () => listener.open()], ["Resume"]), _$e("h2", void 0, void 0, void 0, ["Clicks: ", _$b(state, "increment")])];
}

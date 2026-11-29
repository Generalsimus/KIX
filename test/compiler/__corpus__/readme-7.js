import { _$c, _$e } from "kix";
const _$h0 = /* @__PURE__ */ _$e("h1", void 0, void 0, void 0, ["Page 2"]);
const _$h1 = /* @__PURE__ */ _$e("h1", void 0, void 0, void 0, ["Home"]);
const _$h2 = /* @__PURE__ */ _$e("div", void 0, void 0, void 0, ["Not found"]);
const _$h3 = /* @__PURE__ */ _$e("route-link", ["href", "/"], void 0, void 0, ["Home"]);
const _$h4 = /* @__PURE__ */ _$e("route-link", ["href", "/page/2"], void 0, void 0, ["Page 2"]);
import kix from "kix";

function App() {
  return [_$h3, _$h4, _$e("route-block", ["ifEmptyComponent", _$h2], void 0, void 0, [_$e("route-switch", ["path", "/", "unique", true, "component", _$h1]), _$e("route-switch", ["path", "/page/2", "component", _$h0])])];
}

kix(document.body, _$c(App));

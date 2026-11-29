import { _$b, _$e } from "kix";
const _$h0 = /* @__PURE__ */ _$e("route-link", ["href", "/user/Naomi"], void 0, void 0, ["Naomi"]);
const _$h1 = /* @__PURE__ */ _$e("route-link", ["href", "/user/Perry"], void 0, void 0, ["Perry"]);
import kix, { Router } from "kix";

function User() {
  const path = "/user/:name";
  const params = Router.getPathParams(path); // live, updates on navigation
  // Router.getGlobalParams() gives the params of the routes that match now

  return [_$h0, _$h1, _$e("route-switch", ["path", path, "component", _$e("h1", void 0, void 0, void 0, ["User: ", _$b(params, "name")])])];
}

import { _$e } from "kix";
import { Router } from "kix";

const go = (event, element) => {
  event.preventDefault();
  Router.history.pushState(undefined, "", element.getAttribute("href")); // or replaceState
  window.dispatchEvent(new PopStateEvent("popstate"));
};

_$e("a", ["href", "/page/1"], void 0, void 0, ["Page 1"], {g: ["onClick", () => (go)]});

import { _$b, _$c, _$e } from "kix";
import kix from "kix";
import "./style.css";
import Logo from "./logo.svg";

function App() {const _$s0 = {};
  let time = new Date().toTimeString();;_$s0.a = time;

  setInterval(() => {
    (_$s0.a = time = new Date().toTimeString());
  }, 1000);

  return (
    _$e("div", ["class", "contain"], void 0, void 0, [_$e("h3", ["class", "time"], void 0, void 0, [_$b(_$s0, "a")]), _$e("a", ["href", "https://generalsimus.github.io/KIX.Doc/", "target", "_blank"], void 0, void 0, [_$c(Logo)])])
  );
}

kix(document.body, _$c(App));

import { _$b, _$c, _$e } from "kix";
import kix from "kix";

function DateNow() {
  const date = new Date();
  return _$e("span", void 0, void 0, void 0, ["Date: ", date]);
}

class DateNowClass {
  date = new Date();

  render() {
    return _$e("h4", void 0, void 0, void 0, ["Date: ", _$b(this, "date")]);
  }
}

kix(document.body, [_$c(DateNow), _$c(DateNowClass)]);

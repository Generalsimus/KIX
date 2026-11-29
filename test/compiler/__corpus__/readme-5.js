import { _$b, _$d, _$e, _$m, _$r } from "kix";
const _$s0 = {};
let todos = [{ text: "a" }, { text: "b" }];;_$s0.a = todos;

kix(document.body, _$e("ul", void 0, void 0, void 0, [_$d(() => (_$m(_$r(_$s0, "a"), (todo) => _$e("li", void 0, void 0, void 0, [_$b(todo, "text")]), 0)))]));

(_$s0.a = todos = [...todos, { text: "c" }]); // adds one <li>; the others keep their DOM
todos[0].text = "A";              // updates that <li> only

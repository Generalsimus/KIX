import kix, { Component } from "kix";
import Logo from "./logo.svg";
import { greet } from "./util";

interface Props {
  start: number;
}

class Title extends Component<{ text: string }> {
  render() {
    return <h1>{this.text}</h1>;
  }
}

function Counter(props: Props) {
  let count: number = props.start;
  const items = [{ name: "a" }, { name: "b" }];
  return (
    <section>
      <Title text="KIX example" />
      <p>{greet("ts")}</p>
      <Logo width="48" />
      <button onClick={() => count++}>Count: {count}</button>
      <ul>{items.map((item) => <li>{item.name}</li>)}</ul>
      <route-link href="/about">About</route-link>
      <route-switch path="/about" component={<p>About page</p>} />
    </section>
  );
}

kix(document.getElementById("app")!, <Counter start={1} />);

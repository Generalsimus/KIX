<p align="center">
  <a href="https://generalsimus.github.io/KIX.Doc/"><img src="./logo.png" alt="KIX" width="160" /></a>
</p>

<h1 align="center">KIX</h1>

<p align="center">
  A small JSX library for building web interfaces, with no virtual DOM and no re-renders.
</p>

<p align="center">
  <a href="https://github.com/Generalsimus/KIX/blob/master/LICENSE"><img src="https://img.shields.io/badge/license-MIT-brightgreen?&style=flat-square" alt="license" /></a>
  <a href="https://www.npmjs.com/package/kix"><img src="https://img.shields.io/npm/v/kix?&style=flat-square" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/kix"><img src="https://img.shields.io/npm/dt/kix?&style=flat-square" alt="npm downloads" /></a>
</p>

<p align="center">
  <a href="https://generalsimus.github.io/KIX.Doc/">Website</a> ·
  <a href="https://generalsimus.github.io/KIX.Doc/docs/">Documentation</a>
</p>

---

## What is KIX?

KIX renders JSX straight to real DOM nodes. A component runs **once**. It is never called again.

Updates happen because the KIX compiler rewrites your code at build time. When you put a variable
or an object property inside JSX, KIX watches it. If the value changes, KIX updates only the DOM
node that uses it.

```jsx
import kix from "kix";

let count = 0;

setInterval(() => {
  count++; // this updates the <h1>. No setState, no hooks.
}, 1000);

kix(document.body, <h1>Count: {count}</h1>);
```

- **No re-renders.** Components run once and only the affected nodes change.
- **Plain variables are state.** You change a `let` or an object property, and the view follows.
- **Props update too.** Props update in place without calling the component again.
- **Fast.** Values that can never change cost nothing, static JSX is built once, and lists keep the
  DOM of every item that is still there.
- **Any bundler.** One plugin for Vite, Rollup, webpack, Rspack and esbuild.
- **JavaScript and TypeScript** (5, 6 and 7), with typings included.
- **Built-in routing** with `<route-link>`, `<route-switch>` and `<route-block>`.
- **Custom elements and attributes** with `createElement` and `createAttribute`.

## Quick start

You need [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
npm i -g kix        # install the CLI
kix new app-name    # create a project (pick JS/TS and Vite/Webpack)
cd app-name
kix start           # dev server with live reload
kix build           # production build
```

### CLI

| Command                          | Description                                           |
| -------------------------------- | ----------------------------------------------------- |
| `kix new [name]`                 | Create a new KIX project. Asks for anything not given. |
| `kix start`                      | Start the dev server.                                 |
| `kix build`                      | Build the app for production.                         |
| `kix <script>`                   | Run any npm script of the project (`npm run <script>`). |

Options:

- `kix new`: `--ts` / `--js` for the language, `--vite` / `--webpack` for the bundler, and
  `--no-install` to skip `npm install`.
- `--port <number>` sets the dev server port (default `2206`).
- `--outDir <path>` sets the output folder (default `dist`).

The webpack template needs Node.js 22.15 or newer.

## Setup in an existing project

Add the KIX plugin to your bundler. That's all: no TypeScript loader and no JSX settings are
needed. For type-checking, use `"jsx": "preserve"` in `tsconfig.json`.

```bash
npm i kix
```

**Vite**

```js
// vite.config.js
import { defineConfig } from "vite";
import kix from "kix/vite";

export default defineConfig({
  plugins: [kix()],
});
```

**webpack** (or **Rspack** with `kix/rspack`)

```js
// webpack.config.js
const { kix } = require("kix/webpack");

module.exports = {
  resolve: { extensions: [".tsx", ".ts", ".jsx", ".js"] },
  plugins: [kix()],
};
```

**Rollup**

```js
import kix from "kix/rollup";

export default { input: "src/index.tsx", plugins: [kix() /* + @rollup/plugin-node-resolve */] };
```

**esbuild**

```js
import * as esbuild from "esbuild";
import kix from "kix/esbuild";

await esbuild.build({ entryPoints: ["src/index.tsx"], bundle: true, plugins: [kix()] });
```

**Anything else**: use the compiler directly.

```js
import { transform } from "kix/compiler";

const result = transform(code, "file.tsx"); // { code, map } or null when there is no JSX
```

### Plugin options

| Option       | Default                         | Description |
| ------------ | ------------------------------- | ----------- |
| `include`    | `.jsx` and `.tsx` files         | RegExp or function: files to compile. |
| `exclude`    | `node_modules`                  | RegExp or function: files to skip. |
| `svg`        | `false`                         | `import Logo from "./logo.svg"` gives a KIX component. |
| `stripTypes` | on for webpack, Rspack, Rollup  | Remove TypeScript types after compiling (`.ts` files too), so no other TS loader is needed. |
| `hoist`      | `true`                          | Build static JSX once, at module level. |
| `runtime`    | `"kix"`                         | Module the compiled code imports from. |

## Usage

### Mounting

```jsx
import kix from "kix";

kix(document.body, <div>Hello KIX</div>);
```

`kix(parent, jsx)` creates the DOM nodes, adds them to `parent` and returns them.

### Components

Components can be functions or classes. Both run only once.

```jsx
import kix from "kix";

function DateNow() {
  const date = new Date();
  return <span>Date: {date}</span>;
}

class DateNowClass {
  date = new Date();

  render() {
    return <h4>Date: {this.date}</h4>;
  }
}

kix(document.body, <>
  <DateNow />
  <DateNowClass />
</>);
```

### Props

Props are live. When the value passed in changes, the component's output updates.

```tsx
import kix, { Component } from "kix";

interface Props {
  index: number;
}

function ShowIndex(props: Props) {
  return <h1>INDEX: {props.index}</h1>;
}

// In class components, props are on `this` (use them in render() and methods)
class ShowIndexClass extends Component<{ index: number }> {
  render() {
    return <h1>INDEX: {this.index}</h1>;
  }
}

let increment = 0;
setInterval(() => increment++, 1000);

kix(document.body, <ShowIndex index={increment} />);
```

Spread works on components and elements: `<Button {...props} label="Save" />`. Later attributes win.

### Events

An event handler gets two arguments: the event and the element it is attached to.

```jsx
import kix from "kix";

let value = "value";

kix(document.body, <>
  <h3>{value}</h3>
  <input
    type="text"
    value={value}
    onInput={(event, element) => {
      value = element.value;
    }}
  />
</>);
```

A handler that is not written in place (`onClick={handlers[mode]}`) is read when the event fires,
so it always uses the latest value.

### Lists

```jsx
let todos = [{ text: "a" }, { text: "b" }];

kix(document.body, <ul>{todos.map((todo) => <li>{todo.text}</li>)}</ul>);

todos = [...todos, { text: "c" }]; // adds one <li>; the others keep their DOM
todos[0].text = "A";              // updates that <li> only
```

With `item => <JSX />`, each item keeps its DOM when the list changes: adding, removing and moving
items only touches those items.

### Attributes

- `false`, `null` and `undefined` remove the attribute. `true` adds it (`<button disabled={busy}>`).
- `value`, `checked` and `selected` are set as DOM properties, so they also work after the user typed.
- `style` takes a string or an object: `style={{ color: "red", "--size": "2px" }}`.
- A function value is called with the element: `class={(el) => …}`.

### SVG

`<svg>` and everything inside it is created in the SVG namespace. With the plugin option
`svg: true`, you can import SVG files as components:

```tsx
/// <reference types="kix/svg" />
import Logo from "./logo.svg";

kix(document.body, <Logo width="48" />); // props override the attributes of the <svg>
```

### Routing

```jsx
import kix from "kix";

function App() {
  return <>
    <route-link href="/">Home</route-link>
    <route-link href="/page/2">Page 2</route-link>

    <route-block ifEmptyComponent={<div>Not found</div>}>
      <route-switch path="/" unique={true} component={<h1>Home</h1>} />
      <route-switch path="/page/2" component={<h1>Page 2</h1>} />
    </route-block>
  </>;
}

kix(document.body, <App />);
```

- `<route-link>` works like an `<a>` tag, but it navigates without reloading the page. Ctrl / Cmd
  clicks, `target="_blank"` and links to other sites work like normal links. Set `routeScroll`
  (default `true`) to control scrolling after navigation.
- `<route-switch>` renders `component` when the URL matches `path`:
  - without `unique`, the path must **start** with `path` (`/user/:id` matches `/user/5` and
    `/user/5/edit`). `/` matches every path.
  - with `unique`, the whole path must match. It supports `:param`, `(optional)` parts and `*splat`.
- `<route-block>` renders `ifEmptyComponent` when none of the `<route-switch>` elements inside it match.

A page that is shown again keeps its DOM and state.

#### Route parameters

```jsx
import kix, { Router } from "kix";

function User() {
  const path = "/user/:name";
  const params = Router.getPathParams(path); // live, updates on navigation
  // Router.getGlobalParams() gives the params of the routes that match now

  return <>
    <route-link href="/user/Naomi">Naomi</route-link>
    <route-link href="/user/Perry">Perry</route-link>
    <route-switch path={path} component={<h1>User: {params.name}</h1>} />
  </>;
}
```

#### Navigating from code

KIX uses the browser's [History API](https://developer.mozilla.org/en-US/docs/Web/API/History) and listens to `popstate`. To navigate from code, use `Router.history` and then dispatch `popstate`:

```jsx
import { Router } from "kix";

const go = (event, element) => {
  event.preventDefault();
  Router.history.pushState(undefined, "", element.getAttribute("href")); // or replaceState
  window.dispatchEvent(new PopStateEvent("popstate"));
};

<a href="/page/1" onClick={go}>Page 1</a>;
```

`Router.history.back()` and `Router.history.forward()` work as usual. To react to route changes, listen for `popstate` on `window`.

### `useListener`

This hook watches one property of an object. It works on props too.

```jsx
import kix, { useListener } from "kix";

function Counter() {
  const state = { increment: 0 };

  const listener = useListener(state, "increment", (value, propertyName, object) => {
    console.log("changed to", value);
  });

  return <>
    <button onClick={() => state.increment++}>Click</button>
    <button onClick={() => listener.close()}>Pause</button>
    <button onClick={() => listener.open()}>Resume</button>
    <h2>Clicks: {state.increment}</h2>
  </>;
}
```

The returned listener has these methods: `open()`, `close()`, `isOpen()`, `init()`, `getValue()`, `addCallback(fn)` and `addChildListener(fn)`.

### `useObjectListener`

This hook watches every property of an object. You can also pass a list of keys to watch only those.

```jsx
import kix, { useObjectListener } from "kix";

const Component = (props) => {
  let changes = 0;
  useObjectListener(props, (object, propertyName, value) => {
    changes++;
  });
  return <h1>{changes}</h1>;
};
```

### `createElement`

This function defines a global custom tag. The tag's attributes are live, like the attributes of any other element.

```jsx
import kix, { createElement } from "kix";

createElement("counter-view", (state, tagName) => {
  // state[tagName] is the children, other keys are the attributes
  return <h1>INDEX: {state.index}</h1>;
});

let index = 0;
setInterval(() => index++, 1000);

kix(document.body, <counter-view index={index} />);
```

### `createAttribute`

This function defines a global custom attribute. Its handler runs every time the value changes.

```jsx
import kix, { createAttribute } from "kix";

createAttribute("isError", (element, attributeName, value, setAttribute) => {
  element.style.color = value ? "red" : "blue";
});

// With `true` as the third argument, the value returned by the handler
// is set on the element as the attribute
createAttribute("upper", (element, attributeName, value) => String(value).toUpperCase(), true);

let error = false;
setInterval(() => (error = !error), 1000);

kix(document.body, <h3 isError={error}>Element</h3>);
```

## Good to know

- **Reads work like JavaScript.** `{user.profile.name}` throws when `profile` is missing; write
  `{user.profile?.name}` when a value can be missing.
- **Assigning is what updates the view.** `list.push(x)` alone doesn't, but `list = [...list, x]`
  does, and so does `list.push(x); list = list` (every assignment notifies, even with the same value).
- **Properties added later aren't watched.** KIX watches properties that exist when the JSX first
  reads them. Give objects all their keys up front (`{ name: "" }`, not `{}`).
- **Frozen objects** are shown but not watched.
- **Class components:** props are set after the constructor, so read them in `render()`, not in
  class field initializers.
- **Hidden parts pause.** When a part of the page is removed, everything inside stops updating until
  it's shown again.

## Performance

Measured in headless Chrome with the benchmark app (`npm run bench`). Fastest of several rounds;
differences under about 10–15% are noise.

| Operation (1,000 rows unless noted) | KIX 5 |
| --- | --- |
| create rows | 29 ms |
| create 10,000 rows | 300–322 ms |
| update every 10th row | 7–9 ms |
| select a row | 0.1 ms |
| swap two rows | 2.5 ms |
| remove a row | 2.3 ms |
| append 1,000 rows | 33 ms |
| clear | 3.7 ms |
| counter updated 10,000 times | 8 ms |
| runtime size (min + gzip) | 6.9 KB |

## Development

```bash
git clone https://github.com/Generalsimus/KIX.git
cd KIX
npm install
npm run build          # dist/
npm test               # behavior + compiler tests (vitest, happy-dom)
npm run test:dist      # behavior tests on the built runtime
npm run test:bundlers  # build an example with Vite, Rollup, webpack, Rspack, esbuild
npm run test:types     # public types on TypeScript 5.9, 6 and 7
npm run bench -- --save-baseline   # save this machine's speed as the baseline (once)
npm run bench          # speed in headless Chrome vs that baseline (fails when slower)
npm run size           # runtime size (-- --check: fails when bigger than the baseline)
npm run deps:check     # newer versions of dependencies and template packages
```

The project is organized like this:

- `src/compiler/`: JSX → fast DOM code. A pipeline: parse → scopes → JSX IR → small phases →
  print. See [src/compiler/README.md](./src/compiler/README.md).
- `src/runtime/`: the browser runtime. `reactivity/` (signals, computations, owners), `dom/`
  (values → DOM, lists), `features/` (custom tags, listeners, router).
- `src/plugin/`: the bundler plugin (Vite, Rollup, webpack, Rspack, esbuild) and SVG imports.
- `src/cli/`: the `kix` command and the `kix new` templates.
- `test/`: behavior tests written in KIX JSX, compiler golden output and phase tests, reactivity
  tests, type tests.

## Author

KIX is created and maintained by [Soso Tsertsvadze](mailto:sosotsertsvadze2@gmail.com).

## License

[MIT](./LICENSE)

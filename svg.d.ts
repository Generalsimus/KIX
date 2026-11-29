// `import Logo from "./logo.svg"` with the KIX plugin option `svg: true`.
// Add `"types": ["kix/svg"]` to tsconfig.json, or `/// <reference types="kix/svg" />`.
declare module "*.svg" {
  const SvgComponent: (props: Record<string, any>) => any;
  export default SvgComponent;
}

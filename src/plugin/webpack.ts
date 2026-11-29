import { unplugin } from "./index.js";
export type { KixPluginOptions } from "./index.js";

/** KIX plugin for webpack: `plugins: [kix()]`. */
const kix = unplugin.webpack;
export default kix;
export { kix };

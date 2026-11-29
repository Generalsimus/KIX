import { unplugin } from "./index.js";
export type { KixPluginOptions } from "./index.js";

/** KIX plugin for rollup: `plugins: [kix()]`. */
const kix = unplugin.rollup;
export default kix;
export { kix };

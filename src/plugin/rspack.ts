import { unplugin } from "./index.js";
export type { KixPluginOptions } from "./index.js";

/** KIX plugin for rspack: `plugins: [kix()]`. */
const kix = unplugin.rspack;
export default kix;
export { kix };

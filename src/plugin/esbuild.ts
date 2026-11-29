import { unplugin } from "./index.js";
export type { KixPluginOptions } from "./index.js";

/** KIX plugin for esbuild: `plugins: [kix()]`. */
const kix = unplugin.esbuild;
export default kix;
export { kix };

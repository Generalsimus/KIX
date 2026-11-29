import { unplugin } from "./index.js";
export type { KixPluginOptions } from "./index.js";

/** KIX plugin for vite: `plugins: [kix()]`. */
const kix = unplugin.vite;
export default kix;
export { kix };

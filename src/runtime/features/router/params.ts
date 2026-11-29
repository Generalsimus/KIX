/** Route parameters and the public `Router` object. */

export interface RouteParams {
  readonly [key: string]: string;
}

export const globalParams: Record<string, string | undefined> = {};
const pathParams: Record<string, Record<string, string | undefined>> = {};

export const Router = {
  /** The params of one route pattern (live: they update on navigation). */
  getPathParams(path: string): Record<string, string | undefined> {
    return pathParams[path] ?? (pathParams[path] = {});
  },
  /** The params of the routes that match now. */
  getGlobalParams(): Record<string, string | undefined> {
    return globalParams;
  },
  get history(): History {
    return window.history;
  },
};

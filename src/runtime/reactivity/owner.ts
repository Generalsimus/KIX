/**
 * Owners group the computations of one piece of DOM. When that DOM is removed its owner is
 * paused (nothing runs, nothing is kept alive by signals); shown again, it resumes and refreshes.
 * A page that is sure to come back (a route page) is suspended instead: it stays subscribed, a
 * change only marks what it touches, and resuming runs just that (Vue's paused effects, Svelte's
 * inert effects). It costs the subscriptions' memory while hidden.
 * Owners also carry a context that their children inherit (features use it, e.g. route-block).
 */

/** What an owner pauses and resumes: computations and direct bindings. */
export interface Pausable {
  stop(): void;
  start(): void;
  /** Hidden but kept: stay subscribed, only remember a change. */
  suspend(): void;
  wake(): void;
}

let currentOwner: Owner | null = null;

export const getOwner = (): Owner | null => currentOwner;

export function setOwner(owner: Owner | null): Owner | null {
  const prev = currentOwner;
  currentOwner = owner;
  return prev;
}

export class Owner {
  comps: Pausable[] = [];
  kids: Set<Owner> | null = null;
  parent: Owner | null;
  active = true;
  /** Paused by `suspend` (subscriptions kept) rather than `pause` (subscriptions dropped). */
  suspended = false;
  /**
   * A hidden page (region with `keep`): it stays a child, so pausing the parent reaches it, but
   * resuming the parent leaves it alone (it is still not on screen).
   */
  hidden = false;
  /** Inherited from the parent; `provide` gives this owner (and its children) its own copy. */
  context: Map<symbol, unknown> | null;

  constructor(parent: Owner | null) {
    this.parent = parent;
    this.context = parent === null ? null : parent.context;
    if (parent !== null) (parent.kids ??= new Set()).add(this);
  }

  provide(key: symbol, value: unknown): void {
    this.context = new Map(this.context ?? undefined);
    this.context.set(key, value);
  }

  attach(parent: Owner | null): void {
    this.parent = parent;
    if (parent !== null) (parent.kids ??= new Set()).add(this);
  }

  detach(): void {
    if (this.parent !== null && this.parent.kids !== null) this.parent.kids.delete(this);
    this.parent = null;
  }

  pause(): void {
    // A suspended owner is paused too (its parent goes away): drop what suspend kept.
    if (!this.active && !this.suspended) return;
    this.active = false;
    this.suspended = false;
    for (const c of this.comps) c.stop();
    if (this.kids !== null) for (const o of this.kids) o.pause();
  }

  /** Hidden but kept (a cached route page): keep subscriptions, only remember what changed. */
  suspend(): void {
    if (!this.active) return;
    this.active = false;
    this.suspended = true;
    for (const c of this.comps) c.suspend();
    if (this.kids !== null) for (const o of this.kids) o.suspend();
  }

  resume(): void {
    if (this.active) return;
    this.active = true;
    if (this.kids !== null) for (const o of this.kids) if (!o.hidden) o.resume();
    if (this.suspended) {
      this.suspended = false;
      for (const c of this.comps) c.wake();
    } else {
      for (const c of this.comps) c.start();
    }
  }
}

/** A value provided by an owner above the current one. */
export const fromContext = <T>(key: symbol): T | undefined => currentOwner?.context?.get(key) as T | undefined;

/** The current path, as a reactive object: routes update through the normal reactivity. */

const currentPath = (): string => {
  try {
    return decodeURI(location.pathname);
  } catch {
    return location.pathname;
  }
};

let loc: { path: string } | null = null;

export function getLocation(): { path: string } {
  if (loc === null) {
    loc = { path: currentPath() };
    window.addEventListener("popstate", () => {
      loc!.path = currentPath();
    });
  }
  return loc;
}

export function navigate(href: string): void {
  window.history.pushState({ routeTime: Date.now() }, document.title, href);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

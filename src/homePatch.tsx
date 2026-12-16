import type { RoutePatch, RouterHook } from "@decky/api";
import type { afterPatch as DeckyAfterPatch, Patch } from "@decky/ui";
import {
  cloneElement, createElement, isValidElement, useSyncExternalStore,
  type ComponentType, type ReactNode,
} from "react";
import { CompatibilityError, filterLocalGames, isGameList, type AppStore } from "./filter.js";
import { elementsIn, mapElements, type TreeElement } from "./reactTree.js";

export const HOME_ROUTE = "/library/home";
type Render = (props: Record<string, unknown>) => ReactNode;
type MemoType = { $$typeof: symbol; type: Render; compare?: unknown };
type RenderType = Render | MemoType;

export interface HomeEnvironment {
  router: Pick<RouterHook, "addPatch" | "removePatch">;
  afterPatch: typeof DeckyAfterPatch;
  appStore: AppStore;
  collectionStore: { OnAppOverviewChange: (...args: unknown[]) => unknown };
  emptyState: ReactNode;
  logError: (message: string, error: unknown) => void;
}

function renderFunction(type: unknown): Render | undefined {
  if (typeof type === "function" && !type.prototype?.isReactComponent) return type as Render;
  const memo = type as Partial<MemoType> | null;
  if (memo?.$$typeof === Symbol.for("react.memo") && typeof memo.type === "function") return memo.type;
  return undefined;
}

function matches(type: unknown, ...tokens: string[]): boolean {
  const source = renderFunction(type)?.toString();
  return source !== undefined && tokens.every(token => source.includes(token));
}

/** Compact description of a component type for failure reports. */
function describe(type: unknown, ...tokens: string[]): string {
  const render = renderFunction(type);
  const source = render?.toString() ?? "";
  const kind = type === null ? "null" : typeof type === "object" ? "object" : typeof type;
  return `type=${kind}${render ? "" : "(no render fn)"}; ${tokens.map(t => `${t}:${source.includes(t)}`).join(", ")}`;
}

/** Source signatures are documented in docs/research.md; minified names are never used. */
export function installHomeFilter(env: HomeEnvironment, onFailure: (error: unknown) => void): () => void {
  const patches: Patch[] = [];
  const listeners = new Set<() => void>();
  const cache = new Map<unknown, RenderType>();
  let disposed = false;
  let failed = false;
  let pending = false;
  let revision = 0;
  let registered = false;

  const notify = () => {
    revision++;
    listeners.forEach(listener => listener());
  };
  const fail = (error: unknown) => {
    if (failed || disposed) return;
    failed = true;
    // Do not set React state or change routes from inside Steam's render.
    queueMicrotask(() => { if (!disposed) onFailure(error); });
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };
  const getRevision = () => revision;

  function FilteredCarousel({ tree }: { tree: ReactNode }) {
    useSyncExternalStore(subscribe, getRevision);
    if (disposed || failed) return tree;
    try {
      const carousels = elementsIn(tree, element => isGameList(element.props.games)
        && typeof element.props.onItemFocus === "function"
        && typeof element.props.showFeaturedItem === "boolean");
      if (carousels.length !== 1) {
        throw new CompatibilityError("Couldn't identify the home carousel's game list.");
      }
      const carousel = carousels[0];
      const original = carousel.props.games as number[];
      const background = elementsIn(tree, element => "refOnItemFocus" in element.props);
      if (background.length > 1 || background.some(element => !isGameList(element.props.games)
        || element.props.games.length !== original.length
        || element.props.games.some((id, index) => id !== original[index]))) {
        throw new CompatibilityError("The carousel background layout has changed.");
      }
      const filtered = filterLocalGames(original, env.appStore);
      if (filtered.length === original.length) return tree;
      if (!filtered.length) return env.emptyState;
      const key = `decklocal-${filtered.join(",")}`;
      return mapElements(tree, element => {
        if (element !== carousel && !background.includes(element)) return element;
        // Remount on a membership change so focus/background cannot point to a hidden game.
        return cloneElement(element, { games: filtered, key: `${key}-${element === carousel ? "games" : "background"}` });
      });
    } catch (error) {
      fail(error);
      return tree;
    }
  }

  function clonePatchedType(type: unknown, transform: (tree: ReactNode) => ReactNode): RenderType {
    const cached = cache.get(type);
    if (cached) return cached;
    const original = renderFunction(type);
    if (!original) throw new CompatibilityError("Steam's home component type has changed.");
    // Patch our own holder, never Steam's shared function or memo object.
    const holder = { render: original };
    patches.push(env.afterPatch(holder, "render", (_args, tree: ReactNode) => {
      if (disposed || failed) return tree;
      try { return transform(tree); } catch (error) { fail(error); return tree; }
    }));
    const copy = typeof type === "function" ? holder.render : { ...(type as MemoType), type: holder.render };
    cache.set(type, copy);
    return copy;
  }

  function withType(element: TreeElement, transform: (tree: ReactNode) => ReactNode): TreeElement {
    return createElement(clonePatchedType(element.type, transform) as ComponentType<Record<string, unknown>>, {
      ...element.props, key: element.key,
    });
  }

  function patchHomeOutput(tree: ReactNode): ReactNode {
    const targets = elementsIn(tree, element => matches(element.type, "#Showcase_RecentGames", "showBackground", "refOnItemFocus"));
    if (targets.length !== 1) throw new CompatibilityError(`Couldn't identify Steam's recent-games component (${targets.length} found).`);
    return mapElements(tree, element => element === targets[0]
      ? withType(element, output => <FilteredCarousel tree={output} />) : element);
  }

  const patchRouteOutput = (routeType: unknown) => (tree: ReactNode): ReactNode => {
    const targets = elementsIn(tree, element => matches(element.type, "HomeTabsActive", "HomeActiveTab"));
    if (targets.length !== 1) {
      throw new CompatibilityError(`Couldn't identify Steam's home component (${targets.length} found; route ${describe(routeType, "HomeTabsActive", "HomeActiveTab")}).`);
    }
    return mapElements(tree, element => element === targets[0] ? withType(element, patchHomeOutput) : element);
  };

  const routePatch: RoutePatch = route => {
    if (disposed || failed) return route;
    try {
      if (!isValidElement<Record<string, unknown>>(route.children)) {
        throw new CompatibilityError("The home route is not a React element.");
      }
      // Decky normally inserts a function wrapper around the real home component.
      const transform = matches(route.children.type, "HomeTabsActive", "HomeActiveTab")
        ? patchHomeOutput : patchRouteOutput(route.children.type);
      return { ...route, children: withType(route.children, transform) };
    } catch (error) {
      fail(error);
      return route;
    }
  };

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    // Mounted copies become native pass-throughs even if a later cleanup fails.
    notify();
    if (registered) {
      try { env.router.removePatch(HOME_ROUTE, routePatch); }
      catch (error) { env.logError("Couldn't remove the home route patch", error); }
    }
    for (const patch of patches.reverse()) {
      try { if (!patch.hasUnpatched) patch.unpatch(); }
      catch (error) { env.logError("Couldn't remove a patch", error); }
    }
    patches.length = 0;
    cache.clear();
    listeners.clear();
  }

  try {
    if (typeof env.appStore?.GetAppOverviewByAppID !== "function"
      || typeof env.collectionStore?.OnAppOverviewChange !== "function") {
      throw new CompatibilityError("Steam's library metadata API is unavailable.");
    }
    // This is a read-through notification, not a replacement for Steam's native callback.
    patches.push(env.afterPatch(env.collectionStore, "OnAppOverviewChange", (_args, result) => {
      if (!pending && !disposed && !failed) {
        pending = true;
        queueMicrotask(() => {
          pending = false;
          if (!disposed && !failed) notify();
        });
      }
      return result;
    }));
    registered = true;
    env.router.addPatch(HOME_ROUTE, routePatch);
  } catch (error) {
    dispose();
    throw error;
  }
  return dispose;
}

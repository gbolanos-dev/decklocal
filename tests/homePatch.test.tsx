import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createElement, memo, useRef, useState, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
// Load Decky's real patcher without its Steam-dependent UI.
const patcherSource = readFileSync(new URL(import.meta.resolve("@decky/ui/dist/utils/patcher.js")), "utf8");
const { afterPatch }: typeof import("@decky/ui/dist/utils/patcher.js") =
  await import(`data:text/javascript;base64,${Buffer.from(patcherSource).toString("base64")}`);
import type { RoutePatch } from "@decky/api";
import { HOME_ROUTE, installHomeFilter, type HomeEnvironment } from "../src/homePatch.js";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function fixture() {
  let games = [1, 2, 3, 4];
  const installed = new Map([[1, true], [2, false], [3, true], [4, true]]);
  const errors: unknown[] = [];
  const routes = new Set<RoutePatch>();
  const appStore = { m_bIsInitialized: true, GetAppOverviewByAppID: (id: number) => installed.has(id)
    ? { local_per_client_data: { clientid: "0", installed: installed.get(id)! } } : undefined };
  const localApps: object[] = [];
  const collectionStore = {
    calls: 0,
    OnAppOverviewChange(..._args: unknown[]) { this.calls++; return "native result"; },
    GetCollection: (id: string) => id === "local-install" ? { visibleApps: localApps } : undefined,
  };
  const originalNotification = collectionStore.OnAppOverviewChange;
  function GameList({ games }: { games: number[]; onItemFocus: (id: number) => void; showFeaturedItem: boolean }) {
    return <div data-kind="carousel" data-games={games.join(",")} />;
  }
  function Background({ games }: { games: number[]; refOnItemFocus: unknown }) {
    const [selected] = useState(games[0]);
    return <div data-kind="background" data-games={games.join(",")} data-selected={selected} />;
  }
  const RecentGames = memo(function RecentGames({ showBackground }: { showBackground: boolean }) {
    const refOnItemFocus = useRef(null);
    const [_selected, setSelected] = useState(0);
    return <section aria-label="#Showcase_RecentGames">
      {showBackground && <Background games={games} refOnItemFocus={refOnItemFocus} />}
      <GameList games={games} onItemFocus={setSelected} showFeaturedItem />
    </section>;
  });
  const Home = memo(function Home() {
    const [homeTabsActive] = useState("HomeTabsActive");
    return <main aria-label={homeTabsActive} data-tab="HomeActiveTab"><RecentGames showBackground /><div data-kind="other">News</div></main>;
  });
  function DeckyWrapper() { return <Home />; }
  const env: HomeEnvironment = {
    afterPatch, appStore, collectionStore, mode: "installed",
    router: {
      addPatch(path, patch) { assert.equal(path, HOME_ROUTE); routes.add(patch); return patch; },
      removePatch(path, patch) { assert.equal(path, HOME_ROUTE); routes.delete(patch); },
    },
    emptyState: <div data-kind="empty">Open Library</div>,
    logError: (_message, error) => errors.push(error),
  };
  let stop = () => {};
  const install = () => { stop = installHomeFilter(env, error => { errors.push(error); stop(); }); return stop; };
  function route(direct = false): ReactNode {
    let result = { path: HOME_ROUTE, children: direct ? <Home /> : <DeckyWrapper /> };
    for (const patch of routes) result = patch(result) as typeof result;
    return result.children;
  }
  return { env, Home, RecentGames, installed, localApps, errors, routes, collectionStore, originalNotification, install, route,
    setGames(value: number[]) { games = value; } };
}

async function render(node: ReactNode): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => { renderer = create(<>{node}</>); });
  return renderer;
}
function listed(renderer: ReactTestRenderer, kind = "carousel"): string {
  return renderer.root.findByProps({ "data-kind": kind }).props["data-games"];
}

test("filters the home instance, preserves shared types and unrelated UI, restores immediately", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture();
  const nativeHome = Object.getOwnPropertyDescriptor(f.Home, "type")?.value;
  const nativeRecent = Object.getOwnPropertyDescriptor(f.RecentGames, "type")?.value;
  const stop = f.install();
  const renderer = await render(f.route());
  assert.equal(listed(renderer), "1,3,4");
  assert.equal(listed(renderer, "background"), "1,3,4");
  assert.equal(renderer.root.findByProps({ "data-kind": "other" }).children[0], "News");
  assert.equal(Object.getOwnPropertyDescriptor(f.Home, "type")?.value, nativeHome);
  assert.equal(Object.getOwnPropertyDescriptor(f.RecentGames, "type")?.value, nativeRecent);
  const unrelated = await render(createElement(f.RecentGames, { showBackground: true }));
  assert.equal(listed(unrelated), "1,2,3,4");
  await act(async () => { stop(); });
  assert.equal(listed(renderer), "1,2,3,4");
  assert.equal(f.routes.size, 0);
  assert.equal(f.collectionStore.OnAppOverviewChange, f.originalNotification);
  stop();
  assert.deepEqual(f.errors, []);
  await act(async () => { renderer.unmount(); unrelated.unmount(); });
});

test("backfills from Local Games after hiding games", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture();
  f.localApps.push({ appid: 9, rt_last_time_locally_played: 5, local_per_client_data: { installed: true } });
  const stop = f.install(); const renderer = await render(f.route());
  assert.equal(listed(renderer), "1,3,4,9");
  assert.equal(listed(renderer, "background"), "1,3,4,9");
  await act(async () => { stop(); renderer.unmount(); });
});

test("reacts to an install/uninstall with an unchanged installed-game count", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture(); const stop = f.install(); const renderer = await render(f.route(true));
  await act(async () => {
    f.installed.set(1, false); f.installed.set(2, true);
    assert.equal(f.collectionStore.OnAppOverviewChange([], []), "native result");
  });
  assert.equal(listed(renderer), "2,3,4");
  assert.equal(listed(renderer, "background"), "2,3,4");
  assert.equal(renderer.root.findByProps({ "data-kind": "background" }).props["data-selected"], 2);
  assert.equal(f.collectionStore.calls, 1);
  await act(async () => { stop(); renderer.unmount(); });
});

test("empty filtered carousel has an escape to Library", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture(); f.setGames([2]); const stop = f.install(); const renderer = await render(f.route());
  assert.equal(renderer.root.findByProps({ "data-kind": "empty" }).children[0], "Open Library");
  await act(async () => { stop(); renderer.unmount(); });
});

test("an app with no overview stays visible and filtering keeps running", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture(); f.installed.delete(2); f.installed.set(4, false);
  const stop = f.install(); const renderer = await render(f.route());
  assert.equal(listed(renderer), "1,2,3");
  assert.equal(f.errors.length, 0);
  assert.equal(f.routes.size, 1);
  await act(async () => { stop(); renderer.unmount(); });
});

test("unexpected home layout fails open once", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture(); f.install();
  const patch = [...f.routes][0];
  const child = <div>New Steam layout</div>;
  const returned = patch({ path: HOME_ROUTE, children: child });
  assert.equal(returned.children, child);
  await Promise.resolve();
  assert.equal(f.errors.length, 1);
  assert.equal(f.routes.size, 0);
});

test("repeated enable/unload cycles do not accumulate callbacks or route patches", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture();
  for (let i = 0; i < 4; i++) {
    const stop = f.install(); const renderer = await render(f.route());
    assert.equal(f.routes.size, 1);
    await act(async () => { f.collectionStore.OnAppOverviewChange(); stop(); });
    assert.equal(f.routes.size, 0);
    assert.equal(f.collectionStore.OnAppOverviewChange, f.originalNotification);
    await act(async () => { renderer.unmount(); });
  }
  assert.deepEqual(f.errors, []);
});

test("unpatching preserves another Decky plugin's later notification patch", async t => {
  t.mock.method(console, "debug", () => {});
  const f = fixture(); const stop = f.install();
  let otherCalls = 0;
  const other = afterPatch(f.collectionStore, "OnAppOverviewChange", (_args, result) => { otherCalls++; return result; });
  stop();
  assert.equal(f.collectionStore.OnAppOverviewChange(), "native result");
  assert.equal(otherCalls, 1);
  assert.equal(f.collectionStore.calls, 1);
  other.unpatch();
  assert.equal(f.collectionStore.OnAppOverviewChange, f.originalNotification);
});

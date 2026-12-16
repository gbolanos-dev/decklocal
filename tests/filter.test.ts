import assert from "node:assert/strict";
import { test } from "node:test";
import { CompatibilityError, filterLocalGames, isGameList, type AppStore } from "../src/filter.js";

const apps = new Map([
  [1, { installed: true, local_per_client_data: { clientid: "0", installed: true }, storage: "internal" }],
  [2, { installed: true, local_per_client_data: { clientid: "0", installed: false }, remoteInstalled: true }],
  [3, { installed: true, local_per_client_data: { clientid: "0", installed: true }, remoteInstalled: true }],
  [4, { installed: true, local_per_client_data: { clientid: "0", installed: true }, storage: "microSD" }],
  [5, { installed: false, local_per_client_data: { clientid: "0", installed: false } }],
]);
const store: AppStore = { m_bIsInitialized: true, GetAppOverviewByAppID: id => apps.get(id) };

test("keeps local, both-device and microSD games; excludes remote-only and uninstalled", () => {
  const original = Object.freeze([2, 4, 1, 5, 3]);
  assert.deepEqual(filterLocalGames(original, store), [4, 1, 3]);
  assert.deepEqual(original, [2, 4, 1, 5, 3]);
});

test("host disconnect does not change a nonlocal game's exclusion", () => {
  const disconnected: AppStore = { ...store, GetAppOverviewByAppID: () => ({ local_per_client_data: { clientid: "0", installed: false } }) };
  assert.deepEqual(filterLocalGames([2], disconnected), []);
});

test("retains running-game spacer only when that running game is local", () => {
  assert.deepEqual(filterLocalGames([1, 0, 2, 4], store), [1, 0, 4]);
  assert.deepEqual(filterLocalGames([2, 0, 1, 4], store), [1, 4]);
  assert.throws(() => filterLocalGames([1, 4, 0], store), CompatibilityError);
});

test("supports an empty local result", () => {
  assert.deepEqual(filterLocalGames([2, 5], store), []);
  assert.deepEqual(filterLocalGames([], store), []);
});

test("missing or changed metadata fails open instead of guessing installation", () => {
  // Unknown app: shown, not hidden, and the filter keeps working for the rest.
  assert.deepEqual(filterLocalGames([99, 2, 1], store), [99, 1]);
  // Store still loading: Steam's list passes through unchanged.
  assert.deepEqual(filterLocalGames([2, 1, 5], { ...store, m_bIsInitialized: false }), [2, 1, 5]);
});

test("a local record without an installed flag is not installed", () => {
  for (const local of [{}, { clientid: "0" }, { clientid: "0", installed: undefined }]) {
    const s: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? { local_per_client_data: local } : store.GetAppOverviewByAppID(id) };
    assert.deepEqual(filterLocalGames([1, 7], s), [1]);
  }
});

test("a game with no local record is not installed on this device", () => {
  const noLocal: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? { local_per_client_data: undefined } : store.GetAppOverviewByAppID(id) };
  assert.deepEqual(filterLocalGames([1, 7, 3], noLocal), [1, 3]);
});

// Shapes allowed by Steam's protobuf (CAppOverview_PerClientData: every field optional,
// `installed` has no default) and @decky/ui's typings (`installed?: boolean`).
test("every per-client shape allowed by Steam's protobuf is handled without failing", () => {
  const installedValues = [true, false, undefined];
  const clientIds = ["0", undefined];
  const extras = [{}, { display_status: 0 }, { status_percentage: 100, active_beta: "beta" }, { streaming_to_local_client: true }];
  for (const installed of installedValues) for (const clientid of clientIds) for (const extra of extras) {
    const local: Record<string, unknown> = { ...extra };
    if (installed !== undefined) local.installed = installed;
    if (clientid !== undefined) local.clientid = clientid;
    const s: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? { local_per_client_data: local as never } : store.GetAppOverviewByAppID(id) };
    assert.deepEqual(filterLocalGames([7, 1], s), installed === true ? [7, 1] : [1], JSON.stringify(local));
  }
  // No local record at all, and an overview with no per-client fields.
  for (const overview of [{ local_per_client_data: undefined }, {}]) {
    const s: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? overview : store.GetAppOverviewByAppID(id) };
    assert.deepEqual(filterLocalGames([7, 1], s), [1]);
  }
});

test("rejects unsupported game-list shapes", () => {
  for (const invalid of [null, {}, ["1"], [-1], [NaN], [1.5]]) assert.equal(isGameList(invalid), false);
  assert.equal(isGameList([1, 0, 2]), true);
});

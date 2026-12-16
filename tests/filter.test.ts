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
  assert.throws(() => filterLocalGames([99], store), CompatibilityError);
  assert.throws(() => filterLocalGames([1], { ...store, m_bIsInitialized: false }), CompatibilityError);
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

test("rejects unsupported game-list shapes", () => {
  for (const invalid of [null, {}, ["1"], [-1], [NaN], [1.5]]) assert.equal(isGameList(invalid), false);
  assert.equal(isGameList([1, 0, 2]), true);
});

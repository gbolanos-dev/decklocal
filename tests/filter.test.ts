import assert from "node:assert/strict";
import { test } from "node:test";
import {
  backfillLocalGames, CAROUSEL_SIZE, CompatibilityError, filterGames, isGameList, type AppOverview, type AppStore,
} from "../src/filter.js";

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
  assert.deepEqual(filterGames(original, store), [4, 1, 3]);
  assert.deepEqual(original, [2, 4, 1, 5, 3]);
});

test("host disconnect does not change a nonlocal game's exclusion", () => {
  const disconnected: AppStore = { ...store, GetAppOverviewByAppID: () => ({ local_per_client_data: { clientid: "0", installed: false } }) };
  assert.deepEqual(filterGames([2], disconnected), []);
});

test("retains running-game spacer only when that running game is local", () => {
  assert.deepEqual(filterGames([1, 0, 2, 4], store), [1, 0, 4]);
  assert.deepEqual(filterGames([2, 0, 1, 4], store), [1, 4]);
  assert.throws(() => filterGames([1, 4, 0], store), CompatibilityError);
});

test("supports an empty local result", () => {
  assert.deepEqual(filterGames([2, 5], store), []);
  assert.deepEqual(filterGames([], store), []);
});

test("missing or changed metadata fails open instead of guessing installation", () => {
  assert.deepEqual(filterGames([99, 2, 1], store), [99, 1]);
  assert.deepEqual(filterGames([2, 1, 5], { ...store, m_bIsInitialized: false }), [2, 1, 5]);
});

test("a local record without an installed flag is not installed", () => {
  for (const local of [{}, { clientid: "0" }, { clientid: "0", installed: undefined }]) {
    const s: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? { local_per_client_data: local } : store.GetAppOverviewByAppID(id) };
    assert.deepEqual(filterGames([1, 7], s), [1]);
  }
});

test("a game with no local record is not installed on this device", () => {
  const noLocal: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? { local_per_client_data: undefined } : store.GetAppOverviewByAppID(id) };
  assert.deepEqual(filterGames([1, 7, 3], noLocal), [1, 3]);
});

test("every per-client shape allowed by Steam's protobuf is handled without failing", () => {
  const installedValues = [true, false, undefined];
  const clientIds = ["0", undefined];
  const extras = [{}, { display_status: 0 }, { status_percentage: 100, active_beta: "beta" }, { streaming_to_local_client: true }];
  for (const installed of installedValues) for (const clientid of clientIds) for (const extra of extras) {
    const local: Record<string, unknown> = { ...extra };
    if (installed !== undefined) local.installed = installed;
    if (clientid !== undefined) local.clientid = clientid;
    const s: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? { local_per_client_data: local as never } : store.GetAppOverviewByAppID(id) };
    assert.deepEqual(filterGames([7, 1], s), installed === true ? [7, 1] : [1], JSON.stringify(local));
  }
  for (const overview of [{ local_per_client_data: undefined }, {}]) {
    const s: AppStore = { ...store, GetAppOverviewByAppID: id => id === 7 ? overview : store.GetAppOverviewByAppID(id) };
    assert.deepEqual(filterGames([7, 1], s), [1]);
  }
});

test("rejects unsupported game-list shapes", () => {
  for (const invalid of [null, {}, ["1"], [-1], [NaN], [1.5]]) assert.equal(isGameList(invalid), false);
  assert.equal(isGameList([1, 0, 2]), true);
});

const local = (appid: number, extra: Partial<AppOverview> = {}): AppOverview =>
  ({ appid, local_per_client_data: { clientid: "0", installed: true }, ...extra });

test("backfill appends unshown local games in Steam's recency order", () => {
  const pool = [
    local(10, { rt_last_time_locally_played: 100 }),
    local(11, { rt_purchased_time: 300 }),
    local(12, { rt_last_time_played_or_installed: 200 }),
    local(1, { rt_last_time_locally_played: 999 }),
  ];
  assert.deepEqual(backfillLocalGames([1, 0, 4], pool), [1, 0, 4, 11, 12, 10]);
});

test("backfill skips uninstalled, invalid and unplayed tool entries", () => {
  const pool = [
    local(20, { local_per_client_data: { installed: false } }),
    local(21, { app_type: 4 }),
    local(22, { app_type: 4, minutes_playtime_forever: 5 }),
    { rt_last_time_locally_played: 1 },
    local(0),
  ];
  assert.deepEqual(backfillLocalGames([1], pool), [1, 22]);
});

test("backfill stops at Steam's carousel size", () => {
  const pool = Array.from({ length: 40 }, (_, i) => local(100 + i));
  const result = backfillLocalGames([1, 3], pool);
  assert.equal(result.length, CAROUSEL_SIZE);
  assert.deepEqual(result.slice(0, 2), [1, 3]);
  assert.deepEqual(backfillLocalGames([1], []), [1]);
});

test("remote-only mode hides only games installed on another PC", () => {
  const clients = (local: boolean | undefined, remote: boolean) => ({
    local_per_client_data: local === undefined ? undefined : { clientid: "0", installed: local },
    per_client_data: [
      ...(local === undefined ? [] : [{ clientid: "0", installed: local }]),
      { clientid: "7656", installed: remote },
    ],
  });
  const pool = new Map<number, AppOverview>([
    [1, clients(true, true)],
    [2, clients(false, true)],
    [3, clients(undefined, true)],
    [4, clients(false, false)],
    [5, { local_per_client_data: { clientid: "0", installed: false } }],
  ]);
  const s: AppStore = { m_bIsInitialized: true, GetAppOverviewByAppID: id => pool.get(id) };
  assert.deepEqual(filterGames([1, 2, 3, 4, 5], s, "remote-only"), [1, 4, 5]);
  assert.deepEqual(filterGames([1, 2, 3, 4, 5], s, "installed"), [1]);
  assert.deepEqual(filterGames([1, 2, 3, 4, 5], s), [1]);
});

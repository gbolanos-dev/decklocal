/**
 * Read-only subset of Steam's app overview. Every field is optional in Steam's protobuf
 * (CAppOverview_PerClientData in SteamTracking's steammessages_appoverview.proto) and in
 * @decky/ui's SteamAppOverview typings, so any of them can be absent at runtime.
 */
export interface AppOverview {
  local_per_client_data?: { clientid?: string; installed?: boolean };
}

export interface AppStore {
  m_bIsInitialized: boolean;
  GetAppOverviewByAppID(appid: number): AppOverview | null | undefined;
}

export class CompatibilityError extends Error {}

export function isGameList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(id => Number.isSafeInteger(id) && id >= 0);
}

/** Filter a copy, preserving Steam's order. Zero is Steam's running-game spacer. */
export function filterLocalGames(games: readonly number[], store: AppStore): number[] {
  // While Steam is still loading app data, show its list unchanged. The carousel re-renders
  // as app overviews arrive, so filtering starts once the store is ready.
  if (store.m_bIsInitialized !== true) return games.slice();
  const kept: number[] = [];
  for (const [index, appid] of games.entries()) {
    if (appid === 0) {
      if (index !== 1 || games[0] === 0) {
        throw new CompatibilityError("The carousel spacer layout has changed.");
      }
      if (kept.length === 1) kept.push(0);
      continue;
    }
    const overview = store.GetAppOverviewByAppID(appid);
    // Unknown app (e.g. removed between Steam building the list and rendering it): keep it
    // rather than guess, and rather than disabling the whole filter.
    if (!overview) { kept.push(appid); continue; }
    // Steam's `local_per_client_data` is `per_client_data.find(clientid == "0")`: no record means
    // the app has no installation on this device (e.g. only a remote PC reports it).
    const local = overview.local_per_client_data;
    if (local === undefined) continue;
    // Steam itself only tests truthiness (`local_per_client_data?.installed`); the flag can be
    // absent on a local record that isn't installed.
    if (local.installed) kept.push(appid);
  }
  return kept;
}

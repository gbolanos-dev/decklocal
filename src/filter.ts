/** Read-only subset verified in Steam's app overview implementation. */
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
  if (store.m_bIsInitialized !== true) {
    throw new CompatibilityError("Steam's app metadata is not ready.");
  }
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
    if (!overview) throw new CompatibilityError("Steam has no app metadata for a carousel game.");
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

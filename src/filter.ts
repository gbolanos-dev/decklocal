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
    const local = store.GetAppOverviewByAppID(appid)?.local_per_client_data;
    // Missing data is not evidence that a game is uninstalled. Restore native UI.
    if (local?.clientid !== "0" || typeof local.installed !== "boolean") {
      throw new CompatibilityError("Local installation metadata is unavailable or has changed.");
    }
    if (local.installed) kept.push(appid);
  }
  return kept;
}

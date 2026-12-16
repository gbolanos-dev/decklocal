// All fields are optional in Steam's protobuf (CAppOverview_PerClientData).
export interface AppOverview {
  appid?: number;
  app_type?: number;
  minutes_playtime_forever?: number;
  rt_last_time_locally_played?: number;
  rt_purchased_time?: number;
  rt_last_time_played_or_installed?: number;
  local_per_client_data?: ClientData;
  per_client_data?: ClientData[];
}

interface ClientData { clientid?: string; installed?: boolean }

export type FilterMode = "installed" | "remote-only";
export const FILTER_MODES: readonly FilterMode[] = ["installed", "remote-only"];

export interface AppStore {
  m_bIsInitialized: boolean;
  GetAppOverviewByAppID(appid: number): AppOverview | null | undefined;
}

export const CAROUSEL_SIZE = 20;

export class CompatibilityError extends Error {}

export function isGameList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(id => Number.isSafeInteger(id) && id >= 0);
}

// Appid 0 is Steam's running-game spacer.
export function filterGames(games: readonly number[], store: AppStore, mode: FilterMode = "installed"): number[] {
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
    if (!overview) { kept.push(appid); continue; }
    if (!hides(overview, mode)) kept.push(appid);
  }
  return kept;
}

function hides(app: AppOverview, mode: FilterMode): boolean {
  if (app.local_per_client_data?.installed) return false;
  if (mode === "installed") return true;
  const clients = Array.isArray(app.per_client_data) ? app.per_client_data : [];
  return clients.some(client => client.installed && String(client.clientid) !== "0");
}

// Steam's carousel ordering and app/tool rule, from its library home component.
function recency(app: AppOverview): number {
  const installed = app.local_per_client_data?.installed ? app.rt_last_time_played_or_installed || 0 : 0;
  return Math.max(app.rt_last_time_locally_played || 0, app.rt_purchased_time || 0, installed);
}

function isUnplayedTool(app: AppOverview): boolean {
  return (app.app_type === 2 || app.app_type === 4) && !((app.minutes_playtime_forever ?? 0) > 0);
}

export function backfillLocalGames(games: readonly number[], localGames: readonly AppOverview[]): number[] {
  const shown = new Set(games);
  const extra = localGames
    .filter(app => Number.isSafeInteger(app.appid) && app.appid! > 0 && !shown.has(app.appid!)
      && app.local_per_client_data?.installed && !isUnplayedTool(app))
    .sort((a, b) => recency(b) - recency(a))
    .map(app => app.appid!);
  return games.concat(extra.slice(0, Math.max(0, CAROUSEL_SIZE - games.length)));
}

export const SETTINGS_KEY = "decklocal.settings.v1";
export interface StorageAccess {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export interface SettingsSnapshot {
  enabled: boolean;
  error: string | null;
  storageWarning: string | null;
}

export type InstallFilter = (onFailure: (error: unknown) => void) => () => void;
export type LogError = (message: string, error: unknown) => void;

/** Owns the preference and exactly one reversible filtering session. */
export class Controller {
  private snapshot: SettingsSnapshot = { enabled: false, error: null, storageWarning: null };
  private listeners = new Set<() => void>();
  private stop?: () => void;
  private disposed = false;

  constructor(
    private storage: StorageAccess,
    private install: InstallFilter,
    private logError: LogError,
  ) {
    try {
      const raw = storage.getItem(SETTINGS_KEY);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed !== "object" || parsed === null || !("enabled" in parsed)
          || typeof parsed.enabled !== "boolean") throw new Error("Invalid saved setting");
        this.snapshot.enabled = parsed.enabled;
      }
    } catch (error) {
      this.snapshot.storageWarning = "Couldn't read the saved setting. Filtering starts off.";
      logError("Couldn't read settings", error);
    }
  }

  getSnapshot = (): SettingsSnapshot => this.snapshot;
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private update(change: Partial<SettingsSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...change };
    this.listeners.forEach(listener => listener());
  }

  start(): void {
    if (this.disposed || this.stop || !this.snapshot.enabled) return;
    try {
      this.stop = this.install(this.fail);
    } catch (error) {
      this.fail(error);
    }
  }

  private stopFiltering(): void {
    const stop = this.stop;
    this.stop = undefined;
    if (stop) {
      try { stop(); } catch (error) { this.logError("Cleanup failed", error); }
    }
  }

  private fail = (error: unknown): void => {
    if (this.disposed) return;
    this.stopFiltering();
    this.logError("Filtering stopped; restoring Steam's carousel", error);
    const reason = error instanceof Error ? ` Reason: ${error.message}` : "";
    this.update({ error: `Filtering is unavailable on this Steam screen. Steam's normal carousel is restored. Turn the toggle off and on to retry.${reason}` });
  };

  setEnabled = (enabled: boolean): void => {
    if (this.disposed || this.snapshot.enabled === enabled) return;
    this.stopFiltering();
    let storageWarning: string | null = null;
    try {
      this.storage.setItem(SETTINGS_KEY, JSON.stringify({ enabled }));
    } catch (error) {
      storageWarning = "This setting couldn't be saved and may reset after restarting Steam.";
      this.logError("Couldn't save settings", error);
    }
    this.update({ enabled, error: null, storageWarning });
    this.start();
  };

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopFiltering();
    this.listeners.clear();
  }
}

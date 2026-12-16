<p align="center"><img src="assets/logo.svg" width="96" alt="DeckLocal logo"></p>

# DeckLocal

**Your Deck. Your games. No clutter.**

A frontend-only [Decky Loader](https://decky.xyz) plugin. When enabled, the Steam Deck **home carousel** shows only games installed on the Deck (internal storage or microSD). Games installed only on a remote PC, and uninstalled games, are hidden from that carousel.

Collections, library membership and Remote Play are never modified. Disabling or unloading the plugin restores Steam's normal carousel.

> Status: MVP. Source-verified and unit-tested, **not yet validated on a Deck** (see [Testing](#testing)).

## Install

1. Get `DeckLocal.zip` (from the CI artifact of a PR, or run `corepack pnpm package`).
2. Copy it to the Deck.
3. Decky → gear → **Developer** → enable Developer Mode → **Install Plugin from ZIP** → pick the file.
4. Open DeckLocal in the Decky menu and turn on **Only show installed games**.

## Development

Node.js 22+, pnpm 9 (`corepack pnpm` if pnpm is not on PATH).

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build      # dist/index.js
corepack pnpm package    # check + build + out/DeckLocal.zip
```

## Architecture

- No Python backend; TypeScript/React only. Based on the official [Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template/tree/b75c4e98065dd05e8edf29b38c5b8766bdf1687d), using `@decky/ui` 5.x.
- `src/filter.ts` — decides "installed on this Deck" from `app.local_per_client_data.installed` (client `"0"`). Steam's `app.installed` is deliberately **not** used: it reflects the most available computer, which may be remote. Missing or unexpected metadata fails open (nothing hidden).
- `src/homePatch.tsx` — patches only the `/library/home` route, filtering a copy of the carousel's game list. Shared Steam components and collection data are not mutated.
- `src/controller.ts` — enable/disable state, persistence in `localStorage` (guarded), install/uninstall refresh, patch lifecycle.
- `src/index.tsx` — plugin entry and the single native toggle.
- Cleanup: every route patch and subscription is removed on disable and on `onDismount`. No polling.
- Failure handling: if the home layout or metadata isn't what the plugin expects, it restores native rendering, logs `[DeckLocal] …` to the console and shows a short message in the panel.

## Testing

Automated (`corepack pnpm test`): local / remote-only / both-device / microSD / uninstalled classification, host disconnect, running-game handling, empty result, fail-open on changed metadata, install/uninstall updates, toggle persistence, repeated enable/unload cycles.

Manual checklist on a Deck (logs via Decky's CEF remote debugging, filter `[DeckLocal]`):

- [ ] Game installed only on the Deck → shown
- [ ] Game installed only on a remote PC → hidden
- [ ] Game installed on both → shown
- [ ] Game on microSD → shown
- [ ] Remote PC disconnected → carousel unchanged
- [ ] Install / uninstall a game with the plugin enabled → carousel updates
- [ ] Toggle off, disable and uninstall plugin → normal carousel restored
- [ ] Restart Steam → setting persists, filter applies
- [ ] Remote Play streaming still works; collections unchanged

## Known limitations

- Filters Steam's existing candidate list (up to 20 entries); the carousel may show fewer cards and does not backfill with other local games.
- Hides ordinary uninstalled games too, by design.
- Relies on Steam's internal frontend structures; a Steam update can break it. The plugin then fails open and logs the reason.
- Controller focus, live install updates and microSD behavior are unverified until tested on hardware.

## Contribution flow

Feature branches and pull requests only; never push directly to `main`.

## License

MIT. Template attribution is in `THIRD_PARTY_NOTICES.md`.

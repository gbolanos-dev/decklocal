<p align="center"><img src="assets/logo.svg" width="96" alt="DeckLocal"></p>

# DeckLocal

**Your Deck. Your games. No clutter.**

A [Decky Loader](https://decky.xyz) plugin that keeps your Steam Deck home carousel to games actually installed on the Deck.

## What it does

- Shows only locally installed games in the home carousel, on internal storage or microSD
- Hides games installed only on a remote PC, and uninstalled games
- Keeps games installed on both
- One toggle in the Decky menu: **Only show installed games**
- Leaves collections, library membership and Remote Play untouched
- Turn it off or uninstall it and Steam is back to normal

> **Beta.** Built from Steam's client source and unit-tested, but not yet validated on hardware. Expect rough edges.

## Install

1. Decky → gear → **General** → enable **Developer Mode**
2. **Developer** → **Install Plugin from URL** (or **from ZIP**)
3. Use the `DeckLocal.zip` from the latest [release](../../releases)
4. Open DeckLocal in the Decky menu and switch the toggle on

Requires Decky Loader 3.x and a Steam client that supports `@decky/ui` 5.x.

## Known limitations

- Backfill follows Steam's current carousel ordering; a Steam update could change it
- A Steam client update can break the filter. It then falls back to the normal carousel and logs `[DeckLocal]` to the console

MIT licensed. Template attribution in `THIRD_PARTY_NOTICES.md`.

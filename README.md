<p align="center"><img src="assets/logo.svg" width="96" alt="DeckLocal"></p>

# DeckLocal

**Your Deck. Your games. No clutter.**

A [Decky Loader](https://decky.xyz) plugin that clears games you can't play from this Deck out of the home carousel.

## What it does

- Two modes:
  - **Not installed on this Deck** (default): shows only games on internal storage or microSD
  - **Installed only on another PC**: hides remote-only games, keeps uninstalled ones
- Keeps games installed on both the Deck and a PC
- Fills the carousel back up with your other local games, in Steam's order
- Leaves collections, library membership and Remote Play untouched
- Turn it off or uninstall it and Steam is back to normal

> **Beta.** Tested on a Steam Deck on the Stable channel. Expect rough edges.

## Install

1. Decky → gear → **General** → enable **Developer Mode**
2. **Developer** → **Install Plugin from URL** (or **from ZIP**)
3. Use the `DeckLocal.zip` from the latest [release](../../releases)
4. Open DeckLocal in the Decky menu, turn on **Filter home carousel** and pick what to hide

Requires Decky Loader 3.x and a Steam client that supports `@decky/ui` 5.x.

## Known limitations

- Backfill follows Steam's current carousel ordering; a Steam update could change it
- A Steam client update can break the filter. It then falls back to the normal carousel and logs `[DeckLocal]` to the console

MIT licensed. Template attribution in `THIRD_PARTY_NOTICES.md`.

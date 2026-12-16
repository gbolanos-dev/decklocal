<p align="center"><img src="assets/logo.svg" width="96" alt="DeckLocal"></p>

<h1 align="center">DeckLocal</h1>

<p align="center"><b>Your Deck. Your games. No clutter.</b></p>

<p align="center">
  <a href="https://github.com/gbolanos-dev/decklocal/releases"><img src="https://img.shields.io/github/v/release/gbolanos-dev/decklocal?include_prereleases" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/gbolanos-dev/decklocal" alt="MIT license"></a>
</p>

A [Decky Loader](https://decky.xyz) plugin that clears games you can't play from this Deck out of the Steam Deck home carousel.

## Features

- **Hides PC-only games** from the home carousel, without turning off Remote Play
- **Keeps the carousel full** by topping it up with your other local games, in Steam's own order
- **Supports internal storage and microSD**, and keeps games installed on both the Deck and a PC
- **Changes nothing permanently.** Collections and your library stay as they are. Turn it off and Steam is back to normal
- **Lightweight.** No background service, no network access, no data collected

## Settings

| Setting | Options |
|---|---|
| **Filter home carousel** | On / Off |
| **Hide games** | **Not installed on this Deck** (default): only games you can launch from the Deck<br>**Installed only on another PC**: hides PC-only games, keeps uninstalled ones |

## Install

1. In Decky, open the gear → **General** and enable **Developer Mode**
2. Open **Developer** → **Install Plugin from URL**
3. Paste the `DeckLocal.zip` link from the [latest release](https://github.com/gbolanos-dev/decklocal/releases)
4. Open DeckLocal from the Decky menu and turn on **Filter home carousel**

To update, repeat steps 2–3 with the new release's link.

## Compatibility

Tested on SteamOS 3.9.8 (Stable) with Decky Loader 3.3.1.

## Troubleshooting

If a Steam update changes the home screen, DeckLocal steps aside and shows Steam's normal carousel. The DeckLocal panel then shows a reason. Turn the filter off and on to retry. If it persists, [open an issue](https://github.com/gbolanos-dev/decklocal/issues) with the reason text.

## License

[MIT](LICENSE). Based on the [Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template); see `THIRD_PARTY_NOTICES.md`.

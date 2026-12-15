# DeckLocal

**Your Deck. Your games. No clutter.**

A frontend-only Decky Loader plugin for showing locally installed games in the Steam Deck home carousel. Includes internal storage and mounted microSD installations. Collections and Remote Play remain unchanged.

Status: initial scaffold; implementation and on-device validation pending.

## Development

Use Node.js 22+ and pnpm 9 (`corepack pnpm` if pnpm is not on your PATH).

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm build
```

Based on the official [Decky plugin template](https://github.com/SteamDeckHomebrew/decky-plugin-template/tree/b75c4e98065dd05e8edf29b38c5b8766bdf1687d). UI 5.x targets Steam's ES-module client, not its older webpack client.

## Contribution flow

Develop on feature branches. Submit pull requests for owner review and merge. Never push implementation directly to `main`.

## License

DeckLocal's original code is MIT licensed. Template attribution is preserved in `THIRD_PARTY_NOTICES.md`.

# Roadmap

Planned features, ranked by value to users against effort and risk. Scores are out of 10.

| # | Feature | Score | Notes |
|---|---|---|---|
| 1 | **Collections filter** | 8.0 | Apply the same hide rule inside collections without changing their contents. |
| 2 | **Steam-update check and "Copy debug info"** | 7.5 | Weekly CI check of Steam's latest client code for the patterns DeckLocal relies on, and a panel button that copies version info and the last error. |
| 3 | **Non-Steam games** | 5.5 | Verify how emulators and other shortcuts are treated, then add an include/exclude option. |
| 4 | **Always-show list** | 6.5 | Pin games that are never hidden, such as PC games you stream on purpose. |
| 5 | **Smart mode** | 6.5 | Hide PC-only games only while the PC is offline. Needs research into whether Steam exposes the PC's online status. |

## Planned releases

- **v0.2.x:** Non-Steam games (#3)
- **v0.3:** Steam-update check and debug info (#2), then a stable 1.0 and Decky store submission
- **v0.4:** Collections filter (#1)
- **Later:** Always-show list (#4), smart mode (#5)

## Shipped

- **v0.2.0:** Carousel backfill, filter modes
- **v0.1.x:** Home carousel filter

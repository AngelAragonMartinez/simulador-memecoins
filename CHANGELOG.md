# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.4.3] - 2026-12-13

### Fixed
- Live mode no longer shows the replay range ("Tramo 07:08 → 09:08 h") before the first reading; it says it is waiting for the first reading and then shows the real live range.
- The status line shows what is being read ("Leyendo tendencias", "Leyendo velas 2 de 3") instead of only "Leyendo ahora".
- If the first reading has not arrived after 90 seconds, the page says so and names the likely causes (connection, the free limit, or a content blocker such as Brave Shields) instead of loading forever. It keeps retrying every minute.
- If a reading has not finished after 2 minutes (for example, because the phone paused the page), the page starts a new one instead of waiting forever. Late answers from the old reading are ignored.

## [1.4.2] - 2026-12-13

### Fixed
- At 320 and 360 px, the tables (pools, closed trades and tested variants) fit without sideways scrolling: smaller text and padding, and the variant headers can use two lines.
- `pruebas/anchos.html` loads `?v=1.4.2` so the browser does not show the 1.4.1 copy.
- Times, agent units ("pools vistos"), open positions ("BRUME +4.1%") and signed dollar amounts in the log ("−$0.64") no longer split across two lines.

## [1.4.1] - 2026-12-13

### Fixed
- On phones the top bar no longer covers the title. Below 600 px it uses two rows: the title and the theme button on top, and the Replay and Live switch across the full width underneath. Below 340 px the title shortens to "Simulador".
- Button labels stay on one line.
- The status line under the headline uses normal case and breaks only between items, never inside one.
- Tables, labels and token addresses fit at 320 px without cutting a word or hiding a column.
- The log search box shows its whole placeholder.
- The capital curve no longer draws a "capital inicial" label that the line could cover; the legend already names the dashed line.

### Added
- `pruebas/anchos.html` to review the page at five phone widths.

## [1.4.0] - 2026-12-13

### Fixed
- Live mode now updates every followed pool once a minute. Before, a request that did not fit in the current minute was skipped, so each pool refreshed only every two or three minutes. Requests now wait for their turn, up to 45 seconds, and still stay under four per minute.
- The time of the last reading advances only when real data arrived, not when every request of that minute was rate-limited.
- On phones, timers stop while the screen is locked. When the page becomes visible again, or the connection comes back, it reads at once if the last reading is more than 70 seconds old.
- The amount field no longer overflows its card on narrow screens such as an iPhone.

### Added
- The status line shows the last reading, how long ago it was and when the next one is due, or how long a rate-limit pause lasts. It turns amber after two and a half minutes without data.
- Chart styles: candles, line, area, OHLC bars and Heikin-Ashi. Color sets: green and red, blue and orange, and monochrome.
- Market cap view. It uses GeckoTerminal's market cap when the token is verified and FDV otherwise, and labels which one is shown.
- Chart style, colors, scale and theme are kept in the address after `#`, with no cookies or local storage.
- Window buttons (1 h, 2 h, 4 h, all) that apply to both charts, and a button to jump to the latest minute.

### Changed
- New layout with a dark theme by default and an optional light theme: a near-black background, a large two-tone headline, thin borders, small uppercase labels, a compact sticky navigation bar and the agents' log in a side column on wide screens. It uses only system fonts and keeps the same Content Security Policy.
- The capital curve shows the starting amount as a dashed line and marks each sale.
- The counters sit under the win-rate ring, so their labels no longer overlap on wide screens.
- Screenshots in `docs/` updated.

## [1.3.0] - 2026-12-13

### Added
- Loading and error states for every data region. While live mode connects, cards, charts, the log and the tables show placeholders shaped like the content that is coming, instead of the previous replay numbers. If the first reading fails, the placeholders stop moving and the warning explains what happened.
- Empty states that say what will appear in the log and in the closed-trades table, and what to change when a filter hides every entry.
- A short notice for browsers with JavaScript turned off.
- MIT License in `LICENSE`.

### Fixed
- The replay controls were still visible in live mode, because a layout rule overrode the hidden state. Hidden elements now stay hidden.
- The status line and the mode indicator switch to live mode as soon as it starts, not after the first reading.
- A request to GeckoTerminal that gets no answer is cancelled after 20 seconds and retried later, so live mode cannot stay stuck waiting.
- The time of the last live reading uses the same UTC−6 clock as the log.
- Long agent messages end with an ellipsis instead of being cut mid-word.

### Changed
- The mode indicator is shown only in live mode, where it signals that readings are running. In replay mode the mode buttons already show the state.
- Interface refined following the design rules of [Hallmark](https://github.com/Nutlope/hallmark), read as a reference and not installed: one sans-serif family plus monospace only for pool addresses, a fixed type scale with 16 px body text, design tokens for color, spacing, radius and timing, one radius per nesting level, and clear section headings.
- Calmer dark theme with near-black surfaces, thin borders and a faint glow at the top of the page. The light theme uses the same structure.
- Every control has hover, focus, pressed, active and disabled styles. Motion is limited to transform and opacity and is turned off when the system asks for reduced motion.
- Texts no longer join items with middle dots; they use full sentences or commas.
- The connecting message explains that the first live reading takes about a minute.
- Screenshots in `docs/` updated.

## [1.2.0] - 2026-12-13

### Added
- Amount field at the top of the page with preset values. Input is validated (digits only, 100 to 1,000,000 MXN) and a valid amount restarts the simulation.
- Profit and loss breakdown: cost of entering and leaving through the exchange, and result of the trades, including open positions valued at their current exit price.
- Light and dark themes that follow the system setting, with a manual toggle.

### Changed
- Redesigned interface: rounded cards, more spacing, a readable sans-serif typeface and softer colors. Mobile-first layout preserved.
- README, SECURITY.md and this changelog rewritten in English. Documentation uses a generic example amount and contains no personal details.
- Screenshots in `docs/` updated to the new design, one in the light theme and one in the dark theme.

### Fixed
- Live mode no longer reports its own per-minute cap as a GeckoTerminal rate limit. Only real rate-limit responses produce a warning.
- The time of the last live reading is shown in 24-hour format, which avoids a doubled period after "p.m.".
- Live mode exceeded GeckoTerminal's keyless limit (about 5 calls per minute per IP, per the [CoinGecko documentation](https://docs.coingecko.com/docs/keyless-public-api)). It now makes at most 4 calls per minute, at least 12 seconds apart, refreshes the trending list every 5 minutes, follows at most 3 pools and backs off exponentially from 1 to 5 minutes after a rate-limit response.

## [1.1.0] - 2026-12-13

### Added
- Trade-frequency rules: maximum number of buys, no re-entry after a stop-loss, and entry only when the recent move exceeds the full round-trip cost.
- Exit-confirmation rules: stop-loss on candle close, consecutive closes below the stop, minimum holding time and an immediate exit on a sharp drop.
- Seven new variants in the comparison table, including "one position at a time, exits only through the limits", and the cost of a full round trip (4.3% to 5.2%).
- Screenshots in `docs/` and a new README.

### Fixed
- Live mode: GeckoTerminal rate-limited requests (HTTP 429) and the browser reported only "Failed to fetch". Requests were spaced out, a pause was added after rate limiting, and holder data is retried every 2 minutes instead of giving up after 3 failures.

### Security
- SECURITY.md documents what GitHub and GeckoTerminal can see about visitors.

## [1.0.0] - 2026-12-13

### Added
- MXN simulator with six agents (Scout, Filter, Analyst, Executor, Risk, Logger) and every fee from Bitso, Solana, PumpSwap and Phantom or Jupiter.
- Replay of three hours of real one-minute candles (four memecoins) from 13 December 2026.
- Live mode reading the public GeckoTerminal API, with request limits and data validation.
- Balance rules: profit target, maximum give-back of gains and maximum loss.
- Touch-enabled candlestick chart (drag, pinch, tap for details) and equity curve.
- Section explaining the loss: breakdown by cause and nine variants evaluated on the sample and on five earlier hours of BEAT and JOB.
- Optional "buy only if it rose in the last hour" filter and a conservative-variant button.
- README, SECURITY.md and this changelog.

### Security
- Strict CSP with sha256 hashes, connections limited to the GeckoTerminal API, no external dependencies, no `innerHTML` and referrer disabled.
- `.gitignore` to prevent `.env` files and other secrets from being committed by accident.

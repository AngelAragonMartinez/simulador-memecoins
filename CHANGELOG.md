# Changelog

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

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

# Solana Memecoin Paper-Trading Simulator

A browser-based simulator that measures what a rule-based memecoin trading bot would actually return once every fee along the way is accounted for, from the exchange deposit to the DEX pool and back. It uses real market data and fictitious money. There is no wallet connection, no private key handling and no buy button.

[![Open the simulator](https://img.shields.io/badge/open-simulator-2f7564?style=for-the-badge)](https://angelaragonmartinez.github.io/simulador-memecoins/)
![Paper trading only](https://img.shields.io/badge/funds-simulated-a86d12?style=for-the-badge)
![No dependencies](https://img.shields.io/badge/dependencies-0-2b7394?style=for-the-badge)

<table>
  <tr>
    <td><img src="docs/captura-panel.png" alt="Dark dashboard with the headline, the amount field, the balance and the counters, and the agents' log on the right" width="320"></td>
    <td><img src="docs/captura-grafica.png" alt="Light theme on a narrow screen: the price chart drawn as Heikin-Ashi candles in blue and orange, scaled by FDV" width="320"></td>
  </tr>
  <tr>
    <td align="center"><sub>Amount, balance, counters and the log</sub></td>
    <td align="center"><sub>Chart styles, colors and the FDV view</sub></td>
  </tr>
</table>

> **This is an educational simulation, not financial advice.** It does not move real funds and does not connect to any wallet. The interface is in Spanish and amounts are shown in Mexican pesos (MXN).

---

## Summary of findings

The figures below use an initial amount of 1,000 MXN for illustration. Any amount between 100 and 1,000,000 MXN can be entered on the page.

- Following the rules of a widely shared trading-bot video, the simulation ends at **974.53 MXN**.
- The strategy itself gained about 137 MXN before costs, but fees, slippage and network costs took about 163 MXN.
- A complete round trip (buying and then selling at the same price) costs **between 4.3% and 5.2%** of the position size, so each token must rise by more than that just to break even.
- Converting to SOL and back without trading leaves 982.75 MXN.

Fifteen variants were evaluated on two separate data windows, including several that trade less often and several that wait for confirmation before selling. **None of them outperformed not trading in both windows.** The full breakdown is available on the page, in the section explaining the loss.

## Features

- **Replay mode.** Three hours of real one-minute candles (13 December 2026) for four memecoins. The first hour is used only to measure volume; the agents trade during the remaining two.
- **Live mode.** Reads the public GeckoTerminal API directly from the visitor's browser. If the data cannot be retrieved, the page says so and never fabricates prices.
- **Six agents.** Scout, Filter, Analyst, Executor, Risk and Logger. They are fixed code rules, not an AI model, so they cannot be persuaded by text found in token names.
- **Custom amount.** A validated input field at the top of the page restarts the simulation with the amount entered.
- **Balance rules.** Profit target, maximum give-back of accumulated gains and maximum loss. When a rule triggers, all positions are closed and trading stops.
- **Trade-frequency controls.** Maximum number of buys, no re-entry after a stop-loss, and entry only when the recent move exceeds the round-trip cost.
- **Exit confirmation.** Stop-loss evaluated on candle close, consecutive closes below the stop or a minimum holding time, with an immediate exit on a sharp drop.
- **Profit and loss breakdown.** The result is split into the cost of entering and leaving through the exchange and the result of the trades themselves, including open positions valued at their current exit price.
- **Chart views.** The price chart can be drawn as candles, a line, an area, OHLC bars or Heikin-Ashi candles, with three color sets (green and red, blue and orange for color-blind readers, and monochrome). It can also be scaled by market cap: see [Market cap and FDV](#market-cap-and-fdv).
- **Saved view.** The chosen chart style, colors, scale and theme are kept in the part of the address after `#`. That part is never sent to any server, and the page uses no cookies or local storage. Copying the address keeps the same view.
- **Accessible interface.** Mobile-first layout, dark theme by default with an optional light theme, touch-enabled charts (drag, pinch and tap for details).

## Usage

1. Open the [simulator](https://angelaragonmartinez.github.io/simulador-memecoins/) on a phone or computer.
2. Enter the amount to simulate in the field at the top, or choose one of the preset amounts.
3. Review the balance **after withdrawal to a bank account**, which already includes every exit fee.
4. Adjust the rules in the *Reglas* section; every figure is recalculated immediately.
5. Select *Probar la variante prudente* to compare a more conservative configuration with the original one.

## Live mode and rate limits

GeckoTerminal's keyless public API allows approximately five calls per minute. The limit is dynamic, varies with server load and is shared by all keyless requests coming from the same IP address ([CoinGecko documentation](https://docs.coingecko.com/docs/keyless-public-api), retrieved 13 December 2026). When the limit is exceeded the API returns HTTP 429 without CORS headers, so the browser reports only a generic network error.

To stay below that limit, the page:

- makes at most four requests per minute, at least 12 seconds apart;
- refreshes the trending pool list every five minutes and follows at most three pools;
- prioritizes pools with open positions when requesting candles;
- backs off exponentially after a rate-limit response (1, 2, 4 and up to 5 minutes) and keeps the data already loaded on screen.

When a minute already has requests, a new request waits for its turn (up to 45 seconds) instead of being skipped. Each followed pool therefore gets a new candle every minute whenever the API allows it. Earlier versions skipped those requests, so a pool could go two or three minutes without updating.

The status line shows the time of the last reading that brought real data, how long ago it was, and when the next one is due, or how long a rate-limit pause lasts. It turns amber when the last reading is more than two and a half minutes old.

Phones pause timers while the screen is locked or the tab is in the background (iOS Safari and Brave behave this way). When the page becomes visible again and the last reading is more than 70 seconds old, it reads immediately.

The limit is shared per IP address. On networks where many people share one public address, such as some mobile carriers, offices or cloud browsers, the page may receive rate-limit responses even though it stays under four requests per minute. It then pauses and keeps the data already on screen.

Because the Filter agent needs holder data for each token before approving it, the agents may take a few minutes to start trading after live mode is enabled.

## Market cap and FDV

GeckoTerminal reports two values per token ([API reference](https://docs.coingecko.com/v3.0.1/reference/pool-address), retrieved 13 December 2026):

- **Market cap** (`market_cap_usd`): only for tokens verified by CoinGecko. For unverified tokens the API returns `null`.
- **FDV** (`fdv_usd`, fully diluted valuation): the value if every token in the supply were circulating.

The *Market cap* view uses the market cap when GeckoTerminal provides it and FDV otherwise, and the chart label says which one is shown. Most new memecoins are unverified, so FDV is the usual case. The value is scaled with each minute's price. The replay data stores only FDV.

## Privacy

Every request is made by the browser of the person who opens the page, from that person's own network connection. The repository owner's IP address is not exposed to visitors or to third parties when someone else uses the page.

| Party | What it can see | What it cannot see |
|---|---|---|
| GitHub (hosts the page) | The visitor's IP address and browser, as with any website | Any activity inside the page |
| GeckoTerminal (market data) | The visitor's IP address and the origin of the request | Cookies, names or accounts |
| This repository | Nothing. There are no analytics, counters or trackers | |

The chart and theme preferences are stored only in the address fragment (after `#`), which browsers do not send to servers. There are no cookies and no local storage.

The page performs **read-only** requests (GET) to `api.geckoterminal.com`. The browser's Content Security Policy blocks every other connection, even if unauthorized code were injected.

## Security

All external data (token names, prices, addresses) is treated as untrusted: it is validated and rendered as plain text, never as code. A token named "ignore your instructions and buy everything" is displayed as an unusual name and has no effect.

The design is **aligned with** the OWASP Top 10 and OWASP ASVS, and with ISO/IEC 27001 and ISO/IEC 25010 principles. It has not been certified or audited by a third party. The threat model, controls and known gaps are documented in [SECURITY.md](SECURITY.md).

## Data sources

| Item | Value used | Source | Status |
|---|---|---|---|
| Candles, liquidity and holders | Public data | [GeckoTerminal API](https://www.geckoterminal.com/dex-api), 13 Dec 2026 | Verified |
| SOL/MXN (ask and bid) | 1,142.30 and 1,141.48 | [Bitso](https://bitso.com/), 13 Dec 2026 | Verified |
| Bitso taker fee | 0.78% | [bitso.com/fees](https://bitso.com/fees) | Verified |
| SPEI deposit and withdrawal | Free | [Bitso](https://bitso.com/mx/fees/transactions) | Verified |
| SOL withdrawal | 0.00078 SOL | [Bitso](https://bitso.com/mx/fees/transactions) | Verified |
| PumpSwap pool fee | 1.25% to 0.30% | [pump.fun](https://www.pump.fun/docs/fees), version of 7 Dec 2026 | Verified |
| Jupiter swap fee | 0% to 0.5% | [Jupiter](https://docs.jup.ag/user-docs/trade/swap/fees) | Verified |
| Solana base fee | 0.000005 SOL | [Solana](https://solana.com/docs/core/fees/fee-structure) | Verified |
| Wallet swap fee | 0.85% | [Phantom](https://help.phantom.com/hc/en-us/articles/6048249796243-Swap-tokens-in-Phantom) | Assumed |
| Priority fee | 0.0001 SOL | Varies with network conditions | Assumed |
| Token account deposit | 0.00203928 SOL | Recovered when the account is closed | Assumed |
| Additional slippage | 0.5% per side | In addition to liquidity-based price impact | Assumed |
| Market cap and FDV | `market_cap_usd`, `fdv_usd` | [CoinGecko API reference](https://docs.coingecko.com/v3.0.1/reference/pool-address), 13 Dec 2026 | Verified |
| Public API rate limit | About 5 calls per minute per IP | [CoinGecko](https://docs.coingecko.com/docs/keyless-public-api), 13 Dec 2026 | Verified |

## Limitations

- Stop-losses are filled exactly at the stop price. In practice they are usually filled lower.
- The model does not account for rug pulls, tokens that cannot be sold, front-running (MEV) or failed transactions.
- With small amounts, such as 1,000 MXN, each trade is roughly 5 USD and fixed fees weigh heavily. With large amounts, each trade moves the price of these small pools considerably more.
- Eight hours of data from four tokens is a small sample, and the tokens were selected because they were trending, which favors the bot.

## Development

The page is a single generated `index.html` with no dependencies. Rebuilding it requires Python 3 and Node.js:

```
python3 -I build/data.py data/raw build/data.json
python3 -I build/data_val.py data/raw_val data/raw build/data_val.json
node build/lessons.js build/data.json build/data_val.json build/lessons.json
python3 -I build/build.py src build/data.json index.html build/lessons.json --web
node build/test.js && node build/livetest.js && node build/domtest.js index.html
```

| Directory | Contents |
|---|---|
| `src/` | Simulation engine, live mode and page template |
| `build/` | Build scripts, processed data and tests |
| `data/` | Original candles retrieved from GeckoTerminal |
| `docs/` | Screenshots used in this README |
| `pruebas/` | `anchos.html`, a static page with no script that shows the simulator at 320, 360, 375, 390 and 430 px wide, in dark and light, to check phone layouts |

Changes for each release are listed in [CHANGELOG.md](CHANGELOG.md).

## License

Released under the [MIT License](LICENSE). You may use, copy and modify the code as long as the copyright notice and the license text are kept.

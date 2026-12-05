# Beacon — Token Launch Radar (`token-radar-01`)

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/chaucerj/beacon-token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/chaucerj/beacon-token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Two-stage empirical pre-token protocol radar built in Node 22 (standard library only) with a static zero-network dashboard.

## Architecture

- **`main.ts`**: CLI entrypoint reading `--input <snapshot.json|dir>` (default `/input/snapshot.json`) and writing deterministic `board.json`, `data.js`, `dashboard/`, `screenshots/`, and `dossier.json` (via vendored `vendor/makefun-board.ts`).
- **`lib/model.ts`**:
  - **758-Protocol 5-Lane Accounting**: Partitions every protocol into `watchlist` (40), `early` (<$50M pre-token, 138), `parent-linked` (>=$50M pre-token omitted from watchlist via `parentProtocol`, 20), `excluded-pre` (144), and `live` (416).
  - **Stage 1 — Conditional Launch Valuation**: Sublinear log-TVL power-law OLS fit on `N=92` clean priced peers (`LOO medX = 3.34x`, `WF medX = 2.81x` vs Starter `4.46x`), validated with LOO-CV, 60/40 Walk-Forward CV, and an FNV-1a noise control; exports empirical LOO IQR (`P25–P75`) and `P10–P90` bands.
  - **Stage 2 — Peer Token-Issuance Odds**: L2-regularized logistic regression (`N=442` clean universe) using TVL, chain count, and Empirical-Bayes category rate (`LOO AUC = 0.656`, `WF AUC = 0.681`), clipped to `[0.05, 0.95]`.
  - **Stage 3 — Costed 7-Step Farm Plans**: Chain-gas-priced farm plans (`Day 0` to `Day Hold+1`) computing Gross EV, Gas Cost, Opportunity Cost, Net EV, and Net `$/hr` (`FARM >= $15/hr`).
- **`dashboard/`**: Zero-network static editorial UI (`56,623` bytes total, fitting completely in `dossier.json` with zero truncation) featuring live client-side model parity verification (`198/198` exact), interactive sandbox sliders, SVG log-log peer size curves, and 4 views.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input /input/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>

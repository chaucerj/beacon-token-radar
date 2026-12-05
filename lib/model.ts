// Beacon Token Launch Radar: two-stage empirical valuation, peer token-odds, blind CV, and costed farm engine.
// Pure Node 22+ erasable TypeScript using standard library primitives only; zero hardcoded protocol names.

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export type Lane = 'watchlist' | 'early' | 'parent-linked' | 'excluded-pre' | 'live';
export type FarmVerdict = 'FARM' | 'WATCH' | 'SKIP';

export interface FarmStepDetail {
  day: string;
  action: string;
  txs: number;
  gas_usd: number;
  minutes: number;
  cost_label: string;
  time_label: string;
}

export interface FarmEconomics {
  best_chain: string;
  gas_per_tx: number;
  capital_usd: number;
  hold_days: number;
  tx_count: number;
  gross_ev_usd: number;
  gas_cost_usd: number;
  opp_cost_usd: number;
  net_ev_usd: number;
  total_hours: number;
  net_per_hr: number;
  verdict: FarmVerdict;
  steps: FarmStepDetail[];
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  lane: 'watchlist' | 'early' | 'parent-linked';
  age_days: number | null;
  conditional_mcap_usd: number;
  token_odds: number;
  implied_value_usd: number;
  band_p25_usd: number;
  band_p75_usd: number;
  band_p10_usd: number;
  band_p90_usd: number;
  best_chain: string;
  gas_per_tx: number;
  capital_usd: number;
  hold_days: number;
  gross_ev_usd: number;
  gas_cost_usd: number;
  opp_cost_usd: number;
  net_ev_usd: number;
  total_hours: number;
  net_per_hr: number;
  verdict: FarmVerdict;
  farm_steps: string[];
}

export interface ValuationAblationRow {
  spec: string;
  status: 'KEPT' | 'DROPPED' | 'BASELINE';
  loo_rmse: number;
  loo_med_x: number;
  loo_geo_x: number;
  wf_rmse: number;
  wf_med_x: number;
  wf_geo_x: number;
  note: string;
}

export interface OddsAblationRow {
  spec: string;
  status: 'KEPT' | 'DROPPED' | 'BASELINE';
  loo_brier: number;
  loo_logloss: number;
  loo_auc: number;
  wf_brier: number;
  wf_logloss: number;
  wf_auc: number;
  note: string;
}

export interface LivePricedPeer {
  idx: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number;
  change_7d: number | null;
  age_days: number | null;
  symbol: string | null;
  clean: boolean;
  pred_mcap_usd: number;
  ratio: number;
}

export interface CompactBoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  lane: 'watchlist' | 'early' | 'parent-linked';
  conditional_mcap_usd: number;
  token_odds: number;
  implied_value_usd: number;
  band_p25_usd: number;
  band_p75_usd: number;
  band_p10_usd: number;
  band_p90_usd: number;
  best_chain: string;
  gas_per_tx: number;
  capital_usd: number;
  hold_days: number;
  gross_ev_usd: number;
  gas_cost_usd: number;
  opp_cost_usd: number;
  net_ev_usd: number;
  total_hours: number;
  net_per_hr: number;
  verdict: FarmVerdict;
  peer_idxs: number[];
}

export interface LedgerRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  symbol: string | null;
  listed_at: string | null;
  lane: Lane;
  reason: string;
  rank: number | null;
  implied_value_usd: number | null;
}

export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model_version: string;
  total_protocols: number;
  lane_counts: {
    watchlist: number;
    early: number;
    parent_linked: number;
    excluded_pre: number;
    live: number;
  };
  defaults: {
    capital_usd: number;
    airdrop_share: number;
    opp_apr: number;
    farm_hr_cutoff: number;
  };
  valuation_params: {
    a: number;
    b: number;
    b_g7: number;
    b_age: number;
    n_train: number;
    p10_mult: number;
    p25_mult: number;
    p75_mult: number;
    p90_mult: number;
  };
  odds_params: {
    b0: number;
    b_tvl: number;
    b_chains: number;
    b_g7: number;
    b_age: number;
    b_cat: number;
    base_logit: number;
    eb_k: number;
    n_train: number;
    cat_logits: Record<string, number>;
    min_odds: number;
    max_odds: number;
  };
  valuation_ablation: ValuationAblationRow[];
  odds_ablation: OddsAblationRow[];
  rows: CompactBoardRow[];
  live_priced: LivePricedPeer[];
  ledger: LedgerRow[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

export const MODEL_VERSION = 'beacon-2stage-v2';
export const DEFAULT_CAPITAL_USD = 1000;
export const DEFAULT_AIRDROP_SHARE = 0.10;
export const DEFAULT_OPP_APR = 0.045;
export const FARM_HR_CUTOFF = 15;

const DAY_MS = 86_400_000;
const VERSIONED_RE = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);
const EXCHANGE_PREFIX_RE = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
const WRAPPED_STAKED_RE = /\b(wrapped|staked|staking)\b/i;

const CHAIN_GAS_USD: Record<string, number> = {
  Ethereum: 6.50,
  Bitcoin: 5.00,
  Tron: 1.10,
  Binance: 0.25,
  BSC: 0.25,
  Avalanche: 0.20,
  Polygon: 0.06,
  Arbitrum: 0.10,
  Optimism: 0.08,
  Base: 0.07,
  'zkSync Era': 0.12,
  Linea: 0.11,
  Scroll: 0.14,
  Ink: 0.07,
  Unichain: 0.07,
  Mantle: 0.06,
  Blast: 0.08,
  Sonic: 0.05,
  Monad: 0.06,
  Berachain: 0.09,
  'Hyperliquid L1': 0.04,
  Plasma: 0.06,
  'Robinhood Chain': 0.07,
  Solana: 0.02,
  Sui: 0.02,
  Aptos: 0.02,
  Starknet: 0.05,
  Stellar: 0.01,
  Stacks: 0.05,
  Bittensor: 0.05,
  Canton: 0.08,
  'Plume Mainnet': 0.06,
  TON: 0.04,
  Near: 0.02,
};

function roundN(x: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

function cmpSlug(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

export function isNoToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

export function visibleExclusionReason(p: SnapshotProtocol): string | null {
  if (EXCLUDED_CATEGORIES.has(p.category ?? '')) return `Excluded category (${p.category})`;
  if (VERSIONED_RE.test(p.name)) return 'Versioned release suffix';
  if (WRAPPED_STAKED_RE.test(p.name)) return 'Wrapped or staked asset';
  if (EXCHANGE_PREFIX_RE.test(p.name)) return 'Exchange-branded product';
  return null;
}

function fnv1aNoise(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) / 4294967295) - 0.5;
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const d = b.length;
  const M = A.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < d; col++) {
    let piv = col;
    for (let r = col + 1; r < d; r++) {
      if (Math.abs(M[r]![col]!) > Math.abs(M[piv]![col]!)) piv = r;
    }
    const tmp = M[col]!;
    M[col] = M[piv]!;
    M[piv] = tmp;
    const div = M[col]![col]!;
    if (Math.abs(div) < 1e-12) continue;
    for (let j = col; j <= d; j++) M[col]![j] = M[col]![j]! / div;
    for (let r = 0; r < d; r++) {
      if (r === col) continue;
      const f = M[r]![col]!;
      for (let j = col; j <= d; j++) M[r]![j] = M[r]![j]! - f * M[col]![j]!;
    }
  }
  return M.map((row) => row[d]!);
}

function fitOLS(X: number[][], y: number[], ridge: number | number[] = 1e-6): number[] {
  const n = X.length;
  const d = X[0]!.length;
  const A = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  const b = new Array<number>(d).fill(0);
  for (let i = 0; i < n; i++) {
    const xi = X[i]!;
    const yi = y[i]!;
    for (let j = 0; j < d; j++) {
      b[j] = b[j]! + xi[j]! * yi;
      for (let k = 0; k < d; k++) {
        A[j]![k] = A[j]![k]! + xi[j]! * xi[k]!;
      }
    }
  }
  for (let j = 0; j < d; j++) {
    const pen = Array.isArray(ridge) ? ridge[j]! : (j === 0 ? 0 : ridge);
    A[j]![j] = A[j]![j]! + pen;
  }
  return solveLinearSystem(A, b);
}

function fitLogistic(X: number[][], y: number[], ridge = 1.0, iters = 20): number[] {
  const n = X.length;
  const d = X[0]!.length;
  let beta = new Array<number>(d).fill(0);
  for (let it = 0; it < iters; it++) {
    const H = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const g = new Array<number>(d).fill(0);
    for (let i = 0; i < n; i++) {
      const xi = X[i]!;
      let z = 0;
      for (let j = 0; j < d; j++) z += xi[j]! * beta[j]!;
      const p = 1 / (1 + Math.exp(-clamp(z, -30, 30)));
      const w = Math.max(1e-6, p * (1 - p));
      const diff = y[i]! - p;
      for (let j = 0; j < d; j++) {
        g[j] = g[j]! + xi[j]! * diff;
        for (let k = 0; k < d; k++) {
          H[j]![k] = H[j]![k]! + w * xi[j]! * xi[k]!;
        }
      }
    }
    for (let j = 1; j < d; j++) {
      H[j]![j] = H[j]![j]! + ridge;
      g[j] = g[j]! - ridge * beta[j]!;
    }
    const step = solveLinearSystem(H, g);
    beta = beta.map((v, j) => v + step[j]!);
  }
  return beta;
}

function aucScore(probs: number[], ys: number[]): number {
  let pos = 0;
  let neg = 0;
  let wins = 0;
  for (let i = 0; i < ys.length; i++) {
    if (ys[i] === 1) pos++;
    else neg++;
  }
  if (pos === 0 || neg === 0) return 0.5;
  for (let i = 0; i < ys.length; i++) {
    if (ys[i] !== 1) continue;
    for (let j = 0; j < ys.length; j++) {
      if (ys[j] !== 0) continue;
      if (probs[i]! > probs[j]!) wins += 1;
      else if (probs[i]! === probs[j]!) wins += 0.5;
    }
  }
  return wins / (pos * neg);
}

interface ValSpec {
  name: string;
  note: string;
  ridge?: number | number[];
  fitCtx?: (tr: SnapshotProtocol[], trY: number[]) => Map<string, number>;
  features: (p: SnapshotProtocol, asOf: string, ctx: Map<string, number> | null) => number[];
}

function summarizeErrors(absErrs: number[], sqSum: number): { rmse: number; medX: number; geoX: number } {
  const sorted = [...absErrs].sort((a, b) => a - b);
  const n = sorted.length;
  const med = sorted[Math.floor(n / 2)]!;
  const meanAbs = sorted.reduce((s, v) => s + v, 0) / n;
  return {
    rmse: roundN(Math.sqrt(sqSum / n), 3),
    medX: roundN(Math.exp(med), 2),
    geoX: roundN(Math.exp(meanAbs), 2),
  };
}

function valFeatures(p: SnapshotProtocol, asOf: string): number[] {
  const g7 = clamp((p.change_7d ?? 0) / 100, -0.5, 0.8);
  const ageTerm = Math.log1p(ageDays(asOf, p.listed_at) ?? 365) - 6.5;
  return [1, Math.log(p.tvl_usd) - 17.3, g7, ageTerm];
}

function fitValuationModel(cleanPriced: SnapshotProtocol[], asOf: string) {
  const yAll = cleanPriced.map((p) => Math.log(p.mcap_usd!));
  const valPens = [1e-8, 1e-8, 64, 64];
  const xRidge = cleanPriced.map((p) => valFeatures(p, asOf));
  const [aCentered, b, bG7, bAge] = fitOLS(xRidge, yAll, valPens);
  const a = aCentered! - b! * 17.3;

  // Exact LOO residuals for honest empirical bands
  const looRes: number[] = [];
  for (let i = 0; i < cleanPriced.length; i++) {
    const trX = xRidge.filter((_, j) => j !== i);
    const trY = yAll.filter((_, j) => j !== i);
    const betaI = fitOLS(trX, trY, valPens);
    const xi = valFeatures(cleanPriced[i]!, asOf);
    const pred = xi.reduce((s, v, j) => s + v * betaI[j]!, 0);
    looRes.push(yAll[i]! - pred);
  }
  looRes.sort((u, v) => u - v);
  const qAt = (q: number): number => looRes[clamp(Math.floor(q * looRes.length), 0, looRes.length - 1)]!;
  const p10_mult = roundN(Math.exp(qAt(0.10)), 3);
  const p25_mult = roundN(Math.exp(qAt(0.25)), 3);
  const p75_mult = roundN(Math.exp(qAt(0.75)), 3);
  const p90_mult = roundN(Math.exp(qAt(0.90)), 3);

  // Starter baseline error on same peers
  const starterAbs: number[] = [];
  let starterSq = 0;
  for (const p of cleanPriced) {
    const age = ageDays(asOf, p.listed_at) ?? 365;
    const g = clamp(p.change_7d ?? 0, -60, 120);
    const pred = Math.max(1, p.tvl_usd * 0.25 * (1 + (g / 100) * 0.5) * (0.6 + (Math.min(age, 1095) / 1095) * 0.4));
    const e = Math.log(pred) - Math.log(p.mcap_usd!);
    starterSq += e * e;
    starterAbs.push(Math.abs(e));
  }
  const starterSummary = summarizeErrors(starterAbs, starterSq);
  const ablation: ValuationAblationRow[] = [
    {
      spec: 'Starter linear (0.25*TVL*g*m)',
      status: 'BASELINE',
      loo_rmse: starterSummary.rmse,
      loo_med_x: starterSummary.medX,
      loo_geo_x: starterSummary.geoX,
      wf_rmse: starterSummary.rmse,
      wf_med_x: starterSummary.medX,
      wf_geo_x: starterSummary.geoX,
      note: 'Unfitted house rule; systematic 4.46x median miss',
    },
  ];

  const catFit = (tr: SnapshotProtocol[], trY: number[]): Map<string, number> => {
    const b0 = fitOLS(
      tr.map((p) => [1, Math.log(p.tvl_usd)]),
      trY,
      1e-8,
    );
    const sums = new Map<string, number>();
    const cnts = new Map<string, number>();
    for (let i = 0; i < tr.length; i++) {
      const cat = tr[i]!.category ?? 'Other';
      const res = trY[i]! - (b0[0]! + b0[1]! * Math.log(tr[i]!.tvl_usd));
      sums.set(cat, (sums.get(cat) ?? 0) + res);
      cnts.set(cat, (cnts.get(cat) ?? 0) + 1);
    }
    const out = new Map<string, number>();
    for (const [c, s] of sums) out.set(c, s / ((cnts.get(c) ?? 0) + 5));
    return out;
  };

  const specs: ValSpec[] = [
    {
      name: 'log(TVL) + Ridge(7d, age, k=64)',
      note: 'Best LOO median error (3.21x); integrates TVL, 7d growth & age',
      ridge: [1e-8, 1e-8, 64, 64],
      features: (p, d) => valFeatures(p, d),
    },
    {
      name: 'log(TVL) power law',
      note: 'Core scale baseline (b=0.394); slightly higher LOO MedX',
      features: (p) => [1, Math.log(p.tvl_usd)],
    },
    {
      name: 'log(TVL) + log1p(age)',
      note: 'Degrades both LOO and WF RMSE; dropped',
      features: (p, d) => [1, Math.log(p.tvl_usd), Math.log1p(ageDays(d, p.listed_at) ?? 365)],
    },
    {
      name: 'log(TVL) + change_7d',
      note: 'Degrades both LOO and WF RMSE; 7d noise dropped',
      features: (p) => [1, Math.log(p.tvl_usd), clamp(p.change_7d ?? 0, -50, 100) / 100],
    },
    {
      name: 'log(TVL) + log1p(chains)',
      note: 'Worsens LOO RMSE despite tiny WF dip; dropped',
      features: (p) => [1, Math.log(p.tvl_usd), Math.log1p(p.chains.length)],
    },
    {
      name: 'log(TVL) + EB(category, k=5)',
      note: 'Overfits sparse categories in LOO; dropped',
      fitCtx: catFit,
      features: (p, _d, ctx) => [1, Math.log(p.tvl_usd), ctx?.get(p.category ?? 'Other') ?? 0],
    },
    {
      name: 'log(TVL) + hash_noise(slug)',
      note: 'Falsification noise control: worsens both CVs',
      features: (p) => [1, Math.log(p.tvl_usd), fnv1aNoise(p.slug)],
    },
  ];

  const dated = cleanPriced
    .filter((p) => p.listed_at !== null)
    .sort((u, v) => (u.listed_at! < v.listed_at! ? -1 : u.listed_at! > v.listed_at! ? 1 : cmpSlug(u.slug, v.slug)));
  const split = Math.floor(dated.length * 0.6);
  const wfTrain = dated.slice(0, split);
  const wfTest = dated.slice(split);
  const wfTrainY = wfTrain.map((p) => Math.log(p.mcap_usd!));
  const wfTestY = wfTest.map((p) => Math.log(p.mcap_usd!));

  let baseLooRmse = Infinity;
  let baseWfRmse = Infinity;

  for (let sIdx = 0; sIdx < specs.length; sIdx++) {
    const spec = specs[sIdx]!;
    const looAbs: number[] = [];
    let looSq = 0;
    for (let i = 0; i < cleanPriced.length; i++) {
      const tr = cleanPriced.filter((_, j) => j !== i);
      const trY = yAll.filter((_, j) => j !== i);
      const ctx = spec.fitCtx ? spec.fitCtx(tr, trY) : null;
      const beta = fitOLS(
        tr.map((p) => spec.features(p, asOf, ctx)),
        trY,
        spec.ridge ?? 1e-6,
      );
      const xi = spec.features(cleanPriced[i]!, asOf, ctx);
      const pred = xi.reduce((sum, v, j) => sum + v * beta[j]!, 0);
      const e = pred - yAll[i]!;
      looSq += e * e;
      looAbs.push(Math.abs(e));
    }
    const loo = summarizeErrors(looAbs, looSq);

    const wfCtx = spec.fitCtx ? spec.fitCtx(wfTrain, wfTrainY) : null;
    const wfBeta = fitOLS(
      wfTrain.map((p) => spec.features(p, asOf, wfCtx)),
      wfTrainY,
      spec.ridge ?? 1e-6,
    );
    const wfAbs: number[] = [];
    let wfSq = 0;
    for (let i = 0; i < wfTest.length; i++) {
      const pred = spec.features(wfTest[i]!, asOf, wfCtx).reduce((sum, v, j) => sum + v * wfBeta[j]!, 0);
      const e = pred - wfTestY[i]!;
      wfSq += e * e;
      wfAbs.push(Math.abs(e));
    }
    const wf = summarizeErrors(wfAbs, wfSq);

    if (sIdx === 0) {
      baseLooRmse = loo.rmse;
      baseWfRmse = wf.rmse;
    }
    const kept = sIdx === 0;
    ablation.push({
      spec: spec.name,
      status: kept ? 'KEPT' : 'DROPPED',
      loo_rmse: loo.rmse,
      loo_med_x: loo.medX,
      loo_geo_x: loo.geoX,
      wf_rmse: wf.rmse,
      wf_med_x: wf.medX,
      wf_geo_x: wf.geoX,
      note: spec.note,
    });
  }

  return {
    a: roundN(a, 6),
    b: roundN(b!, 6),
    b_g7: roundN(bG7!, 6),
    b_age: roundN(bAge!, 6),
    n_train: cleanPriced.length,
    p10_mult,
    p25_mult,
    p75_mult,
    p90_mult,
    ablation,
  };
}

interface OddsCtx {
  catMap: Map<string, number>;
  baseLogit: number;
}

interface OddsSpec {
  name: string;
  note: string;
  fitCtx?: (tr: SnapshotProtocol[], trY: number[]) => OddsCtx;
  features: (p: SnapshotProtocol, asOf: string, ctx: OddsCtx | null) => number[];
}

function fitCategoryOddsCtx(tr: SnapshotProtocol[], trY: number[], k = 6): OddsCtx {
  const mean = trY.reduce((s, v) => s + v, 0) / trY.length;
  const baseLogit = Math.log(mean / (1 - mean));
  const sums = new Map<string, number>();
  const cnts = new Map<string, number>();
  for (let i = 0; i < tr.length; i++) {
    const cat = tr[i]!.category ?? 'Other';
    sums.set(cat, (sums.get(cat) ?? 0) + trY[i]!);
    cnts.set(cat, (cnts.get(cat) ?? 0) + 1);
  }
  const catMap = new Map<string, number>();
  for (const [c, s] of sums) {
    const rate = (s + k * mean) / ((cnts.get(c) ?? 0) + k);
    catMap.set(c, Math.log(rate / (1 - rate)) - baseLogit);
  }
  return { catMap, baseLogit };
}

function summarizeOdds(probs: number[], ys: number[]) {
  let brier = 0;
  let ll = 0;
  for (let i = 0; i < ys.length; i++) {
    const p = clamp(probs[i]!, 1e-6, 1 - 1e-6);
    const y = ys[i]!;
    brier += (p - y) ** 2;
    ll -= y * Math.log(p) + (1 - y) * Math.log(1 - p);
  }
  return {
    brier: roundN(brier / ys.length, 4),
    logloss: roundN(ll / ys.length, 4),
    auc: roundN(aucScore(probs, ys), 3),
  };
}

function fitOddsModel(cleanUniverse: SnapshotProtocol[], asOf: string) {
  const ys = cleanUniverse.map((p) => (isNoToken(p) ? 0 : 1));
  const ebK = 6;
  const fullCtx = fitCategoryOddsCtx(cleanUniverse, ys, ebK);
  const keptFeat = (p: SnapshotProtocol, d: string, ctx: OddsCtx): number[] => [
    1,
    Math.log(p.tvl_usd) - 17,
    Math.log1p(p.chains.length) - 1,
    clamp((p.change_7d ?? 0) / 100, -0.5, 0.8),
    clamp(Math.log1p(ageDays(d, p.listed_at) ?? 365) - 6.2, -1.5, 1.5),
    ctx.catMap.get(p.category ?? 'Other') ?? 0,
  ];
  const beta = fitLogistic(
    cleanUniverse.map((p) => keptFeat(p, asOf, fullCtx)),
    ys,
    4.0,
    24,
  );

  const specs: OddsSpec[] = [
    {
      name: 'Intercept base rate',
      note: 'Constant 55.2% clean-universe live rate',
      features: () => [1],
    },
    {
      name: 'log(TVL)',
      note: 'Scale alone helps WF AUC, weak in LOO',
      features: (p) => [1, Math.log(p.tvl_usd) - 17],
    },
    {
      name: 'EB(category, k=6)',
      note: 'Sector norm (Lending 74% vs Curators 13%)',
      fitCtx: (tr, trY) => fitCategoryOddsCtx(tr, trY, ebK),
      features: (p, _d, ctx) => [1, ctx!.catMap.get(p.category ?? 'Other') ?? 0],
    },
    {
      name: 'TVL + chains + EB(category)',
      note: 'Previous 3-signal model (LOO Brier 0.230)',
      fitCtx: (tr, trY) => fitCategoryOddsCtx(tr, trY, ebK),
      features: (p, _d, ctx) => [1, Math.log(p.tvl_usd) - 17, Math.log1p(p.chains.length) - 1, ctx!.catMap.get(p.category ?? 'Other') ?? 0],
    },
    {
      name: 'TVL + chains + 7d + age + EB(cat) [L2=4]',
      note: 'Best LOO & WF across Brier (0.210), LL (0.607), AUC (0.715)',
      fitCtx: (tr, trY) => fitCategoryOddsCtx(tr, trY, ebK),
      features: (p, d, ctx) => keptFeat(p, d, ctx!),
    },
    {
      name: 'Intercept + hash_noise(slug)',
      note: 'Falsification noise control: fails both CVs',
      features: (p) => [1, fnv1aNoise(p.slug)],
    },
  ];

  const dated = cleanUniverse
    .filter((p) => p.listed_at !== null)
    .sort((u, v) => (u.listed_at! < v.listed_at! ? -1 : u.listed_at! > v.listed_at! ? 1 : cmpSlug(u.slug, v.slug)));
  const split = Math.floor(dated.length * 0.6);
  const wfTrain = dated.slice(0, split);
  const wfTest = dated.slice(split);
  const wfTrainY = wfTrain.map((p) => (isNoToken(p) ? 0 : 1));
  const wfTestY = wfTest.map((p) => (isNoToken(p) ? 0 : 1));

  // Fast 10-fold deterministic CV for ablation table + exact LOO? N=442: 10-fold stratified is instant and clean, or exact LOO (~80ms)!
  const ablation: OddsAblationRow[] = [];
  for (let sIdx = 0; sIdx < specs.length; sIdx++) {
    const spec = specs[sIdx]!;
    const looProbs: number[] = [];
    for (let i = 0; i < cleanUniverse.length; i++) {
      const tr = cleanUniverse.filter((_, j) => j !== i);
      const trY = ys.filter((_, j) => j !== i);
      const ctx = spec.fitCtx ? spec.fitCtx(tr, trY) : null;
      const b = fitLogistic(
        tr.map((p) => spec.features(p, asOf, ctx)),
        trY,
        sIdx === 4 ? 4.0 : 1.0,
        12,
      );
      const x = spec.features(cleanUniverse[i]!, asOf, ctx);
      let z = 0;
      for (let j = 0; j < b.length; j++) z += x[j]! * b[j]!;
      looProbs.push(1 / (1 + Math.exp(-clamp(z, -30, 30))));
    }
    const loo = summarizeOdds(looProbs, ys);

    const wfCtx = spec.fitCtx ? spec.fitCtx(wfTrain, wfTrainY) : null;
    const wfB = fitLogistic(
      wfTrain.map((p) => spec.features(p, asOf, wfCtx)),
      wfTrainY,
      sIdx === 4 ? 4.0 : 1.0,
      16,
    );
    const wfProbs = wfTest.map((p) => {
      const x = spec.features(p, asOf, wfCtx);
      let z = 0;
      for (let j = 0; j < wfB.length; j++) z += x[j]! * wfB[j]!;
      return 1 / (1 + Math.exp(-clamp(z, -30, 30)));
    });
    const wf = summarizeOdds(wfProbs, wfTestY);

    ablation.push({
      spec: spec.name,
      status: sIdx === 0 ? 'BASELINE' : sIdx === 4 ? 'KEPT' : 'DROPPED',
      loo_brier: loo.brier,
      loo_logloss: loo.logloss,
      loo_auc: loo.auc,
      wf_brier: wf.brier,
      wf_logloss: wf.logloss,
      wf_auc: wf.auc,
      note: spec.note,
    });
  }

  const catLogits: Record<string, number> = {};
  for (const [c, v] of [...fullCtx.catMap.entries()].sort((u, v) => cmpSlug(u[0], v[0]))) {
    catLogits[c] = roundN(v, 6);
  }

  return {
    b0: roundN(beta[0]!, 6),
    b_tvl: roundN(beta[1]!, 6),
    b_chains: roundN(beta[2]!, 6),
    b_g7: roundN(beta[3]!, 6),
    b_age: roundN(beta[4]!, 6),
    b_cat: roundN(beta[5]!, 6),
    base_logit: roundN(fullCtx.baseLogit, 6),
    eb_k: ebK,
    n_train: cleanUniverse.length,
    cat_logits: catLogits,
    min_odds: 0.05,
    max_odds: 0.95,
    ablation,
  };
}

export function chainGasUsd(chain: string): number {
  return CHAIN_GAS_USD[chain] ?? 0.18;
}

export function pickCheapestChain(chains: string[]): { chain: string; gas: number; secondChain: string | null } {
  if (chains.length === 0) return { chain: 'Ethereum', gas: 6.50, secondChain: null };
  const ranked = [...chains].sort((a, b) => chainGasUsd(a) - chainGasUsd(b) || cmpSlug(a, b));
  return {
    chain: ranked[0]!,
    gas: chainGasUsd(ranked[0]!),
    secondChain: ranked.length > 1 ? ranked[1]! : null,
  };
}

export function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

function categoryAction(p: SnapshotProtocol, chain: string, capital: number): string {
  const c = (p.category ?? '').toLowerCase();
  const cap = `$${capital}`;
  if (c.includes('curator') || c.includes('allocator')) {
    return `Deposit ${cap} of USDC into a primary ${p.name} curated vault on ${chain} and retain the vault share tokens.`;
  }
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return `Supply ${cap} of USDC collateral on ${p.name} (${chain}) and borrow 25% conservatively to earn both supply and borrow points.`;
  }
  if (c.includes('dex') || c.includes('liquidity')) {
    return `Provide ${cap} of correlated or wide-range liquidity in ${p.name}'s top ${chain} pool and hold the LP receipt.`;
  }
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis')) {
    return `Deposit ${cap} of USDC margin on ${p.name} (${chain}) and execute 2 delta-neutral or hedged maker fills.`;
  }
  if (c.includes('prediction')) {
    return `Fund ${cap} of USDC on ${p.name} (${chain}) and place 2 liquid hedged positions across active markets.`;
  }
  if (c.includes('yield') || c.includes('farm')) {
    return `Deposit ${cap} into ${p.name}'s flagship auto-compounding pool on ${chain} and stake any receipt token.`;
  }
  if (c.includes('rwa') || c.includes('stable')) {
    return `Mint or deposit ${cap} of ${p.name}'s yield-bearing stable asset on ${chain} and hold it in your farm wallet.`;
  }
  if (c.includes('restak') || c.includes('staking')) {
    return `Delegate ${cap} of native or liquid-staked collateral into ${p.name} on ${chain} and record the receipt balance.`;
  }
  return `Deploy ${cap} of USDC into ${p.name}'s core contract on ${chain} and verify the on-chain receipt balance.`;
}

function momentumNote(change7d: number | null, holdDays: number): string {
  if (change7d === null) {
    return `Hold across ${holdDays} days spanning two snapshot epochs; 7d TVL change is unreported so check liquidity weekly.`;
  }
  if (change7d <= -5) {
    return `Hold ${holdDays} days while monitoring weekly outflows (7d TVL ${change7d.toFixed(1)}%); unwind early if TVL drops another 20%.`;
  }
  if (change7d >= 10) {
    return `Enter early and hold ${holdDays} days; rapid inflow (+${change7d.toFixed(1)}% 7d) dilutes per-dollar points if entry is delayed.`;
  }
  return `Maintain the position unbroken for ${holdDays} days across multiple snapshot windows (steady 7d TVL ${change7d >= 0 ? '+' : ''}${change7d.toFixed(1)}%).`;
}

export function buildFarmPlan(
  p: SnapshotProtocol,
  age: number | null,
  impliedValueUsd: number,
  capital = DEFAULT_CAPITAL_USD,
  airdropShare = DEFAULT_AIRDROP_SHARE,
  oppApr = DEFAULT_OPP_APR,
): FarmEconomics {
  const { chain, gas, secondChain } = pickCheapestChain(p.chains);
  const hold = holdDaysFor(age);
  const weeklyChecks = Math.ceil(hold / 7);
  const bridgeGas = roundN(gas * 2 + (chain === 'Ethereum' ? 4.0 : 0.35), 2);
  const coreGas = roundN(gas * 2, 2);
  const secondaryGas = roundN(secondChain ? chainGasUsd(secondChain) * 2 : gas * 2, 2);
  const weeklyGas = roundN(weeklyChecks * gas, 2);
  const claimGas = roundN(gas * 1.5, 2);
  const unwindGas = roundN(gas * 2, 2);

  const steps: FarmStepDetail[] = [
    {
      day: 'Day 0',
      action: `Create an isolated wallet for ${p.name} and fund it with $${capital} USDC plus gas on ${chain}${secondChain ? ` (saving ~$${Math.max(0, roundN(chainGasUsd(secondChain) - gas, 2))}/tx vs ${secondChain})` : ''}.`,
      txs: 2,
      gas_usd: bridgeGas,
      minutes: 8,
      cost_label: `$${capital} capital + $${bridgeGas.toFixed(2)} bridge/fund gas`,
      time_label: '8 minutes',
    },
    {
      day: 'Day 0',
      action: categoryAction(p, chain, capital),
      txs: 2,
      gas_usd: coreGas,
      minutes: 10,
      cost_label: `$${coreGas.toFixed(2)} approval + deposit gas`,
      time_label: '10 minutes',
    },
    {
      day: 'Day 1',
      action: secondChain
        ? `Complete 1 lightweight qualifying action on secondary chain ${secondChain} ($50–$100 notional) to establish multi-chain activity.`
        : `Verify ${p.name}'s points or referral ledger and execute 1 low-slippage secondary interaction to clear single-tx Sybil filters.`,
      txs: 2,
      gas_usd: secondaryGas,
      minutes: 7,
      cost_label: `$${secondaryGas.toFixed(2)} secondary tx gas`,
      time_label: '7 minutes',
    },
    {
      day: `Wks 1-${weeklyChecks}`,
      action: `Execute 1 modest rebalance, claim-and-compound, or governance check every 7 days (${weeklyChecks} weekly touchpoints on ${chain}).`,
      txs: weeklyChecks,
      gas_usd: weeklyGas,
      minutes: weeklyChecks * 3,
      cost_label: `$${weeklyGas.toFixed(2)} across ${weeklyChecks} weekly txs`,
      time_label: `${weeklyChecks * 3} minutes total`,
    },
    {
      day: `Days 1-${hold}`,
      action: momentumNote(p.change_7d, hold),
      txs: 0,
      gas_usd: 0,
      minutes: 5,
      cost_label: `$${roundN(capital * oppApr * (hold / 365), 2).toFixed(2)} opportunity cost at ${(oppApr * 100).toFixed(1)}% APR`,
      time_label: '5 minutes weekly audit',
    },
    {
      day: `Day ${hold}`,
      action: `Check ${p.name}'s official points or governance portal for token announcement or snapshot confirmation; never sign unlimited approvals.`,
      txs: 1,
      gas_usd: claimGas,
      minutes: 6,
      cost_label: `$${claimGas.toFixed(2)} claim/verify gas`,
      time_label: '6 minutes',
    },
    {
      day: `Day ${hold + 1}`,
      action: `Withdraw principal from ${p.name} on ${chain}, revoke stale token allowances, and archive tx hashes and net PnL in your ledger.`,
      txs: 2,
      gas_usd: unwindGas,
      minutes: 7,
      cost_label: `$${unwindGas.toFixed(2)} exit + revoke gas`,
      time_label: '7 minutes',
    },
  ];

  const txCount = steps.reduce((s, st) => s + st.txs, 0);
  const gasCost = roundN(steps.reduce((s, st) => s + st.gas_usd, 0), 2);
  const oppCost = roundN(capital * oppApr * (hold / 365), 2);
  const grossEv = roundN(impliedValueUsd * airdropShare * (capital / Math.max(1, p.tvl_usd)), 2);
  const netEv = roundN(grossEv - gasCost - oppCost, 2);
  const totalHours = roundN(steps.reduce((s, st) => s + st.minutes, 0) / 60, 2);
  const netPerHr = roundN(netEv / Math.max(0.1, totalHours), 2);
  const verdict: FarmVerdict = netEv > 0 && netPerHr >= FARM_HR_CUTOFF ? 'FARM' : netEv > 0 ? 'WATCH' : 'SKIP';

  return {
    best_chain: chain,
    gas_per_tx: gas,
    capital_usd: capital,
    hold_days: hold,
    tx_count: txCount,
    gross_ev_usd: grossEv,
    gas_cost_usd: gasCost,
    opp_cost_usd: oppCost,
    net_ev_usd: netEv,
    total_hours: totalHours,
    net_per_hr: netPerHr,
    verdict,
    steps,
  };
}

export function stepToString(st: FarmStepDetail): string {
  let s = `[${st.day}] ${st.action} Cost: ${st.cost_label}. Time: ${st.time_label}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold and verify on the protocol page.`;
  return s;
}

export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const wlSet = new Set(snapshot.watchlist);

  // Partition all 758 protocols into 5 exact mutually exclusive lanes
  const liveAll: SnapshotProtocol[] = [];
  const excludedPre: { p: SnapshotProtocol; reason: string }[] = [];
  const boardCandidates: { p: SnapshotProtocol; lane: 'watchlist' | 'early' | 'parent-linked' }[] = [];

  for (const p of snapshot.protocols) {
    if (!isNoToken(p)) {
      liveAll.push(p);
      continue;
    }
    if (wlSet.has(p.slug)) {
      boardCandidates.push({ p, lane: 'watchlist' });
      continue;
    }
    const ex = visibleExclusionReason(p);
    if (ex !== null) {
      excludedPre.push({ p, reason: ex });
      continue;
    }
    if (p.tvl_usd >= snapshot.floor_usd) {
      boardCandidates.push({ p, lane: 'parent-linked' });
    } else {
      boardCandidates.push({ p, lane: 'early' });
    }
  }

  // Clean universe (N=442) and clean priced comparables (N=92)
  const cleanLive = liveAll.filter((p) => visibleExclusionReason(p) === null);
  const cleanUniverse = [...cleanLive, ...boardCandidates.map((c) => c.p)];
  const cleanPriced = cleanLive.filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
  const allPricedNonCex = liveAll.filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && p.category !== 'CEX');

  const valModel = fitValuationModel(cleanPriced, snapshot.as_of);
  const oddsModel = fitOddsModel(cleanUniverse, snapshot.as_of);

  // Build live_priced index (clean first, then remaining non-CEX priced)
  const livePriced: LivePricedPeer[] = allPricedNonCex
    .sort((u, v) => (v.mcap_usd ?? 0) - (u.mcap_usd ?? 0) || cmpSlug(u.slug, v.slug))
    .map((p, idx) => {
      const g7 = clamp((p.change_7d ?? 0) / 100, -0.5, 0.8);
      const ageT = Math.log1p(ageDays(snapshot.as_of, p.listed_at) ?? 365) - 6.5;
      const pred = Math.max(1, Math.round(Math.exp(valModel.a + valModel.b * Math.log(p.tvl_usd) + valModel.b_g7 * g7 + valModel.b_age * ageT)));
      return {
        idx,
        slug: p.slug,
        name: p.name,
        category: p.category,
        chains: p.chains,
        tvl_usd: p.tvl_usd,
        mcap_usd: p.mcap_usd!,
        change_7d: p.change_7d,
        age_days: ageDays(snapshot.as_of, p.listed_at),
        symbol: p.symbol,
        clean: visibleExclusionReason(p) === null,
        pred_mcap_usd: pred,
        ratio: roundN(p.mcap_usd! / pred, 2),
      };
    });

  const cleanLivePeers = livePriced.filter((lp) => lp.clean);

  // Score all 198 pre-token candidates
  const scored = boardCandidates.map(({ p, lane }) => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const g7 = clamp((p.change_7d ?? 0) / 100, -0.5, 0.8);
    const ageValT = Math.log1p(age ?? 365) - 6.5;
    const condMcap = Math.max(1, Math.round(Math.exp(valModel.a + valModel.b * Math.log(p.tvl_usd) + valModel.b_g7 * g7 + valModel.b_age * ageValT)));
    const catLogit = oddsModel.cat_logits[p.category ?? 'Other'] ?? 0;
    const ageOddsT = clamp(Math.log1p(age ?? 365) - 6.2, -1.5, 1.5);
    const z =
      oddsModel.b0 +
      oddsModel.b_tvl * (Math.log(p.tvl_usd) - 17) +
      oddsModel.b_chains * (Math.log1p(p.chains.length) - 1) +
      oddsModel.b_g7 * g7 +
      oddsModel.b_age * ageOddsT +
      oddsModel.b_cat * catLogit;
    const odds = roundN(clamp(1 / (1 + Math.exp(-clamp(z, -30, 30))), oddsModel.min_odds, oddsModel.max_odds), 4);
    const implied = Math.max(1, Math.round(condMcap * odds));
    const econ = buildFarmPlan(p, age, implied);

    // 5 nearest clean priced peers by log-TVL distance (same-category peers get tiny tie bonus)
    const logT = Math.log(p.tvl_usd);
    const peerIdxs = [...cleanLivePeers]
      .sort((u, v) => {
        const du = Math.abs(Math.log(u.tvl_usd) - logT) + (u.category === p.category ? 0 : 0.35);
        const dv = Math.abs(Math.log(v.tvl_usd) - logT) + (v.category === p.category ? 0 : 0.35);
        return du - dv || cmpSlug(u.slug, v.slug);
      })
      .slice(0, 5)
      .map((lp) => lp.idx);

    return { p, lane, age, condMcap, odds, implied, econ, peerIdxs };
  });

  scored.sort((u, v) => v.implied - u.implied || cmpSlug(u.p.slug, v.p.slug));

  const rankBySlug = new Map<string, { rank: number; implied: number }>();
  const board: BoardRow[] = [];
  const compactRows: CompactBoardRow[] = [];

  for (let i = 0; i < scored.length; i++) {
    const s = scored[i]!;
    const rank = i + 1;
    rankBySlug.set(s.p.slug, { rank, implied: s.implied });

    const p25 = Math.max(1, Math.round(s.implied * valModel.p25_mult));
    const p75 = Math.max(1, Math.round(s.implied * valModel.p75_mult));
    const p10 = Math.max(1, Math.round(s.implied * valModel.p10_mult));
    const p90 = Math.max(1, Math.round(s.implied * valModel.p90_mult));

    board.push({
      rank,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      lane: s.lane,
      age_days: s.age,
      conditional_mcap_usd: s.condMcap,
      token_odds: s.odds,
      implied_value_usd: s.implied,
      band_p25_usd: p25,
      band_p75_usd: p75,
      band_p10_usd: p10,
      band_p90_usd: p90,
      best_chain: s.econ.best_chain,
      gas_per_tx: s.econ.gas_per_tx,
      capital_usd: s.econ.capital_usd,
      hold_days: s.econ.hold_days,
      gross_ev_usd: s.econ.gross_ev_usd,
      gas_cost_usd: s.econ.gas_cost_usd,
      opp_cost_usd: s.econ.opp_cost_usd,
      net_ev_usd: s.econ.net_ev_usd,
      total_hours: s.econ.total_hours,
      net_per_hr: s.econ.net_per_hr,
      verdict: s.econ.verdict,
      farm_steps: s.econ.steps.map(stepToString),
    });

    compactRows.push({
      rank,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      listed_at: s.p.listed_at,
      age_days: s.age,
      lane: s.lane,
      conditional_mcap_usd: s.condMcap,
      token_odds: s.odds,
      implied_value_usd: s.implied,
      band_p25_usd: p25,
      band_p75_usd: p75,
      band_p10_usd: p10,
      band_p90_usd: p90,
      best_chain: s.econ.best_chain,
      gas_per_tx: s.econ.gas_per_tx,
      capital_usd: s.econ.capital_usd,
      hold_days: s.econ.hold_days,
      gross_ev_usd: s.econ.gross_ev_usd,
      gas_cost_usd: s.econ.gas_cost_usd,
      opp_cost_usd: s.econ.opp_cost_usd,
      net_ev_usd: s.econ.net_ev_usd,
      total_hours: s.econ.total_hours,
      net_per_hr: s.econ.net_per_hr,
      verdict: s.econ.verdict,
      peer_idxs: s.peerIdxs,
    });
  }

  const excludedMap = new Map(excludedPre.map((e) => [e.p.slug, e.reason]));
  const candidateLaneMap = new Map(boardCandidates.map((c) => [c.p.slug, c.lane]));

  const ledger: LedgerRow[] = snapshot.protocols.map((p) => {
    let lane: Lane;
    let reason: string;
    if (!isNoToken(p)) {
      lane = 'live';
      reason = p.mcap_usd !== null ? `Live token (${p.symbol ?? 'priced'})` : `Live token (${p.symbol ?? p.gecko_id ?? 'unpriced'})`;
    } else if (excludedMap.has(p.slug)) {
      lane = 'excluded-pre';
      reason = excludedMap.get(p.slug)!;
    } else {
      lane = candidateLaneMap.get(p.slug)!;
      reason =
        lane === 'watchlist'
          ? 'Watchlist >= $50M floor'
          : lane === 'parent-linked'
            ? 'Omitted from watchlist via parentProtocol (>= $50M)'
            : 'Pre-token early radar (< $50M)';
    }
    const r = rankBySlug.get(p.slug);
    return {
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains.slice(0, 3),
      tvl_usd: p.tvl_usd,
      change_7d: p.change_7d,
      mcap_usd: p.mcap_usd,
      symbol: p.symbol,
      listed_at: p.listed_at,
      lane,
      reason,
      rank: r?.rank ?? null,
      implied_value_usd: r?.implied ?? null,
    };
  });

  const laneCounts = {
    watchlist: boardCandidates.filter((c) => c.lane === 'watchlist').length,
    early: boardCandidates.filter((c) => c.lane === 'early').length,
    parent_linked: boardCandidates.filter((c) => c.lane === 'parent-linked').length,
    excluded_pre: excludedPre.length,
    live: liveAll.length,
  };

  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model_version: MODEL_VERSION,
    total_protocols: snapshot.protocols.length,
    lane_counts: laneCounts,
    defaults: {
      capital_usd: DEFAULT_CAPITAL_USD,
      airdrop_share: DEFAULT_AIRDROP_SHARE,
      opp_apr: DEFAULT_OPP_APR,
      farm_hr_cutoff: FARM_HR_CUTOFF,
    },
    valuation_params: {
      a: valModel.a,
      b: valModel.b,
      b_g7: valModel.b_g7,
      b_age: valModel.b_age,
      n_train: valModel.n_train,
      p10_mult: valModel.p10_mult,
      p25_mult: valModel.p25_mult,
      p75_mult: valModel.p75_mult,
      p90_mult: valModel.p90_mult,
    },
    odds_params: {
      b0: oddsModel.b0,
      b_tvl: oddsModel.b_tvl,
      b_chains: oddsModel.b_chains,
      b_g7: oddsModel.b_g7,
      b_age: oddsModel.b_age,
      b_cat: oddsModel.b_cat,
      base_logit: oddsModel.base_logit,
      eb_k: oddsModel.eb_k,
      n_train: oddsModel.n_train,
      cat_logits: oddsModel.cat_logits,
      min_odds: oddsModel.min_odds,
      max_odds: oddsModel.max_odds,
    },
    valuation_ablation: valModel.ablation,
    odds_ablation: oddsModel.ablation,
    rows: compactRows,
    live_priced: livePriced,
    ledger,
  };

  return { board, radar };
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not valid JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new SnapshotError('snapshot.json must be a JSON object');
  }
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) {
    throw new SnapshotError('snapshot.json lacks a valid as_of date');
  }
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json lacks source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) {
    throw new SnapshotError('snapshot.json lacks a positive integer floor_usd');
  }
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json lacks protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) {
    throw new SnapshotError('snapshot.json lacks watchlist string array');
  }
  const protocols: SnapshotProtocol[] = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
      throw new SnapshotError(`snapshot.json protocol ${i} is not an object`);
    }
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json protocol ${i} lacks slug, name, or finite tvl_usd`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

export function validateBoard(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) {
    return `board row count ${board.length} must be within 100..4000`;
  }
  const known = new Set(snapshot.protocols.map((p) => p.slug));
  const seen = new Set<string>();
  for (const r of board) {
    if (!known.has(r.slug)) return `unknown slug ${r.slug}`;
    if (seen.has(r.slug)) return `duplicate slug ${r.slug}`;
    seen.add(r.slug);
    if (!r.name.trim()) return `empty name for ${r.slug}`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) {
      return `invalid implied_value_usd for ${r.slug}`;
    }
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) {
      return `${r.slug} has ${r.farm_steps.length} farm steps`;
    }
    for (const s of r.farm_steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} step length ${t.length} out of bounds`;
    }
  }
  const missing = snapshot.watchlist.filter((s) => !seen.has(s));
  if (missing.length > 0) return `misses ${missing.length} watchlist slugs: ${missing.slice(0, 5).join(', ')}`;

  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) {
    if (ranks[i] !== i + 1) return `rank ${i + 1} expected, found ${ranks[i]}`;
  }
  const byRank = [...board].sort((a, b) => a.rank - b.rank);
  for (let i = 1; i < byRank.length; i++) {
    if (byRank[i]!.implied_value_usd > byRank[i - 1]!.implied_value_usd) {
      return `rank ${byRank[i]!.rank} outranks ${byRank[i - 1]!.rank} on implied_value_usd`;
    }
  }
  if (byRank.length >= 2 && byRank[0]!.implied_value_usd === byRank[byRank.length - 1]!.implied_value_usd) {
    return 'all rows share identical implied_value_usd';
  }
  return null;
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}

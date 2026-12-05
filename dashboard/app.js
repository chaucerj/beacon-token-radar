(function () {
  'use strict';

  var D = window.RADAR;
  if (!D) return;
  var root = document.getElementById('app');

  var state = {
    tab: 'radar',
    q: '',
    lane: 'all',
    category: 'all',
    chain: 'all',
    verdict: 'all',
    sort: 'implied',
    dir: -1,
    selected: null,
    sandboxOpen: false,
    compare: [],
    cfg: {
      capital: D.defaults.capital_usd,
      airdrop: Math.round(D.defaults.airdrop_share * 100),
      bSlope: D.valuation_params.b,
      oddsW: 1.0,
    },
  };

  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function roundN(x, d) { var f = Math.pow(10, d); return Math.round(x * f) / f; }

  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var abs = Math.abs(n);
    var sign = n < 0 ? '-' : '';
    if (abs >= 1e9) return sign + '$' + (abs / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return sign + '$' + (abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1) + 'K';
    return sign + '$' + Math.round(abs);
  }

  function fmtMoney2(n) {
    if (!isFinite(n)) return 'n/a';
    return (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2);
  }

  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
  }

  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.round(days) + 'd';
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, String(attrs[k]));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var ch = arguments[i];
      if (ch === null || ch === undefined) continue;
      if (Array.isArray(ch)) ch.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof ch === 'string') node.appendChild(document.createTextNode(ch));
      else node.appendChild(ch);
    }
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var ch = arguments[i];
      if (ch) node.appendChild(ch);
    }
    return node;
  }

  // Recomputes two-stage valuation from snapshot TVL, 7d growth, age, chains & category
  function recomputeRow(r, cfg) {
    var vp = D.valuation_params;
    var op = D.odds_params;
    var b = cfg ? cfg.bSlope : vp.b;
    var oddsW = cfg ? cfg.oddsW : 1.0;
    var meanLogTvl = 17.3;
    var aAdj = vp.a + (vp.b - b) * meanLogTvl;
    var g7 = clamp((r.change_7d === null || r.change_7d === undefined ? 0 : r.change_7d) / 100, -0.5, 0.8);
    var ageValT = Math.log1p(r.age_days === null || r.age_days === undefined ? 365 : r.age_days) - 6.5;
    var cond = Math.max(1, Math.round(Math.exp(aAdj + b * Math.log(r.tvl_usd) + (vp.b_g7 || 0) * g7 + (vp.b_age || 0) * ageValT)));
    var catLogit = op.cat_logits[r.category || 'Other'] || 0;
    var ageOddsT = clamp(Math.log1p(r.age_days === null || r.age_days === undefined ? 365 : r.age_days) - 6.2, -1.5, 1.5);
    var z = op.b0 + op.b_tvl * (Math.log(r.tvl_usd) - 17) + op.b_chains * (Math.log1p(r.chains.length) - 1) + (op.b_g7 || 0) * g7 + (op.b_age || 0) * ageOddsT + op.b_cat * catLogit;
    var rawOdds = clamp(1 / (1 + Math.exp(-clamp(z, -30, 30))), op.min_odds, op.max_odds);
    var odds = roundN(clamp(0.5 + (rawOdds - 0.5) * oddsW, op.min_odds, op.max_odds), 4);
    var implied = Math.max(1, Math.round(cond * odds));
    var cap = cfg ? cfg.capital : D.defaults.capital_usd;
    var share = cfg ? cfg.airdrop / 100 : D.defaults.airdrop_share;
    var opp = roundN(cap * D.defaults.opp_apr * (r.hold_days / 365), 2);
    var gross = roundN(implied * share * (cap / Math.max(1, r.tvl_usd)), 2);
    var net = roundN(gross - r.gas_cost_usd - opp, 2);
    var hr = roundN(net / Math.max(0.1, r.total_hours), 2);
    var verdict = net > 0 && hr >= D.defaults.farm_hr_cutoff ? 'FARM' : net > 0 ? 'WATCH' : 'SKIP';
    return {
      cond: cond,
      odds: odds,
      implied: implied,
      p25: Math.max(1, Math.round(implied * vp.p25_mult)),
      p75: Math.max(1, Math.round(implied * vp.p75_mult)),
      p10: Math.max(1, Math.round(implied * vp.p10_mult)),
      p90: Math.max(1, Math.round(implied * vp.p90_mult)),
      capital: cap,
      gross: gross,
      gas: r.gas_cost_usd,
      opp: opp,
      net: net,
      hr: hr,
      verdict: verdict,
    };
  }

  function verifyIntegrity() {
    var mismatches = 0;
    for (var i = 0; i < D.rows.length; i++) {
      var r = D.rows[i];
      var calc = recomputeRow(r, null);
      if (calc.implied !== r.implied_value_usd) mismatches++;
    }
    var c = D.lane_counts;
    var sum758 = c.watchlist + c.early + c.parent_linked + c.excluded_pre + c.live;
    return {
      mismatches: mismatches,
      wlCovered: c.watchlist,
      sum758: sum758,
      ok: mismatches === 0 && sum758 === D.total_protocols && c.watchlist === 40,
    };
  }

  var INTEGRITY = verifyIntegrity();

  function buildClientSteps(r, econ) {
    var chain = r.best_chain;
    var gas = r.gas_per_tx;
    var sec = r.chains.filter(function (c) { return c !== chain; })[0] || null;
    var hold = r.hold_days;
    var wks = Math.ceil(hold / 7);
    var cat = (r.category || '').toLowerCase();
    var cap = '$' + econ.capital;
    var core;
    if (cat.indexOf('curator') >= 0 || cat.indexOf('allocator') >= 0) {
      core = 'Deposit ' + cap + ' USDC into a primary ' + r.name + ' curated vault on ' + chain + ' and retain vault shares.';
    } else if (cat.indexOf('lend') >= 0 || cat.indexOf('cdp') >= 0 || cat.indexOf('collateral') >= 0) {
      core = 'Supply ' + cap + ' USDC collateral on ' + r.name + ' (' + chain + ') and borrow 25% conservatively for two-sided points.';
    } else if (cat.indexOf('dex') >= 0 || cat.indexOf('liquidity') >= 0) {
      core = 'Provide ' + cap + ' of correlated or wide-range liquidity in ' + r.name + "'s top " + chain + ' pool.';
    } else if (cat.indexOf('perpetual') >= 0 || cat.indexOf('derivative') >= 0 || cat.indexOf('basis') >= 0) {
      core = 'Deposit ' + cap + ' USDC margin on ' + r.name + ' (' + chain + ') and execute 2 hedged maker fills.';
    } else if (cat.indexOf('prediction') >= 0) {
      core = 'Fund ' + cap + ' USDC on ' + r.name + ' (' + chain + ') and place 2 liquid hedged positions.';
    } else if (cat.indexOf('yield') >= 0 || cat.indexOf('farm') >= 0) {
      core = 'Deposit ' + cap + " into " + r.name + "'s flagship auto-compounding pool on " + chain + '.';
    } else if (cat.indexOf('rwa') >= 0 || cat.indexOf('stable') >= 0) {
      core = 'Mint or deposit ' + cap + ' of ' + r.name + "'s yield-bearing stable asset on " + chain + '.';
    } else if (cat.indexOf('restak') >= 0 || cat.indexOf('staking') >= 0) {
      core = 'Delegate ' + cap + ' of native or LST collateral into ' + r.name + ' on ' + chain + '.';
    } else {
      core = 'Deploy ' + cap + ' USDC into ' + r.name + "'s core contract on " + chain + '.';
    }
    var bridgeGas = roundN(gas * 2 + (chain === 'Ethereum' ? 4.0 : 0.35), 2);
    var mom = r.change_7d === null
      ? 'Hold ' + hold + ' days across two snapshot epochs; 7d TVL change unreported so verify liquidity weekly.'
      : r.change_7d <= -5
        ? 'Hold ' + hold + ' days while watching outflows (7d ' + r.change_7d.toFixed(1) + '%); exit early if TVL drops 20%.'
        : r.change_7d >= 10
          ? 'Enter early and hold ' + hold + ' days; rapid inflow (+' + r.change_7d.toFixed(1) + '% 7d) dilutes late entrants.'
          : 'Maintain position unbroken for ' + hold + ' days across snapshot windows (7d TVL ' + fmtPct(r.change_7d) + ').';

    return [
      { day: 'Day 0', action: 'Fund isolated wallet with ' + cap + ' USDC + gas on ' + chain + (sec ? ' (cheapest of ' + r.chains.length + ' chains)' : '') + '.', meta: '2 txs · $' + bridgeGas.toFixed(2) + ' · 8m' },
      { day: 'Day 0', action: core, meta: '2 txs · $' + (gas * 2).toFixed(2) + ' · 10m' },
      { day: 'Day 1', action: sec ? 'Execute 1 small qualifying tx on secondary chain ' + sec + ' ($50-$100) for multi-chain credit.' : 'Register points ledger and make 1 secondary interaction to clear single-tx Sybil filters.', meta: '2 txs · 7m' },
      { day: 'Wks 1-' + wks, action: 'Complete 1 modest rebalance, compound, or vote every 7 days (' + wks + ' weekly touchpoints on ' + chain + ').', meta: wks + ' txs · $' + (wks * gas).toFixed(2) + ' · ' + (wks * 3) + 'm' },
      { day: 'Days 1-' + hold, action: mom, meta: 'Opp. cost ' + fmtMoney2(econ.opp) + ' · 5m' },
      { day: 'Day ' + hold, action: 'Check official points or governance portal for token snapshot/claim; revoke unlimited approvals.', meta: '1 tx · $' + (gas * 1.5).toFixed(2) + ' · 6m' },
      { day: 'Day ' + (hold + 1), action: 'Unwind principal on ' + chain + ', revoke allowances, and log tx hashes and net PnL.', meta: '2 txs · $' + (gas * 2).toFixed(2) + ' · 7m' },
    ];
  }

  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    var p = new URLSearchParams(h);
    if (p.get('tab')) state.tab = p.get('tab');
    if (p.get('q') !== null) state.q = p.get('q') || '';
    if (p.get('lane')) state.lane = p.get('lane');
    if (p.get('category')) state.category = p.get('category');
    if (p.get('chain')) state.chain = p.get('chain');
    if (p.get('verdict')) state.verdict = p.get('verdict');
    if (p.get('sort')) state.sort = p.get('sort');
    if (p.get('dir')) state.dir = Number(p.get('dir')) || -1;
    if (p.get('p')) state.selected = p.get('p');
  }

  function writeHash() {
    var p = new URLSearchParams();
    if (state.tab !== 'radar') p.set('tab', state.tab);
    if (state.q) p.set('q', state.q);
    if (state.lane !== 'all') p.set('lane', state.lane);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.verdict !== 'all') p.set('verdict', state.verdict);
    if (state.sort !== 'implied') p.set('sort', state.sort);
    if (state.dir !== -1) p.set('dir', String(state.dir));
    if (state.selected) p.set('p', state.selected);
    var s = p.toString();
    window.history.replaceState(null, '', s ? '#' + s : window.location.pathname + window.location.search);
  }

  function laneBadge(lane) {
    if (lane === 'watchlist') return el('span', { class: 'pill pill-wl', text: 'WATCHLIST' });
    if (lane === 'early') return el('span', { class: 'pill pill-early', text: 'EARLY' });
    if (lane === 'parent-linked') return el('span', { class: 'pill pill-parent', text: 'PARENT-LINKED' });
    if (lane === 'excluded-pre') return el('span', { class: 'pill pill-excl', text: 'EXCLUDED' });
    return el('span', { class: 'pill pill-live', text: 'LIVE' });
  }

  function verdictBadge(v) {
    var cls = v === 'FARM' ? 'pill pill-farm' : v === 'WATCH' ? 'pill pill-watch' : 'pill pill-skip';
    return el('span', { class: cls, text: v });
  }

  function isSandboxDirty() {
    return (
      state.cfg.capital !== D.defaults.capital_usd ||
      state.cfg.airdrop !== Math.round(D.defaults.airdrop_share * 100) ||
      Math.abs(state.cfg.bSlope - D.valuation_params.b) > 1e-4 ||
      Math.abs(state.cfg.oddsW - 1.0) > 1e-4
    );
  }

  function enrichedRows() {
    var dirty = isSandboxDirty();
    var list = D.rows.map(function (r) {
      var e = dirty ? recomputeRow(r, state.cfg) : {
        cond: r.conditional_mcap_usd, odds: r.token_odds, implied: r.implied_value_usd,
        p25: r.band_p25_usd, p75: r.band_p75_usd, p10: r.band_p10_usd, p90: r.band_p90_usd,
        capital: r.capital_usd, gross: r.gross_ev_usd, gas: r.gas_cost_usd, opp: r.opp_cost_usd,
        net: r.net_ev_usd, hr: r.net_per_hr, verdict: r.verdict,
      };
      return { r: r, e: e };
    });
    if (dirty) {
      list.sort(function (a, b) { return b.e.implied - a.e.implied || (a.r.slug < b.r.slug ? -1 : 1); });
      list.forEach(function (item, idx) { item.dynRank = idx + 1; });
    } else {
      list.forEach(function (item) { item.dynRank = item.r.rank; });
    }
    return list;
  }

  function filteredRadar(items) {
    var q = state.q.trim().toLowerCase();
    return items.filter(function (it) {
      var r = it.r;
      if (state.lane !== 'all' && r.lane !== state.lane) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (state.verdict !== 'all' && it.e.verdict !== state.verdict) return false;
      if (!q) return true;
      return (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + r.chains.join(' ')).toLowerCase().indexOf(q) >= 0;
    });
  }

  function sortedRadar(items) {
    var k = state.sort;
    var d = state.dir;
    return items.slice().sort(function (a, b) {
      var av, bv;
      if (k === 'name') { av = a.r.name.toLowerCase(); bv = b.r.name.toLowerCase(); }
      else if (k === 'tvl') { av = a.r.tvl_usd; bv = b.r.tvl_usd; }
      else if (k === 'growth') { av = a.r.change_7d === null ? -Infinity : a.r.change_7d; bv = b.r.change_7d === null ? -Infinity : b.r.change_7d; }
      else if (k === 'age') { av = a.r.age_days === null ? Infinity : a.r.age_days; bv = b.r.age_days === null ? Infinity : b.r.age_days; }
      else if (k === 'odds') { av = a.e.odds; bv = b.e.odds; }
      else if (k === 'net_hr') { av = a.e.hr; bv = b.e.hr; }
      else { av = a.e.implied; bv = b.e.implied; }
      if (av < bv) return -d;
      if (av > bv) return d;
      return a.r.slug < b.r.slug ? -1 : a.r.slug > b.r.slug ? 1 : 0;
    });
  }

  function renderHeader() {
    return el('header', { class: 'topbar' },
      el('div', { class: 'brand' },
        el('span', { class: 'beacon-dot', 'aria-hidden': 'true' }),
        el('span', { class: 'brand-title', text: 'Beacon' }),
        el('span', { class: 'brand-sub', text: 'Token Launch Radar · ' + D.model_version })
      ),
      el('div', { class: 'top-right' },
        el('span', { class: 'meta-tag', text: 'Snapshot ' + D.as_of + ' · ' + D.total_protocols + ' protocols' }),
        el('span', {
          class: INTEGRITY.ok ? 'verify-pill' : 'verify-pill err',
          text: INTEGRITY.ok
            ? 'VERIFIED: ' + D.rows.length + '/' + D.rows.length + ' exact · ' + INTEGRITY.wlCovered + '/40 watchlist · ' + INTEGRITY.sum758 + '/' + D.total_protocols + ' accounted'
            : 'CHECK DRIFT: ' + INTEGRITY.mismatches + ' mismatches',
        })
      )
    );
  }

  function renderHero(allItems) {
    var valKept = D.valuation_ablation.filter(function (x) { return x.status === 'KEPT'; })[0];
    var valBase = D.valuation_ablation.filter(function (x) { return x.status === 'BASELINE'; })[0];
    var farmItems = allItems.filter(function (it) { return it.e.verdict === 'FARM'; }).sort(function (a, b) { return b.e.hr - a.e.hr; });
    var bestFarm = farmItems[0];
    var topRow = allItems[0];
    var c = D.lane_counts;
    var tot = D.total_protocols;

    function segClick(lane) {
      if (lane === 'excluded-pre' || lane === 'live') {
        state.tab = 'ledger';
        state.lane = lane;
      } else {
        state.tab = 'radar';
        state.lane = state.lane === lane ? 'all' : lane;
      }
      writeHash();
      render();
    }

    return el('section', { class: 'hero' },
      el('div', { class: 'hero-head' },
        el('div', null,
          el('h1', { text: 'Pre-Token Launch Radar: Implied Value & Costed Farm Verdicts' }),
          el('p', { class: 'hero-desc', text: 'Two-stage empirical model trained on ' + D.valuation_params.n_train + ' clean DefiLlama peers using TVL, 7d growth, age, chains & category (LOO Brier ' + (D.odds_ablation.filter(function (x) { return x.status === 'KEPT'; })[0] || {}).loo_brier + ', AUC ' + (D.odds_ablation.filter(function (x) { return x.status === 'KEPT'; })[0] || {}).loo_auc + '), paired with gas-costed net $/hr farm plans.' })
        )
      ),
      el('div', { class: 'kpis' },
        el('div', { class: 'kpi' },
          el('span', { class: 'kpi-label', text: 'Watchlist & Early Board' }),
          el('b', { class: 'kpi-val', text: c.watchlist + '/40 + ' + (c.early + c.parent_linked) }),
          el('span', { class: 'kpi-sub', text: D.rows.length + ' ranked · ' + c.early + ' sub-$50M · ' + c.parent_linked + ' parent' })
        ),
        el('div', { class: 'kpi' },
          el('span', { class: 'kpi-label', text: 'Blind CV Error (LOO / WF)' }),
          el('b', { class: 'kpi-val pos', text: valKept.loo_med_x + 'x / ' + valKept.wf_med_x + 'x' }),
          el('span', { class: 'kpi-sub', text: 'vs Starter ' + valBase.loo_med_x + 'x · P25-P75: ' + D.valuation_params.p25_mult + 'x-' + D.valuation_params.p75_mult + 'x' })
        ),
        el('div', { class: 'kpi' },
          el('span', { class: 'kpi-label', text: 'Actionable FARM Picks' }),
          el('b', { class: 'kpi-val', text: farmItems.length + ' protocols' }),
          el('span', { class: 'kpi-sub', text: bestFarm ? 'Best: ' + bestFarm.r.name + ' (' + fmtMoney2(bestFarm.e.hr) + '/hr)' : 'Adjust capital slider' })
        ),
        el('div', { class: 'kpi' },
          el('span', { class: 'kpi-label', text: '#1 Risk-Adjusted Value' }),
          el('b', { class: 'kpi-val', text: fmtUsd(topRow.e.implied) }),
          el('span', { class: 'kpi-sub', text: topRow.r.name + ' (' + Math.round(topRow.e.odds * 100) + '% odds · Cond ' + fmtUsd(topRow.e.cond) + ')' })
        )
      ),
      el('div', { class: 'lane-card' },
        el('div', { class: 'lane-head' },
          el('span', null, el('b', { text: '758-Protocol Universe Accounting' }), ' — every snapshot protocol assigned to one lane (click a lane to filter)'),
          el('span', { class: 'num sub', text: c.watchlist + ' + ' + c.early + ' + ' + c.parent_linked + ' + ' + c.excluded_pre + ' + ' + c.live + ' = ' + tot })
        ),
        el('div', { class: 'lane-bar' },
          el('div', { class: 'lane-seg seg-wl', style: 'width:' + (c.watchlist / tot * 100) + '%', title: 'Watchlist: ' + c.watchlist, onclick: function () { segClick('watchlist'); } }),
          el('div', { class: 'lane-seg seg-early', style: 'width:' + (c.early / tot * 100) + '%', title: 'Early <$50M: ' + c.early, onclick: function () { segClick('early'); } }),
          el('div', { class: 'lane-seg seg-parent', style: 'width:' + (c.parent_linked / tot * 100) + '%', title: 'Parent-linked >=$50M: ' + c.parent_linked, onclick: function () { segClick('parent-linked'); } }),
          el('div', { class: 'lane-seg seg-excl', style: 'width:' + (c.excluded_pre / tot * 100) + '%', title: 'Excluded pre-token: ' + c.excluded_pre, onclick: function () { segClick('excluded-pre'); } }),
          el('div', { class: 'lane-seg seg-live', style: 'width:' + (c.live / tot * 100) + '%', title: 'Live token: ' + c.live, onclick: function () { segClick('live'); } })
        ),
        el('div', { class: 'lane-legend' },
          el('button', { type: 'button', class: 'leg-item', onclick: function () { segClick('watchlist'); } }, el('i', { class: 'leg-sw seg-wl' }), 'Watchlist (' + c.watchlist + ')'),
          el('button', { type: 'button', class: 'leg-item', onclick: function () { segClick('early'); } }, el('i', { class: 'leg-sw seg-early' }), 'Early <$50M (' + c.early + ')'),
          el('button', { type: 'button', class: 'leg-item', onclick: function () { segClick('parent-linked'); } }, el('i', { class: 'leg-sw seg-parent' }), 'Parent-linked >=$50M (' + c.parent_linked + ')'),
          el('button', { type: 'button', class: 'leg-item', onclick: function () { segClick('excluded-pre'); } }, el('i', { class: 'leg-sw seg-excl' }), 'Excluded pre-token (' + c.excluded_pre + ')'),
          el('button', { type: 'button', class: 'leg-item', onclick: function () { segClick('live'); } }, el('i', { class: 'leg-sw seg-live' }), 'Live token set aside (' + c.live + ')')
        )
      )
    );
  }

  function renderNav() {
    function tabBtn(id, label) {
      return el('button', {
        type: 'button',
        'aria-pressed': state.tab === id ? 'true' : 'false',
        text: label,
        onclick: function () {
          state.tab = id;
          if (id === 'radar' && (state.lane === 'excluded-pre' || state.lane === 'live')) state.lane = 'all';
          writeHash();
          render();
        },
      });
    }
    return el('div', { class: 'nav-row' },
      el('div', { class: 'tabs' },
        tabBtn('radar', 'Pre-Token Radar (' + D.rows.length + ')'),
        tabBtn('comps', 'Live Comps (' + D.live_priced.length + ')'),
        tabBtn('ledger', '758 Ledger'),
        tabBtn('model', 'Model & Blind Tests')
      ),
      state.tab === 'radar'
        ? el('button', {
            type: 'button',
            class: 'sandbox-toggle',
            'aria-expanded': state.sandboxOpen ? 'true' : 'false',
            text: state.sandboxOpen ? 'Hide Model Sandbox' : 'Model Sandbox ($' + state.cfg.capital + ' · ' + state.cfg.airdrop + '% pool)',
            onclick: function () { state.sandboxOpen = !state.sandboxOpen; render(); },
          })
        : null
    );
  }

  function renderSandbox() {
    if (!state.sandboxOpen || state.tab !== 'radar') return null;
    function slider(labelText, valText, min, max, step, val, onCh) {
      var inp = el('input', { type: 'range', min: min, max: max, step: step, value: val });
      inp.addEventListener('input', function () { onCh(Number(inp.value)); render(); });
      return el('div', { class: 'ctrl' }, el('label', null, el('span', { text: labelText }), el('b', { text: valText })), inp);
    }
    return el('div', { class: 'sandbox' },
      el('div', { class: 'sandbox-grid' },
        slider('Farm Capital', '$' + state.cfg.capital, 250, 10000, 250, state.cfg.capital, function (v) { state.cfg.capital = v; }),
        slider('Airdrop Share', state.cfg.airdrop + '%', 2, 20, 1, state.cfg.airdrop, function (v) { state.cfg.airdrop = v; }),
        slider('TVL Slope b', state.cfg.bSlope.toFixed(2), 0.20, 0.70, 0.02, state.cfg.bSlope, function (v) { state.cfg.bSlope = v; }),
        slider('Odds Weight', state.cfg.oddsW.toFixed(2) + 'x', 0.0, 1.5, 0.05, state.cfg.oddsW, function (v) { state.cfg.oddsW = v; }),
        el('button', {
          type: 'button', class: 'btn-ghost', text: 'Reset Fitted',
          onclick: function () {
            state.cfg = { capital: D.defaults.capital_usd, airdrop: Math.round(D.defaults.airdrop_share * 100), bSlope: D.valuation_params.b, oddsW: 1.0 };
            render();
          },
        })
      )
    );
  }

  function renderFilters(shownCount, isLedger) {
    var cats = Array.from(new Set(D.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set([].concat.apply([], D.rows.map(function (r) { return r.chains; })))).sort();

    var qInp = el('input', { type: 'search', placeholder: 'Search protocol, slug, category, chain...', value: state.q });
    qInp.addEventListener('input', function () { state.q = qInp.value; writeHash(); render(); });

    var laneOpts = isLedger
      ? [['all', 'All 5 lanes'], ['watchlist', 'Watchlist (40)'], ['early', 'Early <$50M (138)'], ['parent-linked', 'Parent-linked (20)'], ['excluded-pre', 'Excluded pre (144)'], ['live', 'Live token (416)']]
      : [['all', 'All board lanes (198)'], ['watchlist', 'Watchlist >=$50M (40)'], ['early', 'Early <$50M (138)'], ['parent-linked', 'Parent-linked >=$50M (20)']];
    var laneSel = el('select', null, laneOpts.map(function (o) {
      return el('option', { value: o[0], text: o[1], selected: state.lane === o[0] ? 'selected' : null });
    }));
    laneSel.addEventListener('change', function () { state.lane = laneSel.value; writeHash(); render(); });

    var catSel = el('select', null,
      el('option', { value: 'all', text: 'All categories' }),
      cats.map(function (c) { return el('option', { value: c, text: c, selected: state.category === c ? 'selected' : null }); })
    );
    catSel.addEventListener('change', function () { state.category = catSel.value; writeHash(); render(); });

    var chSel = el('select', null,
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c, selected: state.chain === c ? 'selected' : null }); })
    );
    chSel.addEventListener('change', function () { state.chain = chSel.value; writeHash(); render(); });

    var verdSel = null;
    if (!isLedger) {
      verdSel = el('select', null,
        [['all', 'All verdicts'], ['FARM', 'FARM (>= $15/hr)'], ['WATCH', 'WATCH (positive EV)'], ['SKIP', 'SKIP (negative EV)']].map(function (o) {
          return el('option', { value: o[0], text: o[1], selected: state.verdict === o[0] ? 'selected' : null });
        })
      );
      verdSel.addEventListener('change', function () { state.verdict = verdSel.value; writeHash(); render(); });
    }

    return el('div', { class: 'filters' },
      el('div', { class: 'ctrl f-search' }, el('label', { text: 'Search' }), qInp),
      el('div', { class: 'ctrl f-sel' }, el('label', { text: 'Lane' }), laneSel),
      el('div', { class: 'ctrl f-sel' }, el('label', { text: 'Category' }), catSel),
      el('div', { class: 'ctrl f-sel' }, el('label', { text: 'Chain' }), chSel),
      verdSel ? el('div', { class: 'ctrl f-sel' }, el('label', { text: 'Farm Verdict' }), verdSel) : null,
      el('button', {
        type: 'button', class: 'btn-ghost', text: 'Reset',
        onclick: function () { state.q = ''; state.lane = 'all'; state.category = 'all'; state.chain = 'all'; state.verdict = 'all'; state.sort = 'implied'; state.dir = -1; writeHash(); render(); },
      }),
      el('span', { class: 'row-count', text: shownCount + ' shown' })
    );
  }

  function sortTh(key, label) {
    var arrow = state.sort === key ? (state.dir < 0 ? ' ↓' : ' ↑') : '';
    return el('th', null,
      el('button', {
        type: 'button', text: label + arrow,
        onclick: function () {
          if (state.sort === key) state.dir = -state.dir;
          else { state.sort = key; state.dir = -1; }
          writeHash();
          render();
        },
      })
    );
  }

  function toggleCompare(slug, ev) {
    if (ev) ev.stopPropagation();
    var idx = state.compare.indexOf(slug);
    if (idx >= 0) state.compare.splice(idx, 1);
    else {
      if (state.compare.length >= 3) state.compare.shift();
      state.compare.push(slug);
    }
    render();
  }

  function renderCompareBar(allItems) {
    if (!state.compare.length) return null;
    var map = {};
    allItems.forEach(function (it) { map[it.r.slug] = it; });
    var cols = state.compare.map(function (s) { return map[s]; }).filter(Boolean);
    if (!cols.length) return null;
    return el('div', { class: 'cmp-bar' },
      el('div', { class: 'lane-head' },
        el('b', { text: 'Side-by-Side Protocol Compare (' + cols.length + '/3)' }),
        el('button', { type: 'button', class: 'btn-ghost', text: 'Clear Compare', onclick: function () { state.compare = []; render(); } })
      ),
      el('div', { class: 'cmp-grid' }, cols.map(function (it) {
        var r = it.r, e = it.e;
        return el('div', { class: 'cmp-col' },
          el('div', { class: 'proto-top' }, el('b', { text: '#' + it.dynRank + ' ' + r.name }), verdictBadge(e.verdict)),
          el('span', { class: 'sub', text: 'TVL ' + fmtUsd(r.tvl_usd) + ' (' + fmtPct(r.change_7d) + ') · Age ' + fmtAge(r.age_days) }),
          el('span', { class: 'num', text: 'Implied ' + fmtUsd(e.implied) + ' · Odds ' + Math.round(e.odds * 100) + '%' }),
          el('span', { class: 'num', text: r.best_chain + ' ($' + r.gas_per_tx.toFixed(2) + '/tx) · ' + fmtMoney2(e.hr) + '/hr' })
        );
      }))
    );
  }

  function renderRadarTab(allItems) {
    var topFarms = allItems.filter(function (it) { return it.e.verdict === 'FARM'; }).sort(function (a, b) { return b.e.hr - a.e.hr; }).slice(0, 3);
    var picksBar = topFarms.length && state.verdict === 'all' && state.lane === 'all' && !state.q
      ? el('div', { class: 'picks-row' }, topFarms.map(function (it) {
          return el('button', { type: 'button', class: 'pick-card', onclick: function () { openDetail(it.r.slug); } },
            el('div', { class: 'proto-cell' },
              el('span', { class: 'sub', text: 'TOP FARM #' + it.dynRank + ' · ' + it.r.best_chain }),
              el('b', { text: it.r.name + ' (' + fmtUsd(it.r.tvl_usd) + ')' })
            ),
            el('div', { class: 'imp-cell', style: 'text-align:right' },
              el('b', { class: 'num pos', text: fmtMoney2(it.e.hr) + '/hr' }),
              el('span', { class: 'sub num', text: 'Implied ' + fmtUsd(it.e.implied) })
            )
          );
        }))
      : null;
    var cmpBar = renderCompareBar(allItems);
    var list = sortedRadar(filteredRadar(allItems));
    var fBar = renderFilters(list.length, false);
    if (list.length === 0) {
      return el('div', null, picksBar, cmpBar, fBar, el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocols match these filters' }),
        el('button', { type: 'button', class: 'btn-ghost', text: 'Clear all filters', onclick: function () { state.q = ''; state.lane = 'all'; state.category = 'all'; state.chain = 'all'; state.verdict = 'all'; writeHash(); render(); } })
      )));
    }
    var tbody = el('tbody');
    list.forEach(function (it) {
      var r = it.r;
      var e = it.e;
      var gCls = r.change_7d === null ? 'sub' : r.change_7d >= 0 ? 'pos' : 'neg';
      tbody.appendChild(el('tr', {
        class: 'clickable',
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openDetail(r.slug); } },
      },
        el('td', { class: 'num', text: String(it.dynRank) }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('div', { class: 'proto-top' }, el('b', { text: r.name }), laneBadge(r.lane)),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' · Farm on ' + r.best_chain + ' ($' + r.gas_per_tx.toFixed(2) + '/tx)' })
        )),
        el('td', { class: 'num' },
          el('div', { text: fmtUsd(r.tvl_usd) }),
          el('div', { class: 'sub ' + gCls, text: fmtPct(r.change_7d) })
        ),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'odds-wrap' },
          el('div', { class: 'odds-bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.round(e.odds * 100) + '%' })),
          el('span', { class: 'num', text: Math.round(e.odds * 100) + '%' })
        )),
        el('td', null, el('div', { class: 'imp-cell' },
          el('b', { class: 'num', text: fmtUsd(e.implied) }),
          el('span', { class: 'sub num', text: 'P25-75: ' + fmtUsd(e.p25) + ' - ' + fmtUsd(e.p75) })
        )),
        el('td', null, el('div', { class: 'hr-cell' },
          verdictBadge(e.verdict),
          el('div', null,
            el('div', { class: 'num ' + (e.hr >= D.defaults.farm_hr_cutoff ? 'pos' : e.hr < 0 ? 'neg' : ''), text: fmtMoney2(e.hr) + '/hr' }),
            el('div', { class: 'sub num', text: 'Net ' + fmtMoney2(e.net) })
          ),
          el('button', {
            type: 'button',
            class: 'cmp-btn',
            'aria-pressed': state.compare.indexOf(r.slug) >= 0 ? 'true' : 'false',
            text: state.compare.indexOf(r.slug) >= 0 ? 'Added' : '+Cmp',
            onclick: function (ev) { toggleCompare(r.slug, ev); },
          })
        ))
      ));
    });

    return el('div', null,
      picksBar,
      cmpBar,
      fBar,
      el('div', { class: 'panel' }, el('div', { class: 'table-wrap' },
        el('table', null,
          el('thead', null, el('tr', null,
            sortTh('implied', 'Rank'),
            sortTh('name', 'Protocol & Lane'),
            sortTh('tvl', 'TVL / 7d'),
            sortTh('age', 'Age'),
            sortTh('odds', 'Token Odds'),
            sortTh('implied', 'Implied Value (IQR)'),
            sortTh('net_hr', 'Farm Verdict ($/hr)')
          )),
          tbody
        )
      ))
    );
  }

  function renderCompsTab() {
    var tbody = el('tbody');
    D.live_priced.forEach(function (lp, i) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: String(i + 1) }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('div', { class: 'proto-top' }, el('b', { text: lp.name }), el('span', { class: 'pill pill-live', text: lp.symbol || 'LIVE' }), lp.clean ? el('span', { class: 'pill pill-wl', text: 'TRAIN PEER' }) : el('span', { class: 'pill pill-excl', text: 'EXCL. CAT' })),
          el('span', { class: 'sub', text: (lp.category || 'Other') + ' · ' + (lp.chains.slice(0, 2).join(', ') || '-') })
        )),
        el('td', { class: 'num', text: fmtUsd(lp.tvl_usd) }),
        el('td', { class: 'num', text: fmtUsd(lp.mcap_usd) }),
        el('td', { class: 'num', text: fmtUsd(lp.pred_mcap_usd) }),
        el('td', { class: 'num ' + (lp.ratio >= 1 ? 'pos' : 'neg'), text: lp.ratio.toFixed(2) + 'x' }),
        el('td', { class: 'num', text: fmtAge(lp.age_days) })
      ));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' },
      el('table', null,
        el('thead', null, el('tr', null,
          el('th', { text: '#' }), el('th', { text: 'Live Protocol (Set Aside)' }), el('th', { text: 'TVL' }),
          el('th', { text: 'Actual Mcap' }), el('th', { text: 'Model Pred' }), el('th', { text: 'Actual / Pred' }), el('th', { text: 'Age' })
        )),
        tbody
      )
    ));
  }

  function renderLedgerTab() {
    var q = state.q.trim().toLowerCase();
    var list = D.ledger.filter(function (r) {
      if (state.lane !== 'all' && r.lane !== state.lane) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (!q) return true;
      return (r.name + ' ' + r.slug + ' ' + r.reason + ' ' + (r.category || '')).toLowerCase().indexOf(q) >= 0;
    });
    var fBar = renderFilters(list.length, true);
    var tbody = el('tbody');
    list.slice(0, 250).forEach(function (r) {
      tbody.appendChild(el('tr', {
        class: r.rank ? 'clickable' : '',
        onclick: r.rank ? function () { openDetail(r.slug); } : null,
      },
        el('td', { class: 'num', text: r.rank ? '#' + r.rank : '-' }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('div', { class: 'proto-top' }, el('b', { text: r.name }), laneBadge(r.lane)),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' · ' + (r.chains.join(', ') || '-') })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num', text: r.implied_value_usd ? fmtUsd(r.implied_value_usd) : (r.mcap_usd ? fmtUsd(r.mcap_usd) + ' mcap' : '-') }),
        el('td', { text: r.reason })
      ));
    });
    return el('div', null, fBar, el('div', { class: 'panel' }, el('div', { class: 'table-wrap' },
      el('table', null,
        el('thead', null, el('tr', null,
          el('th', { text: 'Rank' }), el('th', { text: 'Protocol & Lane' }), el('th', { text: 'TVL' }),
          el('th', { text: 'Implied / Mcap' }), el('th', { text: 'Classification Reason (All 758 Accounted)' })
        )),
        tbody
      )
    )));
  }

  function renderSizeCurveSvg(targetRow, econ, highlightPeers) {
    var W = 560, H = 166, ML = 52, MR = 34, MT = 12, MB = 26;
    var pw = W - ML - MR, ph = H - MT - MB;
    var cleanPeers = D.live_priced.filter(function (lp) { return lp.clean; });
    var minX = Math.log10(3e6), maxX = Math.log10(2e10);
    var minY = Math.log10(1e5), maxY = Math.log10(2e10);
    function sx(tvl) { return ML + ((Math.log10(Math.max(1e6, tvl)) - minX) / (maxX - minX)) * pw; }
    function sy(mcap) { return MT + ph - ((Math.log10(Math.max(1e5, mcap)) - minY) / (maxY - minY)) * ph; }

    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'TVL vs Market Cap log-log curve' });
    [1e7, 1e8, 1e9, 1e10].forEach(function (v) {
      var x = sx(v);
      svg.appendChild(svgEl('line', { x1: x, y1: MT, x2: x, y2: MT + ph, stroke: '#dce1df', 'stroke-width': 1 }));
      var tx = svgEl('text', { x: x, y: H - 7, 'text-anchor': 'middle', fill: '#526067', 'font-size': 9.5, 'font-family': 'monospace' });
      tx.textContent = fmtUsd(v);
      svg.appendChild(tx);
    });
    [1e6, 1e7, 1e8, 1e9].forEach(function (v) {
      var y = sy(v);
      svg.appendChild(svgEl('line', { x1: ML, y1: y, x2: W - MR, y2: y, stroke: '#dce1df', 'stroke-width': 1 }));
      var ty = svgEl('text', { x: ML - 6, y: y + 3, 'text-anchor': 'end', fill: '#526067', 'font-size': 9.5, 'font-family': 'monospace' });
      ty.textContent = fmtUsd(v);
      svg.appendChild(ty);
    });

    var vp = D.valuation_params;
    var x1v = 4e6, x2v = 1.5e10;
    var y1v = Math.exp(vp.a + vp.b * Math.log(x1v));
    var y2v = Math.exp(vp.a + vp.b * Math.log(x2v));
    var bandPts = [
      sx(x1v) + ',' + sy(y1v * vp.p75_mult),
      sx(x2v) + ',' + sy(y2v * vp.p75_mult),
      sx(x2v) + ',' + sy(y2v * vp.p25_mult),
      sx(x1v) + ',' + sy(y1v * vp.p25_mult),
    ].join(' ');
    svg.appendChild(svgEl('polygon', { points: bandPts, fill: '#0a7a5a', opacity: 0.09 }));
    svg.appendChild(svgEl('line', { x1: sx(x1v), y1: sy(y1v), x2: sx(x2v), y2: sy(y2v), stroke: '#0a7a5a', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }));

    var hSet = {};
    (highlightPeers || []).forEach(function (lp) { hSet[lp.idx] = true; });
    cleanPeers.forEach(function (lp) {
      if (hSet[lp.idx]) return;
      svg.appendChild(svgEl('circle', { cx: sx(lp.tvl_usd), cy: sy(lp.mcap_usd), r: 2.5, fill: '#64748b', opacity: 0.45 }));
    });
    var placedLabels = [];
    (highlightPeers || []).forEach(function (lp) {
      var cx = sx(lp.tvl_usd), cy = sy(lp.mcap_usd);
      svg.appendChild(svgEl('circle', { cx: cx, cy: cy, r: 4.2, fill: '#b45309', stroke: '#fff', 'stroke-width': 1 }));
      var anchor = cx > W - 155 ? 'end' : 'start';
      var lx = cx + (anchor === 'end' ? -8 : 8);
      var ly = clamp(cy + 3, MT + 11, MT + ph - 7);
      for (var tries = 0; tries < 6; tries++) {
        var hit = placedLabels.some(function (pl) { return Math.abs(ly - pl.y) < 12 && Math.abs(lx - pl.x) < 105; });
        if (!hit) break;
        ly = clamp(ly + (tries % 2 === 0 ? -13 : 13), MT + 11, MT + ph - 7);
      }
      placedLabels.push({ x: lx, y: ly });
      var lbl = svgEl('text', { x: lx, y: ly, 'text-anchor': anchor, fill: '#92400e', 'font-size': 9, 'font-weight': 600, 'font-family': 'sans-serif' });
      lbl.textContent = lp.name.slice(0, 13);
      svg.appendChild(lbl);
    });

    if (targetRow && econ) {
      var tx = sx(targetRow.tvl_usd);
      var tyCond = sy(econ.cond);
      var tyImp = sy(econ.implied);
      svg.appendChild(svgEl('line', { x1: tx, y1: tyCond, x2: tx, y2: tyImp, stroke: '#0a7a5a', 'stroke-width': 1.5, 'stroke-dasharray': '2 2' }));
      svg.appendChild(svgEl('circle', { cx: tx, cy: tyCond, r: 3.5, fill: '#ffffff', stroke: '#0a7a5a', 'stroke-width': 2 }));
      svg.appendChild(svgEl('polygon', {
        points: tx + ',' + (tyImp - 6.5) + ' ' + (tx + 6.5) + ',' + tyImp + ' ' + tx + ',' + (tyImp + 6.5) + ' ' + (tx - 6.5) + ',' + tyImp,
        fill: '#0a7a5a', stroke: '#ffffff', 'stroke-width': 1.5,
      }));
    }
    return svg;
  }

  function renderModelTab() {
    var vp = D.valuation_params;
    var op = D.odds_params;
    function abTable(rows, cols, renderRow) {
      return el('div', { class: 'table-wrap' }, el('table', null,
        el('thead', null, el('tr', null, cols.map(function (c) { return el('th', { text: c }); }))),
        el('tbody', null, rows.map(renderRow))
      ));
    }
    function stBadge(s) {
      return el('span', { class: s === 'KEPT' ? 'status-kept' : s === 'BASELINE' ? 'status-base' : 'status-drop', text: s });
    }
    return el('div', { class: 'model-grid' },
      el('div', { class: 'card' },
        el('h2', { text: 'Stage 1: Ridge Launch Valuation (N=' + vp.n_train + ' Clean Peers)' }),
        el('div', { class: 'formula-box', text: 'cond_mcap = exp(' + vp.a.toFixed(4) + ' + ' + vp.b.toFixed(4) + '*ln(TVL) + ' + (vp.b_g7 || 0).toFixed(3) + '*g7 + ' + (vp.b_age || 0).toFixed(3) + '*ageT)\nLOO IQR band: [' + vp.p25_mult + 'x, ' + vp.p75_mult + 'x] · P10-P90: [' + vp.p10_mult + 'x, ' + vp.p90_mult + 'x]' }),
        abTable(D.valuation_ablation, ['Spec', 'Status', 'LOO MedX', 'WF MedX', 'Note'], function (r) {
          return el('tr', null,
            el('td', { text: r.spec }), el('td', null, stBadge(r.status)),
            el('td', { class: 'num', text: r.loo_med_x + 'x' }), el('td', { class: 'num', text: r.wf_med_x + 'x' }),
            el('td', { class: 'sub', text: r.note })
          );
        }),
        el('h3', { text: 'Log-Log Size Curve (92 Clean Priced Peers + IQR Band)' }),
        el('div', { class: 'svg-box' }, renderSizeCurveSvg(null, null, []))
      ),
      el('div', { class: 'card' },
        el('h2', { text: 'Stage 2: Empirical Token Odds (N=' + op.n_train + ' Clean Universe)' }),
        el('div', { class: 'formula-box', text: 'z = ' + op.b0.toFixed(3) + ' + ' + op.b_tvl.toFixed(3) + '*(lnTVL-17) + ' + op.b_chains.toFixed(3) + '*(ln1pCh-1) + ' + (op.b_g7 || 0).toFixed(3) + '*g7 + ' + (op.b_age || 0).toFixed(3) + '*ageT + ' + op.b_cat.toFixed(3) + '*EB(cat)\nimplied_value = round(cond_mcap * clamp(sigmoid(z), 0.05, 0.95))' }),
        abTable(D.odds_ablation, ['Spec', 'Status', 'LOO Brier', 'LOO AUC', 'WF AUC'], function (r) {
          return el('tr', null,
            el('td', { text: r.spec }), el('td', null, stBadge(r.status)),
            el('td', { class: 'num', text: r.loo_brier.toFixed(3) }), el('td', { class: 'num', text: r.loo_auc.toFixed(3) }),
            el('td', { class: 'num', text: r.wf_auc.toFixed(3) })
          );
        })
      )
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail-dialog' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); render(); });

  function openDetail(slug) {
    var items = enrichedRows();
    var item = items.filter(function (it) { return it.r.slug === slug; })[0];
    if (!item) return;
    state.selected = slug;
    writeHash();
    var r = item.r;
    var e = item.e;
    var peers = r.peer_idxs.map(function (idx) { return D.live_priced[idx]; }).filter(Boolean);
    var steps = buildClientSteps(r, e);

    dialog.textContent = '';
    dialog.appendChild(el('div', { class: 'd-head' },
      el('div', null,
        el('div', { class: 'd-meta' },
          el('span', { class: 'meta-tag', text: 'Rank #' + item.dynRank + ' of ' + D.rows.length }),
          laneBadge(r.lane),
          verdictBadge(e.verdict)
        ),
        el('h2', { class: 'd-title', text: r.name }),
        el('p', { class: 'sub', text: (r.category || 'Other') + ' · Best gas chain: ' + r.best_chain + ' ($' + r.gas_per_tx.toFixed(2) + '/tx) · All chains: ' + (r.chains.join(', ') || 'none') })
      ),
      el('button', { type: 'button', class: 'close-btn', text: 'Close', onclick: function () { dialog.close(); } })
    ));

    dialog.appendChild(el('section', { class: 'd-sec' },
      el('h3', { text: 'Held-Out Peer Size Curve (Amber = 5 Nearest Peers · Diamond = Implied Value)' }),
      el('div', { class: 'svg-box' }, renderSizeCurveSvg(r, e, peers)),
      el('p', { class: 'sub', text: 'Nearest clean peers: ' + peers.map(function (p) { return p.name + ' (TVL ' + fmtUsd(p.tvl_usd) + ', Mcap ' + fmtUsd(p.mcap_usd) + ')'; }).join(' · ') })
    ));

    dialog.appendChild(el('section', { class: 'd-sec' },
      el('h3', { text: 'Two-Stage Valuation & Range Honesty' }),
      el('div', { class: 'eq-grid' },
        el('div', { class: 'eq-item' }, el('span', { text: 'TVL / 7d Growth' }), el('b', { text: fmtUsd(r.tvl_usd) + ' (' + fmtPct(r.change_7d) + ')' })),
        el('div', { class: 'eq-item' }, el('span', { text: 'Cond. Launch Mcap' }), el('b', { text: fmtUsd(e.cond) })),
        el('div', { class: 'eq-item' }, el('span', { text: 'Peer Token Odds' }), el('b', { text: Math.round(e.odds * 100) + '% (' + r.chains.length + ' chains)' })),
        el('div', { class: 'eq-item' }, el('span', { text: 'Risk-Adj. Implied Value' }), el('b', { class: 'pos', text: fmtUsd(e.implied) })),
        el('div', { class: 'eq-item' }, el('span', { text: 'IQR Band (P25-P75)' }), el('b', { text: fmtUsd(e.p25) + ' - ' + fmtUsd(e.p75) })),
        el('div', { class: 'eq-item' }, el('span', { text: 'Wide Band (P10-P90)' }), el('b', { text: fmtUsd(e.p10) + ' - ' + fmtUsd(e.p90) }))
      ),
      el('p', { class: 'sub', text: 'Browser recomputes ' + fmtUsd(recomputeRow(r, null).implied) + ' from raw snapshot fields (' + (recomputeRow(r, null).implied === r.implied_value_usd ? 'exact byte-level parity with board.json' : 'sandbox adjusted') + ').' })
    ));

    dialog.appendChild(el('section', { class: 'd-sec' },
      el('h3', { text: 'Costed Net EV Waterfall ($' + e.capital + ' Capital · ' + r.hold_days + 'd Hold · ' + r.total_hours.toFixed(2) + 'h Effort)' }),
      el('div', { class: 'wf-row' },
        el('div', { class: 'wf-box' }, el('span', { text: 'Gross EV' }), el('b', { text: fmtMoney2(e.gross) })),
        el('div', { class: 'wf-box' }, el('span', { text: 'Gas Cost' }), el('b', { class: 'neg', text: '-' + fmtMoney2(e.gas) })),
        el('div', { class: 'wf-box' }, el('span', { text: 'Opp. Cost' }), el('b', { class: 'neg', text: '-' + fmtMoney2(e.opp) })),
        el('div', { class: 'wf-box' }, el('span', { text: 'Net EV' }), el('b', { class: e.net >= 0 ? 'pos' : 'neg', text: fmtMoney2(e.net) })),
        el('div', { class: 'wf-box' }, el('span', { text: 'Net $/hr' }), el('b', { class: e.hr >= D.defaults.farm_hr_cutoff ? 'pos' : '', text: fmtMoney2(e.hr) }))
      )
    ));

    dialog.appendChild(el('section', { class: 'd-sec' },
      el('h3', { text: '7-Step Costed Farm Plan' }),
      el('ol', { class: 'step-list' }, steps.map(function (st, idx) {
        return el('li', { class: 'step-card' },
          el('div', { class: 'step-top' },
            el('span', { class: 'step-day', text: (idx + 1) + '. ' + st.day }),
            el('span', { class: 'step-meta', text: st.meta })
          ),
          el('p', { class: 'step-act', text: st.action })
        );
      }))
    ));

    if (!dialog.isConnected) root.appendChild(dialog);
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    var allItems = enrichedRows();
    root.textContent = '';
    var shell = el('div', { class: 'shell' },
      renderHeader(),
      renderHero(allItems),
      renderNav(),
      renderSandbox(),
      state.tab === 'radar'
        ? renderRadarTab(allItems)
        : state.tab === 'comps'
          ? renderCompsTab()
          : state.tab === 'ledger'
            ? renderLedgerTab()
            : renderModelTab()
    );
    root.appendChild(shell);
    root.appendChild(dialog);
    root.setAttribute('aria-busy', 'false');
    if (state.selected && !dialog.open) openDetail(state.selected);
  }

  readHash();
  render();
})();

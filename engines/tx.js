/* Texas child support guidelines, Tex. Fam. Code ch. 154, with net resources computed the way the Office of the Attorney
   General's 2026 Tax Charts compute them (§154.061(b)). The guideline uses only the paying parent's (obligor's) income.
   All amounts are monthly. Works in the browser and in node. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var C = isNode ? require('./calc.js') : root.SKCalc;
  var D = isNode ? require('./data-tx.js') : root.SKData.tx;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // §154.129(a) and (b): percentages by children before the court (columns 1-7) and other children the obligor
  // has a duty to support (rows 0-7). Row 0 equals the one-household percentages of §154.125(b) and (c).
  var MULTI = [
    [20.00, 25.00, 30.00, 35.00, 40.00, 40.00, 40.00],
    [17.50, 22.50, 27.38, 32.20, 37.33, 37.71, 38.00],
    [16.00, 20.63, 25.20, 30.33, 35.43, 36.00, 36.44],
    [14.75, 19.00, 24.00, 29.00, 34.00, 34.67, 35.20],
    [13.60, 18.33, 23.14, 28.00, 32.89, 33.60, 34.18],
    [13.33, 17.86, 22.50, 27.22, 32.00, 32.73, 33.33],
    [13.14, 17.50, 22.00, 26.60, 31.27, 32.00, 32.62],
    [13.00, 17.22, 21.60, 26.09, 30.67, 31.38, 32.00]];
  var MULTI_LOW = [
    [15.00, 20.00, 25.00, 30.00, 35.00, 35.00, 35.00],
    [13.50, 18.33, 23.13, 27.90, 32.96, 33.25, 33.47],
    [12.50, 17.00, 21.50, 26.50, 31.50, 31.94, 32.28],
    [11.63, 15.80, 20.63, 25.50, 30.41, 30.92, 31.33],
    [10.80, 15.33, 20.00, 24.75, 29.56, 30.10, 30.55],
    [10.63, 15.00, 19.53, 24.17, 28.88, 29.43, 29.90],
    [10.50, 14.75, 19.17, 23.70, 28.32, 28.88, 29.35],
    [10.41, 14.56, 18.88, 23.32, 27.85, 28.40, 28.88]];

  /* Net monthly income under the OAG 2026 Tax Charts: gross minus Social Security and Medicare tax and one-twelfth of the
     annual federal income tax for a single filer with the $16,100 standard deduction (personal exemptions ended in 2025).
     Employed: 6.2% Social Security up to $15,375 a month ($184,500 a year) and 1.45% Medicare.
     Self-employed: 12.4% and 2.9% on 92.35% of self-employment income, Social Security up to the same base, and half of
     the self-employment tax deducted before income tax (IRC §164(f)). Matches every row of both charts to within 1 cent. */
  function netIncome(gross, type) {
    var g = num(gross), base = D.ssWageBase / 12, ss, med, fit;
    if (type === 'self') {
      var sub = g * 0.9235, ssRaw = Math.min(sub, base) * 0.124, medRaw = sub * 0.029;
      ss = r2(ssRaw); med = r2(medRaw);
      fit = r2(C.federalTax(12 * g - 6 * (ssRaw + medRaw) - D.standardDeduction, 2026, 'single') / 12);
    } else {
      ss = r2(Math.min(g, base) * 0.062); med = r2(g * 0.0145);
      fit = r2(C.federalTax(12 * g - D.standardDeduction, 2026, 'single') / 12);
    }
    return { gross: g, ss: ss, medicare: med, fit: fit, net: r2(g - ss - med - fit) };
  }

  /* i: { gross (monthly), type ('employed'|'self'), kids (children before the court), other (other children the obligor
          must support), union, health, healthBy ('obligor'|'obligee'|'none'), dental, dentalBy ('obligor'|'obligee'|'none') } */
  function calc(i) {
    var kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 7);
    var other = Math.min(Math.round(num(i.other)), 7);
    var t = netIncome(i.gross, i.type);
    var r = { kids: kids, other: other, tax: t };
    if (!t.gross) { r.error = 'income'; return r; }
    var health = num(i.health), dental = num(i.dental), union = num(i.union);
    // Medical and dental support, in addition to guideline support (§154.183(a)). When the obligee covers the child, the
    // obligor pays the actual cost up to "reasonable cost": 9% (health, §154.181(e)) and 1.5% (dental, §154.1815(a)) of the
    // obligor's annual resources as described by §154.062(b), i.e. before deductions (§154.182(b-1), §154.1825(d)).
    var resources = t.gross;
    r.healthCap = r2(resources * 0.09);
    r.dentalCap = r2(resources * 0.015);
    r.medical = i.healthBy === 'obligee' ? r2(Math.min(health, r.healthCap)) : 0;
    r.medicalCapped = i.healthBy === 'obligee' && health > r.healthCap;
    r.dentalSupport = i.dentalBy === 'obligee' ? r2(Math.min(dental, r.dentalCap)) : 0;
    r.dentalCapped = i.dentalBy === 'obligee' && dental > r.dentalCap;
    r.cashMedical = i.healthBy === 'none';   // §154.182(b)(3): cash medical support, up to 9%, amount set by the court
    // §154.062(d): net resources = resources minus SS tax, federal income tax, (state income tax: none in Texas), union dues,
    // and the cost of health insurance, dental insurance or cash medical support for the child ordered under §§154.182 and
    // 154.1825, whether the obligor pays the insurer or pays the other parent as medical or dental support.
    var ded = { union: union, health: i.healthBy === 'obligor' ? health : r.medical, dental: i.dentalBy === 'obligor' ? dental : r.dentalSupport };
    var net = Math.max(0, t.net - ded.union - ded.health - ded.dental);
    r.deductions = ded;
    r.net = r2(net);
    // §154.125(c): net resources under $1,000 use the low-income percentages.
    r.low = net < D.lowIncome;
    // §154.125(a) and §154.126(a): the percentages apply to net resources up to the cap ($11,700 from Sept. 1, 2025).
    r.overCap = net > D.cap;
    r.applied = Math.min(net, D.cap);
    var table = r.low ? MULTI_LOW : MULTI;
    r.multiTable = other > 0;
    if (other > 0 && r.overCap) {
      // §154.129 applies only up to the cap, so above it use §154.128: the support for all the obligor's children in one
      // household, a credit for the children not before the court, and the one-household percentage on the adjusted
      // net resources (still applied to no more than the cap, §154.126(a)).
      var allPct = MULTI[0][Math.min(kids + other, 7) - 1];
      r.method128 = { allSupport: r.applied * allPct / 100, allPct: allPct };
      r.method128.credit = r.method128.allSupport / (kids + other) * other;
      r.method128.adjusted = net - r.method128.credit;
      r.applied = Math.min(r.method128.adjusted, D.cap);
      r.pct = MULTI[0][kids - 1];
      r.multiTable = false;
    } else {
      // §154.125(b)-(c) with no other children; §154.129 (alternative method) when the obligor supports other children.
      r.pct = table[other][kids - 1];
    }
    r.support = r2(r.applied * r.pct / 100);
    r.total = r2(r.support + r.medical + r.dentalSupport);
    return r;
  }

  var api = { calc: calc, netIncome: netIncome, MULTI: MULTI, MULTI_LOW: MULTI_LOW, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).tx = api;
})(this);

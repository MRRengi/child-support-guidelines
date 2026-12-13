/* Alaska child support: Alaska Civil Rule 90.3 as amended by Supreme Court Order 2004 (effective October 16, 2023), its
   Commentary, and the court's forms DR-305 (Child Support Guidelines Affidavit, 6/25), DR-306 (shared), DR-307 (divided) and
   DR-308 (hybrid). "Y" is you, "O" the other parent. Amounts are yearly, as in the rule; the monthly payment is the yearly
   amount / 12. Works in the browser and in node.
   Steps (DR-305 lines):
     A/C.1 total income from all sources (wages, the Permanent Fund Dividend, other income);
     B/C.2 deductions allowed by 90.3(a)(1)(A)-(G): income taxes, Social Security and Medicare (or self-employment tax),
           mandatory union dues and other mandatory payroll deductions (DR-305 lists the employment security tax, SUI),
           mandatory retirement, voluntary retirement (with the mandatory part, at most 7.5% of total income), spousal support
           ordered and paid to a former spouse, child support ordered for prior children, in-kind support for prior children
           living with the parent ((a)(1)(D)), work-related child care for these children, the parent's own health insurance
           (at most 10% of total income), life insurance for the children or the other parent (at most $1,200 a year);
     C.3 net income; C.4 at most $138,000 ((c)(2)); C.5 total income of $30,000 or less: total income minus $7,500
         ((a)(5)); C.6 the smaller of C.4 and C.5 = adjusted annual income;
     D  adjusted annual income x 20% / 27% / 33% / +3% per extra child ((a)(2)), at least $600 a year ((c)(3)).
   Custody (90.3(b), (f)): primary (only the parent without primary custody pays), shared (each parent at least 30% of the
   year: each parent's D amount x the other parent's share of time, the difference x 1.5, never more than the payer's primary
   amount), divided (each parent's D amount for the children in the other's primary custody, offset), hybrid (per-child
   percentage = the (a)(2) percentage / number of children, rounded to 4 decimals as DR-308 does; primary and shared parts
   combined). The $600 floor applies to each parent's amount at the first stage, not to the final shared, divided or hybrid
   amount (Commentary VI.C).
   Conventions where the rule is silent (stated on the page next to the result):
     - the monthly payment is rounded to the cent half up, Math.round(yearly x 100 / 12) / 100, as the court's fillable
       forms DR-305 to DR-308 do;
     - the tax estimate (optional) is the 2026 federal income tax of a single filer with the standard deduction and no credits
       on wages, the dividend and other taxable income, plus Social Security and Medicare on wages, plus the Alaska employee
       unemployment insurance contribution (SUI, listed on DR-305) of 0.50% of wages up to the $54,200 taxable wage base
       (Department of Labor and Workforce Development, 2026; one employer assumed). A 2018 result page of the division's
       Guideline Calculator (Internet Archive copy of 2022) shows federal tax figured this way and SUI deducted.
       Self-employment tax and state or local income tax are not estimated;
     - in-kind support for prior children: the (a)(2) amount is figured on the parent's income minus the other allowed
       deductions (not the prior-children deductions themselves), as the court's Prior Child Deduction chart does with
       "income minus allowed deductions", and at most $138,000 ((c)(2)); at least 30% and at most 70% of the year is shared custody (x the parent's share),
       more than 70% is primary custody (the full amount), less than 30% gives no in-kind deduction;
     - children's health insurance: the payer's monthly amount goes down by half of a premium the payer pays and up by half of
       a premium the other parent pays (90.3(d)(1)(B), DR-305 section G); a result below $0 shows $0 with the reason. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ak.js') : root.SKData.ak;
  var C = isNode ? require('./calc.js') : root.SKCalc;
  var TAX_YEAR = 2026;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function blank(v) { return v === '' || v === null || v === undefined; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // 90.3(a)(2): 20% one child, 27% two, 33% three, "an extra 3% (.03) for each additional child". Returns a decimal.
  function pct(k) {
    k = Math.floor(Number(k));
    if (!(k >= 1)) return 0;
    var p = k <= 3 ? D.pct[k - 1] : D.pct[2] + D.pctExtra * (k - 3);
    return p / 100;
  }
  // DR-305 line D and (c)(3): the primary custody amount, at least $600 a year.
  function primaryAmount(adj, k) { return k >= 1 ? Math.max(pct(k) * Math.max(adj, 0), D.minYearly) : 0; }
  // DR-306 / DR-308 monthly: Math.round(yearly x 100 / 12) / 100.
  function monthly(yearly) { return Math.round(yearly * 100 / 12) / 100; }

  /* One parent's adjusted annual income (DR-305 sections A-C). p: { wages, pfd, oth (other taxable income), non (non-taxable
     income), taxMode: 'est' | 'own', itax, fica (own mode), mand (union dues, SUI and other mandatory payroll deductions),
     retM, retV, alim (spousal support paid), prior (child support ordered for prior children who don't live with the parent),
     pk (prior children living with the parent), pkp (their share of time with the parent, %), pko (support ordered for those
     same children), care, hlth (the parent's own health insurance), life } - yearly amounts. */
  function adjusted(p) {
    p = p || {};
    var o = { wages: num(p.wages), pfd: num(p.pfd), oth: num(p.oth), non: num(p.non) };
    o.total = o.wages + o.pfd + o.oth + o.non;
    o.taxMode = p.taxMode === 'own' ? 'own' : 'est';
    if (o.taxMode === 'est') {
      o.taxable = Math.max(0, o.wages + o.pfd + o.oth - C.STANDARD_DEDUCTION[TAX_YEAR].single);
      o.itax = r2(C.federalTax(o.taxable, TAX_YEAR, 'single'));
      o.fica = r2(C.payrollTax(o.wages));
      o.sui = r2(D.suiRate / 100 * Math.min(o.wages, D.suiBase));         // employee UI contribution, 2026
    } else {
      o.itax = num(p.itax); o.fica = num(p.fica); o.sui = 0;            // entered SUI goes in "mand"
    }
    o.mand = num(p.mand); o.retM = num(p.retM); o.retVEntered = num(p.retV);
    o.retV = Math.min(o.retVEntered, Math.max(0, D.retCapPct / 100 * o.total - o.retM));     // (a)(1)(B) 7.5% with (A)(v)
    o.alim = num(p.alim); o.care = num(p.care);
    o.hlthEntered = num(p.hlth); o.hlth = Math.min(o.hlthEntered, D.healthCapPct / 100 * o.total);   // (a)(1)(F) 10%
    o.lifeEntered = num(p.life); o.life = Math.min(o.lifeEntered, D.lifeCap);                      // (a)(1)(G) $1,200
    o.prior = num(p.prior);
    var other = o.itax + o.fica + o.sui + o.mand + o.retM + o.retV + o.alim + o.care + o.hlth + o.life;
    // (a)(1)(D) in-kind support for prior children in the parent's primary or shared custody, capped with (C) for the same children.
    o.pk = Math.max(0, Math.floor(num(p.pk))); o.pkp = Math.min(100, num(p.pkp)); o.pko = num(p.pko);
    // "the amount calculated under subparagraph (a)(2)": (c)(2) says paragraph (a) does not apply to adjusted income over
    // $138,000, so the base is capped there (our reading; the rule doesn't say whether (a)(5) or the $600 minimum apply here).
    o.inKindUncapped = Math.max(0, o.total - other);
    o.inKindBase = Math.min(o.inKindUncapped, D.cap);
    o.inKindFull = o.pk ? pct(o.pk) * o.inKindBase : 0;
    o.pkCustody = !o.pk ? null : (o.pkp > D.sharedMax ? 'primary' : (o.pkp >= D.sharedMin ? 'shared' : 'none'));
    o.inKindRaw = o.pkCustody === 'primary' ? o.inKindFull : (o.pkCustody === 'shared' ? o.inKindFull * o.pkp / 100 : 0);
    o.inKind = o.pk ? Math.max(0, Math.min(o.inKindRaw, o.inKindFull - o.pko)) : 0;          // total with (C) <= (a)(2)
    o.inKindCapped = o.inKind < o.inKindRaw - 1e-9;
    o.deductions = other + o.prior + o.pko + o.inKind;
    o.net = o.total - o.deductions;                                                       // C.3
    o.capped = Math.min(o.net, D.cap);                                                    // C.4
    o.overCap = o.net > D.cap;
    o.lowTest = o.total <= D.lowAtMost;                                                   // (a)(5) "$30,000 or less"
    o.low = o.lowTest ? o.total - D.lowStd : null;                                        // C.5
    o.lowUsed = o.lowTest && o.low < o.capped;
    o.adj = o.lowUsed ? o.low : o.capped;                                                 // C.6
    o.adjUsed = Math.max(0, o.adj);
    return o;
  }

  /* i: { kids: 1+, live: 'O' (mostly with the other parent: you pay), 'Y' (mostly with you), 'S' (shared), 'D' (divided),
          'H' (hybrid), shareY: % of the year the shared children are with you, dY: children mostly with you (divided),
          hS / hY: shared children / children mostly with you (hybrid), Y: {...}, O: {...}, insY / insO: children's health
          insurance premium per month paid by you / the other parent } */
  function calc(i) {
    var r = { kids: Math.floor(Number(i.kids)), live: ['Y', 'S', 'D', 'H'].indexOf(i.live) >= 0 ? i.live : 'O', notes: [] };
    if (!(r.kids >= 1)) { r.error = 'kids'; return r; }
    var k = r.kids, a = 0, b = 0, c = 0;                 // a: mostly with the other parent, b: mostly with you, c: shared
    if (r.live === 'O') a = k;
    else if (r.live === 'Y') b = k;
    else if (r.live === 'S') c = k;
    else if (r.live === 'D') { var dy = Math.max(0, Math.floor(num(i.dY))); b = Math.min(k, dy); a = k - b; r.countsAdjusted = dy > k; }
    else {
      var hs = Math.max(0, Math.floor(num(i.hS))), hy0 = Math.max(0, Math.floor(num(i.hY)));
      c = Math.min(k, hs); b = Math.min(k - c, hy0); a = k - c - b;
      r.countsAdjusted = hs + hy0 > k;                                   // more children entered than in the order
    }
    if (c && blank(i.shareY)) { r.error = 'share'; return r; }           // the share of time is needed for shared children
    r.share = { Y: Math.min(100, num(i.shareY)) };
    r.share.O = 100 - r.share.Y;
    if (c && r.share.Y < D.sharedMin) { r.reclass = 'O'; a += c; c = 0; }       // 90.3(f)(2): with you less than 30% -> primary with the other parent
    else if (c && r.share.Y > D.sharedMax) { r.reclass = 'Y'; b += c; c = 0; }  // with the other parent less than 30%
    r.counts = { a: a, b: b, c: c };
    r.type = c === 0 ? (b === 0 ? 'primaryY' : (a === 0 ? 'primaryO' : 'divided')) : (a === 0 && b === 0 ? 'shared' : 'hybrid');
    var Y = i.Y || {}, O = i.O || {};
    var needY = r.type !== 'primaryO', needO = r.type !== 'primaryY';
    // An income is "entered" when the wages box isn't blank (0 counts) or another income box has an amount.
    var has = function (p) { return !blank(p.wages) || num(p.pfd) > 0 || num(p.oth) > 0 || num(p.non) > 0; };
    if ((needY && !has(Y)) || (needO && !has(O))) { r.error = needY && needO ? 'both' : 'income'; r.missing = needY && !has(Y) ? 'Y' : 'O'; return r; }
    r.Y = needY ? adjusted(Y) : null; r.O = needO ? adjusted(O) : null;
    var yearly = 0, payer = null, AY, AO;
    if (r.type === 'primaryY' || r.type === 'primaryO') {
      payer = r.type === 'primaryY' ? 'Y' : 'O';
      var P = r[payer];
      r.primary = { pct: pct(k), raw: pct(k) * P.adjUsed, amount: primaryAmount(P.adjUsed, k) };
      r.primary.min = r.primary.raw < D.minYearly;
      yearly = r.primary.amount;
    } else if (r.type === 'divided') {
      AY = primaryAmount(r.Y.adjUsed, a); AO = primaryAmount(r.O.adjUsed, b);           // DR-307 lines 2 and 4
      r.divided = { Y: AY, O: AO, pctY: pct(a), pctO: pct(b), minY: pct(a) * r.Y.adjUsed < D.minYearly, minO: pct(b) * r.O.adjUsed < D.minYearly };
      yearly = Math.abs(AY - AO); payer = AY > AO ? 'Y' : (AO > AY ? 'O' : null);
    } else {
      var per = r.type === 'shared' ? pct(c) / c : Math.round(pct(k) / k * Math.pow(10, D.perChildDecimals)) / Math.pow(10, D.perChildDecimals);
      var sp = r.type === 'shared' ? pct(c) : per * c;                                   // decimal for the shared children
      var s = { pct: sp, per: per };
      s.Y = { line2: Math.max(sp * r.Y.adjUsed, D.minYearly) }; s.O = { line2: Math.max(sp * r.O.adjUsed, D.minYearly) };
      s.Y.min = sp * r.Y.adjUsed < D.minYearly; s.O.min = sp * r.O.adjUsed < D.minYearly;
      s.Y.line5 = s.Y.line2 * r.share.O / 100; s.O.line5 = s.O.line2 * r.share.Y / 100;   // x the other parent's share of time
      s.payer = s.Y.line5 > s.O.line5 ? 'Y' : (s.O.line5 > s.Y.line5 ? 'O' : null);
      s.diff = Math.abs(s.Y.line5 - s.O.line5);
      s.x15 = s.diff * D.mult;
      s.capAt = s.payer ? s[s.payer].line2 : 0;
      s.amount = s.payer ? Math.min(s.x15, s.capAt) : 0;
      s.capped = s.payer && s.x15 > s.capAt;
      r.shared = s;
      if (r.type === 'shared') { yearly = s.amount; payer = s.payer; }
      else {
        var hy = { per: per };
        hy.Y4 = a ? Math.max(per * a * r.Y.adjUsed, D.minYearly) : 0; hy.minY = !!a && per * a * r.Y.adjUsed < D.minYearly;   // DR-308 4.d
        hy.O5 = b ? Math.max(per * b * r.O.adjUsed, D.minYearly) : 0; hy.minO = !!b && per * b * r.O.adjUsed < D.minYearly;   // 5.d
        hy.totY = hy.Y4 + (s.payer === 'Y' ? s.amount : 0); hy.totO = hy.O5 + (s.payer === 'O' ? s.amount : 0);              // 7.a / 7.b
        yearly = Math.abs(hy.totY - hy.totO); payer = hy.totY > hy.totO ? 'Y' : (hy.totO > hy.totY ? 'O' : null);
        r.hybrid = hy;
      }
    }
    r.yearly = yearly; r.payer = payer;
    r.monthlyBase = monthly(yearly);
    // 90.3(d)(1)(B) and DR-305 section G: half of the children's health insurance premium.
    var insY = num(i.insY), insO = num(i.insO);
    r.ins = { Y: insY, O: insO, adjust: 0 };
    if (payer && (insY || insO)) {
      var byPayer = payer === 'Y' ? insY : insO, byOther = payer === 'Y' ? insO : insY;
      r.ins.minus = r2(byPayer * D.insShare); r.ins.plus = r2(byOther * D.insShare);
      r.ins.adjust = r.ins.plus - r.ins.minus;
    } else if (!payer && (insY || insO)) r.ins.noPayer = true;
    var m = r2(r.monthlyBase + r.ins.adjust);
    r.belowZero = m < 0;
    r.amount = Math.max(0, m);
    return r;
  }

  var api = { calc: calc, adjusted: adjusted, pct: pct, primaryAmount: primaryAmount, monthly: monthly, data: D, taxYear: TAX_YEAR };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ak = api;
})(this);

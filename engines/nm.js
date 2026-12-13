/* New Mexico child support guidelines: NMSA 1978 40-4-11.1 (as amended by Laws 2021, ch. 20 and Laws 2023, ch. 106) with
   its Worksheet A (basic visitation) and Worksheet B (shared responsibility) and their instructions, and the Basic Child
   Support Schedule the Human Services Department adopted by rule (now administered by the Health Care Authority),
   8.50.108 NMAC Appendix 1, adopted December 1, 2023 and effective January 1, 2024, with its
   self-support reserve (the shaded area, 8.50.108.10 NMAC). "Y" is you, "O" the other parent. Monthly amounts. Works in the
   browser and in node.
   Read exactly from the law:
     - shared responsibility (Worksheet B) when the children spend "at least thirty-five percent of the year in each home"
       (40-4-11.1(F)(4)); 35% of 365 days is 127.75, so at least 128 days with each parent, as the courts' calculator counts
       it (Worksheet A up to 127 days); otherwise basic visitation (Worksheet A), and the parent with fewer days pays;
     - Line 4: "Round combined income to nearest fifty dollars ($50.00) ... find the rounded combined income figure" in the
       schedule (Worksheet A and B instructions). The schedule prints ranges ("1,451 - 1,500"); the rounded figure is always
       the top of one range. Over $40,000: the schedule's own row, "$2,956 + 5.4% of Income Over $40,000" etc., applied to the
       rounded combined income too (the same instruction);
     - self-support reserve (Worksheet A only): "if the payer parent's income and number of children fall into the shaded
       area, only the payer-parent's income is considered ... the payer-parent is one hundred percent responsible for SSR
       adjusted child support obligation from the schedule ... even if the other parent has significantly more income", and
       child care, insurance and other add-ons are not taken into account (8.50.108.10(B) NMAC). Worksheet B is "not subject
       to the SSR method" (8.50.108.10(C));
     - Worksheet A Line 11: the other parent's share of Lines 4-7 minus what he or she pays directly; a negative figure is $0
       ("Do not subtract the amount on the custodial parent's Line 11");
     - Worksheet B: Line 4 x 1.5, shares by income, each parent keeps the share of his or her days out of 365, the larger
       Line 10 pays the difference; add-ons shared by income (Lines 12-17); Line 18 combines both.
   Where the law is silent we do what the courts' online calculator does (https://csw.nmcourts.gov/, its scripts and 34 runs
   of 2026-11-12 in sources/new-mexico/), and the page says so:
     - income shares at full precision; every line in dollars and cents, the result rounded to the cent;
     - Worksheet B Line 8: each parent's days / 365 rounded to a whole percent (WorksheetB.js "=ROUND((D26/365),2)");
     - the payer's own income for the shaded-area test: cents are dropped and the whole dollars placed in the schedule's
       ranges as printed, without $50 rounding (the calculator's getScheduleIndex truncates; the statute's rounding
       instruction is for the combined income on Line 4); exactly $1,450 stays in "0 - 1,450" as printed (below).
   Where the courts' calculator departs from the law we follow the law and the page shows the calculator's figure:
     - it looks up the unrounded combined income (no $50 rounding), also above $40,000;
     - it puts exactly $1,450 in the "1,451 - 1,500" row;
     - on Worksheet B it pays at least the Line 4 amount when combined income is below $1,450 (no such rule in the law).
   The last two are leftovers of the 2021 statutory schedule (Laws 2021, ch. 20: overlapping rows "1,400 - 1,450",
   "1,450 - 1,500" and "Minimum Order of $60 plus $15 for each additional child"), deleted by Laws 2023, ch. 106.
   Our convention: "nearest fifty dollars" with a tie ($25 over a multiple of $50) rounds up. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-nm.js') : root.SKData.nm;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // To the cent from the exact value of the double, half up, as the courts' calculator's display does (Intl currency format).
  function cents(x) { return x < 0 ? -Number((-x).toFixed(2)) : Number(x.toFixed(2)); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }
  var LAST = D.sched.length - 1;

  // Row holding an income as the schedule prints it: "0 - 1,450", "1,451 - 1,500", ..., "39,951 - 40,000".
  function rowOf(x) {
    if (x <= D.firstTop) return 0;
    return Math.min(Math.ceil((x - D.firstTop) / D.step - 1e-9), LAST);
  }
  // Nearest $50; a tie rounds up (our convention).
  function round50(x) { return Math.floor(x / D.step + 0.5 + 1e-9) * D.step; }

  // The courts' calculator's row search (Schedule.js getScheduleIndex): below 1,450 row 0, below 1,501 row 1, then
  // Math.trunc((x - 1501) / 50) + 2.
  function calcRow(x) {
    if (x < D.firstTop) return 0;
    if (x < D.firstTop + 51) return 1;
    return Math.min(Math.trunc((x - D.firstTop - 51) / D.step) + 2, LAST);
  }
  function over40(x, k) {
    var over = x - D.top;
    return { amount: D.overBase[k - 1] + over * (Math.round(D.overPct[k - 1] * 10) / 1000), over: over, base: D.overBase[k - 1], pct: D.overPct[k - 1] };
  }

  /* Line 4, the basic support from the schedule for the combined income, rounded to the nearest $50 first. */
  function basic(combined, kids) {
    var k = kidsCol(kids), C = num(combined), R = round50(C), out;
    if (R > D.top) {
      out = over40(R, k); out.above = true; out.rounded = R;
    } else {
      var j = rowOf(R);
      out = { amount: D.sched[j][k + 1], rounded: R, row: [D.sched[j][0], D.sched[j][1]] };
    }
    // the courts' calculator: the unrounded income (its own row search, or its formula above $40,000)
    var calc = C > D.top ? over40(C, k) : (function (cj) { return { amount: D.sched[cj][k + 1], row: [D.sched[cj][0], D.sched[cj][1]] }; })(calcRow(C));
    if (Math.abs(calc.amount - out.amount) > 1e-9) out.calc = calc;
    return out;
  }

  /* The shaded area (self-support reserve) for the payer's own income, Worksheet A only. */
  function ssr(income, kids) {
    var k = kidsCol(kids), P = Math.floor(num(income));          // cents dropped, as the courts' calculator does
    if (P > D.ssrTop[k - 1]) return null;
    var j = rowOf(P), out = { amount: D.sched[j][k + 1], row: [D.sched[j][0], D.sched[j][1]], top: D.ssrTop[k - 1], dollars: P };
    if (P === D.firstTop) out.calcAmount = D.sched[1][k + 1];   // the courts' calculator's row for $1,450 to $1,450.99
    return out;
  }

  function calc(i) {
    var r = { flags: [] };
    if (i.incY === '' || i.incO === '' || i.incY === undefined || i.incO === undefined || !isFinite(Number(i.incY)) || !isFinite(Number(i.incO))) { r.error = 'income'; return r; }
    var k = kidsCol(i.kids);
    r.kids = k;
    r.gross = { Y: num(i.incY), O: num(i.incO) };
    r.ded = {}; r.agi = {}; r.addon = {}; r.ins = {}; r.care = {}; r.extra = {};
    ['Y', 'O'].forEach(function (p) {
      var al = num(i['al' + p]), cs = num(i['cs' + p]), pr = num(i['pr' + p]);
      r.ded[p] = { al: al, cs: cs, pr: pr, total: al + cs + pr };
      r.agi[p] = Math.max(0, r.gross[p] - r.ded[p].total);
      if (r.gross[p] - r.ded[p].total < 0) r.flags.push('negative' + p);
      r.ins[p] = num(i['ins' + p]); r.care[p] = num(i['care' + p]); r.extra[p] = num(i['extra' + p]);
      r.addon[p] = r.ins[p] + r.care[p] + r.extra[p];
    });
    var dy = Math.floor(Math.min(num(i.daysY), 365) + 1e-9);
    if (num(i.daysY) !== dy && num(i.daysY) <= 365) r.flags.push('fracDays');
    r.days = { Y: dy, O: 365 - dy };
    r.combined = r.agi.Y + r.agi.O;
    r.share = r.combined > 0 ? { Y: r.agi.Y / r.combined, O: r.agi.O / r.combined } : null;
    r.basic = basic(r.combined, k);
    r.addonsTotal = r.addon.Y + r.addon.O;
    r.ws = Math.min(r.days.Y, r.days.O) >= D.sharedMinDays ? 'B' : 'A';

    if (r.ws === 'A') {
      var cu = r.days.Y > r.days.O ? 'Y' : 'O', pa = cu === 'Y' ? 'O' : 'Y';
      r.custodial = cu; r.payer = pa;
      r.ssr = ssr(r.agi[pa], k);
      if (r.ssr) {
        r.amount = r.ssr.amount;
        if (r.addonsTotal > 0) r.flags.push('ssrNoAddons');
      } else {
        // same order of operations as the courts' calculator (WorksheetA.js H29, F30, F31), so the cents agree
        r.line8 = r.basic.amount + (r.ins[cu] + r.ins[pa]) + (r.care[cu] + r.care[pa]) + (r.extra[cu] + r.extra[pa]);
        r.line9 = r.line8 * r.share[pa];
        r.line10 = r.ins[pa] + r.care[pa] + r.extra[pa];
        r.line11 = r.line9 - r.line10;
        r.amount = cents(Math.max(0, r.line11));
        if (r.line11 < 0) r.flags.push('negativeLine11');
      }
      if (!r.amount) r.payer = null;
    } else {
      r.line5 = r.basic.amount * D.sharedFactor;
      if (!r.share) {
        r.amount = 0; r.payer = null; r.flags.push('noIncomeB');
      } else {
        r.line6 = {}; r.pct = {}; r.line9 = {}; r.line10 = {}; r.line16 = {};
        ['Y', 'O'].forEach(function (p) {
          r.line6[p] = r.line5 * r.share[p];
          r.pct[p] = Number((r.days[p] / 365).toFixed(2));             // WorksheetB.js "=ROUND((D26/365),2)"
          r.line9[p] = r.line6[p] * r.pct[p];
          r.line10[p] = r.line6[p] - r.line9[p];
          r.line16[p] = r.addonsTotal * r.share[p];
        });
        // Line 11 and Line 17, then Line 18, in the courts' calculator's order (WorksheetB.js J40-K44)
        r.basicPayer = r.line10.Y > r.line10.O ? 'Y' : r.line10.O > r.line10.Y ? 'O' : null;
        r.line11 = r.basicPayer === 'Y' ? r.line10.Y - r.line10.O : r.line10.O - r.line10.Y;
        r.line17 = { Y: r.addon.Y - r.line16.Y, O: r.addon.O - r.line16.O };   // a minus figure pays
        var tY = (r.basicPayer === 'Y' ? r.line11 : 0) + (r.line17.Y < 0 ? -r.line17.Y : 0);
        var tO = (r.basicPayer === 'O' ? r.line11 : 0) + (r.line17.O < 0 ? -r.line17.O : 0);
        r.addPayer = r.line17.Y < 0 ? 'Y' : r.line17.O < 0 ? 'O' : null;
        r.addAmount = r.addPayer ? -r.line17[r.addPayer] : 0;
        r.amount = cents(tY > tO ? tY - tO : tO - tY);
        r.payer = r.amount ? (tY > tO ? 'Y' : 'O') : null;
      }
      if (r.combined < D.firstTop && r.amount < r.basic.amount) r.flags.push('calcMinB');
    }
    // 40-4-11.1(L): "the paying person's gross income", which under (C)(2)(c)-(e) excludes the deductions entered
    if (r.payer && r.amount > 0.4 * r.agi[r.payer] + 1e-9) r.flags.push('hardship');
    return r;
  }

  var api = { calc: calc, basic: basic, ssr: ssr, rowOf: rowOf, calcRow: calcRow, round50: round50, cents: cents, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).nm = api;
})(this);

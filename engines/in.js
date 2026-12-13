/* Indiana Child Support Rules and Guidelines (Guidelines effective January 1, 2024), following the Child Support
   Obligation Worksheet (CSOW) and the Parenting Time Credit Worksheet (PTCW). Indiana works in WEEKLY amounts.
   Parent A is "you", parent B is "the other parent". Works in the browser and in node. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-in.js') : root.SKData['in'];

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function r2(v) { return Math.round((v + (v >= 0 ? 1e-9 : -1e-9)) * 100) / 100; }

  // Guideline 3D: "For combined weekly adjusted income amounts falling between amounts shown in the schedule, basic child
  // support amounts should be rounded to the nearest amount." Rows are $10 apart; a tie at $5 rounds up here (not stated).
  // Above $9,200: the schedule's "Percentage of Support if Combined Income Greater than $9,200" times the income.
  function schedule(cwai, kids) {
    var k = Math.min(Math.max(Math.round(kids), 1), 8), rows = D.schedule;
    if (cwai < 100) return { below: true };
    if (cwai > 9200) return { amount: r2(cwai * D.overPct[k - 1] / 100), over: true, pct: D.overPct[k - 1] };
    var row = Math.max(100, Math.min(9200, Math.floor(cwai / 10 + 0.5) * 10));
    var tie = Math.abs(cwai / 10 - Math.floor(cwai / 10) - 0.5) < 1e-9 && row - 10 >= 100;
    return { amount: rows[(row - 100) / 10][k], row: row, shaded: !!D.shadedTo && row <= D.shadedTo[String(k)],
      tie: tie ? { row: row - 10, amount: rows[(row - 110) / 10][k] } : null };
  }

  // Guideline 6, Table PT: TOTAL and DUPLICATED factors by the noncustodial parent's annual overnights.
  function ptFactors(n) {
    for (var i = 0; i < D.ptTable.length; i++) { var t = D.ptTable[i]; if (n >= t[0] && n <= t[1]) return { total: t[2], dup: t[3] }; }
    return { total: 0, dup: 0 };
  }

  // Guideline 3C: weekly adjusted income = weekly gross income minus 1A a credit for later-born children (the parent's weekly
  // gross x .065/.097/.122/.137/.146/.155/.164/.173 for 1-8 children), 1B court-ordered support for prior-born children,
  // 1C support for prior-born children owed without an order (the schedule amount at the parent's own income with $0 for the
  // other parent, as the commentary does when that income is unknown), and 1D maintenance paid.
  var LATER = [0, .065, .097, .122, .137, .146, .155, .164, .173];
  function adjust(gross, p) {
    p = p || {};
    var later = Math.min(Math.round(num(p.later)), 8), prior = Math.min(Math.round(num(p.priorKids)), 8);
    var a = { gross: gross, l1A: r2(gross * LATER[later]), l1B: num(p.priorOrder), l1D: num(p.maint), l1C: 0 };
    if (prior) { var sc = schedule(gross, prior); a.l1C = sc.below ? 0 : sc.amount; }
    a.wai = Math.max(0, r2(gross - a.l1A - a.l1B - a.l1C - a.l1D));
    return a;
  }

  /* i: { incA, incB (weekly gross income), kids (1-8), nightsA (0-365), controlled ('A'|'B': at equal time, the parent who
          pays the controlled expenses), care, careBy, health, healthBy (weekly; 'A'|'B'),
          adjA, adjB ({ later, priorOrder, priorKids, maint }, weekly amounts) } */
  function calc(i) {
    var adjA = adjust(num(i.incA), i.adjA), adjB = adjust(num(i.incB), i.adjB);
    var A = adjA.wai, B = adjB.wai, kids = Math.min(Math.max(Math.round(num(i.kids)) || 1, 1), 8);
    var nightsA = Math.min(Math.max(Math.round(Number(i.nightsA) || 0), 0), 365), nightsB = 365 - nightsA;
    var r = { kids: kids, A: A, B: B, nightsA: nightsA, nightsB: nightsB, adjA: adjA, adjB: adjB, grossA: adjA.gross, grossB: adjB.gross };
    var cwai = A + B;
    r.cwai = cwai;
    if (cwai <= 0) { r.error = 'income'; return r; }
    var s = schedule(cwai, kids);
    r.sched = s;
    if (s.below) { r.below = true; return r; }
    // Guideline 6: "Parenting time is considered equally shared when it is 181 to 183 overnights per year"; then the
    // parent who pays the controlled expenses is treated as custodial and the other parent gets the credit.
    r.equal = nightsA >= 181 && nightsA <= 183 && nightsB >= 181 && nightsB <= 183;
    var ncp = r.equal ? (i.controlled === 'B' ? 'A' : 'B') : (nightsA < nightsB ? 'A' : 'B');
    var cp = ncp === 'A' ? 'B' : 'A';
    r.ncp = ncp;
    var share = { A: Math.round(A / cwai * 10000) / 10000, B: Math.round(B / cwai * 10000) / 10000 };
    r.line2 = share;
    r.line4 = s.amount;
    var care = num(i.care), health = num(i.health);
    r.line4A = care; r.line4B = health;
    r.line5 = r2(s.amount + care + health);
    r.line6 = r2(share[ncp] * r.line5);
    r.line7B = care && i.careBy === ncp ? care : 0;
    r.line7C = health && i.healthBy === ncp ? health : 0;
    // PTCW: 6PT = BCSO x TOTAL, 7PT = BCSO x DUPLICATED, 8PT = NCP share x 7PT, credit 9PT = 6PT - 8PT (lines to cents).
    var nn = ncp === 'A' ? nightsA : nightsB, f = ptFactors(nn);
    r.pt = { nights: nn, total: f.total, dup: f.dup, l6: r2(s.amount * f.total), l7: r2(s.amount * f.dup) };
    r.pt.l8 = r2(share[ncp] * r.pt.l7);
    r.pt.credit = r2(r.pt.l6 - r.pt.l8);
    r.line7D = r.pt.credit;
    r.line8 = r2(r.line6 - r.line7B - r.line7C - r.line7D);
    // Guideline 3F: "a support order is not entered against the custodial parent", except that "when there is near equal
    // parenting time" and the custodial parent earns significantly more, the credit "should result in" the custodial parent
    // paying. At equally shared time (181-183) we show that payment; otherwise the headline is $0 and the page reports the
    // amount the custodial parent would pay if the court finds the time near equal (r.negative).
    if (r.line8 < 0 && !r.equal) {
      r.negative = r.line8; r.payer = null; r.amount = 0;
    } else {
      r.payer = Math.abs(r.line8) < 0.005 ? null : (r.line8 > 0 ? ncp : cp);
      r.amount = Math.abs(r.line8);
    }
    r.monthly = r2(r.amount * 52 / 12);
    r.uninsured = share;   // Guideline 7: uninsured health care costs shared in proportion to income
    return r;
  }

  var api = { calc: calc, schedule: schedule, ptFactors: ptFactors, adjust: adjust, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {})['in'] = api;
})(this);

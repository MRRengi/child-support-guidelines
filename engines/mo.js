/* Missouri child support: Civil Procedure Form No. 14 (Child Support Amount Calculation Worksheet), its Directions,
   Comments for Use and Examples, and the 2024 Child Support Guideline Review Updated Schedule, adopted by the Supreme
   Court of Missouri on March 4, 2025, effective January 1, 2026 (Rule 88.01: the Form 14 amount is the rebuttable
   presumption). Follows the worksheet's lines 1-12. Parent A is "you", parent B "the other parent". All amounts are
   monthly and whole dollars: "All amounts entered on the worksheet shall be rounded to the nearest dollar. ($X.50 shall
   be rounded upward.)" Works in the browser and in node.
   Conventions where the Directions are silent (stated on the page and next to the result):
     - 182 or 183 overnights a year with each parent is "substantially equal parenting time" (Direction D); otherwise the
       parent with more overnights is the "Parent Receiving Support" (Direction C);
     - Line 2c(2) looks up the schedule at the parent's Line 1 income with the same row rounding as Line 5, and 2c is
       never below $0 when the support received for those children is larger;
     - the Line 11 caveat exception (2) is tested with Line 12 before any Line 11 adjustment, and when only that exception
       is met the adjustment is left out ("may be given": the court decides);
     - with equal time and equal Line 1 incomes the Directions name no paying parent: both worksheets are returned;
     - $3,583 (in two bands of the child care tax credit table) takes the .21 band. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-mo.js') : root.SKData.mo;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // Nearest dollar, $X.50 up; the tolerance absorbs binary noise (1164.4999999 stays 1164, 397.5 becomes 398).
  function R(x) { return Math.floor(x + 0.5 + 1e-9); }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }

  // Line 5: "rounded to the nearest gross income amount on the schedule ... ($25.00 and $75.00 shall be rounded
  // upward)". Rows: "0-1300", then $1,350 to $40,000 by $50. Above $40,000 the top row is used (above: true; the
  // Directions list income above $40,000 as a factor for deviation).
  function schedule(income, kids) {
    var S = D.schedule, k = kidsCol(kids), a = Math.max(0, Number(income) || 0);
    var row = Math.floor((a + 25) / 50 + 1e-9) * 50;
    var out = { kids: k, income: a };
    if (row > D.top) { out.row = D.top; out.above = true; }
    else out.row = Math.max(row, S[0][0]);
    var r = S[(out.row - S[0][0]) / 50];
    out.amount = r[k];
    out.first = out.row === S[0][0];
    out.shaded = out.row <= D.shadedTo[k - 1];
    return out;
  }

  // Line 11 table: % by overnights a year of the parent obligated to pay support (0-183).
  function line11Pct(n) {
    var x = Math.max(0, Math.floor(Number(n) || 0));
    for (var j = 0; j < D.line11.length; j++) if (x >= D.line11[j][0] && x <= D.line11[j][1]) return D.line11[j][2];
    return D.line11[D.line11.length - 1][2];
  }

  // Child care tax credit table: rate by the receiving parent's Line 1 (without maintenance received).
  function ccRate(inc) {
    var x = R(num(inc));
    for (var j = 0; j < D.ccTable.length; j++) { var t = D.ccTable[j]; if (x >= t[0] && (t[1] === null || x <= t[1])) return t[2]; }
    return D.ccTable[D.ccTable.length - 1][2];
  }

  // Line 4: "to the nearest tenth of one percent for each parent", rounded half up for each parent.
  function pct(part, whole) { return Math.floor(part * 1000 / whole + 0.5 + 1e-9) / 10; }

  /* i: { incA, incB (Line 1 monthly gross income), kids (1-6), nights (overnights a year the children spend with you,
          0-365), maint (court-ordered maintenance paid between the parents), maintBy ('A'|'B'), mRecA, mRecB
          (maintenance received from someone else), mPaidA, mPaidB (paid to someone else), supA, supB (Line 2a: other
          ordered child support paid), otherA, otherB (Line 2c(1): other children primarily residing with the parent),
          otherRecA, otherRecB (Line 2c(3): support received for them under an order), careA, careB (work-related child
          care each parent pays), careKids (eligible children for the tax credit: 0, 1 or 2 = "more than one"),
          health, healthBy, medical, medicalBy, extra, extraBy (Lines 6c-6e and who pays), payer ('A'|'B', forces the
          paying parent; used for the two worksheets when the Directions name none), line5 (tests only: the Line 5 figure
          printed in an example) } */
  function calc(i) {
    var kids = kidsCol(i.kids), P = ['A', 'B'];
    var r = { kids: kids, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incA) || blank(i.incB)) { r.error = 'income'; return r; }
    if (blank(i.nights) || !isFinite(Number(i.nights))) { r.error = 'nights'; return r; }
    var nA = Math.min(Math.max(Number(i.nights), 0), 365);
    r.nights = { A: nA, B: 365 - nA };

    // Lines 1-3.
    r.line1 = {}; r.line1a = {}; r.line2a = {}; r.line2b = {}; r.line2c1 = {}; r.line2c2 = {}; r.line2c3 = {}; r.line2c = {}; r.line3 = {};
    var mBy = i.maintBy === 'B' ? 'B' : 'A', mAmt = R(num(i.maint));
    P.forEach(function (p) {
      var o = p === 'A' ? 'B' : 'A';
      r.line1[p] = R(num(i['inc' + p]));
      r.line1a[p] = R(num(i['mRec' + p])) + (mBy === o ? mAmt : 0);
      r.line2a[p] = R(num(i['sup' + p]));
      r.line2b[p] = R(num(i['mPaid' + p])) + (mBy === p ? mAmt : 0);
      var n = Math.min(Math.floor(num(i['other' + p])), D.maxKids);
      r.line2c1[p] = n;
      r.line2c2[p] = n ? schedule(r.line1[p], n).amount : 0;
      r.line2c3[p] = n ? R(num(i['otherRec' + p])) : 0;
      r.line2c[p] = Math.max(0, r.line2c2[p] - r.line2c3[p]);
      if (n && r.line2c3[p] > r.line2c2[p]) r.flags.push('received' + p);
      var raw = r.line1[p] + r.line1a[p] - r.line2a[p] - r.line2b[p] - r.line2c[p];
      r.line3[p] = Math.max(0, raw);
      if (raw < 0) r.flags.push('negative' + p);
    });
    r.combined = r.line3.A + r.line3.B;

    // Who pays: "Parent Receiving Support" is the parent with a majority of parenting time (Direction C); with
    // substantially equal time (our convention: 182 or 183 overnights each), the parent with the higher Line 1 gross
    // income is presumed to pay (Direction D, rebuttable).
    r.equal = nA >= 182 && nA <= 183;
    var payer;
    if (i.payer === 'A' || i.payer === 'B') payer = i.payer;
    else if (!r.equal) payer = nA < 182.5 ? 'A' : 'B';
    else if (r.line1.A !== r.line1.B) { payer = r.line1.A > r.line1.B ? 'A' : 'B'; r.byIncome = true; }
    else {
      r.tie = true;
      r.both = { A: calc(Object.assign({}, i, { payer: 'A' })), B: calc(Object.assign({}, i, { payer: 'B' })) };
      return r;
    }
    var rec = payer === 'A' ? 'B' : 'A';
    r.payer = payer; r.rec = rec; r.payerNights = r.nights[payer];

    if (r.combined <= 0) { r.zero = true; return r; }

    // Line 4: shares to a tenth of a percent.
    r.line4 = { A: pct(r.line3.A, r.combined), B: pct(r.line3.B, r.combined) };
    // Line 5.
    r.sched = schedule(r.combined, kids);
    r.line5 = i.line5 !== undefined ? R(num(i.line5)) : r.sched.amount;

    // Lines 6-7: 6a only for the receiving parent's child care, less the child care tax credit; 6b the paying parent's.
    r.line6a1 = R(num(i['care' + rec]));
    // At most the number of children in this case: the worksheet counts "the eligible children who are the subject of this
    // proceeding" (one child: the $250 limit).
    var ek = Math.min(Math.max(Math.round(num(i.careKids)), 0), 2, kids);
    r.ccEligible = ek;
    r.ccRate = ccRate(r.line1[rec]);
    r.ccBase = ek ? Math.min(r.line6a1, D.ccCap[ek - 1]) : 0;
    r.line6a2 = R(r.ccBase * r.ccRate);
    r.line6a = r.line6a1 - r.line6a2;
    r.line6b = R(num(i['care' + payer]));
    r.line6 = {};
    ['c', 'd', 'e'].forEach(function (l) {
      var key = { c: 'health', d: 'medical', e: 'extra' }[l], by = i[key + 'By'] === 'B' ? 'B' : 'A', a = R(num(i[key]));
      r.line6[l] = { A: 0, B: 0 }; r.line6[l][by] = a;
    });
    r.line7 = {};
    P.forEach(function (p) {
      r.line7[p] = (p === rec ? r.line6a : r.line6b) + r.line6.c[p] + r.line6.d[p] + r.line6.e[p];
    });
    r.line7c = r.line7.A + r.line7.B;
    // Lines 8-10.
    r.line8 = r.line5 + r.line7c;
    r.line9 = { A: R(r.line8 * r.line4.A / 100), B: R(r.line8 * r.line4.B / 100) };
    r.line10 = r.line7[payer];

    // Line 11: table % x line 5, unless the caveat bars it (the receiving parent's line 3 must exceed the amount).
    r.l11pct = line11Pct(r.payerNights);
    r.caveatAmt = D.caveat[kids - 1];
    r.caveat = r.l11pct > 0 && r.line3[rec] <= r.caveatAmt;
    r.l11Full = R(r.line5 * r.l11pct / 100);
    r.line11 = r.caveat ? 0 : r.l11Full;

    // Line 12 and the low-income second calculation (shaded area): 100% of the schedule amount at the paying parent's
    // line 3, plus that parent's line 4 share of line 7; lines 4 and 11 unchanged; the lower of the two applies.
    var line9p = r.line9[payer];
    r.line12raw = line9p - r.line10 - r.line11;
    r.line12 = Math.max(0, r.line12raw);
    r.low = schedule(r.line3[payer], kids);
    if (r.low.shaded) {
      r.lowLine5 = r.low.amount;
      r.lowLine9 = r.lowLine5 + R(r.line4[payer] * r.line7c / 100);
      r.lowLine12raw = r.lowLine9 - r.line10 - r.line11;
      r.lowLine12 = Math.max(0, r.lowLine12raw);
      r.lowUsed = r.lowLine12 < r.line12;
    }
    r.amount = r.lowUsed ? r.lowLine12 : r.line12;
    r.negative = (r.lowUsed ? r.lowLine12raw : r.line12raw) < 0;
    // Caveat exception (2): the paying parent's line 3 minus line 12 at or below the amount (tested without Line 11).
    if (r.caveat) r.exception2 = r.line3[payer] - r.amount <= r.caveatAmt;
    return r;
  }

  var api = { calc: calc, schedule: schedule, line11Pct: line11Pct, ccRate: ccRate, pct: pct, R: R, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).mo = api;
})(this);

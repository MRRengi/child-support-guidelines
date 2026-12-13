/* Tennessee Child Support Guidelines, Tenn. Comp. R. & Regs. ch. 1240-02-04 ("October, 2021 (Revised)", effective
   October 1, 2021), following the lines of the Child Support Worksheet and Credit Worksheet in rule .08. Standard parenting
   only: all the children have the same primary home (or equal time). Parent A is "you", parent B is "the other parent".
   All amounts are monthly. Works in the browser and in node.
   Not applied: the amendments in the Notice of Rulemaking Hearing seq. 07-11-26 (filed July 10, 2026), which are only proposed. */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-tn.js') : root.SKData.tn;
  var PER_DIEM = 0.0109589;   // .04(7)(h)4(i): "a standard per diem of .0109589 [2 / 182.5]"

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // Worksheet amounts are dollars and cents; round half away from zero (the epsilon absorbs binary noise like 12.055 -> 12.0549999).
  function r2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  function col(kids) { return Math.min(Math.max(Math.round(kids) || 1, 1), 5); }   // the last column is "Five +"

  // .04(6)(b): "When the combined Adjusted Gross Income falls between amounts shown in the Schedule, round up to the next
  // amount". The first row is printed "150-950.00". The rule lists nothing under $150; like the DHS Excel worksheet (VBA: "If the
  // parents do not have at least $150 combined AGI, no BCSO is assigned"), an income under $150 gets $0 and no shading.
  // .09, last page: over $28,250, the $28,250 amount plus a percentage of all income in excess of $28,250 (rounded to cents).
  function schedule(agi, kids) {
    var k = col(kids), a = Math.round(num(agi) * 100) / 100;
    if (a > D.aboveStart) {
      var p = D.above[k - 1];
      return { amount: r2(p[0] + p[1] * (a - D.aboveStart)), above: true, base: p[0], rate: p[1], shaded: false };
    }
    if (a < 150) return { amount: 0, below150: true, next: D.schedule[0][k], shaded: false };
    var row = Math.max(950, Math.ceil(a / 50 - 1e-9) * 50);
    var r = D.schedule[(row - 950) / 50];
    return { amount: r[k], row: row, first: row === 950, roundedUp: row !== a && row !== 950,
      shaded: row <= D.shadedTo[String(k)] };
  }

  // .08(2)(b)5: PI = AGI / combined AGI, "standard rounding rules apply"; if rounding makes the two exceed 100%, "the lower PI
  // should be rounded down and the higher PI should be rounded up". Whole percents, as in the DHS Guide (39% / 61%) and the
  // DHS worksheet (ROUND(x, 2)).
  function shares(agiA, agiB) {
    var t = agiA + agiB, pa = agiA / t * 100, pb = agiB / t * 100;
    var ra = Math.round(pa + 1e-9), rb = Math.round(pb + 1e-9);
    if (ra + rb > 100) { if (pa < pb) ra = Math.floor(pa + 1e-9); else rb = Math.floor(pb + 1e-9); }
    return { A: ra / 100, B: rb / 100 };
  }

  // .04(5)(e) and the Credit Worksheet (.08(3)): theoretical order = the schedule amount for this parent's gross income minus
  // self-employment tax (Credit Worksheet line 1) and the number of other children, limited by .07(2)(g)1.
  // In-home children: 75% of it (line 5). Not-in-home children: the lesser of the documented average monthly support actually
  // paid over the last 12 months (line 8) and 75% of the theoretical order (lines 10a, 10b).
  function inHomeCredit(theo) { return r2(0.75 * theo); }
  function notHomeCredit(theo, paid) { return Math.min(r2(num(paid)), r2(0.75 * theo)); }
  function credits(gross, seTax, inHome, notHome, paid) {
    var base = Math.max(0, num(gross) - num(seTax)), out = { line1: base, inHome: 0, notHome: 0 };
    inHome = Math.floor(num(inHome)); notHome = Math.floor(num(notHome));
    if (inHome) {
      // The limit is the one for the number of other children (the theoretical order is "for those children").
      out.rawIn = schedule(base, inHome).amount;
      out.theoIn = Math.min(out.rawIn, D.cap[col(inHome) - 1]);
      out.cappedIn = out.theoIn < out.rawIn;
      out.inHome = inHomeCredit(out.theoIn);
    }
    if (notHome) {
      out.rawOut = schedule(base, notHome).amount;
      out.theoOut = Math.min(out.rawOut, D.cap[col(notHome) - 1]);
      out.cappedOut = out.theoOut < out.rawOut;
      out.line10a = r2(0.75 * out.theoOut);
      out.notHome = notHomeCredit(out.theoOut, paid);
    }
    return out;
  }

  // .04(7)(b)4 and .08(2)(c)4: the ARP's average days with the children, "standard rounding rules apply". The caller passes
  // the days that count (in split parenting, only the children for whom that parent is the ARP).
  function averageDays(days) {
    var s = 0; days.forEach(function (d) { s += Number(d); });
    return Math.round(s / days.length + 1e-9);
  }

  // .04(7)(i) and line 5a: (69 - days) / 365 x the ARP's share (the lower of lines 4a and 4b), rounded to cents.
  function increase(days, share) { return r2((69 - days) / 365 * share); }

  // .04(7)(h)4 and line 6a, as the rule writes it: variable multiplier = .0109589 x days; adjusted BCSO = multiplier x BCSO
  // (to the cent: "$1030.14"); extra = adjusted BCSO - BCSO; credit = extra x PRP's PI (to the cent: "$12.06").
  // exact: the DHS Excel worksheet's way, 2 / 182.5 unrounded and a single rounding at the end ($12.05 in the 94-day example).
  function ptCredit(days, bcso, prpPi, exact) {
    if (exact) return { credit: r2((2 / 182.5 * days - 1) * bcso * prpPi) };
    var vm = PER_DIEM * days, adj = r2(vm * bcso), extra = r2(adj - bcso);
    return { multiplier: vm, adjusted: adj, extra: extra, credit: r2(extra * prpPi) };
  }

  // .08(2)(c)5(iii): a BCSO shared by children in equal time and children with one primary home is divided per child.
  function perChild(bcso, kids, equalKids) { var each = bcso / kids; return [r2(each * equalKids), r2(each * (kids - equalKids))]; }

  // .05(2)(b): a significant variance is at least a 15% difference between the current and the proposed order.
  function variance(current) { var v = r2(0.15 * current); return { required: v, up: r2(current + v), down: r2(current - v) }; }

  /* i: { incA, incB (monthly gross), kids (1-5+), daysA (days a year with parent A, 0-365; 182.5 = equal time),
          seA, seB (self-employment tax paid), benefit, benefitBy ('A'|'B': whose Social Security/VA record the children's
          benefit comes from), inHomeA, inHomeB, notHomeA, notHomeB (numbers of other qualified children), paidA, paidB
          (support actually paid for the not-in-home children), health, healthBy, medical, medicalBy, care, careBy,
          exactPerDiem (true: the DHS calculator's 2 / 182.5 arithmetic instead of the rule's) } */
  function calc(i) {
    var kids = col(num(i.kids) || 1), P = ['A', 'B'];
    var r = { kids: kids, gross: { A: num(i.incA), B: num(i.incB) }, se: { A: num(i.seA), B: num(i.seB) }, ben: { A: 0, B: 0 } };
    var benBy = i.benefitBy === 'B' ? 'B' : 'A';
    r.ben[benBy] = num(i.benefit);
    r.cw = {}; r.line1c = {}; r.agi = {};
    P.forEach(function (p) {
      // Line 1c = gross + federal benefit for the child - self-employment tax; lines 1d/1e from the Credit Worksheet.
      r.line1c[p] = Math.max(0, r2(r.gross[p] + r.ben[p] - r.se[p]));
      r.cw[p] = credits(r.gross[p], r.se[p], i['inHome' + p], i['notHome' + p], i['paid' + p]);
      r.agi[p] = Math.max(0, r2(r.line1c[p] - r.cw[p].inHome - r.cw[p].notHome));
    });
    r.combined = r2(r.agi.A + r.agi.B);
    if (r.combined <= 0) { r.error = 'income'; return r; }
    r.pi = shares(r.agi.A, r.agi.B);

    // Who is the ARP: the parent with fewer days. Equal time (182.5 each): "The Father or Parent 2 is deemed the ARP" (.04(7)(b)2);
    // here the other parent plays that role. The result is the same whichever parent it is (see the tests).
    // An empty days box is not 0 days (0 days would add the 68-days-or-fewer increase): ask for it instead.
    if (i.daysA === '' || i.daysA === null || i.daysA === undefined || !isFinite(Number(i.daysA))) { r.error = 'days'; return r; }
    var dA = Math.min(Math.max(Number(i.daysA), 0), 365);
    r.equal = Math.abs(dA - 182.5) < 1e-9;
    var arp = r.equal || dA > 182.5 ? 'B' : 'A', prp = arp === 'A' ? 'B' : 'A';
    r.arp = arp; r.prp = prp;
    r.days = r.equal ? 182.5 : Math.round((arp === 'A' ? dA : 365 - dA) + 1e-9);   // "standard rounding"

    var s = schedule(r.combined, kids);
    r.sched = s;
    r.line4 = s.amount;
    r.line4a = r2(s.amount * r.pi[arp]);
    var own = schedule(r.agi[arp], kids);                 // line 4b: the ARP's AGI alone, if that cell is shaded
    r.line4b = own.shaded ? own.amount : null;
    r.ownSched = own;
    var low = r.line4b !== null ? Math.min(r.line4a, r.line4b) : r.line4a;
    var obligor = arp, l7;
    if (r.days <= 68) {
      r.band = 'increase';
      r.line5a = increase(r.days, low);
      r.line5b = r2(low + r.line5a);
      l7 = r.line5b;
      r.ssr = r.line4b !== null && r.line4b < r.line4a;
    } else if (r.days < 92) {
      r.band = 'none';
      l7 = low;
      r.ssr = r.line4b !== null && r.line4b < r.line4a;
    } else {
      r.band = 'credit';
      r.pt = ptCredit(r.days, s.amount, r.pi[prp], i.exactPerDiem);
      r.line6a = r.pt.credit;
      r.line6b = r2(r.line4a - r.line6a);
      if (r.line6b >= 0) {
        // Line 7: the lower of line 4b and line 6b. "If the SSR is applied, the obligor will not receive the parenting time credit."
        r.ssr = r.line4b !== null && r.line4b < r.line6b;
        l7 = r.ssr ? r.line4b : r.line6b;
      } else {
        // A negative line 6b moves to the PRP's column as a positive amount: the PRP owes the ARP (.04(7)(f)), and the PRP's
        // own AGI is checked against the shaded area (.04(7)(h)4(v)).
        obligor = prp;
        var prpOwn = schedule(r.agi[prp], kids);
        r.prpShaded = prpOwn.shaded ? prpOwn.amount : null;
        r.ssr = r.prpShaded !== null && r.prpShaded < -r.line6b;
        l7 = r.ssr ? r.prpShaded : -r.line6b;
      }
      r.creditUsed = !r.ssr;
    }
    r.obligor7 = obligor;
    r.line7 = { A: 0, B: 0 };
    r.line7[obligor] = l7;

    // Part IV: the children's health insurance premium (8a), recurring uninsured medical costs (8b) and work-related child care
    // (8c), each in the column of the parent paying it; line 10 = each parent's PI x the other parent's line 9.
    var paid = { A: 0, B: 0 };
    [['health', 'healthBy'], ['medical', 'medicalBy'], ['care', 'careBy']].forEach(function (e) {
      paid[i[e[1]] === 'B' ? 'B' : 'A'] += num(i[e[0]]);
    });
    r.line9 = { A: r2(paid.A), B: r2(paid.B) };
    r.line10 = { A: r2(r.pi.A * r.line9.B), B: r2(r.pi.B * r.line9.A) };
    r.line11 = { A: r2(r.line7.A + r.line10.A), B: r2(r.line7.B + r.line10.B) };

    // Line 12: the larger ASO minus the smaller, "rounded to the nearest whole dollar" (.04(11)(a)); limited by .07(2)(g).
    var diff = r.line11.A - r.line11.B;
    r.payer = Math.abs(diff) < 0.005 ? null : (diff > 0 ? 'A' : 'B');
    r.raw = r2(Math.abs(diff));
    r.pcso = r.payer ? Math.round(r.raw + 1e-9) : 0;
    r.cap = D.cap[kids - 1];
    if (r.pcso > r.cap) { r.uncapped = r.pcso; r.pcso = r.cap; r.capped = true; }

    // .04(12): a minimum order of $100 (worksheet line 15, set by the tribunal with a written finding), except when the obligor's
    // only income is SSI (not countable, so no gross income here), when "the federal benefit for a child results in" less than
    // the minimum, or when "the Parenting Time Adjustment results in an amount less than the minimum". The exceptions are read
    // narrowly: the credit counts as the cause only if, without it, the same parent would owe $100 or more (or it changed who
    // pays); the benefit is applied after the minimum, so it is the cause only when the order before it was $100 or more.
    if (r.creditUsed && r.payer) {
      var pre = { A: r.line10.A, B: r.line10.B };
      pre[arp] = r2(pre[arp] + low);
      var dPre = pre.A - pre.B, payerPre = Math.abs(dPre) < 0.005 ? null : (dPre > 0 ? 'A' : 'B');
      r.preCredit = payerPre ? Math.round(r2(Math.abs(dPre)) + 1e-9) : 0;
      r.creditCaused = payerPre !== r.payer || r.preCredit >= D.minimumOrder;
    }
    var benPayer = r.payer ? r.ben[r.payer] : 0;
    r.fcso = r.pcso;
    if (r.payer && r.gross[r.payer] > 0 && r.pcso < D.minimumOrder) {
      if (r.creditCaused) r.minimumExcept = true;
      else { r.minimum = true; r.fcso = D.minimumOrder; }
    }
    // Line 17: a federal benefit paid to the child on the obligor's record counts toward the order.
    if (benPayer) {
      r.benefitApplied = Math.min(benPayer, r.fcso);
      r.line17 = Math.max(0, r2(r.fcso - benPayer));
      r.benefitExcept = r.fcso >= D.minimumOrder && !r.minimum && r.line17 < D.minimumOrder;
    }
    r.amount = benPayer ? r.line17 : r.fcso;
    return r;
  }

  var api = { calc: calc, schedule: schedule, shares: shares, credits: credits, inHomeCredit: inHomeCredit, notHomeCredit: notHomeCredit, averageDays: averageDays, increase: increase,
    ptCredit: ptCredit, perChild: perChild, variance: variance, r2: r2, PER_DIEM: PER_DIEM, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).tn = api;
})(this);

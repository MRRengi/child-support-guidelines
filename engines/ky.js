/* Kentucky child support guidelines: KRS 403.212 (as in force since July 1, 2025; the table since June 29, 2021), the
   shared parenting time credit of KRS 403.2122 (since July 15, 2024) and KRS 403.211 (child care, health care coverage),
   worked line by line as on the CS-71 worksheet (R. 10/2024) and, when one parent has all the income, the CS-71.1.
   "Y" is you, "O" the other parent. On the forms, Parent A is the parent with more parenting time and Parent B the other
   (the obligor); with equal time, Parent B is the parent with the greater monthly gross income (KRS 403.2122(3)(a)1.b).
   All amounts are monthly. Works in the browser and in node.
   Conventions where the statute and the forms are silent (stated on the page and next to the result):
     - an income between two $100 rows of the table uses the nearest row, and an income exactly $50 past a row the higher row
       (the other row is named), as the state's online estimator does (its runs of 2026-11-11, );
     - each parent's percentage is rounded to a tenth of a percent, as the estimator does; amounts are rounded to the cent at
       the end;
     - the imputed obligation for prior-born children living with a parent is the table amount at that parent's monthly gross
       income for that number of children (921 KAR 1:400 Sec. 1(5)(b), "100 percent of the income of the parent"), the top row
       above $30,000;
     - without the shared parenting credit, the $60 minimum of KRS 403.212(6) applies to the final monthly amount;
     - both adjusted incomes $0: the shares can't be divided; the $60 minimum applies and child care and insurance aren't split;
     - equal time and equal gross incomes: the parent with the higher adjusted income is Parent B (the result is the same
       either way when the adjusted incomes are equal too);
     - days that aren't whole fall in the band of the whole days below them (182.5 is in the 182-182.5 band). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var D = isNode ? require('./data-ky.js') : root.SKData.ky;

  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  // Each parent's percentage, rounded to a tenth of a percent (as the state's estimator does), as a fraction.
  function share(part, whole) { return Math.floor(part * 1000 / whole + 0.5 + 1e-9) / 1000; }
  function c2(x) { var s = x < 0 ? -1 : 1; return s * Math.round(Math.abs(x) * 100 + 1e-6) / 100; }
  function kidsCol(k) { return Math.min(Math.max(Math.round(num(k)) || 1, 1), D.maxKids); }

  /* KRS 403.212(9): rows $0 to $30,000 by $100. The statute doesn't say how to read an income between two rows; like the
     state's online estimator we use the nearest row, and an income exactly $50 past a row goes to the higher row; `other` is
     the row on the other side of the income. Above $30,000: KRS 403.212(7), the court's discretion; the top row is returned
     with above = true, for reference only. */
  function table(inc, kids) {
    var k = kidsCol(kids), x = Math.max(0, Number(inc) || 0), out = { kids: k, income: x };
    if (x > D.top) { out.above = true; out.row = D.top; out.amount = D.schedule[D.schedule.length - 1][k]; return out; }
    var i = Math.floor(x / D.step + 1e-9), rem = x - D.schedule[i][0], j = i;
    if (rem > 1e-9 && i + 1 < D.schedule.length) {
      if (rem >= D.step / 2 - 1e-9) { j = i + 1; out.other = { row: D.schedule[i][0], amount: D.schedule[i][k] }; }
      else out.other = { row: D.schedule[i + 1][0], amount: D.schedule[i + 1][k] };
    }
    out.row = D.schedule[j][0]; out.amount = D.schedule[j][k];
    return out;
  }

  // KRS 403.2122(4) chart, by the obligated parent's days a year. Below 88 days: no credit ((2)(a)).
  function sharedPct(days) {
    var d = Math.floor(Number(days) + 1e-9);
    for (var j = 0; j < D.shared.length; j++) if (d >= D.shared[j][0] && d <= Math.floor(D.shared[j][1])) return D.shared[j][2];
    return 0;
  }

  /* i: { incY, incO (monthly gross income), kids (1-6, 6 = six or more), daysY (days a year the children spend with you; the
          other parent has the rest of 365), maintY, maintO (maintenance paid: earlier orders actually paid plus maintenance
          ordered in this case), supY, supO (child support actually paid for prior-born children), priorY, priorO (prior-born
          children living with that parent, for the imputed obligation), careY, careO (work-related child care each pays),
          healthY, healthO (the children's health insurance premium or cash medical support each pays) } */
  function calc(i) {
    var P = ['Y', 'O'], kids = kidsCol(i.kids), r = { kids: kids, flags: [] };
    var blank = function (v) { return v === '' || v === null || v === undefined; };
    if (blank(i.incY) || blank(i.incO)) { r.error = 'income'; return r; }

    var dy = Math.min(Math.max(Number(i.daysY) || 0, 0), 365);
    r.days = { Y: dy, O: 365 - dy };
    if (dy % 1 && dy !== 182.5) r.flags.push('fracDays');

    r.line1 = {}; r.maint = {}; r.sup = {}; r.prior = {}; r.imputed = {}; r.line3 = {}; r.line4 = {}; r.care = {}; r.health = {};
    P.forEach(function (p) {
      r.line1[p] = num(i['inc' + p]);
      r.maint[p] = num(i['maint' + p]);
      r.sup[p] = num(i['sup' + p]);
      var n = Math.min(Math.floor(num(i['prior' + p])), D.maxKids);
      r.prior[p] = n; r.imputed[p] = 0;
      if (n) {
        var t = table(r.line1[p], n);
        r.imputed[p] = t.amount;
        if (t.above) r.flags.push('imputedTop');
      }
      r.line3[p] = r.sup[p] + r.imputed[p];
      var raw = r.line1[p] - r.maint[p] - r.line3[p];
      r.line4[p] = Math.max(0, raw);
      if (raw < 0) r.flags.push('negative' + p);
      r.care[p] = num(i['care' + p]);
      r.health[p] = num(i['health' + p]);
    });

    // Parent B (the obligor): fewer days; equal days -> greater gross income; then greater adjusted income (our convention).
    var b;
    if (r.days.Y !== r.days.O) b = r.days.Y < r.days.O ? 'Y' : 'O';
    else {
      r.equalTime = true;
      if (r.line1.Y !== r.line1.O) b = r.line1.Y > r.line1.O ? 'Y' : 'O';
      else { b = r.line4.Y >= r.line4.O ? 'Y' : 'O'; r.flags.push('tieB'); }
    }
    var a = b === 'Y' ? 'O' : 'Y';
    r.b = b; r.a = a;
    r.daysB = r.days[b];
    r.pct = sharedPct(r.daysB);
    r.shared = r.pct > 0;
    r.careTotal = r.care.Y + r.care.O;
    r.healthTotal = r.health.Y + r.health.O;

    if (r.line4[a] === 0 && r.line4[b] > 0) exception(r, a, b);
    else worksheet(r, a, b);
    return r;
  }

  // CS-71 (R. 10/2024).
  function worksheet(r, a, b) {
    r.form = 'CS-71';
    r.combined = r.line4.Y + r.line4.O;
    r.sched = table(r.combined, r.kids);
    r.above = !!r.sched.above;
    r.ssrThreshold = D.ssrThreshold[r.kids];
    r.ssr = r.line4[b] <= r.ssrThreshold;                       // KRS 403.212(5)(b): "equal to or less than"
    r.schedB = table(r.line4[b], r.kids);                       // the table at Parent B's income alone (line 7(I))
    var add = r.careTotal + r.healthTotal, dB = r.care[b] + r.health[b];
    r.line10 = r.sched.amount + add;
    if (r.combined <= 0) {
      // Both adjusted incomes $0: line 6 can't be divided. Parent B's own income ($0) is within the self-support reserve and
      // the table at $0 is $60, the minimum of KRS 403.212(6) (our reading); child care and insurance aren't split.
      r.zero = true; r.share = null;
      r.amount = D.minimum; r.payer = b; r.rule = 'zero';
      return;
    }
    r.share = { Y: share(r.line4.Y, r.combined), O: share(r.line4.O, r.combined) };
    var sB = r.share[b];
    r.direct = dB;
    r.reg11 = (r.sched.amount + add) * sB;                      // line 11B, SSR not applied (KRS 403.212(5)(a))
    r.regular = r.reg11 - dB;                                   // line 12B
    r.line11 = { A: (r.sched.amount + add) * r.share[a], B: (r.sched.amount + add) * sB };
    if (r.ssr) { r.ssr11 = r.schedB.amount + add * sB; r.ssrAmount = r.ssr11 - dB; }   // lines 7(I), 11B-12B with the SSR (KRS 403.212(5)(b))
    finish(r, a, b);
  }

  // CS-71.1 (R. 10/2024): Parent B has 100% of the combined adjusted income. Parent B's health premium comes off B's gross
  // income (KRS 403.211(7)(b)); the table is read at B's adjusted income (with or without the SSR it is the same row).
  function exception(r, a, b) {
    r.form = 'CS-71.1';
    r.line5B = Math.max(0, r.line1[b] - r.health[b] - r.maint[b] - r.line3[b]);
    if (r.line1[b] - r.health[b] - r.maint[b] - r.line3[b] < 0) r.flags.push('negative' + b);
    r.combined = r.line5B;
    r.share = {}; r.share[b] = 1; r.share[a] = 0;
    r.sched = table(r.combined, r.kids);
    r.above = !!r.sched.above;
    r.ssrThreshold = D.ssrThreshold[r.kids];
    r.ssr = r.line5B <= r.ssrThreshold;
    r.schedB = r.sched;
    if (r.health[a] > 0) r.flags.push('healthA71');
    var add = r.careTotal + r.health[a];                        // a premium paid by Parent A has no CS-71.1 line: added (our reading)
    r.line10 = r.sched.amount + add;
    r.direct = r.care[b];
    r.reg11 = r.line10;
    r.regular = r.line10 - r.care[b];                           // line 12B
    r.line11 = { A: 0, B: r.line10 };
    if (r.ssr) { r.ssr11 = r.reg11; r.ssrAmount = r.regular; }  // same lookup, same amount
    finish(r, a, b);
  }

  /* KRS 403.212(5)(c): "The obligated parent shall pay the lesser support amount" of the regular amount, the SSR amount and the
     shared parenting amount; KRS 403.2122(3)(c): the SSR and the credit "shall not be applied together". The credit is the
     chart percentage times the table amount "SSR not applied" (CS-71 line 15). With the credit there is no $60 minimum
     (KRS 403.212(6) "except as provided in KRS 403.2122(3)"), and a negative line 16B means Parent A pays Parent B.
     Without the credit, the $60 minimum is tested on line 11B, the obligation before the direct payments to providers (review
     11, M1): if those payments still bring line 12B to $0 or below, the CS-71 has no line for it and we show $0 (our reading).
     formAmount: what the form's own instructions give when they differ from the statute's "lesser" (CS-71 line 7 puts the SSR
     amount on 7C whenever the parent qualifies; the CS-71.1 skips the credit when the SSR applies). */
  function finish(r, a, b) {
    var amt;
    if (r.shared) {
      r.credit = r.pct * r.sched.amount;                        // line 15B
      r.sharedAmount = r.regular - r.credit;                    // line 16B
      amt = r.sharedAmount; r.rule = 'shared';
      if (r.ssr && r.ssrAmount < amt) { amt = r.ssrAmount; r.rule = 'ssr'; r.ssrChosen = true; r.flags.push('ssrBeatsShared'); }
      if (r.form === 'CS-71.1' && r.ssr) r.formAmount = Math.max(0, c2(r.regular));
    } else {
      var o11 = r.reg11; r.rule = 'regular';
      if (r.ssr && r.ssr11 < o11) { o11 = r.ssr11; r.rule = 'ssr'; r.ssrChosen = true; }
      if (o11 < D.minimum) { r.belowMinimum = o11; o11 = D.minimum; r.rule = r.rule === 'ssr' ? 'ssrMinimum' : 'minimum'; }
      r.line11final = o11;
      amt = o11 - r.direct;
      if (c2(amt) <= 0) { if (r.direct > 0) { r.directExceeds = c2(amt); r.rule = 'direct'; } amt = 0; }
      if (r.ssr && r.form === 'CS-71' && !r.ssrChosen) r.formAmount = Math.max(0, c2(Math.max(r.ssr11, D.minimum) - r.direct));
    }
    amt = c2(amt);
    if (r.formAmount !== undefined && r.formAmount === Math.abs(amt)) delete r.formAmount;
    if (amt < 0) { r.payer = a; r.amount = -amt; r.reversed = true; }
    else if (amt === 0) { r.payer = null; r.amount = 0; }
    else { r.payer = b; r.amount = amt; }
  }

  var api = { calc: calc, table: table, sharedPct: sharedPct, share: share, c2: c2, data: D };
  if (isNode) module.exports = api;
  else (root.SKCalc.states = root.SKCalc.states || {}).ky = api;
})(this);

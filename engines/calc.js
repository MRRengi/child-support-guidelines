/* Support Kept: shared calculation helpers. Works in the browser (window.SKCalc) and in node (tests/calc.test.js).
   Each state's guideline math is in its own file (tx.js, ca.js, fl.js...), which adds itself to SKCalc.states.
   Federal tax figures: IRS Rev. Proc. 2025-32 (2026 brackets and standard deduction, as amended by Public Law 119-21);
   Social Security wage base: SSA, 2026 ($184,500). */
(function (root) {
  'use strict';

  function cents(v) { return Math.round((v + (v >= 0 ? 1e-9 : -1e-9)) * 100) / 100; }
  function dollars(v) { return Math.round(v + (v >= 0 ? 1e-9 : -1e-9)); }
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function money(v, withCents) {
    return '$' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: withCents ? 2 : 0, maximumFractionDigits: withCents ? 2 : 0 });
  }

  // Federal ordinary income brackets: [upper bound, rate]. Rev. Proc. 2025-32 §4.01 (2026).
  var BRACKETS = {
    2026: {
      single: [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [640600, .35], [Infinity, .37]],
      mfj:    [[24800, .10], [100800, .12], [211400, .22], [403550, .24], [512450, .32], [768700, .35], [Infinity, .37]],
      hoh:    [[17700, .10], [67450, .12], [105700, .22], [201750, .24], [256200, .32], [640600, .35], [Infinity, .37]],
      mfs:    [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [384350, .35], [Infinity, .37]]
    }
  };
  // Rev. Proc. 2025-32 §4.14 (2026).
  var STANDARD_DEDUCTION = { 2026: { single: 16100, mfj: 32200, hoh: 24150, mfs: 16100 } };

  function federalTax(taxable, year, status) {
    var b = BRACKETS[year][status], owed = 0, lower = 0;
    taxable = Math.max(0, taxable);
    for (var i = 0; i < b.length; i++) {
      if (taxable <= lower) break;
      owed += (Math.min(taxable, b[i][0]) - lower) * b[i][1];
      lower = b[i][0];
    }
    return owed;
  }

  /* Take-home estimate for parents who only know their gross pay (the "gross pay" option on the calculators).
     Wages only, 2026 rules, the standard deduction, no other income, adjustments or itemized deductions.
     Federal: income tax (Rev. Proc. 2025-32), the child tax credit ($2,200 per child, $1,700 refundable, reduced $50 per
     $1,000 over $200,000; IRC §24 as amended by Public Law 119-21) and the earned income credit (Rev. Proc. 2025-32
     §4.06), for the children the parent claims. Refundable credits can make the federal figure negative (a refund).
     Social Security 6.2% up to $184,500 and Medicare 1.45% plus 0.9% over $200,000 (IRS Topic 751).
     California (opts.ca): Schedule X/Z, the $5,900/$11,800 standard deduction, the $158 personal and $491 dependent
     exemption credits (FTB Tax News, October 2026, "2026 Indexing"), and SDI 1.3% with no wage limit (EDD, 2026). */
  var PAYROLL = { ssRate: 0.062, ssWageBase: 184500, medicareRate: 0.0145, addlRate: 0.009, addlThreshold: 200000 };
  function payrollTax(annualWages) {
    var w = num(annualWages);
    return Math.min(w, PAYROLL.ssWageBase) * PAYROLL.ssRate + w * PAYROLL.medicareRate + Math.max(0, w - PAYROLL.addlThreshold) * PAYROLL.addlRate;
  }
  var EITC_2026 = { earned: [8680, 13020, 18290, 18290], max: [664, 4427, 7316, 8231], start: [10860, 23890, 23890, 23890] };
  var EITC_OUT = [0.0765, 0.1598, 0.2106, 0.2106];
  function eitc(w, kids) {   // single or head of household; earned income = AGI = wages
    var k = Math.min(3, kids), p = EITC_2026;
    var phaseIn = Math.min(p.max[k], p.max[k] / p.earned[k] * w);
    return Math.max(0, Math.min(phaseIn, p.max[k] - EITC_OUT[k] * Math.max(0, w - p.start[k])));
  }
  // refundable false: only the credit that reduces tax (no refund), as for Florida, where the earned income credit is a
  // deviation factor rather than income (Fla. Stat. §61.30(11)(a)8).
  function federalIncomeTax(annualWages, status, kids, year, refundable) {
    year = year || 2026; status = status === 'hoh' ? 'hoh' : 'single';
    if (refundable === undefined) refundable = true;
    var w = num(annualWages), k = Math.round(num(kids));
    var t = federalTax(w - STANDARD_DEDUCTION[year][status], year, status);
    var cut = Math.ceil(Math.max(0, w - 200000) / 1000) * 50;
    var ctc = Math.max(0, 2200 * k - cut), nonref = Math.min(ctc, t);
    if (!refundable) return t - nonref;
    var actc = Math.min(1700 * k, ctc - nonref, 0.15 * Math.max(0, w - 2500));
    return t - nonref - actc - eitc(w, k);
  }
  var CA_2026 = {
    single: [[11456, .01], [27157, .02], [42861, .04], [59498, .06], [75197, .08], [384109, .093], [460927, .103], [768213, .113], [Infinity, .123]],
    hoh:    [[22927, .01], [54316, .02], [70018, .04], [86654, .06], [102356, .08], [522385, .093], [626864, .103], [1044771, .113], [Infinity, .123]],
    std: { single: 5900, hoh: 11800 }, personal: 158, dependent: 491, sdi: 0.013 };
  function caIncomeTax(annualWages, status, kids) {
    status = status === 'hoh' ? 'hoh' : 'single';
    var w = num(annualWages), taxable = Math.max(0, w - CA_2026.std[status]), b = CA_2026[status], owed = 0, lower = 0;
    for (var i = 0; i < b.length && taxable > lower; i++) { owed += (Math.min(taxable, b[i][0]) - lower) * b[i][1]; lower = b[i][0]; }
    if (taxable > 1000000) owed += 0.01 * (taxable - 1000000);   // Behavioral Health Services Tax
    return Math.max(0, owed - CA_2026.personal - CA_2026.dependent * Math.round(num(kids)));
  }
  function estimateNetMonthly(grossMonthly, status, kids, opts) {
    var annual = num(grossMonthly) * 12, ca = opts && opts.ca;
    var fed = federalIncomeTax(annual, status, kids, 2026, !(opts && opts.refundable === false)), fica = payrollTax(annual);
    var state = ca ? caIncomeTax(annual, status, kids) : 0, sdi = ca ? annual * CA_2026.sdi : 0;
    return { federal: fed / 12, fica: fica / 12, state: state / 12, sdi: sdi / 12, net: (annual - fed - fica - state - sdi) / 12 };
  }

  function inWords(amount) {
    var ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
      'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    var tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    function under1000(x) {
      var s = '';
      if (x >= 100) { s += ones[Math.floor(x / 100)] + ' hundred'; x %= 100; if (x) s += ' '; }
      if (x >= 20) { s += tens[Math.floor(x / 10)]; if (x % 10) s += '-' + ones[x % 10]; }
      else if (x) s += ones[x];
      return s;
    }
    amount = Math.abs(amount);
    var d = Math.floor(amount + 1e-9), c = Math.round((amount - d) * 100);
    if (c === 100) { d += 1; c = 0; }
    var words;
    if (d >= 1e15) return 'Amount too large to write out';
    if (d === 0) words = 'zero';
    else {
      var parts = [], scales = [[1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million'], [1e3, ' thousand'], [1, '']], left = d;
      scales.forEach(function (sc) { var n = Math.floor(left / sc[0]); left %= sc[0]; if (n) parts.push(under1000(n) + sc[1]); });
      words = parts.join(' ');
    }
    words = words.charAt(0).toUpperCase() + words.slice(1);
    return words + ' and ' + (c < 10 ? '0' : '') + c + '/100 dollars';
  }

  var api = { cents: cents, dollars: dollars, num: num, money: money, inWords: inWords,
    federalTax: federalTax, payrollTax: payrollTax, federalIncomeTax: federalIncomeTax, caIncomeTax: caIncomeTax, eitc: eitc, estimateNetMonthly: estimateNetMonthly, BRACKETS: BRACKETS, STANDARD_DEDUCTION: STANDARD_DEDUCTION, states: {} };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SKCalc = api;
})(this);

// Ported from supportkept.com tests/calc.test.js (its helpers section) at commit 6307133 by scripts/port-suites.mjs.
// Runs against this package (dist/index.cjs). Run all suites with: node --test
// Unit tests for the calculators. Run: node tests/calc.test.js
// Expected values come from the primary sources cited on each page (statute text, official schedules, worksheets and
// tax tables) or are worked by hand from that text, step by step, in the comments. Never from our own code's output.
const assert = require('assert');
const c = require('../../dist/index.cjs').helpers;
let n = 0;
function eq(actual, expected, msg, tol = 0.005) { n++; assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected}`); }
function is(actual, expected, msg) { n++; assert.strictEqual(actual, expected, `${msg}: got ${actual}, expected ${expected}`); }

// ---------- Shared helpers ----------
is(c.inWords(1234.5), 'One thousand two hundred thirty-four and 50/100 dollars', 'inWords');
is(c.inWords(350000000000), 'Three hundred fifty billion and 00/100 dollars', 'inWords billions');
is(c.inWords(1234567890123.45), 'One trillion two hundred thirty-four billion five hundred sixty-seven million eight hundred ninety thousand one hundred twenty-three and 45/100 dollars', 'inWords trillions');
is(c.inWords(1e15), 'Amount too large to write out', 'inWords too large');
// 2026 federal tax, single, $50,000 wages: taxable 50,000 - 16,100 = 33,900; 10% of 12,400 + 12% of 21,500 = 1,240 + 2,580 = 3,820
eq(c.federalIncomeTax(50000, 'single', 0), 3820, 'federal tax single 50k');
// with one child: 3,820 - 2,200 child tax credit = 1,620, minus the earned income credit still left at $50,000:
// 4,427 - 15.98% x (50,000 - 23,890) = 254.622 -> 1,365.378
eq(c.federalIncomeTax(50000, 'single', 1), 1365.378, 'federal tax single 50k, 1 child');
// $20,000 head of household, 2 children: tax on 20,000 - 24,150 = 0; child tax credit all refundable up to
// min(3,400, 4,400, 15% x 17,500 = 2,625) = 2,625; EITC max 7,316 (20,000 is under the 23,890 phase-out start) -> -9,941
eq(c.federalIncomeTax(20000, 'hoh', 2), -9941, 'federal refundable credits HOH 20k, 2 children');
// California 2026, single $60,000: taxable 54,100 -> 1,056.74 + 6% x (54,100 - 42,861) = 1,731.08; minus $158 = 1,573.08
eq(c.caIncomeTax(60000, 'single', 0), 1573.08, 'CA tax single 60k');
// HOH $60,000, 1 child: taxable 48,200 -> 229.27 + 2% x (48,200 - 22,927) = 734.73; minus 158 + 491 = 85.73
eq(c.caIncomeTax(60000, 'hoh', 1), 85.73, 'CA tax HOH 60k, 1 child');
// head of household $50,000: taxable 25,850; 10% of 17,700 + 12% of 8,150 = 1,770 + 978 = 2,748
eq(c.federalIncomeTax(50000, 'hoh', 0), 2748, 'federal tax HOH 50k');
// FICA $50,000: 7.65% = 3,825; $250,000: 6.2% x 184,500 + 1.45% x 250,000 + 0.9% x 50,000 = 11,439 + 3,625 + 450
eq(c.payrollTax(50000), 3825, 'FICA 50k');
eq(c.payrollTax(250000), 15514, 'FICA 250k');

console.log(`ok: ${n} checks passed`);

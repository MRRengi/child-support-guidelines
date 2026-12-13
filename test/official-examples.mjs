// The official examples behind the tests: each entry is one worked example printed by the state (guideline text, rule
// commentary, worksheet instructions or the agency's own guide or FAQ), or a set of saved runs of the state's own online
// calculator. `from` and `to` are text of the lines that open and close its block in test/suites/<state>.suite.cjs, where
// the quotes and the arithmetic are written out. test/official.test.mjs fails if a block is missing or has no passing check.
// `count` is the number of printed examples in a block that holds more than one. kind: 'printed' | 'calculator'.
const RI_RESULTS = ['$148', '$613.18', '$613.50', '$490.80', '$1,215 (line 6)', '$865.74', '$1,628', '$423.94', '$3,379'];

export const OFFICIAL = [
  // Alaska
  { state: 'ak', id: 'AK-1', kind: 'printed', source: 'Commentary to Civil Rule 90.3, V.E (sample hybrid custody calculation)', result: '$15,210 a year', from: '---------- Official: Commentary V.E', to: '---------- Official: Commentary XI.B' },
  { state: 'ak', id: 'AK-2', kind: 'printed', source: 'Commentary to Civil Rule 90.3, XI.B (third-party custody)', result: '$4,950 and $9,900 a year', from: '---------- Official: Commentary XI.B', to: '---------- Official method: Commentary V.D' },
  { state: 'ak', id: 'AK-3', kind: 'printed', source: 'Prior Child Deduction chart, Example 2 (custodial parent)', result: '$3,240', from: '// Example 2, custodial parent', to: '// Shared example 1' },
  { state: 'ak', id: 'AK-4', kind: 'printed', source: 'Prior Child Deduction chart, shared example 1', result: '$3,360', from: '// Shared example 1', to: '// Shared example 2' },
  { state: 'ak', id: 'AK-5', kind: 'printed', source: 'Prior Child Deduction chart, shared example 2', result: '$6,000, $0 in-kind', from: '// Shared example 2', to: '// Example 1, non-custodial parent' },
  { state: 'ak', id: 'AK-6', kind: 'printed', source: 'Prior Child Deduction chart, Example 1 (non-custodial parent)', result: '$5,000', from: '// Example 1, non-custodial parent', to: '// Prior children with the parent less than 30%' },
  { state: 'ak', id: 'AK-7', kind: 'printed', source: 'Child Support Services Division FAQ (percentage step)', result: '$200 a month', from: "---------- Official: the division's FAQ", to: "---------- Official: the division's Guideline Calculator" },
  { state: 'ak', id: 'AK-R', kind: 'calculator', runs: 1, source: "Division's former Guideline Calculator, tax year 2018 (saved result page)", result: '$15,591.78 and $21,048.91 a year', from: "---------- Official: the division's Guideline Calculator", to: '---------- Hand-worked: the page' },
  // Alabama
  { state: 'al', id: 'AL-R', kind: 'calculator', runs: 2, source: 'AOC Excel worksheets for Forms CS-42 and CS-42-S (results saved in the two workbooks, every line reproduced)', result: '$186 (CS-42); $2 (CS-42-S)', from: '---------- AL-O1', to: '---------- Hand-worked cases' },
  // Arkansas
  { state: 'ar', id: 'AR-1', kind: 'printed', source: 'Administrative Order No. 10, Forms Addendum sample calculation', result: '$412', from: '---------- AR-O1', to: '---------- Hand-worked cases' },
  // Arizona
  { state: 'az', id: 'AZ-1', kind: 'printed', source: 'Guidelines III.B.2.b (child age 12 or over)', result: '$504', from: '// III.B.2.b', to: '// III.B.2.c' },
  { state: 'az', id: 'AZ-2', kind: 'printed', source: 'Guidelines III.B.2.c (one of three children 12 or over)', result: '$837', from: '// III.B.2.c', to: '// IV Cameron/Pat' },
  { state: 'az', id: 'AZ-3', kind: 'printed', source: 'Guidelines IV (Cameron and Pat, income shares)', result: '60%', from: '// IV Cameron/Pat', to: '// II.B.2.d' },
  { state: 'az', id: 'AZ-4', kind: 'printed', source: 'Guidelines II.B.2.d (other child at home)', result: '$2,426', from: '// II.B.2.d', to: '// II.B.2.f Ex.1' },
  { state: 'az', id: 'AZ-5', kind: 'printed', source: 'Guidelines II.B.2.f, Example 1 (multiple families)', result: '$210.50', from: '// II.B.2.f Ex.1', to: '// II.B.2.f Ex.2' },
  { state: 'az', id: 'AZ-6', kind: 'printed', source: 'Guidelines II.B.2.f, Example 2', result: '$458', from: '// II.B.2.f Ex.2', to: '---------- Rounding the calculator uses' },
  { state: 'az', id: 'AZ-7', kind: 'printed', source: 'Guidelines V.E.1 (Taylor and Kennedy, equal time)', result: '$203', from: '// V.E.1', to: '// V.E.2' },
  { state: 'az', id: 'AZ-8', kind: 'printed', source: 'Guidelines V.E.2 (Hayden and Sasha, insurance)', result: '$53', from: '// V.E.2', to: '// V.D Charlie' },
  { state: 'az', id: 'AZ-9', kind: 'printed', source: 'Guidelines V.D (Charlie and Drew, 110 days)', result: '$707 printed; $703 with unrounded shares, as the official calculator', from: '// V.D Charlie', to: '// V.F Parker' },
  { state: 'az', id: 'AZ-10', kind: 'printed', source: 'Guidelines V.F (Parker and Logan, split)', result: '$159', from: '// V.F Parker', to: '// VIII.D.3' },
  { state: 'az', id: 'AZ-11', kind: 'printed', source: 'Guidelines VIII.D.3 (Dakota and Alex, self-support reserve)', result: '$0', from: '// VIII.D.3', to: '// X.A.2.a.i' },
  { state: 'az', id: 'AZ-12', kind: 'printed', source: 'Guidelines X.A.2.a.i (Rory and Finley)', result: '$448 printed; $450 as the official calculator', from: '// X.A.2.a.i', to: '// X.A.2.a.ii' },
  { state: 'az', id: 'AZ-13', kind: 'printed', source: 'Guidelines X.A.2.a.ii (Quinn and Billie)', result: '$121.50 printed; $119 as the official calculator', from: '// X.A.2.a.ii', to: '// X.A.2.b.i' },
  { state: 'az', id: 'AZ-14', kind: 'printed', source: 'Guidelines X.A.2.b.i (Leslie and Jamie)', result: '$89 printed; $122 under revised V.D', from: '// X.A.2.b.i', to: '// X.A.2.b.ii' },
  { state: 'az', id: 'AZ-15', kind: 'printed', source: 'Guidelines X.A.2.b.ii (Reese and Blake)', result: '$90 printed; $150 under revised V.D', from: '// X.A.2.b.ii', to: '// XII.C' },
  { state: 'az', id: 'AZ-16', kind: 'printed', source: 'Guidelines XII.C (third-party caregiver)', result: '$680 and $453', from: '// XII.C', to: '---------- Edges' },
  // California
  { state: 'ca', id: 'CA-1', kind: 'printed', source: 'Cal. Fam. Code 4055(b)(3), the statute\'s K example', result: 'K = 0.21', from: "// The statute's own example", to: '// Judicial Council, Invitation to Comment SP26-01, Exhibit 23' },
  { state: 'ca', id: 'CA-2', kind: 'printed', source: 'Judicial Council, Invitation to Comment SP26-01, Exhibit 23', result: '$1,200', from: '// Judicial Council, Invitation to Comment SP26-01, Exhibit 23', to: '// SP26-01, Exhibit 24' },
  { state: 'ca', id: 'CA-3', kind: 'printed', source: 'Judicial Council, Invitation to Comment SP26-01, Exhibit 24 (low-income adjustment)', result: '$488, less up to $71', from: '// SP26-01, Exhibit 24', to: '// At the threshold exactly' },
  // District of Columbia
  { state: 'dc', id: 'DC-R', kind: 'calculator', runs: 56, source: "OAG DC Guideline Calculator, 56 runs saved 2026-11-15 (53 to the dollar; in 3 the guideline's 35% limit applies and the calculator's figure is returned as calcNoCap)", result: 'monthly amount, adjusted gross incomes, schedule amount', from: '---------- Every saved run of the OAG DC Guideline Calculator', to: '---------- Hand-worked cases' },
  // Delaware
  { state: 'de', id: 'DE-R', kind: 'calculator', runs: 40, source: "Family Court's Excel calculation (2026 workbook), 40 runs saved 2026-11-15 (every worksheet line for both parents; 2 runs worked from Rule 502(b)(2))", result: 'each worksheet line, both parents', from: "---------- The 40 runs of the Family Court's Excel calculation", to: "---------- The page's inputs" },
  // Georgia
  { state: 'ga', id: 'GA-1', kind: 'printed', source: 'Child Support Commission, Parenting Time Formula Tool V2.0 example', result: '$120.66 adjustment', from: '---------- Official example GA-O1', to: '---------- Official examples GA-O4 and GA-O5' },
  { state: 'ga', id: 'GA-2', kind: 'printed', source: 'Child Support Commission, "Changes to the Georgia Child Support Calculator, effective 01/01/2026", Ex. 1', result: '$414.11', from: '// Ex. 1, p. 1-2', to: '// Ex. 2, p. 3' },
  { state: 'ga', id: 'GA-3', kind: 'printed', source: 'Child Support Commission, same document, Ex. 2 (low-income adjustment)', result: '$152.00 and $239.69', from: '// Ex. 2, p. 3', to: '---------- CSC FAQ examples' },
  { state: 'ga', id: 'GA-4', kind: 'printed', source: 'Child Support Commission FAQ #19', result: '$75.81 and $99.19', from: '// FAQ #19', to: '// FAQ #14' },
  { state: 'ga', id: 'GA-5', kind: 'printed', source: 'Child Support Commission FAQ #14', result: '$100', from: '// FAQ #14', to: '---------- Self-employment tax' },
  // Iowa
  { state: 'ia', id: 'IA-R', kind: 'calculator', runs: 51, source: "Iowa HHS Child Support Services estimator, 51 runs saved 2026-11-12 (support, cash medical support and each parent's taxes, all reproduced)", result: 'equal in every run', from: '---------- The 51 estimator runs', to: '---------- Derived examples' },
  // Idaho
  { state: 'id', id: 'ID-1', kind: 'printed', source: 'I.R.F.L.P. 120(i)(3)(B)', result: '$709; the payer pays $506', from: '---------- Official example 1: Rule 120(i)(3)(B)', to: '---------- Official example 2: endnote 3' },
  { state: 'id', id: 'ID-2', kind: 'printed', source: 'I.R.F.L.P. 120, endnote 3 (Bob)', result: '$312; $1,488', from: '---------- Official example 2: endnote 3', to: '---------- Shared custody threshold' },
  // Indiana
  { state: 'in', id: 'IN-1', kind: 'printed', source: 'Guideline 3C commentary (prior-born child)', result: '$68 and $88', from: '// Guideline 3C commentary example', to: '// Guideline 6 official example' },
  { state: 'in', id: 'IN-2', kind: 'printed', source: 'Guideline 6 commentary (parenting time credit at 56, 120 and 180 overnights)', result: '$28.95, $134.94, $206.95', from: '// Guideline 6 official example', to: '// Table PT edges' },
  { state: 'in', id: 'IN-3', kind: 'printed', count: 2, source: 'Guideline 3C commentary (subsequent children credits)', result: '$48.50 and $19.50', from: '// Indiana Guideline 3C commentary', to: '// Note 10' },
  // Kentucky
  { state: 'ky', id: 'KY-R', kind: 'calculator', runs: 13, source: 'Kentucky child support estimator, 13 runs saved 2026-11-11 (all reproduced to the cent)', result: 'equal in every run', from: "---------- The state's online estimator, 13 runs", to: 'console.log(`ok:' },
  // Maine
  { state: 'me', id: 'ME-1', kind: 'printed', source: 'Child Support Worksheet FM-040 instructions (table before February 13, 2023)', result: '$108', from: '// FM-040 instructions', to: '// 2022 review' },
  { state: 'me', id: 'ME-2', kind: 'printed', source: 'Department\'s Review of the Maine Child Support Guidelines, November 2022 (table before 2023)', result: '$91 a week', from: '// 2022 review', to: '---------- Hand-worked cases on today' },
  // Missouri
  { state: 'mo', id: 'MO-1', kind: 'printed', count: 2, source: 'Form No. 14 Directions, Exhibits 1 and 2 (split custody)', result: '$402 a month net', from: '---------- Official example: Directions Exhibits 1 and 2', to: '---------- Official example: child care tax credit' },
  { state: 'mo', id: 'MO-2', kind: 'printed', source: 'Form No. 14 Directions, Line 6a Comment B (child care tax credit worksheet)', result: '$155.00 credit, $495.00', from: '---------- Official example: child care tax credit', to: '---------- Official example: health insurance proration' },
  { state: 'mo', id: 'MO-3', kind: 'printed', source: 'Form No. 14 Directions, Line 6c example B (health insurance proration)', result: '$100.00', from: '---------- Official example: health insurance proration', to: '---------- Official example: third-party custody' },
  { state: 'mo', id: 'MO-4', kind: 'printed', source: 'Form No. 14 Directions, third-party custody (pp. 39-40)', result: '$132 and $168', from: '---------- Official example: third-party custody', to: '---------- MO-D1' },
  // North Dakota
  { state: 'nd', id: 'ND-1', kind: 'printed', source: 'Department of Health and Human Services, IC-CO-15-01', result: '$676, $1,075, difference $399', from: '---------- OFFICIAL EXAMPLE: the Department\'s IC-CO-15-01', to: '---------- Role swap' },
  // Nebraska
  { state: 'ne', id: 'NE-1', kind: 'printed', source: 'Neb. Ct. R. 4-206 to 4-208', result: '$534 and $178; $431.25 and $290.25', from: '---------- Official example, §§ 4-206 to 4-208', to: '---------- Official example, § 4-203(C)' },
  { state: 'ne', id: 'NE-2', kind: 'printed', source: 'Neb. Ct. R. 4-203(C) (above $20,000; the printed $4,282 has an arithmetic slip, $3,282 tested)', result: '$3,282; 85% = $2,790', from: '---------- Official example, § 4-203(C)', to: '---------- Official example, Worksheet 6' },
  { state: 'ne', id: 'NE-3', kind: 'printed', source: 'Worksheet 6 (child care credit)', result: '$337.50', from: '---------- Official example, Worksheet 6', to: '---------- Tax estimate' },
  // New Mexico
  { state: 'nm', id: 'NM-R', kind: 'calculator', runs: 34, source: "New Mexico courts' calculator, 34 runs saved 2026-11-12 (28 to the cent; 6 worked from the statute, the calculator's figure rebuilt in test/official-figures.test.mjs)", result: 'equal, or the difference shown', from: '---------- The 34 official calculator runs', to: '---------- Edges the law names' },
  // New York
  { state: 'ny', id: 'NY-1', kind: 'printed', source: 'OTDA-commissioned 2023 guideline review, Exhibit 21 (an illustration, not law)', result: '$692.63 a month', from: '---------- Exhibit 21, OTDA 2023 guideline review', to: '---------- Low-income boundaries' },
  // Pennsylvania
  { state: 'pa', id: 'PA-1', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-1(a)(3)(i), Example 1', result: '$1,150', from: '// 1910.16-1 (a)(3)(i) Example 1', to: '// 1910.16-1 (a)(3)(i) Example 2' },
  { state: 'pa', id: 'PA-2', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-1(a)(3)(i), Example 2', result: '$1,217 and $877', from: '// 1910.16-1 (a)(3)(i) Example 2', to: '// 1910.16-2 (b) Example 1' },
  { state: 'pa', id: 'PA-3', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-2(b), Example 1 (child\'s benefit)', result: '$0; $694', from: '// 1910.16-2 (b) Example 1', to: '// 1910.16-2 (b) Example 2' },
  { state: 'pa', id: 'PA-4', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-2(b), Example 2', result: '$705', from: '// 1910.16-2 (b) Example 2', to: '// 1910.16-4 (c) Example 1' },
  { state: 'pa', id: 'PA-5', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-4(c), Example 1 (shared custody)', result: '$1,137', from: '// 1910.16-4 (c) Example 1', to: '// 1910.16-4 (c) Example 2' },
  { state: 'pa', id: 'PA-6', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-4(c), Example 2 (equal time)', result: '$150', from: '// 1910.16-4 (c) Example 2', to: '// 1910.16-4 (c) Example 3' },
  { state: 'pa', id: 'PA-7', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-4(c), Example 3 (equal time)', result: '$250', from: '// 1910.16-4 (c) Example 3', to: '// 1910.16-4 (d)(1) Example 1' },
  { state: 'pa', id: 'PA-8', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-4(d)(1), Example 1 (split custody)', result: '$1,189 and $391 ($392 printed)', from: '// 1910.16-4 (d)(1) Example 1', to: '// 1910.16-4 (d)(1) Example 2' },
  { state: 'pa', id: 'PA-9', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-4(d)(1), Example 2', result: '$166 ($165 printed)', from: '// 1910.16-4 (d)(1) Example 2', to: '// 1910.16-4 (d)(2) Example 3' },
  { state: 'pa', id: 'PA-10', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-4(d)(2), Example 3', result: '$344', from: '// 1910.16-4 (d)(2) Example 3', to: '// 1910.16-4 (d)(2) Examples 1-2' },
  { state: 'pa', id: 'PA-11', kind: 'printed', count: 2, source: 'Pa.R.Civ.P. 1910.16-4(d)(2), Examples 1 and 2 (averaged time)', result: '35%; 43.33%', from: '// 1910.16-4 (d)(2) Examples 1-2', to: '// 1910.16-6 (a)(1)(i)' },
  { state: 'pa', id: 'PA-12', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-6(a)(1)(i) (child care)', result: '$1,304', from: '// 1910.16-6 (a)(1)(i)', to: '// 1910.16-6 (b)(1)-(b)(2)' },
  { state: 'pa', id: 'PA-13', kind: 'printed', count: 2, source: 'Pa.R.Civ.P. 1910.16-6(b)(1)-(b)(2), Examples 1 and 2 (premium allocation)', result: '$120; $50', from: '// 1910.16-6 (b)(1)-(b)(2)', to: '// 1910.16-7 (a):' },
  { state: 'pa', id: 'PA-14', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-7(a) (multiple families)', result: '$1,152', from: '// 1910.16-7 (a):', to: '// 1910.16-7 (b)(1) Example 1' },
  { state: 'pa', id: 'PA-15', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-7(b)(1), Example 1', result: '$2,934, over 50%', from: '// 1910.16-7 (b)(1) Example 1', to: '// (b)(1) Example 2' },
  { state: 'pa', id: 'PA-16', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-7(b)(1), Example 2', result: 'total $1,245', from: '// (b)(1) Example 2', to: '// (b)(1) Example 3' },
  { state: 'pa', id: 'PA-17', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-7(b)(1), Example 3', result: '$346 each', from: '// (b)(1) Example 3', to: '// (c) Example 1' },
  { state: 'pa', id: 'PA-18', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-7(c), Example 1', result: '$1,106', from: '// (c) Example 1', to: '// (c) Example 2' },
  { state: 'pa', id: 'PA-19', kind: 'printed', source: 'Pa.R.Civ.P. 1910.16-7(c), Example 2', result: '$122.50 each', from: '// (c) Example 2', to: '---------- Edges the rules name' },
  // Rhode Island
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({ state: 'ri', id: `RI-${k}`, kind: 'printed', source: `Family Court Administrative Order 2023-02, Exhibit ${k}${k === 6 ? '(a)/(b)' : ''}`, result: RI_RESULTS[k - 1], from: `---------- Exhibit ${k}${k === 6 ? '(a)/(b)' : ''}:`, to: k < 9 ? `---------- Exhibit ${k + 1}${k + 1 === 6 ? '(a)/(b)' : ''}:` : "// AO 2012-05's high-income example" })),
  { state: 'ri', id: 'RI-10', kind: 'printed', source: 'Family Court Administrative Order 2012-05 (high-income example, 2007 schedule)', result: '$3,285.60', from: "// AO 2012-05's high-income example", to: '---------- Edges' },
  // South Carolina
  { state: 'sc', id: 'SC-R', kind: 'calculator', runs: 20, source: 'SC DSS online calculator, 20 runs saved 2026-11-11 (each difference from the regulation explained)', result: 'equal, or the difference shown', from: '---------- DSS online calculator runs', to: '---------- SC-D1' },
  // South Dakota
  { state: 'sd', id: 'SD-R', kind: 'calculator', runs: 34, source: "DSS child support obligation calculator, 34 runs saved 2026-11-15 (27 equal; 5 worked from the statute, the calculator's figure rebuilt; 2 refused by the calculator)", result: 'equal, or the difference shown', from: '---------- The 34 DSS calculator runs', to: '---------- DERIVED cases' },
  // Tennessee
  { state: 'tn', id: 'TN-1', kind: 'printed', source: 'Tenn. Comp. R. & Regs. 1240-02-04-.04(7)(b)4 (average days)', result: '94', from: '// 1. .04(7)(b)4', to: '// 2. .08(2)(c)4(ii)(I)' },
  { state: 'tn', id: 'TN-2', kind: 'printed', source: '1240-02-04-.08(2)(c)4(ii)(I)', result: '158', from: '// 2. .08(2)(c)4(ii)(I)', to: '// 3. .08(2)(c)4(ii)(II)' },
  { state: 'tn', id: 'TN-3', kind: 'printed', source: '1240-02-04-.08(2)(c)4(ii)(II) (split parenting)', result: '113', from: '// 3. .08(2)(c)4(ii)(II)', to: '// 4. .04(7)(h)4:' },
  { state: 'tn', id: 'TN-4', kind: 'printed', source: '1240-02-04-.04(7)(h)4 (parenting time credit, 94 days)', result: '$587.94', from: '// 4. .04(7)(h)4:', to: '// 5. .04(7)(h)4(v)' },
  { state: 'tn', id: 'TN-5', kind: 'printed', source: '1240-02-04-.04(7)(h)4(v) (shaded area)', result: 'not shaded', from: '// 5. .04(7)(h)4(v)', to: '// 6. .04(7)(i)' },
  { state: 'tn', id: 'TN-6', kind: 'printed', source: '1240-02-04-.04(7)(i) (68 days)', result: '$1,203.29', from: '// 6. .04(7)(i)', to: '// 7. .08(2)(c)6' },
  { state: 'tn', id: 'TN-7', kind: 'printed', source: '1240-02-04-.08(2)(c)6 (line 5a, 65 days)', result: '$6.58', from: '// 7. .08(2)(c)6', to: '// 8. .08(2)(c)5(v)' },
  { state: 'tn', id: 'TN-8', kind: 'printed', source: '1240-02-04-.08(2)(c)5(v) (145 days)', result: '$364.38', from: '// 8. .08(2)(c)5(v)', to: '// 9. .08(2)(c)5(iii)' },
  { state: 'tn', id: 'TN-9', kind: 'printed', source: '1240-02-04-.08(2)(c)5(iii) (equal-time child)', result: '$400 and $800', from: '// 9. .08(2)(c)5(iii)', to: '---------- DHS Guide examples' },
  { state: 'tn', id: 'TN-10', kind: 'printed', source: 'DHS, A Guide to Tennessee\'s Child Support Worksheet: gross income', result: '$1,950; $3,986.67', from: '// 1. Gross income', to: '// 2. In-home credit' },
  { state: 'tn', id: 'TN-11', kind: 'printed', source: 'DHS Guide: in-home credit', result: '$375', from: '// 2. In-home credit', to: '// 3. Not-in-home' },
  { state: 'tn', id: 'TN-12', kind: 'printed', source: 'DHS Guide: not-in-home credit, Example 1', result: '$200', from: '// 3. Not-in-home', to: '// 4. Example 2' },
  { state: 'tn', id: 'TN-13', kind: 'printed', source: 'DHS Guide: not-in-home credit, Example 2', result: '$225', from: '// 4. Example 2', to: '// 5. AGI' },
  { state: 'tn', id: 'TN-14', kind: 'printed', source: 'DHS Guide: adjusted gross income', result: '$1,641', from: '// 5. AGI', to: '// 6. PI' },
  { state: 'tn', id: 'TN-15', kind: 'printed', source: 'DHS Guide: percentage of income', result: '39% and 61%', from: '// 6. PI', to: '// 7. Increase' },
  { state: 'tn', id: 'TN-16', kind: 'printed', source: 'DHS Guide: parenting time increase', result: '$608.22', from: '// 7. Increase', to: '// 8. Credit' },
  { state: 'tn', id: 'TN-17', kind: 'printed', source: 'DHS Guide: parenting time credit', result: '$386.30', from: '// 8. Credit', to: '// 9. Variance' },
  { state: 'tn', id: 'TN-18', kind: 'printed', source: 'DHS Guide: significant variance', result: '$636.65 and $861.35', from: '// 9. Variance', to: '// 10. Extraordinary' },
  { state: 'tn', id: 'TN-19', kind: 'printed', source: 'DHS Guide: extraordinary education', result: '$1,488 printed; $1,489 with the rule\'s rounding', from: '// 10. Extraordinary', to: '// 11. Average days' },
  { state: 'tn', id: 'TN-20', kind: 'printed', source: 'DHS Guide: average days', result: '136; 163; 112', from: '// 11. Average days', to: '---------- Parenting time thresholds' },
  // Texas
  { state: 'tx', id: 'TX-1', kind: 'printed', count: 4, source: 'Attorney General, 2026 Tax Charts, footnote examples (employed $72,000 and $132,000 a year; self-employed $72,000 and $201,600)', result: '$584.17, $1,701.17, $687.08 / $160.69 / $490.91, $1,906.50 / $449.93', from: "// The charts' own worked examples", to: '// The minimum-wage row' },
  // Utah
  { state: 'ut', id: 'UT-R', kind: 'calculator', runs: 45, source: 'Office of Recovery Services calculator, 45 worksheets saved 2026-11-12 (every line read, all reproduced)', result: 'equal in every run', from: '---------- The 45 official calculator runs', to: '---------- Hand-worked cases' },
  // Vermont
  { state: 'vt', id: 'VT-1', kind: 'printed', source: 'Office of Child Support, "Economic Basis of Updated Child Support Tables for Vermont" (2023), pp. 2-3 (tables before 2024)', result: '$69 a month', from: '---------- Official example 1: the 2023 review', to: '---------- Official example 2' },
  { state: 'vt', id: 'VT-R', kind: 'calculator', runs: 43, source: 'Office of Child Support online calculator, 43 runs saved 2026-11-15 (35 to the cent; 8 differences explained)', result: 'equal, or the difference shown', from: '---------- Official example 2', to: '---------- Hand-worked cases on today' },
  // Washington
  { state: 'wa', id: 'WA-1', kind: 'printed', count: 3, source: 'Washington State Child Support Schedule, Instructions 06/2026 (WA-O2, WA-O3, WA-O4)', result: '48.4% / 51.6%; $829.73; $606', from: '// WA-O2/WA-O3', to: '// WA-O1:' },
  { state: 'wa', id: 'WA-2', kind: 'printed', source: 'Instructions 06/2026 (WA-O1)', result: '$1,988', from: '// WA-O1:', to: '// WA-O5:' },
  { state: 'wa', id: 'WA-3', kind: 'printed', source: 'Instructions 06/2026 (WA-O5)', result: '$404', from: '// WA-O5:', to: '// WA-O6:' },
  { state: 'wa', id: 'WA-4', kind: 'printed', source: 'Instructions 06/2026 (WA-O6)', result: '$1,106 available', from: '// WA-O6:', to: '// WA-O7:' },
  { state: 'wa', id: 'WA-5', kind: 'printed', source: 'Instructions 06/2026 (WA-O7)', result: '$532.40 and $567.60', from: '// WA-O7:', to: '// WA-O8:' },
  { state: 'wa', id: 'WA-6', kind: 'printed', source: 'Instructions 06/2026 (WA-O8)', result: '$1,310.67 and $1,397.33', from: '// WA-O8:', to: '---------- DERIVED cases' },
  // Wisconsin
  { state: 'wi', id: 'WI-1', kind: 'printed', source: 'Wis. Admin. Code DCF 150.035(1) note (shared placement)', result: '$375', from: '---------- WI-O1:', to: '---------- WI-O2:' },
  { state: 'wi', id: 'WI-2', kind: 'printed', source: 'DCF 150.035 equivalent care note (its subtraction slip is shown and the correct figure tested)', result: '$356.25', from: '---------- WI-O2:', to: '---------- WI-O3:' },
  { state: 'wi', id: 'WI-3', kind: 'printed', source: 'DCF 150.03(5)(b) note (child\'s Social Security benefit)', result: 'benefit credited', from: '---------- WI-O3:', to: '---------- WI-O4:' },
  { state: 'wi', id: 'WI-4', kind: 'printed', source: 'DCF 150.04(1) note (serial family)', result: '$325.12 printed for 325.125', from: '---------- WI-O4:', to: '---------- WI-O5:' },
  { state: 'wi', id: 'WI-5', kind: 'printed', source: 'DCF 150.04(3) note (split placement)', result: '$386.80', from: '---------- WI-O5:', to: '---------- WI-O6:' },
  { state: 'wi', id: 'WI-6', kind: 'printed', source: 'DCF 150.04(6)(b) note (split and shared combined)', result: 'offset as printed', from: '---------- WI-O6:', to: '---------- WI-O7:' },
  { state: 'wi', id: 'WI-7', kind: 'printed', source: 'DCF 150.04(6)(c) note (shared placement and serial family)', result: '$1,660 x 25% = $415, then shared', from: '---------- WI-O7:', to: '---------- WI-O8:' },
  { state: 'wi', id: 'WI-8', kind: 'printed', source: 'DCF Worksheets and Calculators page, high-income example', result: '$3,075', from: '---------- WI-O8:', to: '---------- WI-O9:' },
  { state: 'wi', id: 'WI-9', kind: 'printed', source: 'DCF Worksheets and Calculators page, serial-family example', result: '$318.75', from: '---------- WI-O9:', to: '---------- WI-O10:' },
  { state: 'wi', id: 'WI-10', kind: 'printed', source: 'DCF Worksheets and Calculators page, split example (it rounds lines to dollars)', result: '$252 printed; $251.42 unrounded', from: '---------- WI-O10:', to: '---------- Derived cases' },
  // Wyoming
  { state: 'wy', id: 'WY-R', kind: 'calculator', runs: 30, source: "Department of Family Services calculator, 30 runs saved 2026-11-15 (26 to the cent; 3 worked from the statute with the calculator's figure returned as calcCap or calcNoReserve; 1 server error)", result: 'equal, or the difference shown', from: "---------- Every saved run of the Department's calculator", to: '// Role swap: the same family' },
];

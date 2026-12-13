# child-support-guidelines

US state child support guideline calculations in JavaScript, one engine per state, each tested against the worked
examples the state itself prints or against saved runs of the state's own calculator. No dependencies. Works in Node
(ES module or CommonJS) and in the browser.

The engines are the calculation files of the free calculators on [supportkept.com](https://supportkept.com/), copied
byte for byte, so a result here equals the site's result. The tests check this in 11,600 cases, and each copied file's
SHA-256 is recorded in `engines/MANIFEST.json` next to the site commit it came from.

This release covers 28 states and the District of Columbia: those whose worked examples are strongest, and those that
print no example but run an official calculator whose saved results the tests reproduce. The other states are listed
under [Not yet included](#not-yet-included).

## Install

From GitHub:

```
npm install github:MRRengi/child-support-guidelines
```

It is not on the npm registry yet.

## Use

```js
import { calculate, STATES } from 'child-support-guidelines';
// CommonJS: const { calculate } = require('child-support-guidelines');

// Pennsylvania, Pa.R.Civ.P. 1910.16-1(a)(3)(i) Example 1: monthly net incomes $4,000 and $2,500, two children
// living with the other parent.
const pa = calculate('pa', { netA: 4000, netB: 2500, kids: 2, nightsA: 0 });
pa.amount;    // 1150, the rule's "$1,150"

// South Carolina, Worksheet A: monthly gross $6,000 and $5,000, two children, 70 overnights a year with you.
const sc = calculate('sc', { incA: 6000, incB: 5000, kids: 2, nights: 70 });
sc.amount;    // 995.17
sc.payer;     // 'A' (you)

STATES.sc.effective;   // '2024-01-01'
STATES.sc.sources;     // [{ title, url }, ...]
```

Each state takes the inputs of its own worksheet, so the input names differ by state (`incA`/`incB`,
`incY`/`incO`, `netA`/`netB`, weekly in Indiana, yearly in New York and, with `annual: true`, the District of Columbia). [docs/INPUTS.md](docs/INPUTS.md) lists them
for every state, from the comment in each engine. The suites in `test/suites/` show real calls for every state.

### API

| Export | What it is |
|---|---|
| `calculate(state, input)` | runs the state's worksheet; the same as `engine(state).calc(input)` |
| `engine(state)` | the state's engine: `calc` plus the steps it uses (schedule lookup, shares, credits), as the site has them |
| `data(state)` | the tables the engine reads (schedule, percentages, reserves) with their source and effective date; also in `data/<state>.json` |
| `STATES`, `STATE_CODES` | for each state: name, rule, effective date, sources, model, and `headline`, the result fields that carry the answer |
| `SOURCE` | the supportkept.com commit the engines come from and the SHA-256 of each file |
| `helpers` | the site's shared helpers (rounding, amounts in words, the 2026 federal tax estimate some states use for net income) |

`state` is the two-letter code, in either case. A state that is not included yet throws an error that lists the ones
that are.

The result is the whole worksheet, line by line, not only the answer. The answer is `amount` and `payer` in most
states; `STATES[state].headline` names the fields where a state differs (California `basic`, `total`, `payer`;
Texas `support`, `total`; New York `total`, `monthly`, `payer`; Pennsylvania `amount`, `obligor`). An input
that can't be worked out returns `error` instead of an amount (for example `'income'` when an income is missing).
Some engines keep full precision in intermediate fields and round where the state's worksheet rounds.

## States, sources and official examples

"Printed examples" counts the worked examples the state publishes (in the guideline, its commentary, the worksheet
instructions, or the agency's own guide or FAQ) that the tests reproduce. "Calculator runs" counts saved runs of the
state's own online calculator. Each one is listed, with its document and section, in
[test/official-examples.mjs](test/official-examples.mjs), and the test run fails if any of them has no passing check.

| State | Code | Sources | In effect | Printed examples | Calculator runs |
|---|---|---|---|---|---|
| Alaska | `ak` | [Alaska Civil Rule 90.3](https://courts.alaska.gov/rules/docs/civ90-3.pdf); [Commentary to Civil Rule 90.3](https://courts.alaska.gov/rules/docs/civ90-3commentary.pdf); [Supreme Court Order No. 2004](https://www.courts.alaska.gov/sco/docs/sco2004.pdf) | 2023-10-16 | 7 | 1 |
| Alabama | `al` | [Rule 32, Ala. R. Jud. Admin., as amended effective June 1, 2023](https://judicial.alabama.gov/docs/library/rules/ja32.pdf); [Schedule of Basic Child-Support Obligations, effective May 1, 2022](https://www.alacourt.gov/docs/ChildSupportObligations.512022.pdf?v=0.1); [Forms CS-42 and CS-42-S, with the Excel worksheets](https://eforms.alacourt.gov/child-support-forms/) | 2023-06-01 (schedule 2022-05-01) | 0 | 2 |
| Arkansas | `ar` | [Administrative Order No. 10, as revised October 6, 2022](https://opinions.arcourts.gov/ark/supremecourt/en/521402/1/document.do); [Arkansas child support guidelines page](https://arcourts.gov/forms-and-publications/arkansas-child-support-guidelines) | 2022-10-06 | 1 | - |
| Arizona | `az` | [Administrative Order 2022-116 with the Guidelines](https://www.azcourts.gov/Portals/22/admorder/Orders22/2022-116.pdf); [Arizona Child Support Calculator](https://superiorcourt.maricopa.gov/llrc/child-support-calculator/) | 2022-01-01, revised 2022-09-21 | 16 | - |
| California | `ca` | [Cal. Fam. Code 4055](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=FAM&sectionNum=4055); [Judicial Council, Invitation to Comment SP26-01](https://courts.ca.gov/system/files/itc/sp26-01.pdf); [Low-income adjustment figures, 1994 to 2026](https://www.courts.ca.gov/system/files/file/lia-1994-2026.pdf) | 2024-09-01 | 3 | - |
| District of Columbia | `dc` | [D.C. Code 16-916.01](https://code.dccouncil.gov/us/dc/council/code/sections/16-916.01); [D.C. Code 16-916.01a, Appendix I schedule](https://code.dccouncil.gov/us/dc/council/code/sections/16-916.01a); [OAG DC Guideline Calculator](https://csgc.oag.dc.gov/application/main/intro.aspx) | 2007-04-01 (schedule); reserve 2025-04-01 | 0 | 56 |
| Delaware | `de` | [Family Court Civil Rules](https://courts.delaware.gov/forms/download.aspx?id=39308); [Form 509i, Instructions for Child Support Calculation (2026)](https://courts.delaware.gov/forms/download.aspx?id=109568); [Family Court child support calculation, Excel (2026)](https://courts.delaware.gov/forms/download.aspx?id=231628) | 2026-02-01 (Rules amended 2023-02-01) | 0 | 40 |
| Georgia | `ga` | [O.C.G.A. 19-6-15 as of January 1, 2026](https://csc.georgiacourts.gov/wp-content/uploads/2026/01/O.C.G.A.-_-19-6-15_01.01.2026.pdf); [Georgia Child Support Commission](https://csc.georgiacourts.gov/) | 2024-07-01 (table); 2026-01-01 (low-income table) | 5 | - |
| Iowa | `ia` | [Iowa Court Rules chapter 9, July 2026 edition](https://www.legis.iowa.gov/docs/ACO/CR/LINC/10-30-2026.chapter.9.pdf); [Chapter 9 amendments with the schedule, effective January 1, 2026](https://www.iowacourts.gov/collections/953/files/2105/embedDocument/); [Child Support Services estimator](https://secureapp.dhs.state.ia.us/Estimator/) | 2026-01-01 | 0 | 51 |
| Idaho | `id` | [Amendment of Rule 120, effective July 1, 2025](https://api.isc.idaho.gov/uploads/Administrative_Orders_PDFs/1776441019390-Amendment-of-Child-Support-Guidelines-Idaho-Rules-of-Family-Law-Procedure-Rule-120_e__3_-eff-July-1-2025.pdf) | 2025-07-01 | 2 | - |
| Indiana | `in` | [Guideline Schedules for Weekly Support Payments](https://www.in.gov/courts/files/schedule.pdf); [Indiana child support calculator](https://www.in.gov/courts/services/child-support-calculator/) | 2024-01-01 | 4 | - |
| Kentucky | `ky` | [KRS 403.212](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=55832); [KRS 403.2122 (shared parenting time credit)](https://apps.legislature.ky.gov/law/Statutes/statute.aspx?id=55603); [Child support estimator](https://kentuckychildsupport.ky.gov/ObCalc/EstimateChildSupport) | 2025-07-01 (table 2021-06-29) | 0 | 13 |
| Maine | `me` | [19-A M.R.S. chapter 63](https://legislature.maine.gov/statutes/19-A/title19-Ach63.pdf); [Maine Child Support Services](https://www.maine.gov/dhhs/ofi/programs-services/child-support-services) | 2023-02-13 | 2 | - |
| Missouri | `mo` | [Supreme Court of Missouri order of March 4, 2025](https://www.courts.mo.gov/page.jsp?id=218073) | 2026-01-01 | 5 | - |
| North Dakota | `nd` | [N.D. Admin. Code ch. 75-02-04.1](https://ndlegis.gov/information/acdata/pdf/75-02-04.1.pdf) | 2023-07-01 (schedule 2019-01-01) | 1 | - |
| Nebraska | `ne` | [Nebraska Child Support Guidelines](https://nebraskajudicial.gov/supreme-court-rules/chapter-4-children-and-families/article-2-child-support-guidelines); [Table 1](https://nebraskajudicial.gov/sites/default/files/childsup_table.pdf) | 2026-01-01 | 3 | - |
| New Mexico | `nm` | [NMSA 1978 chapter 40, official compilation](https://nmonesource.com/nmos/nmsa/en/4375/1/document.do); [2024 New Mexico Child Support Guidelines and Schedule](https://nmcourts.gov/wp-content/uploads/sites/21/2024/03/2024NMChildSupportGuidelinesandSchedule.pdf); [New Mexico courts child support calculator](https://csw.nmcourts.gov/) | 2024-01-01 | 0 | 34 |
| New York | `ny` | [DRL 240](https://www.nysenate.gov/legislation/laws/DOM/240); [FCA 413](https://www.nysenate.gov/legislation/laws/FCT/413); [Child Support Standards Chart LDSS-4515 (Rev. 03/26)](https://www.childsupport.ny.gov/pdfs/CSSA.pdf) | 2026-03-01 | 1 | - |
| Pennsylvania | `pa` | [Pa.R.Civ.P. 1910.16-3, Basic Child Support Schedule](https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/231/chapter1910/s1910.16-3.html); [231 Pa. Code ch. 1910](https://www.pacodeandbulletin.gov/secure/pacode/data/231/chapter1910/231_1910.pdf) | 2026-01-01 | 21 | - |
| Rhode Island | `ri` | [Child support guidelines (Office of Child Support Services)](https://ocss.ri.gov/attorney-info/child-support-guidelines); [R.I. Gen. Laws 15-5-16.2](https://webserver.rilegislature.gov/Statutes/TITLE15/15-5/15-5-16.2.htm) | 2023-07-01 | 10 | - |
| South Carolina | `sc` | [DSS Child Support Guidelines, 2024 Edition](https://dss.sc.gov/media/tarlq4ar/2024-child-support-guidelines-booklet-final.pdf); [State Register Vol. 48 No. 2](https://www.scstatehouse.gov/state_register.php?first=FILE&pdf=1&file=Sr48-2.pdf) | 2024-01-01 | 0 | 20 |
| South Dakota | `sd` | [SDCL 25-7-6.2 (schedule)](https://sdlegislature.gov/Statutes/25-7-6.2); [DSS worksheet SE481A](https://dss.sd.gov/formsandpubs/docs/CS/SE481A.pdf); [DSS child support obligation calculator](https://dss.sd.gov/childsupport/services/obligationcalculator.aspx) | 2022-07-01 | 0 | 34 |
| Tennessee | `tn` | [Tenn. Comp. R. & Regs. 1240-02-04](https://publications.tnsosfiles.com/rules/1240/1240-02/1240-02-04.20211001.pdf); [A Guide to Tennessee's Child Support Worksheet](https://www.tn.gov/content/dam/tn/human-services/documents/A%20Guide%20to%20Tennessee%27s%20Child%20Support%20Worksheet.pdf) | 2021-10-01 | 20 | - |
| Texas | `tx` | [Tax charts, 1987 to current](https://www.texasattorneygeneral.gov/cs/tax-charts-for-years-1987-current); [Tex. Fam. Code ch. 154](https://statutes.capitol.texas.gov/Docs/FA/htm/FA.154.htm) | 2026 tax charts; cap from 2025-09-01 | 4 | - |
| Utah | `ut` | [Utah Code Title 81, Chapter 6, effective September 1, 2024](https://le.utah.gov/xcode/Title81/Chapter6/C81-6_2024090120240501.pdf); [Office of Recovery Services child support calculator](https://ors.utah.gov/child-support/calculate-child-support/) | 2023-01-01 (tables); Code 2024-09-01 | 0 | 45 |
| Vermont | `vt` | [Office of Child Support, laws and rules](https://dcf.vermont.gov/ocs/laws-rules); [Vermont child support calculator](https://childsupportcalculator.ahs.state.vt.us/) | 2024-01-02 | 1 | 43 |
| Washington | `wa` | [Child Support Schedule, effective January 1, 2026](https://www.courts.wa.gov/forms/documents/WSCSS_Schedule_2026_06.pdf); [Worksheets](https://www.courts.wa.gov/forms/documents/WSCSS_Worksheets_2026_06.pdf) | 2026-01-01 | 8 | - |
| Wisconsin | `wi` | [DCF 150](https://docs.legis.wisconsin.gov/code/admin_code/dcf/101_199/150); [DCF guidelines page](https://dcf.wisconsin.gov/cs/order/guidelines) | Register November 2024; Appendix C 2026-03-01 | 10 | - |
| Wyoming | `wy` | [Wyoming Statutes Title 20](https://wyoleg.gov/statutes/compress/title20.pdf); [DIVCP 13 Child Support Computation Form](https://www.wyocourts.gov/app/uploads/2025/12/DIVCP-13-Child-Support-Computation-Net-Income-Calc-05-25.pdf); [Department of Family Services child support calculator](https://childsupport.wyoming.gov/calculator/) | 2023-07-01 (tables); reserve 2026-01-13 | 0 | 30 |

Notes on the examples:

- Where a printed example has an arithmetic or printing slip (Nebraska 4-203(C), Pennsylvania 1910.16-4(d)(1),
  Wisconsin's equivalent care note, Arizona's VIII.D.3), the test quotes the printed figure and checks the correct one.
- Arizona: the engine follows the court's official calculator (v2.2.0), which keeps unrounded shares; where a printed
  example rounds the share first, both figures are in the test.
- Maine and Vermont: their printed examples use the tables in force before 2023 and 2024; the tests load those older
  tables to run them. New York publishes no worked example in its rules; Exhibit 21 of the 2023 review is an
  illustration, and the tests also check all 9,505 cells of the official Child Support Standards Chart against the
  formula.
- South Carolina prints no numeric example. Its checks are the schedule cells, the printed overnight factors and 20
  saved runs of the DSS online calculator (below).
- Alabama, Delaware, the District of Columbia, Iowa, Kentucky, New Mexico, South Dakota, Utah and Wyoming print no
  numeric example either. Their checks are the schedule cells, the rule's figures and the saved runs of the state's own
  calculator (Alabama's are the results saved in the court's two Excel worksheets). The saved pages, workbook cells and
  worksheet PDFs are in `test/fixtures/sources/`, and each suite rechecks their SHA-1 against the list it comes with.
  Where an engine follows the guideline's text and the calculator works a step differently, the suite tests the
  guideline's figure and `test/official-figures.test.mjs` rebuilds the calculator's own figure from the same inputs.

## South Carolina: where the official calculator differs from the regulation

The South Carolina DSS online calculator gives a different amount from S.C. Code Ann. Regs. 114-4710 to 114-4750 in three
places. The details, with the regulation's words and the saved runs, are on
[supportkept.com/official-child-support-calculator-errors/](https://supportkept.com/official-child-support-calculator-errors/).
What this package does in each:

| Case | Regulation | DSS calculator | This package |
|---|---|---|---|
| Low income, shaded area (Reg. 114-4720 A.11: the amount "must be calculated using the obligor's income only") | the shaded cell at the obligor's income | income shares on combined income (run S1: $184.37 where the cell is $265) | `amount` is the DSS figure; `a.ssr` is `true` and `a.ssrAmount` holds the shaded cell |
| 109 overnights (shared custody is "more than 109") | Worksheet A | Worksheet C (run S15: $506.53) | Worksheet A, $646.88 |
| 128 overnights (the phase-in stops below 128) | full Worksheet C | phase-in run one step past 127 (run S7: $413.45) | full Worksheet C, $425.87 |

Between 110 and 127 overnights the package's phase-in comes out 2 to 14 cents above DSS; in one split-custody run, 5
cents. All 20 runs are in `test/fixtures/sc-dss-calculator-runs.json` and in the South Carolina suite, each with the
reason for any difference.

## Tests

```
node --test
```

- The test suites of the supportkept.com site for these 29 jurisdictions, run against this package: over 400,000
  checks, including every official example above. They were written from the state documents, with the quotes and the
  arithmetic in the comments. The only changes from the site's copy are the require paths and the removal of checks on
  the site's own HTML pages and on its saved source files' SHA-1 hashes (`scripts/port-suites.mjs` lists each edit);
  the saved official calculator runs the nine newer suites read are copied unchanged, so those SHA-1 checks stay.
- `test/official-figures.test.mjs`: for each saved run where an engine follows the guideline's text instead of the
  calculator, the calculator's own figure rebuilt to the cent from the run's inputs.
- 11,600 cases (400 a state) written by `scripts/make-site-cases.cjs` from a checkout of the site: every input the
  site's suites send to each engine, plus variations with other incomes and numbers of children. For each case the
  package's headline figures, and the SHA-256 of its whole result (numbers to 10 significant digits), equal the site's. Both builds are checked.
- Each engine file has the SHA-256 recorded in `engines/MANIFEST.json`. `node scripts/sync.mjs --live` compares them
  with the files supportkept.com serves.
- `dist/`, `data/` and `docs/INPUTS.md` are generated (`npm run build`), and CI fails if the committed files differ.

CI runs on Node 20 and 24.

## Limits

- **Estimates, not legal advice.** The court or the state agency sets the actual amount. Every state lets the court
  deviate from the guideline amount, and courts do. The author is a software developer, not a lawyer.
- The rules are those in force in December 2026. Federal tax figures used by the states that estimate net income
  (Alaska, Nebraska, New York and Texas among them) are the 2026 figures. Check each state's effective date above
  before relying on a result; states change their tables every few years.
- Each engine covers what its state's calculator page on supportkept.com covers. Some parts of a guideline, such as
  third-party custody in some states, are only partly modelled; the state's suite shows what is tested.
- Where a guideline is silent (rounding, the nearest schedule row, which parent pays at exactly equal time), the
  engine follows the state's official calculator if there is one, or a stated convention. The comment at the top of
  each engine file lists them.
- Not affiliated with any court or state agency.

## Not yet included

The site has engines for all 50 states and the District of Columbia. These 22 are not in this release:

- **No complete printed worked example and no official calculator that could be run**, so the site's tests are worked by hand
  from the rule: Colorado, Connecticut, Florida, Hawaii, Kansas, Louisiana, Maryland, Massachusetts, Michigan, Minnesota,
  Mississippi, Montana, Nevada, New Hampshire, New Jersey, North Carolina, Ohio, Oklahoma, Oregon, Virginia, West Virginia.
- **Illinois**: its engine picks the rules in force on the day it runs, and new rules (Public Act 104-733) start on January 1, 2027. It will
  be added once those rules are in force.

## Updating from the site

```
node scripts/sync.mjs <path-to-supportkept-checkout>     # copy the engine files, write engines/MANIFEST.json
node scripts/port-suites.mjs <path-to-supportkept-checkout>
node scripts/make-site-cases.cjs <path-to-supportkept-checkout>
npm run build
node --test
```

## Citing

See [CITATION.cff](CITATION.cff). Cite the state's guideline for the rules.

## Licence

[MIT](LICENSE). Found a wrong number? Please open an issue with the case and the state document you compared it with.

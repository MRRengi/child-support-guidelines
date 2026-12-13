// The states in this release: what each engine implements, where the rules come from, and when they took effect.
// headline: the result fields that carry the answer (the rest are the worksheet lines).
// Read by scripts/build.mjs (into dist/), scripts/sync.mjs and the README table check in test/package.test.mjs.
export const STATES = {
  ak: {
    name: 'Alaska',
    rule: 'Alaska Civil Rule 90.3 and its Commentary',
    effective: '2023-10-16',
    sources: [
      ['Alaska Civil Rule 90.3', 'https://courts.alaska.gov/rules/docs/civ90-3.pdf'],
      ['Commentary to Civil Rule 90.3', 'https://courts.alaska.gov/rules/docs/civ90-3commentary.pdf'],
      ['Supreme Court Order No. 2004', 'https://www.courts.alaska.gov/sco/docs/sco2004.pdf'],
    ],
    model: 'percentage of the obligor\'s adjusted annual income',
    headline: ['amount', 'payer'],
  },
  ar: {
    name: 'Arkansas',
    rule: 'Administrative Order No. 10 (2022 Ark. 185) and the Family Support Chart',
    effective: '2022-10-06',
    sources: [
      ['Administrative Order No. 10, as revised October 6, 2022', 'https://opinions.arcourts.gov/ark/supremecourt/en/521402/1/document.do'],
      ['Arkansas child support guidelines page', 'https://arcourts.gov/forms-and-publications/arkansas-child-support-guidelines'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  az: {
    name: 'Arizona',
    rule: 'Arizona Child Support Guidelines (Administrative Order 2022-116)',
    effective: '2022-01-01, revised 2022-09-21',
    sources: [
      ['Administrative Order 2022-116 with the Guidelines', 'https://www.azcourts.gov/Portals/22/admorder/Orders22/2022-116.pdf'],
      ['Arizona Child Support Calculator', 'https://superiorcourt.maricopa.gov/llrc/child-support-calculator/'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  ca: {
    name: 'California',
    rule: 'Cal. Fam. Code 4055, 4061 and the low-income adjustment',
    effective: '2024-09-01',
    sources: [
      ['Cal. Fam. Code 4055', 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=FAM&sectionNum=4055'],
      ['Judicial Council, Invitation to Comment SP26-01', 'https://courts.ca.gov/system/files/itc/sp26-01.pdf'],
      ['Low-income adjustment figures, 1994 to 2026', 'https://www.courts.ca.gov/system/files/file/lia-1994-2026.pdf'],
    ],
    model: 'statewide formula (CS = K[HN - (H%)(TN)])',
    headline: ['basic', 'total', 'payer', 'totalPayer'],
  },
  ga: {
    name: 'Georgia',
    rule: 'O.C.G.A. 19-6-15',
    effective: '2024-07-01 (table); 2026-01-01 (low-income table)',
    sources: [
      ['O.C.G.A. 19-6-15 as of January 1, 2026', 'https://csc.georgiacourts.gov/wp-content/uploads/2026/01/O.C.G.A.-_-19-6-15_01.01.2026.pdf'],
      ['Georgia Child Support Commission', 'https://csc.georgiacourts.gov/'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  id: {
    name: 'Idaho',
    rule: 'Idaho Rules of Family Law Procedure, Rule 120',
    effective: '2025-07-01',
    sources: [
      ['Amendment of Rule 120, effective July 1, 2025', 'https://api.isc.idaho.gov/uploads/Administrative_Orders_PDFs/1776441019390-Amendment-of-Child-Support-Guidelines-Idaho-Rules-of-Family-Law-Procedure-Rule-120_e__3_-eff-July-1-2025.pdf'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  in: {
    name: 'Indiana',
    rule: 'Indiana Child Support Rules and Guidelines',
    effective: '2024-01-01',
    sources: [
      ['Guideline Schedules for Weekly Support Payments', 'https://www.in.gov/courts/files/schedule.pdf'],
      ['Indiana child support calculator', 'https://www.in.gov/courts/services/child-support-calculator/'],
    ],
    model: 'income shares (weekly)',
    headline: ['amount', 'payer'],
  },
  me: {
    name: 'Maine',
    rule: '19-A M.R.S. ch. 63 and 10-144 C.M.R. ch. 351',
    effective: '2023-02-13',
    sources: [
      ['19-A M.R.S. chapter 63', 'https://legislature.maine.gov/statutes/19-A/title19-Ach63.pdf'],
      ['Maine Child Support Services', 'https://www.maine.gov/dhhs/ofi/programs-services/child-support-services'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  mo: {
    name: 'Missouri',
    rule: 'Civil Procedure Form No. 14, Directions, Comments for Use and Examples',
    effective: '2026-01-01',
    sources: [
      ['Supreme Court of Missouri order of March 4, 2025', 'https://www.courts.mo.gov/page.jsp?id=218073'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  nd: {
    name: 'North Dakota',
    rule: 'N.D. Admin. Code ch. 75-02-04.1',
    effective: '2023-07-01 (schedule 2019-01-01)',
    sources: [
      ['N.D. Admin. Code ch. 75-02-04.1', 'https://ndlegis.gov/information/acdata/pdf/75-02-04.1.pdf'],
    ],
    model: 'percentage of the obligor\'s net income',
    headline: ['amount', 'payer'],
  },
  ne: {
    name: 'Nebraska',
    rule: 'Neb. Ct. R. 4-201 to 4-222 (Nebraska Child Support Guidelines)',
    effective: '2026-01-01',
    sources: [
      ['Nebraska Child Support Guidelines', 'https://nebraskajudicial.gov/supreme-court-rules/chapter-4-children-and-families/article-2-child-support-guidelines'],
      ['Table 1', 'https://nebraskajudicial.gov/sites/default/files/childsup_table.pdf'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  ny: {
    name: 'New York',
    rule: 'DRL 240(1-b) and FCA 413(1) (Child Support Standards Act)',
    effective: '2026-03-01',
    sources: [
      ['DRL 240', 'https://www.nysenate.gov/legislation/laws/DOM/240'],
      ['FCA 413', 'https://www.nysenate.gov/legislation/laws/FCT/413'],
      ['Child Support Standards Chart LDSS-4515 (Rev. 03/26)', 'https://www.childsupport.ny.gov/pdfs/CSSA.pdf'],
    ],
    model: 'percentage of combined parental income',
    headline: ['total', 'monthly', 'payer'],
  },
  pa: {
    name: 'Pennsylvania',
    rule: 'Pa.R.Civ.P. 1910.16-1 to 1910.16-7',
    effective: '2026-01-01',
    sources: [
      ['Pa.R.Civ.P. 1910.16-3, Basic Child Support Schedule', 'https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/231/chapter1910/s1910.16-3.html'],
      ['231 Pa. Code ch. 1910', 'https://www.pacodeandbulletin.gov/secure/pacode/data/231/chapter1910/231_1910.pdf'],
    ],
    model: 'income shares',
    headline: ['amount', 'obligor'],
  },
  ri: {
    name: 'Rhode Island',
    rule: 'Family Court Administrative Order 2023-02',
    effective: '2023-07-01',
    sources: [
      ['Child support guidelines (Office of Child Support Services)', 'https://ocss.ri.gov/attorney-info/child-support-guidelines'],
      ['R.I. Gen. Laws 15-5-16.2', 'https://webserver.rilegislature.gov/Statutes/TITLE15/15-5/15-5-16.2.htm'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  sc: {
    name: 'South Carolina',
    rule: 'S.C. Code Ann. Regs. 114-4710 to 114-4750',
    effective: '2024-01-01',
    sources: [
      ['DSS Child Support Guidelines, 2024 Edition', 'https://dss.sc.gov/media/tarlq4ar/2024-child-support-guidelines-booklet-final.pdf'],
      ['State Register Vol. 48 No. 2', 'https://www.scstatehouse.gov/state_register.php?first=FILE&pdf=1&file=Sr48-2.pdf'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  tn: {
    name: 'Tennessee',
    rule: 'Tenn. Comp. R. & Regs. ch. 1240-02-04',
    effective: '2021-10-01',
    sources: [
      ['Tenn. Comp. R. & Regs. 1240-02-04', 'https://publications.tnsosfiles.com/rules/1240/1240-02/1240-02-04.20211001.pdf'],
      ['A Guide to Tennessee\'s Child Support Worksheet', 'https://www.tn.gov/content/dam/tn/human-services/documents/A%20Guide%20to%20Tennessee%27s%20Child%20Support%20Worksheet.pdf'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  tx: {
    name: 'Texas',
    rule: 'Tex. Fam. Code ch. 154 and the Attorney General\'s 2026 Tax Charts',
    effective: '2026 tax charts; cap from 2025-09-01',
    sources: [
      ['Tax charts, 1987 to current', 'https://www.texasattorneygeneral.gov/cs/tax-charts-for-years-1987-current'],
      ['Tex. Fam. Code ch. 154', 'https://statutes.capitol.texas.gov/Docs/FA/htm/FA.154.htm'],
    ],
    model: 'percentage of the obligor\'s net resources',
    headline: ['support', 'total'],
  },
  vt: {
    name: 'Vermont',
    rule: '15 V.S.A. 650-669 and the Office of Child Support tables',
    effective: '2024-01-02',
    sources: [
      ['Office of Child Support, laws and rules', 'https://dcf.vermont.gov/ocs/laws-rules'],
      ['Vermont child support calculator', 'https://childsupportcalculator.ahs.state.vt.us/'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  wa: {
    name: 'Washington',
    rule: 'RCW 26.19 and the Washington State Child Support Schedule',
    effective: '2026-01-01',
    sources: [
      ['Child Support Schedule, effective January 1, 2026', 'https://www.courts.wa.gov/forms/documents/WSCSS_Schedule_2026_06.pdf'],
      ['Worksheets', 'https://www.courts.wa.gov/forms/documents/WSCSS_Worksheets_2026_06.pdf'],
    ],
    model: 'income shares',
    headline: ['amount', 'payer'],
  },
  wi: {
    name: 'Wisconsin',
    rule: 'Wis. Admin. Code ch. DCF 150',
    effective: 'Register November 2024; Appendix C 2026-03-01',
    sources: [
      ['DCF 150', 'https://docs.legis.wisconsin.gov/code/admin_code/dcf/101_199/150'],
      ['DCF guidelines page', 'https://dcf.wisconsin.gov/cs/order/guidelines'],
    ],
    model: 'percentage of income',
    headline: ['amount', 'payer'],
  },
};

export const STATE_CODES = Object.keys(STATES);

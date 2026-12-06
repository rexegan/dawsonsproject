/* Schedule 2, SE, H, Schedule 3 credits, 8812, EIC, R, J, payments, wrap-up. */
TI.add({
  id: 'sch2', nav: 'Schedule 2', title: 'Additional taxes', form: 'Schedule 2', part: 'Taxes',
  sub: 'Taxes beyond the regular income tax.',
  gate: { q: 'Any of these: high income, incentive stock options, early retirement withdrawals, Marketplace insurance, household help, or self-employment?' },
  groups: [
    { t: 'Part I', items: [
      Q.multi('amt', 'Alternative minimum tax triggers present', ['Exercised incentive stock options and held the shares', 'Private activity bond interest', 'Large depreciation or depletion', 'Income over about $500,000', 'Prior-year AMT credit carryforward', 'None'], { ln: 'Line 1, Form 6251', flag: v => Array.isArray(v) && v.length && !v.includes('None') && 'AMT triggers present: run Form 6251.' }),
      Q.yn('aptc', 'Did you receive advance premium tax credit payments on Marketplace insurance?', { ln: 'Line 2, Form 8962' }),
      Q.note('For 2020 only, excess advance premium tax credit did not have to be repaid.', { y: [2020, 2020] }),
    ] },
    { t: 'Part II', items: [
      Q.yn('niit', 'Is modified AGI over $200,000 ($250,000 jointly) with investment income?', { ln: 'Form 8960', flag: 'Net investment income tax (3.8%): Form 8960.' }),
      Q.yn('addlMed', 'Are wages and self-employment income over $200,000 ($250,000 jointly, $125,000 separately)?', { ln: 'Form 8959', flag: 'Additional Medicare tax (0.9%): Form 8959.' }),
      Q.yn('f5329', 'Did you take an early retirement withdrawal, over-contribute to an IRA or HSA, or miss a required distribution?', { ln: 'Line 8, Form 5329' }),
      Q.yn('fthb', 'Did you buy a home in 2008 and claim the first-time homebuyer credit that is still being repaid?', { ln: 'Form 5405', y: [2020, 2025] }),
      Q.yn('kiddie', 'Does a child under 19 (or a student under 24) have investment income over the kiddie tax threshold?', { ln: 'Form 8615' }),
      Q.yn('recapture', 'Did you sell or stop using property on which you claimed an education, energy, EV or business credit?'),
      Q.yn('seDeferred', 'Did you defer part of your 2020 self-employment tax under the CARES Act?', { y: [2020, 2022], h: 'Half was due December 31, 2021 and the rest December 31, 2022.' }),
      Q.yn('s965', 'Do you have a section 965 installment, a look-back interest amount, or tax on a nonqualified deferred compensation plan?'),
      Q.yn('hsaTest', 'Did you fail to stay HSA-eligible after using the last-month rule?'),
    ] },
  ],
});

TI.add({
  id: 'schSE', nav: 'Schedule SE', title: 'Self-employment tax', form: 'Schedule SE', part: 'Taxes',
  sub: 'Social Security and Medicare tax on net self-employment earnings of $400 or more.',
  gate: { q: 'Did you have net earnings from self-employment, a farm, a partnership or church employment?' },
  groups: [
    { t: 'Earnings', items: [
      Q.box('seBox', 'Self-employment tax estimate', (a, g, Y) => {
        const biz = g.gate_schC === 'No' ? [] : (g.schC || []);
        if (!biz.length) return { rows: [['Schedule C businesses', 'None entered']] };
        const rows = [];
        ['Taxpayer', 'Spouse'].forEach(who => {
          const mine = biz.filter(b => (b.owner || 'Taxpayer') === who || (b.owner || '').startsWith('Both'));
          if (!mine.length) return;
          const net = mine.reduce((t, b) => t + bizCalc(b, Y).net * ((b.owner || '').startsWith('Both') ? 0.5 : 1), 0) + (who === 'Taxpayer' ? n(a.seK1) + n(a.seFarm) : 0);
          const w2 = (g.w2List || []).filter(w => (w.who || 'Taxpayer') === who).reduce((t, w) => t + n(w.b3), 0);
          const se = seCalc(net, w2, Y);
          rows.push([who + ' net earnings', usdf(net)], [who + ' SE tax', usdf(se)], [who + ' deduction for half', usdf(se / 2)]);
        });
        return { rows, note: `${Y.year} Social Security wage base: ${usdf(Y.ssBase)}. The 12.4% part stops once W-2 wages plus self-employment earnings reach it.` };
      }),
      Q.usd('seK1', 'Partnership self-employment earnings (K-1 box 14, code A)', { ln: 'Line 2' }),
      Q.usd('seFarm', 'Net farm profit not entered under Schedule F', { ln: 'Line 1a' }),
      Q.usd('seChurch', 'Church employee income of $108.28 or more reported on a W-2 with no Social Security withheld', { ln: 'Line 5a' }),
      Q.yn('seClergy', 'Are you a minister with an approved Form 4361 exemption?', { flag: 'Clergy with Form 4361: exempt from SE tax on ministerial earnings.' }),
      Q.usd('seHousing', 'Clergy housing or parsonage allowance', { h: 'Excluded from income tax but subject to self-employment tax.' }),
      Q.yn('seOptional', 'Do you want the optional method to earn Social Security credits in a low-profit year?', { ln: 'Part II' }),
      Q.yn('seLoss', 'Do you have more than one business where one shows a loss?', { h: 'Profits and losses of the same person are netted. A spouse\'s businesses are separate.' }),
      Q.yn('seDefer20', 'Do you want to defer part of the 2020 self-employment tax (for March 27 to December 31)?', { y: [2020, 2020], ln: 'Part III' }),
    ] },
  ],
});

TI.add({
  id: 'schH', nav: 'Schedule H', title: 'Household employment taxes', form: 'Schedule H', part: 'Taxes',
  sub: 'Nannies, housekeepers, caregivers and other workers in your home.',
  gate: { q: 'Did you pay someone to work in your home: a nanny, caregiver, housekeeper or gardener?' },
  groups: [
    { t: 'Household workers', items: [
      Q.sel('hWorker', 'Who controlled how and when the work was done?', ['I did (likely my employee)', 'The worker or their agency (likely a contractor)', 'Not sure']),
      Q.yn('hThreshold', Y => `Did you pay any one household employee cash wages of ${usdf(Y.hh)} or more in ${Y.year}?`, { ln: 'Line A', flag: 'Household employee over the threshold: Schedule H, W-2 and Social Security and Medicare tax.' }),
      Q.yn('hWithheld', 'Did you withhold federal income tax for any household employee?', { ln: 'Line B' }),
      Q.yn('hFuta', 'Did you pay total cash wages of $1,000 or more in any calendar quarter of this year or last?', { ln: 'Line C', h: 'Triggers federal unemployment (FUTA) tax.' }),
      Q.usd('hWages', 'Total cash wages paid', { ln: 'Line 1' }),
      Q.yn('hRelative', 'Is the worker your spouse, your child under 21, your parent, or anyone under 18?', { h: 'Wages to these family members are generally exempt.' }),
      Q.yn('hEin', 'Do you have an EIN as a household employer?'),
      Q.yn('hW2', 'Did you give the worker a Form W-2 and file it with the SSA?', { flagNo: 'Household employer has not issued a W-2.' }),
      Q.yn('hState', 'Did you pay state unemployment contributions on time?', { ln: 'Part II' }),
      Q.yn('hI9', 'Did you verify the worker\'s eligibility to work (Form I-9)?'),
      Q.yn('hCovid', 'Did you pay sick or family leave wages for COVID-19 reasons?', { y: [2020, 2021] }),
    ] },
  ],
});

TI.add({
  id: 'sch3', nav: 'Schedule 3: Credits', title: 'Credits', form: 'Schedule 3 and related forms', part: 'Credits',
  sub: 'Child care, education, energy, vehicles, health insurance and more.',
  groups: [
    { t: 'Child and dependent care', d: 'Form 2441.', items: [
      Q.yn('care', 'Did you pay someone to care for a child under 13 or a disabled dependent so you could work or look for work?', { ln: 'Line 2', doc: 'Care provider name, address, tax ID and amount paid for each provider' }),
      Q.yn('careBothWork', 'Did both spouses work, look for work, attend school full time, or was one disabled?', { w: 'care', flagNo: 'Dependent care credit needs earned income for both spouses (or student or disabled status).' }),
      Q.usd('careFsa', 'Dependent care benefits from an employer (W-2 box 10)', { w: 'care' }),
      Q.note('2021 only: expenses up to $8,000 for one or $16,000 for two or more, credit up to 50% and refundable.', { y: [2021, 2021], w: 'care' }),
      Q.note('Expense limit: $3,000 for one qualifying person, $6,000 for two or more.', { w: (a, g, Y) => a.care === 'Yes' && Y.year !== 2021 }),
    ] },
    { t: 'Care providers', w: 'care', repeat: { key: 'careList', label: 'Provider', name: p => p.name, add: 'Add a care provider' }, items: [
      Q.txt('name', 'Provider name'),
      Q.txt('addr', 'Provider address'),
      Q.sel('idType', 'Tax ID provided', ['EIN', 'SSN', 'Tax-exempt organization', 'Refused or unavailable'], { flag: v => v === 'Refused or unavailable' && 'Care provider tax ID missing: document due diligence (Form W-10 request).' }),
      Q.usd('paid', 'Amount paid'),
      Q.txt('forWho', 'For which child or dependent'),
      Q.sel('kind', 'Type of care', ['Day care center', 'Before or after school program', 'Nanny or babysitter in my home', 'Day camp', 'Relative (not my dependent or my child under 19)', 'Overnight camp (does not qualify)']),
    ] },
    { t: 'Education credits', d: 'Form 8863.', items: [
      Q.yn('edu', 'Did you, your spouse or a dependent attend college, graduate school or a vocational program?', { ln: 'Line 3' }),
    ] },
    { t: 'Students', w: 'edu', repeat: { key: 'eduList', label: 'Student', name: s => s.name, add: 'Add a student' }, items: [
      Q.txt('name', 'Student name'),
      Q.txt('school', 'School name'),
      Q.yn('t1098', 'Did the student receive Form 1098-T?', { doc: 'Form 1098-T and the student account statement for each student' }),
      Q.usd('b1', 'Payments received for tuition and related expenses', { ln: '1098-T box 1' }),
      Q.usd('b5', 'Scholarships and grants', { ln: '1098-T box 5', flag: (v, a) => n(v) > n(a.b1) && n(a.b1) > 0 && 'Scholarships exceed tuition: the excess may be taxable to the student.' }),
      Q.usd('books', 'Required books, supplies and equipment not billed by the school'),
      Q.sel('level', 'Year in school at the start of the tax year', ['First 4 years of college', 'Graduate or professional', 'Continuing education or job skills course']),
      Q.yn('half', 'Enrolled at least half time for one term?', { w: ['level', 'First 4 years of college'] }),
      Q.sel('aotcYears', 'How many earlier years has the American Opportunity credit been claimed for this student?', ['0', '1', '2', '3', '4 or more'], { w: ['level', 'First 4 years of college'], flag: v => v === '4 or more' && 'American Opportunity credit already claimed 4 times: use the Lifetime Learning credit.' }),
      Q.yn('felony', 'Any felony drug conviction by the end of the year?', { w: ['level', 'First 4 years of college'] }),
      Q.yn('q529', 'Were 529 plan, Coverdell or employer education benefits used?', { doc: 'Form 1099-Q', h: 'The same expenses cannot be used for both the tax-free withdrawal and the credit.' }),
      Q.sel('paidBy', 'Who paid the costs?', ['Parents', 'Student', 'Student loans', 'Grandparent or other', 'Mix']),
    ] },
    { t: 'Health insurance: premium tax credit', d: 'Form 8962.', items: [
      Q.yn('ptc', 'Did anyone in the household have Marketplace insurance?', { doc: 'Form 1095-A' }),
      Q.sel('ptcMonths', 'Months of Marketplace coverage', ['12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1'], { w: 'ptc' }),
      Q.usd('ptcPrem', 'Annual premiums', { ln: '1095-A column A', w: 'ptc' }),
      Q.usd('ptcSlcsp', 'Annual second-lowest-cost silver plan premium', { ln: '1095-A column B', w: 'ptc', h: 'If blank or zero on the form, look it up on Healthcare.gov.' }),
      Q.usd('ptcAdv', 'Advance payments of the credit', { ln: '1095-A column C', w: 'ptc' }),
      Q.yn('ptcShared', 'Did the policy cover someone who is not on this return, or did you marry or divorce during the year?', { w: 'ptc', flag: 'Shared policy or mid-year marriage: Form 8962 Part IV or V allocation.' }),
      Q.yn('ptcOffer', 'Was affordable employer coverage offered to anyone on the policy?', { w: 'ptc' }),
      Q.yn('ptcUnemp', 'Did anyone on the return receive unemployment for at least one week?', { y: [2021, 2021], w: 'ptc', h: '2021 only: treated as 133% of the poverty line for the credit.' }),
      Q.sel('otherCov', 'Other coverage during the year', ['Employer plan all year', 'Medicare', 'Medicaid or CHIP', 'Military or VA', 'Private plan off the Marketplace', 'Uninsured part of the year', 'Uninsured all year'], { h: 'There is no federal penalty for 2019 and later, but some states have one.' }),
    ] },
    { t: 'Home energy credits', d: 'Form 5695.', y: [2020, 2025], items: [
      Q.multi('nrg', 'Did you install any of these in your home?', ['Solar electric panels', 'Solar water heater', 'Battery storage (3 kWh or more, 2023 and later)', 'Geothermal heat pump', 'Small wind turbine or fuel cell', 'Insulation or air sealing', 'Exterior windows or skylights', 'Exterior doors', 'Heat pump or heat pump water heater', 'Central air conditioner', 'Furnace or boiler', 'Biomass stove', 'Electrical panel upgrade', 'Home energy audit', 'None'], { doc: 'Invoices and manufacturer certifications for energy improvements' }),
      Q.usd('nrgSolar', 'Total cost of solar, battery, geothermal, wind or fuel cell property, with installation', { w: a => (a.nrg || []).some(x => /Solar|Battery|Geothermal|wind/.test(x)) }),
      Q.usd('nrgImprove', 'Total cost of the efficiency improvements', { w: a => (a.nrg || []).some(x => /Insulation|windows|doors|Heat pump|air conditioner|Furnace|Biomass|panel|audit/.test(x)) }),
      Q.date('nrgDate', 'Date installation was completed', { w: a => (a.nrg || []).some(x => x !== 'None') }),
      Q.yn('nrgMain', 'Was it installed in your main home in the U.S.?', { w: a => (a.nrg || []).some(x => x !== 'None') }),
      Q.yn('nrgRebate', 'Did you receive a utility rebate or state incentive?', { w: a => (a.nrg || []).some(x => x !== 'None') }),
      Q.yn('nrgCarry', 'Is there a residential clean energy credit carried forward from last year?'),
      Q.txt('nrgPin', 'Qualified manufacturer ID number for each item', { y: [2025, 2025], w: a => (a.nrg || []).some(x => /Insulation|windows|doors|Heat pump|air conditioner|Furnace|Biomass|panel/.test(x)), h: 'Required on the 2025 return.' }),
      Q.note((Y) => Y.year <= 2021 ? 'Solar and similar property: 26% credit. Efficiency improvements: 10% with a $500 lifetime limit.' : Y.year === 2022 ? 'Solar and similar property: 30% credit. Efficiency improvements: 10% with a $500 lifetime limit.' : 'Solar and similar property: 30% credit. Efficiency improvements: 30%, up to $1,200 a year plus $2,000 for heat pumps.' + (Y.year === 2025 ? ' Both credits end for property installed after December 31, 2025.' : '')),
    ] },
    { t: 'Clean vehicles', d: 'Forms 8936 and 8911.', y: [2020, 2025], items: [
      Q.yn('ev', 'Did you buy a plug-in electric or fuel cell vehicle?', { doc: 'Vehicle purchase agreement and the seller report (time-of-sale report)' }),
      Q.sel('evNew', 'New or used?', ['New', 'Used (2023 and later, from a dealer, $25,000 or less)'], { w: 'ev' }),
      Q.txt('evMake', 'Year, make and model', { w: 'ev' }),
      Q.txt('evVin', 'VIN', { w: 'ev' }),
      Q.date('evDate', 'Date you took delivery', { w: 'ev', flag: v => v && v > '2025-09-30' && 'Clean vehicle acquired after September 30, 2025: credit no longer available.' }),
      Q.usd('evPrice', 'Purchase price (MSRP for new)', { w: 'ev' }),
      Q.yn('evTransfer', 'Did you transfer the credit to the dealer for an instant discount?', { y: [2024, 2025], w: 'ev', flag: 'EV credit transferred at sale: still report on Form 8936, and repay if over the income limit.' }),
      Q.yn('evBiz', 'Is the vehicle used in a business?', { w: 'ev' }),
      Q.note((Y) => Y.year <= 2022 ? 'Through 2022 the credit depends on battery size and the manufacturer\'s sales cap. Vehicles bought after August 16, 2022 need final assembly in North America.' : 'New: up to $7,500 with MSRP caps of $80,000 for vans, SUVs and pickups and $55,000 for others, and modified AGI limits of $150,000 single, $225,000 head of household, $300,000 joint. Used: up to $4,000 with limits of $75,000, $112,500 and $150,000.', { w: 'ev' }),
      Q.yn('evCharger', 'Did you install a home EV charger?', { ln: 'Form 8911', h: '30% up to $1,000. From 2023 the home must be in an eligible low-income or rural census tract.' }),
    ] },
    { t: 'Other credits', items: [
      Q.usd('ftc', 'Foreign taxes paid (1099-DIV box 7, 1099-INT box 6, K-1)', { ln: 'Line 1', h: 'Up to $300 ($600 jointly) can be claimed without Form 1116 when all of it is on 1099s.' }),
      Q.yn('saver', 'Did you contribute to an IRA or workplace retirement plan with modest income?', { ln: 'Line 4, Form 8880', h: 'Saver\'s credit. Not for full-time students or dependents.' }),
      Q.yn('adopt', 'Did you pay adoption expenses or finalize an adoption?', { ln: 'Form 8839' }),
      Q.yn('mcc', 'Do you have a Mortgage Credit Certificate from a state or local agency?', { ln: 'Form 8396' }),
      Q.yn('amtCredit', 'Did you pay alternative minimum tax in a prior year?', { ln: 'Form 8801' }),
      Q.yn('gbc', 'Is there a general business credit from a business or K-1?', { ln: 'Form 3800' }),
      Q.yn('fuel', 'Did you use fuel for off-highway business or farm use?', { ln: 'Form 4136' }),
      Q.yn('elderly', 'Is anyone 65 or older, or retired on permanent and total disability, with very low income?', { ln: 'Schedule R', flag: 'Check Schedule R, credit for the elderly or the disabled.' }),
    ] },
  ],
});

TI.add({
  id: 'ctc', nav: 'Schedule 8812', title: 'Child tax credit and credit for other dependents', form: 'Schedule 8812', part: 'Credits',
  sub: 'Uses the dependents already entered.',
  gate: { q: 'Are you claiming a child or other dependent?' },
  groups: [
    { t: 'Eligibility', items: [
      Q.box('ctcBox', 'Dependents by credit', (a, g, Y) => {
        const d = g.gate_deps === 'No' ? [] : (g.depList || []); if (!d.length) return { rows: [['Dependents', 'None entered']] };
        const kids = d.filter(x => { const age = ageAtYearEnd(x.dob, Y.year); return age !== null && age < Y.ctcAge && x.idType === 'SSN valid for work'; }).length;
        return { rows: [['Children who appear to qualify for the child tax credit', String(kids)], ['Others (possible $500 credit)', String(d.length - kids)]], note: Y.year + ': ' + Y.ctc + '.' };
      }),
      Q.yn('ctcSsn', 'Does each qualifying child have an SSN valid for work, issued before the due date of the return?', { flagNo: 'Child without a valid SSN: only the $500 credit for other dependents.' }),
      Q.yn('ctcTpSsn', 'Does the taxpayer (or at least one spouse on a joint return) have an SSN valid for work?', { y: [2025, 2030], h: 'New requirement starting in 2025.', flagNo: 'No taxpayer SSN: child tax credit not allowed for 2025 and later.' }),
      Q.yn('ctcLived', 'Did each child live with you for more than half the year?', { flagNo: 'Residency test not met for a child: check the exceptions.' }),
      Q.yn('ctcUsHome', 'Was your main home in the United States for more than half the year?', { y: [2021, 2021], h: 'Decides whether the 2021 credit is fully refundable.' }),
      Q.yn('ctcAdvance', 'Did you receive advance child tax credit payments from July to December 2021?', { y: [2021, 2021], doc: 'IRS Letter 6419 for each spouse' }),
      Q.usd('ctcAdvTp', 'Advance payments, taxpayer (Letter 6419 box 1)', { y: [2021, 2021], w: 'ctcAdvance' }),
      Q.usd('ctcAdvSp', 'Advance payments, spouse (Letter 6419 box 1)', { y: [2021, 2021], w: 'ctcAdvance' }),
      Q.num('ctcAdvKids', 'Number of children the advance payments were based on', { y: [2021, 2021], w: 'ctcAdvance', h: 'If different from the children on this return, repayment protection may apply.' }),
      Q.yn('ctc8862', 'Was the credit denied or reduced in an earlier year?', { ln: 'Form 8862', flag: 'Form 8862 required to claim the credit after a disallowance.' }),
      Q.yn('ctc3kids', 'Do you have three or more qualifying children?', { h: 'Opens an alternate refundable credit computation using Social Security taxes paid.' }),
      Q.yn('ctcPr', 'Were you a bona fide resident of Puerto Rico?'),
    ] },
  ],
});

TI.add({
  id: 'eic', nav: 'Schedule EIC', title: 'Earned income credit', form: 'Schedule EIC and Form 8867', part: 'Credits',
  sub: 'For workers with low to moderate earned income. Includes the preparer due diligence questions.',
  gate: { q: 'Did you have earned income, and is total income under roughly $68,000?' },
  groups: [
    { t: 'Basic tests', items: [
      Q.yn('eicSsn', 'Do you, your spouse and each child have an SSN valid for work?', { flagNo: 'EIC requires valid SSNs.' }),
      Q.yn('eicInv', Y => `Is investment income ${usdf(Y.eicInv)} or less?`, { h: 'Interest, dividends, capital gains, royalties and passive rental income.', flagNo: 'Investment income over the limit: no EIC.' }),
      Q.yn('eicUs', 'Was your main home in the United States for more than half the year?'),
      Q.yn('eicQc', 'Could you be claimed as a qualifying child of another person?', { flag: 'Taxpayer may be another person\'s qualifying child: no EIC.' }),
      Q.yn('eic2555', 'Are you filing Form 2555 to exclude foreign earned income?'),
      Q.yn('eicMfs', 'If married filing separately: did you live apart from your spouse for the last 6 months, with a qualifying child?', { y: [2021, 2030], w: (a, g) => g.fs === 'Married filing separately' }),
      Q.note('Married filing separately does not qualify for the EIC before 2021.', { y: [2020, 2020], w: (a, g) => g.fs === 'Married filing separately' }),
      Q.yn('eicNoChildAge', Y => Y.year === 2021 ? 'With no qualifying child: were you at least 19 at year end (24 for students)?' : 'With no qualifying child: were you at least 25 and under 65 at year end?'),
      Q.yn('eicLookback', 'Was your 2019 earned income higher than this year\'s?', { y: [2020, 2021], h: 'You may elect to use 2019 earned income to figure the credit.' }),
      Q.usd('eic2019', '2019 earned income', { y: [2020, 2021], w: 'eicLookback' }),
      Q.yn('eicCombat', 'Do you have nontaxable combat pay to include in earned income?'),
    ] },
    { t: 'Qualifying children', items: [
      Q.yn('eicRel', 'Is each child your son, daughter, stepchild, foster child, sibling, or a descendant of one of them?'),
      Q.yn('eicRes', 'Did each child live with you in the U.S. for more than half the year?', { doc: 'School, medical or child care records showing each child\'s address' }),
      Q.yn('eicOther', 'Could anyone else claim the same child for the EIC?', { flag: 'EIC tie-breaker rules apply.' }),
      Q.yn('eicChildMarried', 'Is any qualifying child married?'),
    ] },
    { t: 'Preparer due diligence', d: 'Form 8867.', items: [
      Q.yn('dd1', 'Were all eligibility questions asked and answers recorded at the time of the interview?'),
      Q.yn('dd2', 'Is any information incorrect, incomplete or inconsistent, needing further questions?', { flag: 'Due diligence: inconsistent information needs follow-up and documentation.' }),
      Q.yn('dd3', 'For self-employment income: were records of income and expenses reviewed?'),
      Q.multi('dd4', 'Documents relied on', ['School records', 'Medical records', 'Child care provider records', 'Lease or landlord statement', 'Social services records', 'Birth certificates', 'Business records or 1099s', 'Divorce decree or custody order', 'None provided']),
      Q.yn('dd5', 'Was the 8862 question asked about any prior disallowance?'),
    ] },
  ],
});

TI.add({
  id: 'schR', nav: 'Schedule R', title: 'Credit for the elderly or the disabled', form: 'Schedule R', part: 'Credits',
  sub: 'A small credit for people with very low income.',
  gate: { q: 'Is anyone on the return 65 or older, or under 65 and retired on permanent and total disability?' },
  groups: [
    { t: 'Eligibility', items: [
      Q.sel('rStatus', 'Which describes the household?', ['Single, 65 or older', 'Single, under 65 and retired on disability', 'Joint, both 65 or older', 'Joint, one 65 or older and the other not disabled', 'Joint, one 65 or older and the other disabled', 'Joint, both under 65 and one or both disabled', 'Married filing separately, lived apart all year'], { ln: 'Part I' }),
      Q.yn('rAgi', 'Is AGI under $17,500 (single), $20,000 (joint, one qualifies) or $25,000 (joint, both qualify)?', { flagNo: 'AGI over the Schedule R limit: no credit.' }),
      Q.usd('rNontax', 'Nontaxable Social Security, railroad retirement and VA pensions', { ln: 'Line 13', h: 'Over $5,000 (single) or $7,500 (joint) removes the credit.' }),
      Q.usd('rDisab', 'Taxable disability income', { ln: 'Line 11' }),
      Q.yn('rDoctor', 'Is there a physician\'s statement of permanent and total disability on file?', { ln: 'Part II' }),
    ] },
  ],
});

TI.add({
  id: 'schJ', nav: 'Schedule J', title: 'Income averaging for farmers and fishermen', form: 'Schedule J', part: 'Taxes',
  sub: 'Spreads this year\'s farm or fishing income over the three prior years\' brackets.',
  gate: { q: 'Is there farm or fishing income this year that is much higher than in the last three years?' },
  groups: [
    { t: 'Averaging', items: [
      Q.usd('jElected', 'Farm or fishing income to average', { ln: 'Line 2a', h: 'Can include gains from selling farm property other than land.' }),
      Q.usd('jTi1', 'Taxable income three years ago', { ln: 'Line 5' }),
      Q.usd('jTi2', 'Taxable income two years ago', { ln: 'Line 9' }),
      Q.usd('jTi3', 'Taxable income last year', { ln: 'Line 13' }),
      Q.yn('jPrior', 'Was Schedule J used in any of those three years?', { doc: 'Federal returns for the 3 prior years, including any Schedule J' }),
      Q.yn('jFishing', 'Is any of the income from commercial fishing?'),
    ] },
  ],
});

TI.add({
  id: 'pay', nav: 'Payments & refund', title: 'Payments, stimulus and refund', form: 'Form 1040, lines 25 to 38', part: 'Wrap-up',
  sub: 'What has already been paid, and what to do with a refund or balance due.',
  groups: [
    { t: 'Estimated tax payments', d: 'Form 1040-ES.', items: [
      Q.yn('est', 'Did you make federal estimated tax payments for this year?', { ln: 'Line 26', doc: 'Dates and amounts of estimated payments (IRS account transcript or bank records)' }),
      Q.usd('estQ1', '1st quarter payment (April)', { w: 'est', h: Y => Y.year === 2020 ? 'The 2020 first and second payments were both due July 15, 2020.' : '' }),
      Q.date('estQ1d', 'Date paid', { w: 'est' }),
      Q.usd('estQ2', '2nd quarter payment (June)', { w: 'est' }),
      Q.date('estQ2d', 'Date paid', { w: 'est' }),
      Q.usd('estQ3', '3rd quarter payment (September)', { w: 'est' }),
      Q.date('estQ3d', 'Date paid', { w: 'est' }),
      Q.usd('estQ4', '4th quarter payment (January)', { w: 'est' }),
      Q.date('estQ4d', 'Date paid', { w: 'est' }),
      Q.usd('estApplied', 'Overpayment from last year applied to this year', { ln: 'Line 26' }),
      Q.usd('extPay', 'Amount paid with an extension (Form 4868)', { ln: 'Schedule 3 line 10' }),
      Q.yn('stEst', 'Did you make state estimated payments?', { h: 'A 4th quarter state payment made in January belongs on next year\'s Schedule A.' }),
      Q.box('estBox', 'Federal payments so far', (a, g) => {
        const wh = (g.w2List || []).reduce((t, w) => t + n(w.b2), 0) + (g.rList || []).reduce((t, r) => t + n(r.b4), 0) + n(g.ssWh) + n(g.unempWh) + n(g.gambleWh);
        const est = sum(a, ['estQ1', 'estQ2', 'estQ3', 'estQ4', 'estApplied', 'extPay']);
        if (!wh && !est) return null;
        return { rows: [['Withholding entered (W-2, 1099-R, SSA, unemployment, W-2G)', usdf(wh)], ['Estimated and extension payments', usdf(est)], ['Total', usdf(wh + est)]] };
      }),
    ] },
    { t: 'Economic impact payments', y: [2020, 2021], items: [
      Q.usd('eip1', 'First stimulus payment received (spring 2020, up to $1,200 per adult and $500 per child)', { y: [2020, 2020], ln: 'Notice 1444' }),
      Q.usd('eip2', 'Second stimulus payment received (December 2020 or January 2021, up to $600 per person)', { y: [2020, 2020], ln: 'Notice 1444-B' }),
      Q.usd('eip3', 'Third stimulus payment received (2021, up to $1,400 per person)', { y: [2021, 2021], ln: 'Letter 6475', doc: 'IRS Letter 6475 or online account showing the third payment' }),
      Q.yn('eipChange', 'Did your family size or income change so that you should have received more?', { flag: 'Recovery Rebate Credit: reconcile stimulus payments on line 30.' }),
    ] },
    { t: 'Refund or balance due', items: [
      Q.sel('refund', 'If there is a refund, how do you want it?', ['Direct deposit to one account', 'Split among accounts (Form 8888)', 'Paper check', 'Apply to next year\'s estimated tax', 'Part refund, part applied']),
      Q.sel('acctType', 'Account type', ['Checking', 'Savings'], { w: a => (a.refund || '').startsWith('Direct') || (a.refund || '').startsWith('Split') || a.due === 'Direct debit from a bank account', doc: 'Voided check or bank letter with routing and account numbers' }),
      Q.txt('bankName', 'Bank name', { w: a => (a.refund || '').startsWith('Direct') || a.due === 'Direct debit from a bank account' }),
      Q.txt('routing', 'Routing number (9 digits)', { w: a => (a.refund || '').startsWith('Direct') || a.due === 'Direct debit from a bank account', ph: '000000000', flag: v => v && !/^\d{9}$/.test(String(v).trim()) && 'Routing number is not 9 digits.' }),
      Q.txt('acctNum', 'Account number', { w: a => (a.refund || '').startsWith('Direct') || a.due === 'Direct debit from a bank account', h: 'Stored unencrypted in this browser and in downloaded client files.' }),
      Q.sel('due', 'If there is a balance due, how will you pay?', ['Direct debit from a bank account', 'IRS Direct Pay or EFTPS', 'Card', 'Check with a voucher', 'Need a payment plan (Form 9465)', 'Cannot pay now'], { flag: v => is(v, 'Need a payment plan (Form 9465)', 'Cannot pay now') && 'Client needs a payment arrangement.' }),
      Q.yn('penalty', 'Did you owe more than $1,000 last year, or have uneven income this year?', { ln: 'Form 2210', h: 'Safe harbor: pay 90% of this year\'s tax or 100% of last year\'s (110% if prior-year AGI was over $150,000).' }),
      Q.usd('priorTax', 'Total tax on last year\'s return', { w: 'penalty' }),
      Q.yn('nextEst', 'Do you want estimated tax vouchers prepared for next year?'),
      Q.yn('designee', 'May the IRS discuss this return with the preparer?', { ln: 'Third party designee' }),
      Q.yn('extension', 'Will an extension be needed?', { flag: 'Extension requested: file Form 4868 and estimate the payment.' }),
    ] },
  ],
});

TI.add({
  id: 'wrap', nav: 'Engagement & notes', title: 'Engagement and preparer notes', form: 'Office use', part: 'Wrap-up',
  sub: 'Housekeeping for the file.',
  groups: [
    { t: 'Engagement', items: [
      Q.date('intDate', 'Interview date'),
      Q.txt('preparer', 'Interviewed by'),
      Q.sel('intHow', 'How was the interview held?', ['In person', 'Phone', 'Video', 'Client filled it out']),
      Q.yn('engLetter', 'Engagement letter signed?'),
      Q.yn('idCheck', 'Photo ID checked for taxpayer and spouse?'),
      Q.yn('consent7216', 'Section 7216 consent to use or disclose information signed, if needed?'),
      Q.yn('f8879', 'Form 8879 e-file authorization signed?'),
      Q.yn('f8867', 'Form 8867 due diligence complete for EIC, child tax credit, education credit and head of household?'),
      Q.multi('stateRet', 'State returns to prepare', STATES),
      Q.sel('feeQuote', 'Fee quoted', ['Yes, flat fee', 'Yes, by form', 'Hourly', 'Not yet']),
      Q.date('promised', 'Promised completion date'),
    ] },
    { t: 'Notes', items: [
      Q.long('openItems', 'Open questions for the client'),
      Q.long('planning', 'Planning ideas for next year'),
      Q.long('prepNotes', 'Preparer notes'),
    ] },
  ],
});

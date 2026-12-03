/* Adjustments (Schedule 1 Part II), Schedule 1-A, Schedule A. */
TI.add({
  id: 'adj', nav: 'Schedule 1: Adjustments', title: 'Adjustments to income', form: 'Schedule 1, Part II', part: 'Deductions',
  sub: 'Deductions you can take without itemizing.',
  gate: { q: 'Did you pay into an HSA or IRA, pay student loan interest, pay alimony, or have classroom, military or self-employed costs?' },
  groups: [
    { t: 'Health savings account', d: 'Form 8889.', items: [
      Q.yn('hsa', 'Did you or your employer put money into a Health Savings Account?', { ln: 'Line 13', doc: 'Forms 5498-SA and 1099-SA, and W-2 box 12 code W' }),
      Q.sel('hsaCov', 'High-deductible plan coverage type', ['Self-only', 'Family', 'Changed during the year'], { w: 'hsa' }),
      Q.sel('hsaMonths', 'Months covered by the high-deductible plan', ['12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1'], { w: 'hsa' }),
      Q.usd('hsaSelf', 'Contributions you made outside of payroll', { w: 'hsa' }),
      Q.usd('hsaEmp', 'Employer and payroll contributions (W-2 code W)', { w: 'hsa' }),
      Q.yn('hsa55', 'Was the account holder 55 or older?', { w: 'hsa', h: 'Adds a $1,000 catch-up.' }),
      Q.yn('hsaMedicare', 'Did the account holder enroll in Medicare during the year?', { w: 'hsa', flag: 'HSA holder enrolled in Medicare: contributions must stop. Prorate the limit.' }),
      Q.usd('hsaDist', 'Withdrawals taken (Form 1099-SA)', { w: 'hsa' }),
      Q.yn('hsaQual', 'Were all withdrawals for qualified medical expenses?', { w: a => n(a.hsaDist) > 0, flagNo: 'Non-qualified HSA withdrawal: taxable plus 20% additional tax.' }),
      Q.box('hsaBox', 'HSA limit check', (a, g, Y) => {
        if (a.hsa !== 'Yes' || !a.hsaCov) return null;
        const base = a.hsaCov === 'Self-only' ? Y.hsaS : Y.hsaF; const lim = (base + (a.hsa55 === 'Yes' ? 1000 : 0)) * (a.hsaMonths ? n(a.hsaMonths) / 12 : 1);
        const tot = n(a.hsaSelf) + n(a.hsaEmp);
        return { rows: [[Y.year + ' limit for these answers', usdf(lim)], ['Total contributed', usdf(tot)], [tot > lim ? 'Excess contribution' : 'Room left', usdf(Math.abs(lim - tot))]], note: tot > lim ? 'Excess must be withdrawn by the filing deadline or a 6% excise tax applies.' : 'Contributions can be made until the April filing deadline.' };
      }),
    ] },
    { t: 'IRA contributions', items: [
      Q.yn('iraC', 'Did you contribute to a traditional or Roth IRA for this tax year?', { ln: 'Line 20', doc: 'IRA contribution statements (Form 5498)' }),
      Q.usd('iraTradTp', 'Taxpayer traditional IRA contribution', { w: 'iraC' }),
      Q.usd('iraTradSp', 'Spouse traditional IRA contribution', { w: 'iraC' }),
      Q.usd('iraRothTp', 'Taxpayer Roth IRA contribution', { w: 'iraC' }),
      Q.usd('iraRothSp', 'Spouse Roth IRA contribution', { w: 'iraC' }),
      Q.sel('iraCovered', 'Who is covered by a retirement plan at work (W-2 box 13)?', ['Neither', 'Taxpayer', 'Spouse', 'Both'], { w: 'iraC' }),
      Q.yn('iraPlan', 'Do you want to know whether an additional IRA contribution before the deadline would help?'),
      Q.note(Y => `${Y.year} IRA limit: ${usdf(Y.ira)}, plus ${usdf(Y.iraCatch)} if age 50 or older. Roth eligibility and the traditional IRA deduction phase out with income.`),
    ] },
    { t: 'Education', items: [
      Q.yn('sli', 'Did you pay interest on a student loan?', { ln: 'Line 21', doc: 'Form 1098-E', h: 'Up to $2,500. You must be legally obligated on the loan.' }),
      Q.usd('sliAmt', 'Student loan interest paid', { w: 'sli' }),
      Q.yn('educator', 'Is either of you a K-12 teacher, counselor, principal or aide working 900 or more hours?', { ln: 'Line 11' }),
      Q.usd('educatorTp', 'Unreimbursed classroom expenses, taxpayer', { w: 'educator', h: Y => `Up to ${usdf(Y.educator)} per educator for ${Y.year}.` }),
      Q.usd('educatorSp', 'Unreimbursed classroom expenses, spouse', { w: 'educator' }),
      Q.yn('tuitionDed', 'Did you pay college tuition and want to compare the tuition and fees deduction?', { y: [2020, 2020], ln: 'Form 8917', h: '2020 was the last year for this deduction.' }),
    ] },
    { t: 'Self-employed', items: [
      Q.note('Self-employed health insurance, SEP, SIMPLE and solo 401(k) contributions are collected with each business under Schedule C. Half of self-employment tax is computed automatically.'),
      Q.yn('seFarmPartner', 'Are you self-employed through a farm or partnership and paid your own health insurance or retirement plan?', { ln: 'Lines 16 and 17' }),
      Q.usd('seHealthOther', 'Health insurance premiums for that activity', { w: 'seFarmPartner' }),
      Q.usd('seRetOther', 'Retirement plan contributions for that activity', { w: 'seFarmPartner' }),
    ] },
    { t: 'Other adjustments', items: [
      Q.yn('alimonyOut', 'Did you pay alimony?', { ln: 'Line 19a' }),
      Q.usd('alimonyOutAmt', 'Alimony paid', { w: 'alimonyOut' }),
      Q.date('alimonyOutDate', 'Date of the original divorce or separation agreement', { w: 'alimonyOut', ln: 'Line 19c', h: 'Deductible only for agreements executed before 2019. The recipient\'s SSN is required.' }),
      Q.yn('earlyPen', 'Did a bank charge a penalty for cashing a CD early?', { ln: 'Line 18' }),
      Q.usd('earlyPenAmt', 'Early withdrawal penalty', { w: 'earlyPen' }),
      Q.yn('milMove', 'Active-duty military: did you move on permanent change of station orders at your own expense?', { ln: 'Line 14', h: 'Form 3903. Moving expenses are deductible only for the military.' }),
      Q.usd('milMoveAmt', 'Unreimbursed moving costs', { w: 'milMove' }),
      Q.yn('f2106', 'Are you an Armed Forces reservist traveling over 100 miles, a qualified performing artist, or a fee-basis government official with job expenses?', { ln: 'Line 12', flag: 'Form 2106 for reservist, performing artist or fee-basis official.' }),
      Q.yn('juryRepaid', 'Did you turn jury pay over to your employer?', { ln: 'Line 24a' }),
      Q.yn('archer', 'Did you contribute to an Archer MSA?', { ln: 'Line 23' }),
      Q.yn('charNI', Y => `Did you give cash to charity? Without itemizing, ${Y.year} allows ${Y.charNI}.`, { w: (a, g, Y) => !!Y.charNI, doc: 'Charity receipts' }),
      Q.usd('charNIAmt', 'Cash given to qualified charities', { w: (a, g, Y) => !!Y.charNI && a.charNI === 'Yes' }),
    ] },
  ],
});

TI.add({
  id: 'sch1A', nav: 'Schedule 1-A', title: 'Additional deductions: tips, overtime, car loan interest, seniors', form: 'Schedule 1-A', part: 'Deductions', y: [2025, 2028],
  sub: 'New for 2025 through 2028. Available whether or not you itemize.',
  gate: { q: 'Did you receive tips or overtime pay, pay interest on a new car loan, or is either of you 65 or older?' },
  groups: [
    { t: 'Part II: No tax on tips', items: [
      Q.yn('tips', 'Did you receive tips in a job or business where tipping is customary?', { h: 'Up to $25,000 per return. Phases out above $150,000 of modified AGI ($300,000 jointly). Not available if married filing separately.' }),
      Q.txt('tipsOcc', 'Occupation in which the tips were earned', { w: 'tips', h: 'Must be on the Treasury list of tipped occupations.' }),
      Q.usd('tipsW2', 'Tips reported on Forms W-2', { w: 'tips' }),
      Q.usd('tips4137', 'Tips reported on Form 4137', { w: 'tips' }),
      Q.usd('tipsSe', 'Tips received in your own business (1099 or direct)', { w: 'tips', h: 'Limited to net profit from that business. Not allowed for specified service businesses.' }),
      Q.yn('tipsVoluntary', 'Were all of the tips voluntary, with no mandatory service charges or auto-gratuity?', { w: 'tips', flagNo: 'Mandatory service charges are not qualified tips.' }),
    ] },
    { t: 'Part III: No tax on overtime', items: [
      Q.yn('ot', 'Were you paid overtime required by federal law (over 40 hours a week)?', { h: 'Up to $12,500 ($25,000 jointly). Only the premium part counts. Same income phase-out as tips.' }),
      Q.usd('otTp', 'Taxpayer qualified overtime premium', { w: 'ot' }),
      Q.usd('otSp', 'Spouse qualified overtime premium', { w: 'ot' }),
      Q.sel('otSource', 'Where does the figure come from?', ['Separate statement from the employer', 'W-2 box 14', 'W-2 box 12 code TT', 'Computed from the final pay stub', 'Estimate'], { w: 'ot', doc: 'Employer overtime statement or final pay stub showing overtime paid', flag: v => v === 'Estimate' && 'Overtime deduction is an estimate: get employer documentation.' }),
    ] },
    { t: 'Part IV: Car loan interest', items: [
      Q.yn('car', 'Did you pay interest on a loan for a new personal vehicle bought after 2024?', { h: 'Up to $10,000. Phases out above $100,000 of modified AGI ($200,000 jointly).' }),
      Q.date('carBought', 'Date the loan started', { w: 'car', flag: (v) => v && v < '2025-01-01' && 'Car loan originated before 2025 does not qualify.' }),
      Q.yn('carNew', 'Were you the first owner of the vehicle (not used)?', { w: 'car', flagNo: 'Used vehicles do not qualify for the car loan interest deduction.' }),
      Q.yn('carUs', 'Was final assembly in the United States?', { w: 'car', h: 'Check the window sticker, or a VIN starting with 1, 4 or 5.', flagNo: 'Vehicle not assembled in the U.S. does not qualify.' }),
      Q.yn('carLease', 'Is it a lease?', { w: 'car', flag: 'Leases do not qualify for the car loan interest deduction.' }),
      Q.txt('carVin', 'Vehicle identification number', { w: 'car', h: 'The VIN is required on the return.' }),
      Q.usd('carInt', 'Interest paid during the year', { w: 'car', doc: 'Lender statement of car loan interest paid (Form 1098-VLI when issued)' }),
      Q.yn('carBiz', 'Is the vehicle also used for business?', { w: 'car', h: 'The business share of the interest goes on Schedule C instead.' }),
    ] },
    { t: 'Part V: Enhanced deduction for seniors', items: [
      Q.box('seniorBox', 'Senior deduction', (a, g, Y) => {
        const t = ageAtYearEnd(g.tpDob, Y.year), s = ageAtYearEnd(g.spDob, Y.year);
        const c = (t !== null && t >= 65 ? 1 : 0) + (s !== null && s >= 65 && (g.fs || '').startsWith('Married filing jointly') ? 1 : 0);
        if (t === null) return { rows: [['Taxpayer date of birth', 'Not entered yet']] };
        return { rows: [['People age 65 or older on this return', String(c)], ['Maximum deduction', usdf(c * 6000)]], note: 'Reduced by 6% of modified AGI over $75,000 ($150,000 jointly). Requires a valid SSN and a joint return if married.' };
      }),
    ] },
  ],
});

const aMedical = (a, Y) => sum(a, ['mIns', 'mDoc', 'mDental', 'mRx', 'mHosp', 'mLtc', 'mEquip', 'mLodging', 'mOther']) + n(a.mMiles) * Y.miMed - n(a.mReimb);
const aSalt = (a, g, Y) => { const raw = Math.max(sum(a, ['tState', 'tEst', 'tPrior']), n(a.tSales)) + n(a.tRe) + n(a.tPp); const cap = (g.fs === 'Married filing separately') ? Y.salt / 2 : Y.salt; return { raw, allowed: Math.min(raw, cap), cap }; };
TI.add({
  id: 'schA', nav: 'Schedule A', title: 'Itemized deductions', form: 'Schedule A', part: 'Deductions',
  sub: 'Medical, taxes, interest, charity and casualty losses.',
  gate: { q: 'Did you pay mortgage interest, property tax, large medical bills or give to charity?', h: 'Worth asking even when the standard deduction is likely, because many states allow itemizing separately.' },
  groups: [
    { t: 'Medical and dental', d: 'Only the part over 7.5% of AGI counts. Leave out anything paid by insurance, an HSA or an FSA.', items: [
      Q.usd('mIns', 'Health, dental and vision premiums paid with after-tax money', { ln: 'Line 1', h: 'Include Medicare Part B and D. Leave out pre-tax payroll premiums and premiums deducted as self-employed.' }),
      Q.usd('mDoc', 'Doctors, specialists, therapy, chiropractic, lab fees'),
      Q.usd('mDental', 'Dental, orthodontic and vision care, glasses, contacts'),
      Q.usd('mRx', 'Prescriptions and insulin'),
      Q.usd('mHosp', 'Hospital, surgery, nursing home and in-home nursing care'),
      Q.usd('mLtc', 'Long-term care insurance premiums', { h: 'Limited by age.' }),
      Q.usd('mEquip', 'Medical equipment, hearing aids, home modifications'),
      Q.num('mMiles', 'Miles driven for medical care', { u: 'miles', h: Y => `${Y.year} rate: ${miMedTxt(Y)}.` }),
      Q.usd('mLodging', 'Lodging and travel for treatment away from home', { h: 'Lodging is limited to $50 per person per night.' }),
      Q.usd('mOther', 'Other medical expenses'),
      Q.usd('mReimb', 'Reimbursements received from insurance, HSA or FSA for the amounts above'),
    ] },
    { t: 'Taxes you paid', items: [
      Q.usd('tState', 'State and local income tax withheld (W-2s and 1099s)', { ln: 'Line 5a' }),
      Q.usd('tEst', 'State estimated tax payments made during the year', { ln: 'Line 5a' }),
      Q.usd('tPrior', 'Balance paid this year with a prior-year state return', { ln: 'Line 5a' }),
      Q.usd('tSales', 'General sales tax, if you choose it instead of income tax', { ln: 'Line 5a', h: 'Use the IRS table amount plus tax on a vehicle, boat or home building materials. Helpful in states with no income tax.' }),
      Q.usd('tRe', 'Real estate taxes on your home and other personal property', { ln: 'Line 5b', doc: 'Property tax bills or Form 1098 showing taxes paid from escrow' }),
      Q.usd('tPp', 'Personal property tax based on value (vehicle registration)', { ln: 'Line 5c' }),
      Q.usd('tOther', 'Other taxes: foreign income tax not taken as a credit', { ln: 'Line 6' }),
      Q.box('saltBox', 'State and local tax limit', (a, g, Y) => {
        const s = aSalt(a, g, Y); if (!s.raw) return null;
        return { rows: [['State and local taxes entered', usdf(s.raw)], [Y.year + ' cap', usdf(s.cap)], ['Deductible', usdf(s.allowed)]], note: Y.saltNote ? 'The cap is ' + Y.saltNote + '.' : '' };
      }),
    ] },
    { t: 'Interest you paid', items: [
      Q.usd('iMort', 'Home mortgage interest reported on Form 1098', { ln: 'Line 8a', doc: 'Form 1098 for every mortgage and home equity loan' }),
      Q.usd('iMortNo1098', 'Mortgage interest not on a Form 1098 (private lender)', { ln: 'Line 8b', h: 'The lender\'s name, address and SSN are required.' }),
      Q.usd('iPoints', 'Points not reported on Form 1098', { ln: 'Line 8c' }),
      Q.sel('iLoanDate', 'When was the mortgage taken out?', ['Before December 16, 2017', 'After December 15, 2017', 'More than one loan'], { h: 'Older loans have a $1,000,000 limit. Newer loans have a $750,000 limit.' }),
      Q.usd('iBalance', 'Average mortgage balance during the year', { flag: v => n(v) > 750000 && 'Mortgage balance over $750,000: interest limitation worksheet.' }),
      Q.yn('iAllHome', 'Was all of the loan money used to buy, build or improve the home?', { flagNo: 'Part of the mortgage or home equity loan was used for other purposes: that interest is not deductible.' }),
      Q.yn('iRefi', 'Did you refinance or buy a home this year?', { doc: 'Closing disclosure for the purchase or refinance', h: 'Points on a refinance are spread over the life of the loan.' }),
      Q.yn('iSecond', 'Is any interest for a second home?'),
      Q.usd('iPmi', 'Mortgage insurance premiums', { y: [2020, 2021], ln: 'Line 8d', h: 'Deductible for 2020 and 2021 when AGI is under $109,000.' }),
      Q.usd('iPmi26', 'Mortgage insurance premiums', { y: [2026, 2030], ln: 'Line 8d', h: 'Deductible again starting in 2026.' }),
      Q.usd('iInvest', 'Investment interest (margin interest)', { ln: 'Line 9', h: 'Form 4952. Limited to net investment income.' }),
    ] },
    { t: 'Gifts to charity', items: [
      Q.usd('cCash', 'Gifts by cash, check, card or payroll deduction', { ln: 'Line 11', doc: 'Charity acknowledgment letters (required for any single gift of $250 or more)' }),
      Q.yn('cAck', 'Do you have a written receipt for every gift of $250 or more?', { w: a => n(a.cCash) > 0, flagNo: 'Missing written acknowledgment for gifts of $250 or more.' }),
      Q.usd('cNoncash', 'Value of donated clothing, household goods and other property', { ln: 'Line 12', h: 'Fair market (thrift shop) value. Items must be in good used condition.' }),
      Q.sel('cNoncashLvl', 'Size of the noncash gifts', ['$500 or less in total', 'Over $500 in total (Form 8283)', 'A single item or group over $5,000 (appraisal needed)'], { w: a => n(a.cNoncash) > 0, flag: v => v && v !== '$500 or less in total' && 'Noncash gifts over $500: Form 8283, with a qualified appraisal over $5,000.' }),
      Q.yn('cStock', 'Did you donate stock or other appreciated property?', { h: 'Held over a year: deduct full market value with no capital gain.' }),
      Q.yn('cVehicle', 'Did you donate a car, boat or plane?', { doc: 'Form 1098-C for the donated vehicle' }),
      Q.num('cMiles', 'Miles driven while volunteering', { u: 'miles', h: '14¢ a mile.' }),
      Q.usd('cOop', 'Out-of-pocket volunteer costs (supplies, uniforms)'),
      Q.usd('cCarry', 'Charitable carryover from a prior year', { ln: 'Line 13' }),
      Q.yn('cQcd', 'Were any gifts made directly from an IRA (QCD)?', { h: 'Those are excluded from income and cannot also be deducted here.' }),
      Q.yn('cBenefit', 'Did you receive anything in return for a gift (dinner, tickets, raffle)?', { h: 'Only the amount above the value received is deductible.' }),
      Q.note('For 2020 and 2021, cash gifts to public charities could be deducted up to 100% of AGI by election.', { y: [2020, 2021] }),
      Q.note('Starting in 2026, itemized charitable gifts count only above 0.5% of AGI.', { y: [2026, 2030] }),
    ] },
    { t: 'Casualty, theft and other', items: [
      Q.yn('casualty', 'Did you have an uninsured loss from a federally declared disaster?', { ln: 'Line 15', doc: 'Insurance claim, FEMA number, and before-and-after values', flag: 'Disaster loss: Form 4684. Consider claiming it on the prior-year return.' }),
      Q.usd('casualtyAmt', 'Loss after insurance', { w: 'casualty' }),
      Q.usd('oGamble', 'Gambling losses, up to winnings reported', { ln: 'Line 16' }),
      Q.usd('oOther', 'Other itemized deductions', { ln: 'Line 16', h: 'Impairment-related work expenses, estate tax on income in respect of a decedent, repayments over $3,000.' }),
      Q.usd('oEmployee', 'Unreimbursed employee expenses: tools, union dues, uniforms, travel', { h: 'Not deductible on the federal return for 2018 through 2025. Several states still allow them, so record the amount.' }),
      Q.usd('oInvest', 'Investment advisory and tax preparation fees', { h: 'Not deductible federally. Some states allow them.' }),
    ] },
    { t: 'Itemize or take the standard deduction?', items: [
      Q.box('aBox', 'Comparison', (a, g, Y) => {
        const s = aSalt(a, g, Y), med = aMedical(a, Y);
        const interest = sum(a, ['iMort', 'iMortNo1098', 'iPoints', 'iPmi', 'iPmi26', 'iInvest']);
        const charity = sum(a, ['cCash', 'cNoncash', 'cOop', 'cCarry']) + n(a.cMiles) * 0.14;
        const other = sum(a, ['casualtyAmt', 'oGamble', 'oOther']) + n(a.tOther);
        const item = s.allowed + interest + charity + other;
        if (!item && !med) return null;
        const t = ageAtYearEnd(g.tpDob, Y.year), sp = ageAtYearEnd(g.spDob, Y.year), mfj = (g.fs || '').startsWith('Married');
        const boxes = (t !== null && t >= 65 ? 1 : 0) + (g.tpBlind === 'Yes' ? 1 : 0) + (mfj && sp !== null && sp >= 65 ? 1 : 0) + (mfj && g.spBlind === 'Yes' ? 1 : 0);
        const std = stdFor(g, Y) + boxes * (mfj || (g.fs || '').startsWith('Qualifying') ? Y.addl.m : Y.addl.s);
        const rows = [['Medical before the 7.5% of AGI floor', usdf(med)], ['Taxes (after cap)', usdf(s.allowed)], ['Interest', usdf(interest)], ['Charity', usdf(charity)], ['Other', usdf(other)], ['Itemized total, without medical', usdf(item)]];
        if (g.fs) rows.push([Y.year + ' standard deduction for ' + g.fs.toLowerCase(), usdf(std)]);
        return { rows, note: !g.fs ? 'Choose a filing status to compare with the standard deduction.' : item > std ? 'Itemizing looks better by about ' + usdf(item - std) + ', before any medical.' : 'The standard deduction is larger by about ' + usdf(std - item) + ' unless medical expenses clear the floor.' };
      }),
    ] },
  ],
});

/* Schedule C: the small business deep dive. One instance per business. */
const vehCalc = (v, Y) => {
  const biz = n(v.bizMiles), tot = n(v.totMiles);
  const h2 = Y.mi2 ? Math.min(n(v.bizMilesH2), biz) : 0;
  const std = (biz - h2) * Y.mi + h2 * (Y.mi2 || 0);
  const pct = tot > 0 ? Math.min(1, biz / tot) : 0;
  const actualTotal = sum(v, ['gas', 'oil', 'repairs', 'tires', 'insurance', 'registration', 'lease', 'wash', 'garage', 'depr', 'otherVeh']);
  const actual = actualTotal * pct;
  const always = n(v.parking) + n(v.loanInt) * pct + n(v.propTax) * pct;
  let pick = std;
  if (v.method === 'Actual expenses') pick = actual; else if ((v.method || '').startsWith('Compare')) pick = Math.max(std, actual);
  return { biz, tot, pct, std, actual, actualTotal, always, total: pick + always, pick };
};
const hoCalc = (a) => {
  const sq = n(a.hoSqft), tot = n(a.hoTotSqft), months = a.hoMonths ? n(a.hoMonths) : 12;
  const pct = tot > 0 ? Math.min(1, sq / tot) : 0;
  const simp = Math.min(sq, 300) * 5 * (months / 12);
  const indirect = sum(a, ['hoRent', 'hoMortInt', 'hoTax', 'hoIns', 'hoUtil', 'hoRepairs', 'hoHoa', 'hoSecurity', 'hoOtherInd']);
  const actual = indirect * pct * (months / 12) + n(a.hoDirect);
  let pick = 0;
  if (a.ho === 'Yes') { if ((a.hoMethod || '').startsWith('Simplified')) pick = simp; else if ((a.hoMethod || '').startsWith('Actual')) pick = actual; else pick = Math.max(simp, actual); }
  return { pct, simp, actual, pick, indirect };
};
const C_EXP = ['e8', 'e10', 'e11', 'e12', 'e14', 'e15', 'e16a', 'e16b', 'e17', 'e18', 'e19', 'e20a', 'e20b', 'e21', 'e22', 'e23', 'e24a', 'e25', 'e26'];
const C_OTHER = ['o_bank', 'o_merchant', 'o_software', 'o_dues', 'o_edu', 'o_books', 'o_uniform', 'o_tools', 'o_phone', 'o_internet', 'o_postage', 'o_web', 'o_shows', 'o_gifts', 'o_baddebt', 'o_startup', 'o_security', 'o_other'];
const mealsCalc = (a, Y) => {
  const rest = Y.restaurant100 ? n(a.mealsRest) : 0;
  const other = n(a.mealsTotal) - rest;
  return Math.max(0, other) * (a.mealsDot === 'Yes' ? 0.8 : Y.mealPct) + rest + n(a.mealsFull);
};
const bizCalc = (b, Y) => {
  const gross = n(b.gross), ret = n(b.returns);
  const cogs = b.inv === 'Yes' ? Math.max(0, sum(b, ['invBeg', 'invPurch', 'invLabor', 'invMat', 'invOther']) - n(b.invPersonal) - n(b.invEnd)) : 0;
  const income = gross - ret - cogs + n(b.otherInc);
  const veh = (b.vehList || []).reduce((t, v) => t + vehCalc(v, Y).total, 0);
  const meals = mealsCalc(b, Y);
  const assets = (b.assetList || []).reduce((t, x) => t + (is(x.method, 'Section 179 (expense it all this year)', 'De minimis safe harbor (under $2,500 per item)') ? n(x.cost) * (x.bizPct ? n(x.bizPct) / 100 : 1) : 0), 0) + n(b.deprPrior);
  const exp = sum(b, C_EXP) + sum(b, C_OTHER) + veh + meals + assets;
  const ho = hoCalc(b);
  const tentative = income - exp;
  const hoAllowed = Math.max(0, Math.min(ho.pick, tentative));
  const net = tentative - hoAllowed;
  return { gross, cogs, income, veh, meals, assets, exp, ho: hoAllowed, hoFull: ho.pick, net };
};
const seCalc = (net, w2ss, Y) => {
  const base = net * 0.9235; if (base < 400) return 0;
  const ssRoom = Math.max(0, Y.ssBase - w2ss);
  return Math.min(base, ssRoom) * 0.124 + base * 0.029;
};

TI.add({
  id: 'schC', nav: 'Schedule C', title: 'Profit or loss from business', form: 'Schedule C', part: 'Business',
  sub: 'Sole proprietors, freelancers, gig workers and single-member LLCs. One entry for each separate business.',
  gate: { q: 'Did you or your spouse have self-employment, freelance, gig or small business income?', h: 'Includes anything on Form 1099-NEC or 1099-K, cash jobs and side work.' },
  repeat: { label: 'Business', name: b => b.name || b.activity, add: 'Add another business' },
  docs: ['Forms 1099-NEC, 1099-K and 1099-MISC received by the business', 'Profit and loss statement, or bank and credit card statements for the year', 'Prior-year Schedule C and depreciation schedule'],
  groups: [
    { t: 'Business profile', cf: true, items: [
      Q.sel('owner', 'Who owns this business?', ['Taxpayer', 'Spouse', 'Both spouses (qualified joint venture)'], { h: 'A qualified joint venture files one Schedule C for each spouse.' }),
      Q.txt('name', 'Business name, if different from your own', { ln: 'Line C' }),
      Q.txt('activity', 'Principal business or profession, and the product or service', { ln: 'Line A' }),
      Q.sel('industry', 'Industry', ['Construction or trades', 'Rideshare or delivery driver', 'Trucking or transportation', 'Real estate agent or broker', 'Consulting or professional services', 'Health care practitioner', 'Legal or accounting', 'Insurance or financial services', 'Beauty, salon or barber', 'Fitness or personal training', 'Child care', 'Cleaning or janitorial', 'Landscaping or lawn care', 'Retail or online sales', 'Food service, catering or food truck', 'Creative, design, photo or video', 'Content creator or influencer', 'IT or software', 'Teaching, tutoring or coaching', 'Performing arts or music', 'Direct sales or network marketing', 'Farming-related services', 'Repair and maintenance', 'Short-term rental with services', 'Other']),
      Q.txt('naics', 'Principal business code (6 digits)', { ln: 'Line B', h: 'From the list at the end of the Schedule C instructions.' }),
      Q.yn('hasEin', 'Does the business have an EIN?', { ln: 'Line D', h: 'Required if it has employees or a retirement plan.' }),
      Q.txt('ein', 'EIN', { w: 'hasEin' }),
      Q.sel('entity', 'How is the business set up?', ['Sole proprietor, no LLC', 'Single-member LLC', 'Qualified joint venture (spouses)', 'Statutory employee (W-2 box 13)', 'Multi-member LLC or partnership', 'S corporation or C corporation'], { flag: v => is(v, 'Multi-member LLC or partnership', 'S corporation or C corporation') && 'Entity files its own return (Form 1065 or 1120-S or 1120). Not a Schedule C.' }),
      Q.sel('addrSame', 'Where is the business located?', ['Home address', 'Separate rented space', 'Owned commercial space', 'Mobile or at client sites', 'Online only'], { ln: 'Line E' }),
      Q.txt('bizAddr', 'Business address', { w: a => is(a.addrSame, 'Separate rented space', 'Owned commercial space') }),
      Q.sel('method', 'Accounting method', ['Cash', 'Accrual', 'Other or hybrid', 'Not sure'], { ln: 'Line F' }),
      Q.date('started', 'Date the business started'),
      Q.yn('firstYear', 'Did you start or acquire this business this year?', { ln: 'Line H', flag: 'First-year business: start-up cost election, depreciation elections, method choices.' }),
      Q.yn('closed', 'Did the business close or was it sold this year?', { flag: 'Final-year business: dispose of assets, recapture, Form 4797 or 8594.' }),
      Q.yn('matPart', 'Did you materially participate (work in it regularly)?', { ln: 'Line G', flagNo: 'No material participation: passive activity rules, Form 8582.' }),
      Q.sel('hours', 'About how many hours a week do you work in it?', ['Under 5', '5 to 10', '10 to 20', '20 to 40', 'Over 40', 'Seasonal']),
      Q.sel('profitHist', 'In the last 5 years, how many years showed a profit?', ['New business', '0', '1', '2', '3 or more'], { flag: v => is(v, '0', '1', '2') && 'Repeated losses: document profit motive (hobby loss rules, section 183).' }),
      Q.yn('atRisk', 'Is all of the money invested in the business your own or borrowed with personal liability?', { ln: 'Line 32', flagNo: 'Some investment not at risk: Form 6198.' }),
      Q.sel('books', 'How do you keep the books?', ['QuickBooks, Xero or similar', 'Spreadsheet', 'App for mileage and receipts only', 'Bank and card statements', 'Paper receipts in a box', 'No records']),
      Q.yn('sepAcct', 'Is there a separate business bank account or card?', { flagNo: 'Business and personal funds are mixed: review statements for missed income and personal items.' }),
      Q.yn('salesTax', 'Do you collect sales tax or hold a state sales tax permit?'),
      Q.yn('licensed', 'Are required state or local business licenses current?'),
      Q.yn('multiState', 'Did you do business or have customers in other states?'),
    ] },
    { t: 'Form 1099 filing duties', items: [
      Q.yn('pay1099', Y => `Did you pay any one person or unincorporated business ${usdf(Y.nec)} or more for services or rent?`, { ln: 'Line I' }),
      Q.sel('filed1099', 'Did you file the required Forms 1099?', ['Yes, all filed', 'Some filed', 'No', 'Need help filing'], { ln: 'Line J', w: 'pay1099', flag: v => is(v, 'Some filed', 'No', 'Need help filing') && 'Required Forms 1099 not all filed: penalties apply, and line J must be answered truthfully.' }),
      Q.yn('w9', 'Do you have a Form W-9 from each contractor?', { w: 'pay1099' }),
      Q.yn('w2emp', 'Did you have employees on payroll?'),
    ] },
    { t: 'Part I: Income', items: [
      Q.num('necCount', 'How many Forms 1099-NEC did you receive?', { doc: 'Every Form 1099-NEC received' }),
      Q.usd('necTotal', 'Total of all 1099-NEC box 1 amounts'),
      Q.usd('kTotal', 'Total on Forms 1099-K (card, PayPal, Venmo, Square, platform payouts)', { h: Y => `For ${Y.year}, platforms report when payments are ${Y.k1099}. The gross includes fees, refunds and tips.` }),
      Q.yn('kPersonal', 'Does any 1099-K include personal payments or sales tax collected?', { w: a => n(a.kTotal) > 0 }),
      Q.usd('miscTotal', 'Total on Forms 1099-MISC for this business'),
      Q.usd('cashInc', 'Income not on any 1099: cash, checks, Zelle, Venmo, tips', { h: 'All income is reportable whether or not a form was issued.' }),
      Q.usd('gross', 'Total gross receipts or sales for the year', { ln: 'Line 1', h: 'Everything received before any expenses. Should be at least the total of the 1099s.' }),
      Q.box('grossChk', 'Income check', (a) => {
        const f = n(a.necTotal) + n(a.kTotal) + n(a.miscTotal), g = n(a.gross); if (!f && !g) return null;
        return { rows: [['Forms 1099 total', usdf(f)], ['Plus income with no form', usdf(n(a.cashInc))], ['Gross receipts entered', usdf(g)]], note: g && g < f ? 'Gross receipts are less than the 1099 total. The IRS matches these forms, so explain any difference (refunds, personal payments, duplicates).' : '' };
      }, { flag: (v, a) => n(a.gross) > 0 && n(a.gross) < n(a.necTotal) + n(a.kTotal) + n(a.miscTotal) && 'Schedule C gross receipts are lower than the Forms 1099 received.' }),
      Q.usd('returns', 'Refunds and allowances given to customers', { ln: 'Line 2' }),
      Q.yn('salesTaxIn', 'Is sales tax you collected included in gross receipts?', { w: 'salesTax', h: 'If yes, deduct the tax remitted on line 23.' }),
      Q.usd('otherInc', 'Other business income', { ln: 'Line 6', h: 'Fuel tax credits, business account interest, scrap sales, recovered bad debts, prizes.' }),
      Q.yn('barterC', 'Did the business trade goods or services for other goods or services?'),
      Q.yn('cryptoC', 'Was the business paid in digital assets?'),
      Q.yn('statW2', 'Is any income from a W-2 as a statutory employee?', { ln: 'Line 1 checkbox' }),
      Q.yn('prepaid', 'Did you receive deposits or advance payments for work to be done next year?', { w: ['method', 'Accrual'] }),
    ] },
    { t: 'Pandemic relief received', y: [2020, 2022], items: [
      Q.yn('ppp', 'Did the business receive a PPP loan?', { h: 'Forgiven PPP loans are tax-exempt and the expenses paid with them stay deductible.' }),
      Q.usd('pppAmt', 'PPP loan amount', { w: 'ppp' }),
      Q.sel('pppForgiven', 'Forgiveness status', ['Fully forgiven', 'Partly forgiven', 'Applied, waiting', 'Not applied', 'Repaying'], { w: 'ppp' }),
      Q.yn('eidlAdv', 'Did you receive an EIDL advance or targeted EIDL grant?', { h: 'Not taxable.' }),
      Q.yn('eidlLoan', 'Do you have an EIDL loan?', { h: 'A loan is not income. Interest paid is deductible.' }),
      Q.yn('stateGrant', 'Did you receive state or local relief grants?', { h: 'Usually taxable. A Form 1099-G is common.' }),
      Q.usd('stateGrantAmt', 'State and local grants', { w: 'stateGrant' }),
      Q.yn('rrf', 'Did you receive Restaurant Revitalization or Shuttered Venue funds?', { y: [2021, 2022] }),
      Q.yn('erc', 'Did you claim the Employee Retention Credit on payroll returns?', { flag: 'ERC claimed: reduce the wage deduction by the credit.' }),
      Q.yn('f7202', 'Were you unable to work because of COVID-19 illness, quarantine, or caring for someone?', { y: [2020, 2021], ln: 'Form 7202', flag: 'Form 7202 sick and family leave credit for the self-employed.' }),
      Q.num('f7202self', 'Days you could not work because of your own illness or quarantine', { y: [2020, 2021], w: 'f7202', u: 'days', h: 'Up to 10 days. 2020: April 1 to December 31. 2021: two periods, January to March and April to September.' }),
      Q.num('f7202care', 'Days you could not work because you cared for someone or a child\'s school was closed', { y: [2020, 2021], w: 'f7202', u: 'days' }),
    ] },
    { t: 'Part III: Cost of goods sold', items: [
      Q.yn('inv', 'Does the business make or buy products to sell, or keep inventory?'),
      Q.sel('invMethod', 'How is closing inventory valued?', ['Cost', 'Lower of cost or market', 'Other', 'Treated as non-incidental materials and supplies (small business)'], { ln: 'Line 33', w: 'inv' }),
      Q.yn('invChange', 'Any change in how quantities, costs or valuations were determined since last year?', { ln: 'Line 34', w: 'inv' }),
      Q.usd('invBeg', 'Inventory at the beginning of the year', { ln: 'Line 35', w: 'inv', h: 'Must match last year\'s ending inventory.' }),
      Q.usd('invPurch', 'Purchases of goods and materials for resale', { ln: 'Line 36', w: 'inv' }),
      Q.usd('invPersonal', 'Cost of items taken out for personal use', { ln: 'Line 36', w: 'inv' }),
      Q.usd('invLabor', 'Cost of labor to produce the goods (not your own pay)', { ln: 'Line 37', w: 'inv' }),
      Q.usd('invMat', 'Materials and supplies used in production', { ln: 'Line 38', w: 'inv' }),
      Q.usd('invOther', 'Other costs: freight in, packaging, production overhead', { ln: 'Line 39', w: 'inv' }),
      Q.usd('invEnd', 'Inventory at the end of the year', { ln: 'Line 41', w: 'inv' }),
      Q.yn('invCount', 'Was a physical count taken at year end?', { w: 'inv' }),
    ] },
    { t: 'Part II: Expenses', d: 'Enter the full-year total for each. Vehicle, meals, home office and equipment have their own sections below.', items: [
      Q.usd('e8', 'Advertising', { ln: 'Line 8', h: 'Website, online ads, business cards, signs, flyers, sponsorships, promotional items.' }),
      Q.usd('e10', 'Commissions and fees', { ln: 'Line 10', h: 'Platform fees (Uber, Etsy, DoorDash), referral fees, sales commissions to non-employees.' }),
      Q.usd('e11', 'Contract labor', { ln: 'Line 11', h: 'Independent contractors and subcontractors. Not employees and not yourself.' }),
      Q.usd('e12', 'Depletion', { ln: 'Line 12' }),
      Q.usd('e14', 'Employee benefit programs', { ln: 'Line 14', h: 'Health insurance and benefits for employees, not for the owner.' }),
      Q.usd('e15', 'Insurance other than health', { ln: 'Line 15', h: 'General liability, professional liability, business property, workers\' compensation, cyber. Vehicle insurance goes with the vehicle.' }),
      Q.usd('e16a', 'Mortgage interest on business property paid to a bank', { ln: 'Line 16a' }),
      Q.usd('e16b', 'Other business interest', { ln: 'Line 16b', h: 'Business loans, lines of credit, business credit card interest, equipment financing.' }),
      Q.usd('e17', 'Legal and professional services', { ln: 'Line 17', h: 'Attorney, bookkeeper, payroll service, and the business part of tax preparation.' }),
      Q.usd('e18', 'Office expense', { ln: 'Line 18', h: 'Paper, ink, postage, cleaning, small office items.' }),
      Q.usd('e19', 'Pension and profit-sharing plans for employees', { ln: 'Line 19', h: 'Contributions for employees only. The owner\'s own contribution goes on Schedule 1.' }),
      Q.usd('e20a', 'Rent or lease of vehicles, machinery and equipment', { ln: 'Line 20a' }),
      Q.usd('e20b', 'Rent of other business property', { ln: 'Line 20b', h: 'Office, shop, booth or chair rent, storage unit, coworking.' }),
      Q.usd('e21', 'Repairs and maintenance', { ln: 'Line 21', h: 'Fixing equipment or the business space. Improvements that add value are depreciated instead.' }),
      Q.usd('e22', 'Supplies', { ln: 'Line 22', h: 'Materials used up in the work that are not inventory.' }),
      Q.usd('e23', 'Taxes and licenses', { ln: 'Line 23', h: 'Business licenses, permits, employer payroll taxes, sales tax included in income, state gross receipts tax, property tax on business assets.' }),
      Q.usd('e24a', 'Travel', { ln: 'Line 24a', h: 'Airfare, lodging, rental car, rideshare, baggage and tips while away from home overnight on business. Meals go below.' }),
      Q.usd('e25', 'Utilities', { ln: 'Line 25', h: 'Electric, gas, water, phone and internet at a business location. Home office utilities go in the home office section.' }),
      Q.usd('e26', 'Wages paid to employees', { ln: 'Line 26', h: 'Gross W-2 wages, less any employment credits. Not owner draws.' }),
    ] },
    { t: 'Travel details', w: a => n(a.e24a) > 0, items: [
      Q.yn('trvOvernight', 'Was all of the travel overnight and away from the area where you normally work?'),
      Q.yn('trvMixed', 'Did any trip combine business with vacation days?', { h: 'Transportation is deductible only if the trip was primarily business. Lodging counts only for business days.' }),
      Q.yn('trvFamily', 'Did a spouse or family member travel with you?', { h: 'Their costs are personal unless they are employees with a business reason.' }),
      Q.yn('trvForeign', 'Any travel outside the U.S.?'),
      Q.yn('trvConv', 'Did you attend conventions, trade shows or seminars?'),
      Q.sel('trvRecords', 'What records do you have?', ['Receipts and a log with business purpose', 'Card statements only', 'Calendar only', 'None'], { flag: v => is(v, 'Calendar only', 'None') && 'Travel substantiation is weak (section 274(d) requires amount, time, place and business purpose).' }),
    ] },
    { t: 'Line 24b: Meals', items: [
      Q.usd('mealsTotal', 'Total business meals at full cost', { ln: 'Line 24b', h: Y => `Meals with clients, prospects or while traveling overnight. ${Y.year} deduction: ${Y.meals}.` }),
      Q.usd('mealsRest', 'Of that total, the amount bought from restaurants (dine-in, takeout or delivery)', { y: [2021, 2022], h: 'Deductible at 100% for 2021 and 2022. Grocery and convenience store food stays at 50%.' }),
      Q.usd('mealsFull', 'Meals that are fully deductible', { h: 'Food provided to the public as promotion, company-wide parties, or meals billed to and reimbursed by a client.' }),
      Q.yn('mealsDot', 'Are you subject to Department of Transportation hours-of-service limits (truck driver, pilot, railroad)?', { h: 'Those meals are 80% deductible.' }),
      Q.sel('mealsMethod', 'How did you track travel meals?', ['Actual receipts', 'Per diem (standard meal allowance)', 'Mix of both', 'No travel meals']),
      Q.num('mealsPerDiemDays', 'Days away from home overnight', { w: a => is(a.mealsMethod, 'Per diem (standard meal allowance)', 'Mix of both'), u: 'days' }),
      Q.usd('entertain', 'Entertainment: tickets, golf, concerts, club dues', { h: 'Not deductible since 2018. Record it so it stays out of the meals line.' }),
      Q.yn('mealsRecords', 'For each meal, can you show who you were with and the business purpose?', { flagNo: 'Meal substantiation missing (who, where, business purpose).' }),
      Q.box('mealsBox', 'Deductible meals', (a, g, Y) => {
        if (!n(a.mealsTotal) && !n(a.mealsFull)) return null;
        return { rows: [['Meals at full cost', usdf(n(a.mealsTotal) + n(a.mealsFull))], ['Deductible on line 24b', usdf(mealsCalc(a, Y))]], note: `${Y.year} rule: ${Y.meals}.` };
      }),
    ] },
    { t: 'Part V: Other expenses', d: 'These total to line 27a.', items: [
      Q.usd('o_bank', 'Bank service charges', { ln: 'Part V' }),
      Q.usd('o_merchant', 'Credit card and payment processing fees', { ln: 'Part V', h: 'Square, Stripe, PayPal. Do not repeat fees already on line 10.' }),
      Q.usd('o_software', 'Software and subscriptions', { ln: 'Part V', h: 'Accounting software, design tools, cloud storage, scheduling apps.' }),
      Q.usd('o_dues', 'Professional dues and memberships', { ln: 'Part V', h: 'Trade associations, licensing boards, chamber of commerce. Country club and gym dues are not deductible.' }),
      Q.usd('o_edu', 'Continuing education and training', { ln: 'Part V', h: 'Courses and seminars that maintain or improve skills in this business. Not education for a new trade.' }),
      Q.usd('o_books', 'Books, publications and reference material', { ln: 'Part V' }),
      Q.usd('o_uniform', 'Uniforms, protective gear and their cleaning', { ln: 'Part V', h: 'Only clothing not suitable for everyday wear.' }),
      Q.usd('o_tools', 'Small tools and equipment', { ln: 'Part V', h: 'Items under $2,500 each can be expensed with the de minimis safe harbor election.' }),
      Q.usd('o_phone', 'Cell phone, business share', { ln: 'Part V' }),
      Q.sel('phonePct', 'What share of the phone use is business?', ['100% (separate business line)', '75%', '50%', '25%', 'Other'], { w: a => n(a.o_phone) > 0 }),
      Q.usd('o_internet', 'Internet, business share (not counted in the home office)', { ln: 'Part V' }),
      Q.usd('o_postage', 'Postage, shipping and delivery', { ln: 'Part V' }),
      Q.usd('o_web', 'Website, hosting and domain', { ln: 'Part V' }),
      Q.usd('o_shows', 'Trade show, booth and event fees', { ln: 'Part V' }),
      Q.usd('o_gifts', 'Business gifts', { ln: 'Part V', h: 'Limited to $25 per recipient per year.' }),
      Q.usd('o_baddebt', 'Bad debts from sales already reported as income', { ln: 'Part V', w: ['method', 'Accrual', 'Other or hybrid'] }),
      Q.usd('o_startup', 'Start-up and organizational costs', { ln: 'Part V', h: 'Up to $5,000 deductible in the first year. The rest is spread over 180 months.' }),
      Q.usd('o_security', 'Security, alarm, waste removal and janitorial', { ln: 'Part V' }),
      Q.usd('o_other', 'Anything else', { ln: 'Part V' }),
      Q.long('o_otherDesc', 'Describe the other expenses, with amounts', { w: a => n(a.o_other) > 0 }),
      Q.multi('nonded', 'Did the business pay for any of these? They are not deductible on Schedule C.', ['Fines, penalties or traffic tickets', 'Political contributions or lobbying', 'Personal living expenses', 'Draws or payments to yourself', 'Your own health insurance', 'Your own retirement contributions', 'Life insurance on yourself', 'Federal income tax or estimated tax payments', 'Commuting from home to a regular workplace', 'Clothing suitable for everyday wear', 'Charitable donations', 'None'], { h: 'Health insurance and retirement for the owner are deducted on Schedule 1. Donations go on Schedule A.' }),
    ] },
    { t: 'Vehicles', d: 'Part IV of Schedule C and Form 4562. One entry for each vehicle used in the business.', repeat: { key: 'vehList', label: 'Vehicle', name: v => [v.yr, v.make].filter(Boolean).join(' '), add: 'Add a vehicle' }, items: [
      Q.txt('yr', 'Model year'),
      Q.txt('make', 'Make and model'),
      Q.sel('type', 'Vehicle type', ['Car', 'SUV or crossover', 'Pickup truck', 'Van', 'Heavy SUV, truck or van over 6,000 lbs GVWR', 'Motorcycle', 'Other']),
      Q.sel('own', 'Owned or leased?', ['Owned', 'Financed', 'Leased']),
      Q.date('inSvc', 'Date first used for this business', { ln: 'Line 43' }),
      Q.num('odoStart', 'Odometer on January 1', { u: 'miles' }),
      Q.num('odoEnd', 'Odometer on December 31', { u: 'miles' }),
      Q.num('totMiles', 'Total miles driven this year, all purposes', { u: 'miles' }),
      Q.num('bizMiles', 'Business miles', { ln: 'Line 44a', u: 'miles', h: 'Client visits, job sites, supply runs, bank and post office trips, driving between jobs. For gig drivers this includes miles between pickups while online.' }),
      Q.num('bizMilesH2', 'Of those business miles, how many were driven July 1 to December 31?', { y: [2022, 2022], u: 'miles', h: 'The 2022 rate rose mid-year from 58.5¢ to 62.5¢.' }),
      Q.num('commMiles', 'Commuting miles', { ln: 'Line 44b', u: 'miles', h: 'Home to a regular place of business is commuting and not deductible, unless the home office is the principal place of business.' }),
      Q.num('otherMiles', 'Other personal miles', { ln: 'Line 44c', u: 'miles' }),
      Q.yn('offDuty', 'Was the vehicle available for personal use during off-duty hours?', { ln: 'Line 45' }),
      Q.yn('otherVehicle', 'Do you or your spouse have another vehicle for personal use?', { ln: 'Line 46' }),
      Q.yn('evidence', 'Do you have evidence to support the business miles?', { ln: 'Line 47a', flagNo: 'No evidence for vehicle deduction (line 47a answered No).' }),
      Q.yn('written', 'Is the evidence written?', { ln: 'Line 47b', w: 'evidence' }),
      Q.sel('log', 'What kind of mileage record do you have?', ['Mileage app (MileIQ, Everlance, Stride, etc.)', 'Written log kept at the time', 'Platform report (Uber, Lyft, DoorDash)', 'Calendar and maps reconstruction', 'Estimate only', 'None'], { flag: v => is(v, 'Estimate only', 'None') && 'Mileage is an estimate with no contemporaneous log.' }),
      Q.sel('method', 'Which method do you want to use?', ['Standard mileage rate', 'Actual expenses', 'Compare both and use the larger'], { h: Y => `${Y.year} standard rate: ${miTxt(Y)}.` }),
      Q.sel('priorMethod', 'Method used for this vehicle in earlier years', ['First year in business use', 'Standard mileage rate', 'Actual expenses with regular depreciation', 'Actual expenses with Section 179 or bonus', 'Not sure'], { flag: (v, a) => is(v, 'Actual expenses with regular depreciation', 'Actual expenses with Section 179 or bonus') && a.method !== 'Actual expenses' && 'Vehicle used actual expenses before: generally cannot switch to the standard mileage rate.' }),
      Q.usd('parking', 'Business parking fees and tolls', { h: 'Deductible under either method.' }),
      Q.usd('loanInt', 'Interest paid on the vehicle loan', { w: ['own', 'Financed'], h: 'The business share is deductible under either method.' }),
      Q.usd('propTax', 'Personal property tax on the vehicle', { h: 'The business share is deductible under either method.' }),
      Q.usd('gas', 'Gas, charging and fuel', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('oil', 'Oil changes and routine service', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('repairs', 'Repairs', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('tires', 'Tires', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('insurance', 'Insurance', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('registration', 'Registration and license fees', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('lease', 'Lease payments', { w: a => a.own === 'Leased' && a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('wash', 'Car washes and detailing', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('garage', 'Garage rent', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('otherVeh', 'Other vehicle costs', { w: a => a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('cost', 'Purchase price, including sales tax', { w: a => is(a.own, 'Owned', 'Financed') && a.method && a.method !== 'Standard mileage rate' }),
      Q.date('bought', 'Purchase date', { w: a => is(a.own, 'Owned', 'Financed') && a.method && a.method !== 'Standard mileage rate' }),
      Q.usd('depr', 'Depreciation for this year, if already known', { w: a => is(a.own, 'Owned', 'Financed') && a.method && a.method !== 'Standard mileage rate', h: 'Leave blank for the preparer to compute. Luxury auto limits apply.' }),
      Q.yn('sold', 'Was this vehicle sold, traded or taken out of business use this year?', { flag: 'Business vehicle disposed: compute gain or loss and depreciation recapture (Form 4797).' }),
      Q.box('vehBox', 'Vehicle deduction', (a, g, Y) => {
        if (!n(a.bizMiles)) return null; const c = vehCalc(a, Y);
        const rows = [['Business use', c.tot ? Math.round(c.pct * 100) + '%' : 'Enter total miles'], ['Standard mileage (' + miTxt(Y) + ')', usdf(c.std)]];
        if (c.actualTotal) rows.push(['Actual expenses × business use', usdf(c.actual)]);
        if (c.always) rows.push(['Parking, tolls, loan interest, property tax', usdf(c.always)]);
        rows.push(['Estimated for line 9', usdf(c.total)]);
        const odo = n(a.odoEnd) - n(a.odoStart);
        let note = '';
        if (n(a.odoEnd) && c.tot && Math.abs(odo - c.tot) > 50) note = 'Odometer readings show ' + numf(odo) + ' miles, but total miles entered is ' + numf(c.tot) + '.';
        else if (c.tot && n(a.bizMiles) + n(a.commMiles) + n(a.otherMiles) > c.tot + 1) note = 'Business, commuting and personal miles add up to more than the total.';
        else if (c.pct === 1 && a.otherVehicle !== 'Yes') note = '100% business use with no other personal vehicle is rarely accepted on audit.';
        return { rows, note };
      }, { flag: (v, a) => n(a.totMiles) > 0 && n(a.bizMiles) >= n(a.totMiles) && a.otherVehicle !== 'Yes' && 'Vehicle claimed at 100% business use with no other personal vehicle.' }),
    ] },
    { t: 'Business use of your home', d: 'Form 8829 or the simplified method.', items: [
      Q.yn('ho', 'Do you use part of your home regularly and only for this business?', { ln: 'Line 30', h: 'The space cannot double as a guest room or family area. Inventory storage and day care have looser rules.' }),
      Q.multi('hoTest', 'Which of these describe the space?', ['My main place of business', 'Where I do the administrative work, with no other fixed office', 'Where I regularly meet clients or customers', 'A separate structure (detached garage, studio, shed)', 'Storage for inventory or product samples', 'Licensed day care'], { w: 'ho' }),
      Q.yn('hoOtherOffice', 'Do you also have an office somewhere else?', { w: 'ho' }),
      Q.num('hoSqft', 'Square feet used only for business', { ln: '8829 line 1', w: 'ho', u: 'sq ft' }),
      Q.num('hoTotSqft', 'Total square feet of the home', { ln: '8829 line 2', w: 'ho', u: 'sq ft' }),
      Q.sel('hoMonths', 'Months the space was used for business this year', ['12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1'], { w: 'ho' }),
      Q.sel('hoMethod', 'Which method?', ['Simplified ($5 per square foot, up to 300 sq ft)', 'Actual expenses (Form 8829)', 'Compare both and use the larger'], { w: 'ho' }),
      Q.sel('hoOwn', 'Do you own or rent the home?', ['Own', 'Rent'], { w: 'ho' }),
      Q.usd('hoRent', 'Rent paid for the year', { w: a => a.ho === 'Yes' && a.hoOwn === 'Rent' }),
      Q.usd('hoMortInt', 'Mortgage interest for the year', { ln: '8829 line 10', w: a => a.ho === 'Yes' && a.hoOwn === 'Own' }),
      Q.usd('hoTax', 'Real estate taxes for the year', { ln: '8829 line 11', w: a => a.ho === 'Yes' && a.hoOwn === 'Own' }),
      Q.usd('hoIns', 'Homeowner\'s or renter\'s insurance', { ln: '8829 line 18', w: 'ho' }),
      Q.usd('hoUtil', 'Utilities: electric, gas, water, trash', { ln: '8829 line 21', w: 'ho' }),
      Q.usd('hoRepairs', 'Repairs and maintenance for the whole home', { ln: '8829 line 20', w: 'ho' }),
      Q.usd('hoHoa', 'HOA or condo fees', { w: 'ho' }),
      Q.usd('hoSecurity', 'Security system and pest control', { w: 'ho' }),
      Q.usd('hoOtherInd', 'Other whole-home costs', { w: 'ho' }),
      Q.usd('hoDirect', 'Costs for the office space alone (painting or repairs in that room)', { w: 'ho', h: 'Direct expenses are deductible in full.' }),
      Q.date('hoBought', 'Date the home was purchased', { w: a => a.ho === 'Yes' && a.hoOwn === 'Own' && !(a.hoMethod || '').startsWith('Simplified') }),
      Q.usd('hoCost', 'Purchase price plus improvements', { ln: '8829 line 37', w: a => a.ho === 'Yes' && a.hoOwn === 'Own' && !(a.hoMethod || '').startsWith('Simplified') }),
      Q.usd('hoLand', 'Value of the land included in that price', { ln: '8829 line 38', w: a => a.ho === 'Yes' && a.hoOwn === 'Own' && !(a.hoMethod || '').startsWith('Simplified') }),
      Q.date('hoFirstUse', 'Date the office was first used for business', { w: a => a.ho === 'Yes' && a.hoOwn === 'Own' && !(a.hoMethod || '').startsWith('Simplified') }),
      Q.usd('hoCarry', 'Unused home office expenses carried over from last year', { ln: '8829 lines 25 and 31', w: 'ho' }),
      Q.num('hoDaycareHrs', 'Hours per week the home is used for day care', { w: a => has(a.hoTest, 'Licensed day care'), u: 'hours' }),
      Q.box('hoBox', 'Home office deduction', (a) => {
        if (a.ho !== 'Yes' || !n(a.hoSqft)) return null; const c = hoCalc(a);
        const rows = [['Business share of home', n(a.hoTotSqft) ? (c.pct * 100).toFixed(1) + '%' : 'Enter total square feet'], ['Simplified method', usdf(c.simp)]];
        if (c.indirect || n(a.hoDirect)) rows.push(['Actual expenses, before depreciation', usdf(c.actual)]);
        return { rows, note: 'The deduction cannot exceed the profit of the business. With the actual method, depreciation on an owned home is added by the preparer and is recaptured when the home is sold.' };
      }),
    ] },
    { t: 'Equipment and depreciation', d: 'Form 4562. Items bought this year that last more than a year.', repeat: { key: 'assetList', label: 'Asset', name: x => x.desc, add: 'Add an asset' }, items: [
      Q.txt('desc', 'What is it?'),
      Q.sel('cat', 'Category', ['Computer, phone or peripheral (5-year)', 'Office furniture and fixtures (7-year)', 'Machinery and equipment (7-year)', 'Tools (5 or 7-year)', 'Camera, audio or video gear (5-year)', 'Off-the-shelf software (3-year)', 'Trailer (5-year)', 'Heavy vehicle over 6,000 lbs', 'Leasehold or interior improvement (15-year)', 'Land improvement: fence, paving (15-year)', 'Commercial building (39-year)', 'Intangible: purchased customer list, goodwill, franchise (15-year)', 'Other']),
      Q.date('acquired', 'Date purchased'),
      Q.date('inSvc', 'Date first used in the business'),
      Q.usd('cost', 'Cost, including sales tax, shipping and setup'),
      Q.sel('cond', 'New or used when you got it?', ['New', 'Used', 'Converted from personal use']),
      Q.usd('fmv', 'Value on the date it was converted to business use', { w: ['cond', 'Converted from personal use'], h: 'Basis is the lower of cost or value at conversion. No Section 179 or bonus.' }),
      Q.num('bizPct', 'Business use percentage', { u: '%', h: 'Over 50% is required for Section 179, and for bonus on listed property.' }),
      Q.sel('method', 'How do you want to write it off?', ['Section 179 (expense it all this year)', 'Bonus depreciation', 'Regular depreciation over its life', 'De minimis safe harbor (under $2,500 per item)', 'Preparer to decide'], { h: Y => `${Y.year}: Section 179 limit ${usdf(Y.s179)}. Bonus depreciation ${Y.bonus}.` }),
      Q.yn('financed', 'Was it financed or traded for?'),
    ] },
    { t: 'Existing assets and disposals', items: [
      Q.yn('priorAssets', 'Does the business have equipment or property being depreciated from earlier years?', { doc: 'Depreciation schedule from the prior-year return' }),
      Q.usd('deprPrior', 'Depreciation for this year on those assets, if known', { ln: 'Line 13', w: 'priorAssets' }),
      Q.yn('disposed', 'Did you sell, trade, scrap or stop using any business asset?', { flag: 'Business asset disposed: Form 4797 and depreciation recapture.' }),
      Q.long('disposedDesc', 'What was it, the date, and the amount received', { w: 'disposed' }),
      Q.yn('deMinimis', 'Do you want to elect the de minimis safe harbor for items of $2,500 or less?', { h: 'An annual election statement attached to the return.' }),
      Q.yn('listed', 'Is any equipment also used personally (computer, camera, vehicle)?'),
    ] },
    { t: 'Employees and contractors', items: [
      Q.num('empCount', 'Number of W-2 employees during the year', { w: 'w2emp' }),
      Q.sel('payrollBy', 'Who runs payroll?', ['Payroll service (ADP, Gusto, Paychex, etc.)', 'Accountant or bookkeeper', 'I do it myself', 'Not set up'], { w: 'w2emp', flag: v => v === 'Not set up' && 'Employees paid without payroll set up.' }),
      Q.yn('f941', 'Were Forms 941, 940, W-2 and W-3 and state payroll returns all filed?', { w: 'w2emp', doc: 'Forms 941, 940 and W-3 for the year', flagNo: 'Payroll returns not all filed.' }),
      Q.usd('empTax', 'Employer share of payroll taxes paid', { w: 'w2emp', h: 'Include this in line 23 above.' }),
      Q.yn('familyEmp', 'Do you employ your spouse, your children or your parents?', { h: 'A sole proprietor\'s child under 18 is exempt from Social Security and Medicare tax.' }),
      Q.yn('empRetire', 'Do you offer employees a retirement or health plan?', { w: 'w2emp' }),
      Q.num('conCount', 'Number of independent contractors paid during the year'),
      Q.usd('conTotal', 'Total paid to contractors', { h: 'Should agree with line 11.' }),
      Q.yn('conCard', 'Were any contractors paid only by card or a payment app?', { h: 'Those are reported by the processor on Form 1099-K, so no 1099-NEC is needed.' }),
      Q.yn('conForeign', 'Were any contractors outside the U.S.?', { h: 'Keep Form W-8BEN on file.' }),
    ] },
    { t: 'Owner health insurance, retirement and estimates', d: 'These are deducted on Schedule 1 but depend on this business.', items: [
      Q.yn('sehi', 'Did you pay for your own health, dental or long-term care insurance?', { ln: 'Sch 1 line 17' }),
      Q.usd('sehiAmt', 'Premiums paid for you, your spouse and dependents', { w: 'sehi' }),
      Q.yn('sehiEmployer', 'Were you eligible for coverage through an employer plan (yours or your spouse\'s) in any month?', { w: 'sehi', h: 'No deduction for months you could have joined an employer plan.' }),
      Q.yn('sehiMkt', 'Was the insurance bought through the Marketplace with a premium tax credit?', { w: 'sehi', flag: 'Self-employed health insurance with premium tax credit: circular calculation (Rev. Proc. 2014-41).' }),
      Q.sel('retPlan', 'Do you have a self-employed retirement plan?', ['None', 'SEP-IRA', 'Solo 401(k)', 'SIMPLE IRA', 'Defined benefit plan', 'Want to open one'], { ln: 'Sch 1 line 16', h: Y => `${Y.year} limits: SEP up to ${usdf(Y.sep)}, 401(k) deferral ${usdf(Y.k401)}. A SEP can be opened and funded up to the filing deadline, including extensions.` }),
      Q.usd('retAmt', 'Contributions made or planned for this tax year', { w: a => a.retPlan && !is(a.retPlan, 'None', 'Want to open one') }),
      Q.yn('estPaid', 'Did you make quarterly estimated tax payments?', { h: 'Enter the dates and amounts under Payments.' }),
    ] },
    { t: 'Qualified business income deduction', d: 'Forms 8995 and 8995-A.', items: [
      Q.sel('sstb', 'Is this a specified service business?', ['No', 'Yes: health, law, accounting, actuarial, consulting, athletics, performing arts, financial or brokerage services', 'Not sure'], { h: Y => `Matters only when taxable income is over ${usdf(Y.qbiS)} (${usdf(Y.qbiJ)} married filing jointly) for ${Y.year}.` }),
      Q.usd('qbiWages', 'W-2 wages paid by the business', { w: 'w2emp' }),
      Q.usd('qbiUbia', 'Original cost of depreciable property still in use', { h: 'Only needed above the income threshold.' }),
      Q.yn('qbiCarry', 'Is there a qualified business loss carried forward from a prior year?'),
      Q.yn('lossYear', 'Do you expect a loss from this business this year?', { flag: 'Business loss: check at-risk, passive, excess business loss and NOL rules.' }),
    ] },
    { t: 'Business summary', items: [
      Q.box('cBox', 'Schedule C estimate', (a, g, Y) => {
        const c = bizCalc(a, Y); if (!c.gross && !c.exp) return null;
        const w2ss = (g.w2List || []).filter(w => (a.owner === 'Spouse') === (w.who === 'Spouse')).reduce((t, w) => t + n(w.b3), 0);
        const se = seCalc(c.net, w2ss, Y);
        const rows = [['Gross receipts', usdf(c.gross)]];
        if (n(a.returns)) rows.push(['Returns and allowances', usdf(-n(a.returns))]);
        if (c.cogs) rows.push(['Cost of goods sold', usdf(-c.cogs)]);
        if (n(a.otherInc)) rows.push(['Other income', usdf(n(a.otherInc))]);
        rows.push(['Gross income (line 7)', usdf(c.income)]);
        rows.push(['Car and truck (line 9)', usdf(c.veh)], ['Deductible meals (line 24b)', usdf(c.meals)], ['Section 179, de minimis and prior depreciation', usdf(c.assets)], ['All other expenses entered', usdf(c.exp - c.veh - c.meals - c.assets)], ['Home office (line 30)', usdf(c.ho)]);
        rows.push(['Estimated net profit (line 31)', usdf(c.net)]);
        rows.push(['Estimated self-employment tax', usdf(se)], ['Possible QBI deduction (20%)', usdf(Math.max(0, (c.net - se / 2) * 0.2))]);
        return { rows, note: 'An interview estimate from the answers above. Bonus and regular depreciation are not included. The return software computes the final figures.' + (c.hoFull > c.ho ? ' Home office is limited by profit, so ' + usdf(c.hoFull - c.ho) + ' may carry forward (actual method only).' : '') };
      }),
      Q.long('cNotes', 'Notes about this business'),
    ] },
  ],
});

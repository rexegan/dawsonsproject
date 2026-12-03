/* Client, dependents: the top of Form 1040. */
TI.add({
  id: 'client', nav: 'Client & filing status', title: 'Client and filing status', form: 'Form 1040, page 1', part: 'Start',
  sub: 'Who is filing, how they file, and what changed this year.',
  groups: [
    { t: 'Taxpayer', cf: true, items: [
      Q.txt('tpFirst', 'First name and middle initial'),
      Q.txt('tpLast', 'Last name'),
      Q.txt('tpSsn4', 'Last 4 digits of SSN or ITIN', { h: 'Only the last 4 are stored here. Collect the full number through your secure intake.', ph: '0000' }),
      Q.date('tpDob', 'Date of birth'),
      Q.txt('tpOcc', 'Occupation'),
      Q.txt('tpPhone', 'Best phone number'),
      Q.txt('tpEmail', 'Email'),
      Q.yn('tpBlind', 'Legally blind at year end?'),
      Q.yn('tpStudent', 'Full-time student for any 5 months of the year?'),
      Q.yn('tpDependent', 'Can someone else claim you as a dependent?', { flag: 'Taxpayer can be claimed as a dependent: limited standard deduction, no education credit or dependents of their own.' }),
      Q.sel('tpCitizen', 'Citizenship and residency', ['U.S. citizen', 'Resident alien (green card or substantial presence)', 'Nonresident alien', 'Dual-status this year'], { flag: v => is(v, 'Nonresident alien', 'Dual-status this year') && 'Nonresident or dual-status: Form 1040-NR rules may apply.' }),
      Q.yn('tpIpPin', 'Did the IRS issue you an Identity Protection PIN?', { doc: 'IRS IP PIN letter (CP01A) for each person who has one' }),
      Q.yn('tpMilitary', 'Active-duty military or reservist this year?'),
      Q.yn('tpClergy', 'Member of the clergy or a religious worker?', { flag: 'Clergy: check housing allowance, Form 4361 exemption and self-employment tax treatment.' }),
    ] },
    { t: 'Filing status', cf: true, items: [
      Q.sel('marital', 'Marital status on December 31', ['Single, never married', 'Married', 'Married but lived apart all of the last 6 months', 'Legally separated or divorced', 'Widowed this year', 'Widowed in one of the two prior years', 'Widowed earlier']),
      Q.sel('fs', 'Filing status for this return', ['Single', 'Married filing jointly', 'Married filing separately', 'Head of household', 'Qualifying surviving spouse', 'Not sure, needs review']),
      Q.yn('fsMfsItemize', 'Is your spouse itemizing deductions on their separate return?', { w: ['fs', 'Married filing separately'], h: 'If one spouse itemizes, the other must too.' }),
      Q.yn('fsMfsLivedApart', 'Did you live apart from your spouse all year?', { w: ['fs', 'Married filing separately'] }),
      Q.yn('fsCommunity', 'Did you live in a community property state?', { w: ['fs', 'Married filing separately'], flag: 'MFS in a community property state: Form 8958 allocation needed.' }),
      Q.yn('fsHohHome', 'Did you pay more than half the cost of keeping up the home?', { w: ['fs', 'Head of household'] }),
      Q.sel('fsHohPerson', 'Who is the qualifying person for head of household?', ['My child who lived with me more than half the year', 'Other relative who lived with me', 'My parent, who I support (may live elsewhere)', 'Not sure'], { w: ['fs', 'Head of household'] }),
      Q.date('spDeath', 'Date of spouse\'s death', { w: a => is(a.marital, 'Widowed this year', 'Widowed in one of the two prior years') }),
      Q.date('divorceDate', 'Date the divorce or separation was final', { w: ['marital', 'Legally separated or divorced'], h: 'Alimony under agreements signed after 2018 is not deductible or taxable.' }),
    ] },
    { t: 'Spouse', cf: true, w: a => is(a.marital, 'Married', 'Married but lived apart all of the last 6 months', 'Widowed this year'), items: [
      Q.txt('spFirst', 'Spouse first name and middle initial'),
      Q.txt('spLast', 'Spouse last name'),
      Q.txt('spSsn4', 'Last 4 digits of spouse SSN or ITIN', { ph: '0000' }),
      Q.date('spDob', 'Spouse date of birth'),
      Q.txt('spOcc', 'Spouse occupation'),
      Q.yn('spBlind', 'Spouse legally blind at year end?'),
      Q.yn('spStudent', 'Spouse a full-time student for any 5 months?'),
      Q.yn('spIpPin', 'Does your spouse have an IRS Identity Protection PIN?'),
      Q.sel('spCitizen', 'Spouse citizenship and residency', ['U.S. citizen', 'Resident alien', 'Nonresident alien'], { flag: v => v === 'Nonresident alien' && 'Nonresident alien spouse: consider the election to treat as resident, or MFS.' }),
    ] },
    { t: 'Home address and residency', cf: true, items: [
      Q.txt('addr', 'Street address'),
      Q.txt('city', 'City'),
      Q.sel('state', 'State', STATES),
      Q.txt('zip', 'ZIP code'),
      Q.yn('moved', 'Did you move during the year?'),
      Q.multi('otherStates', 'Other states you lived in or earned income in this year', STATES, { h: 'Each one may need its own state return.' }),
      Q.date('moveDate', 'Date of the move', { w: 'moved' }),
      Q.yn('addrChangedSinceLast', 'Is this a different address from last year\'s return?'),
      Q.sel('homeStatus', 'Do you own or rent your home?', ['Own with a mortgage', 'Own, no mortgage', 'Rent', 'Live with family or other', 'Military or employer housing']),
    ] },
    { t: 'This year at a glance', items: [
      Q.multi('lifeEvents', 'Which of these happened this year?', ['Got married', 'Divorced or separated', 'Had or adopted a child', 'Child turned 17', 'Child started or finished college', 'Dependent moved in or out', 'Death in the family', 'Bought a home', 'Sold a home', 'Refinanced', 'Changed jobs', 'Lost a job', 'Retired', 'Started a business', 'Closed or sold a business', 'Started receiving Social Security', 'Turned 65', 'Received an inheritance or large gift', 'Gave a gift over the annual exclusion', 'Hit by a federally declared disaster', 'Bought an electric vehicle', 'Installed solar or energy improvements', 'Had a debt cancelled or a foreclosure', 'Got an IRS or state notice', 'None of these']),
      Q.yn('digitalAssets', Y => `At any time during ${Y.year}, did you receive, sell, exchange or otherwise dispose of any ${Y.digital}?`, { ln: 'Form 1040, page 1', h: 'Everyone must answer this question on the return. Holding or buying with dollars alone is a No.', flag: 'Digital assets: Yes. Complete the digital asset questions under Schedule D.' }),
      Q.sel('pecf', 'Presidential Election Campaign Fund: send $3?', ['No', 'Taxpayer', 'Spouse', 'Both']),
      Q.yn('foreignAny', 'Did you have a foreign bank account, foreign income, or foreign assets?', { flag: 'Foreign items: complete Schedule B Part III. FBAR and Form 8938 may apply.' }),
      Q.yn('healthMarketplace', 'Did anyone in the household have Marketplace (Healthcare.gov or state exchange) insurance?', { doc: 'Form 1095-A, Health Insurance Marketplace Statement', flag: 'Marketplace coverage: Form 8962 is required to reconcile the premium tax credit.' }),
      Q.yn('disaster', 'Did you live or have a business in a federally declared disaster area?'),
    ] },
    { t: 'Prior returns and IRS contact', cf: true, items: [
      Q.yn('priorReturn', 'Do you have a copy of last year\'s federal and state returns?', { doc: 'Last year\'s federal and state returns' }),
      Q.sel('priorPrep', 'Who prepared last year\'s return?', ['This office', 'Another preparer', 'Self-prepared with software', 'Free program (VITA, Free File, Direct File)', 'Did not file']),
      Q.usd('priorAgi', 'Prior-year adjusted gross income', { h: 'Needed for e-file identity check and safe-harbor estimates.' }),
      Q.yn('unfiledYears', 'Are there any prior years you have not filed?', { flag: 'Unfiled prior-year returns.' }),
      Q.yn('irsNotice', 'Any IRS or state letters, audits or balances due in the last 12 months?', { doc: 'IRS and state notices received', flag: 'IRS or state correspondence on file: review before preparing.' }),
      Q.yn('irsPlan', 'Are you on an IRS payment plan or do you owe back taxes, child support or student loans in default?', { flag: 'Refund offset possible (back taxes, child support or federal debt).' }),
      Q.yn('idTheft', 'Have you been a victim of tax-related identity theft?'),
      Q.yn('amendNeeded', 'Is there anything on a prior return that needs to be corrected?', { flag: 'Possible amended return (Form 1040-X).' }),
      Q.yn('eicDisallowed', 'Has the IRS ever denied or reduced your EIC, child tax credit or education credit?', { flag: 'Prior credit disallowance: Form 8862 may be required.' }),
    ] },
  ],
});

TI.add({
  id: 'deps', nav: 'Dependents', title: 'Dependents and household', form: 'Form 1040, Dependents', part: 'Start',
  sub: 'One entry for each child or other person you support.',
  gate: { q: 'Do you have any children or other people who depend on you?' },
  groups: [
    { t: 'Dependents', cf: true, repeat: { key: 'depList', label: 'Dependent', name: d => [d.first, d.last].filter(Boolean).join(' '), add: 'Add a dependent', min: 1 }, items: [
      Q.txt('first', 'First name'),
      Q.txt('last', 'Last name'),
      Q.date('dob', 'Date of birth'),
      Q.sel('rel', 'Relationship to you', ['Son', 'Daughter', 'Stepchild', 'Foster child', 'Grandchild', 'Brother or sister', 'Niece or nephew', 'Parent', 'Grandparent', 'Other relative', 'Not related (lived with me all year)']),
      Q.sel('idType', 'Tax ID type', ['SSN valid for work', 'SSN not valid for work', 'ITIN', 'ATIN (adoption pending)', 'Applied for, not yet issued', 'None'], { h: 'The child tax credit and EIC need an SSN valid for work, issued before the due date of the return.' }),
      Q.txt('ssn4', 'Last 4 digits of the tax ID', { ph: '0000' }),
      Q.sel('months', 'Months lived in your home this year', ['12 (all year)', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0', 'Born or died this year (counts as all year)']),
      Q.sel('citizen', 'Citizenship', ['U.S. citizen or national', 'U.S. resident alien', 'Resident of Canada or Mexico', 'Other']),
      Q.yn('student', 'Full-time student for any 5 months of the year?', { w: (a, g, Y) => { const age = ageAtYearEnd(a.dob, Y.year); return age === null || (age >= 17 && age <= 24); } }),
      Q.yn('disabled', 'Permanently and totally disabled?'),
      Q.yn('married', 'Is this person married?'),
      Q.yn('jointReturn', 'Filing a joint return with their spouse?', { w: 'married' }),
      Q.usd('income', 'This person\'s gross income for the year', { h: 'Matters for qualifying relatives and for whether the dependent must file.' }),
      Q.yn('selfSupport', 'Did this person provide more than half of their own support?', { flag: 'Dependent provided over half of own support: fails the support test.' }),
      Q.yn('youSupport', 'Did you provide more than half of this person\'s support?', { w: a => is(a.rel, 'Parent', 'Grandparent', 'Other relative', 'Not related (lived with me all year)') }),
      Q.yn('otherClaim', 'Could anyone else claim this person (other parent, grandparent, partner)?', { flag: 'Another person may claim this dependent: apply tie-breaker rules.' }),
      Q.sel('custody', 'Custody arrangement', ['Lives with both parents', 'I am the custodial parent', 'I am the noncustodial parent', 'Not applicable']),
      Q.yn('f8332', 'Is there a signed Form 8332 or decree releasing the claim?', { w: a => is(a.custody, 'I am the custodial parent', 'I am the noncustodial parent'), doc: 'Form 8332 or divorce decree pages covering who claims the child' }),
      Q.yn('care', 'Did you pay for child care or day camp so you could work?', { flag: 'Dependent care paid: complete Form 2441 under Credits.' }),
      Q.yn('college', 'Did this person attend college or trade school?', { doc: 'Form 1098-T and receipts for books and required supplies' }),
      Q.yn('unearned', 'Did this child have investment income over the kiddie-tax threshold?', { h: 'About $2,200 to $2,700 depending on the year.', flag: 'Child with investment income: Form 8615 or Form 8814.' }),
      Q.box('depBox', 'What this dependent may qualify for', (a, g, Y) => {
        const age = ageAtYearEnd(a.dob, Y.year); if (age === null) return null;
        const rows = [['Age at end of ' + Y.year, String(age)]];
        const ctcOk = age < Y.ctcAge && a.idType === 'SSN valid for work';
        rows.push(['Child tax credit', age < Y.ctcAge ? (a.idType && !ctcOk ? 'Age fits, but needs an SSN valid for work' : 'Age fits (under ' + Y.ctcAge + ')') : 'Too old. Check the $500 credit for other dependents']);
        rows.push(['EIC qualifying child age test', age < 19 || (age < 24 && a.student === 'Yes') || a.disabled === 'Yes' ? 'Meets it' : 'Does not meet it']);
        rows.push(['Dependent care credit age test', age < 13 || a.disabled === 'Yes' ? 'Meets it (under 13 or disabled)' : 'Does not meet it']);
        return { rows, note: Y.year + ' child tax credit: ' + Y.ctc + '.' };
      }),
    ] },
    { t: 'Household', items: [
      Q.yn('nonDepHoh', 'Is there anyone who lived with you that you support but cannot claim?', { h: 'A child you released to the other parent can still qualify you for head of household and EIC.' }),
      Q.yn('depFiles', 'Will any dependent file their own return?', { h: 'They must check the box saying someone can claim them.' }),
      Q.yn('adopted', 'Did you adopt or begin adopting a child?', { flag: 'Adoption: Form 8839 credit and employer benefits.', doc: 'Adoption decree and itemized adoption expenses' }),
      Q.long('depNotes', 'Notes on custody, support or living arrangements'),
    ] },
  ],
});

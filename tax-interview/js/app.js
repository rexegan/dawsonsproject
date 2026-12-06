/* Interview engine: storage, rendering, live visibility, smart boxes, summary and export. */
(() => {
  const KEY = 'tax-interview-v1';
  const ORDER = ['client', 'deps', 'screen', 'w2', 'ret', 'schB', 'schD', 'sch1', 'schC', 'schE', 'schF', 'adj', 'sch1A', 'schA', 'sch2', 'schSE', 'schH', 'schJ', 'sch3', 'ctc', 'eic', 'schR', 'pay', 'wrap', 'year', 'summary'];
  const VIEWS = {
    screen: { id: 'screen', nav: 'Screening', title: 'Screening: which schedules apply?', form: 'All schedules', part: 'Start', sub: 'One question for each schedule. Answer these first and the rest of the interview narrows to what this client needs.' },
    year: { id: 'year', nav: 'Year figures', title: 'Key figures and law changes', form: 'Reference', part: 'Review', sub: 'The numbers this interview uses for the selected tax year.' },
    summary: { id: 'summary', nav: 'Summary & export', title: 'Interview summary', form: 'Review', part: 'Review', sub: 'Flags, follow-ups, documents to request, and every answer by schedule.' },
  };
  const PARTS = ['Start', 'Income', 'Business', 'Deductions', 'Taxes', 'Credits', 'Wrap-up', 'Review'];
  const YEAR_NOTES = {
    2020: ['Recovery Rebate Credit for the first two stimulus payments.', 'Up to $10,200 of unemployment excluded when modified AGI is under $150,000.', 'Up to $300 of cash charity deductible without itemizing.', 'Coronavirus-related retirement distributions up to $100,000: no 10% penalty, income spread over three years (Form 8915-E). Required minimum distributions waived.', 'Self-employed sick and family leave credits (Form 7202) and optional deferral of part of self-employment tax.', 'PPP loan forgiveness is tax-exempt and the expenses stay deductible.', 'Form 1099-NEC replaces box 7 of Form 1099-MISC for contractor pay.', 'Excess advance premium tax credit did not have to be repaid.', 'EIC and child tax credit may use 2019 earned income.', 'Last year for the tuition and fees deduction.'],
    2021: ['Child tax credit raised to $3,000 or $3,600, fully refundable, age 17 included, with advance payments (Letter 6419).', 'Third stimulus payment of $1,400 per person (Letter 6475).', 'Child and dependent care credit up to 50% of $8,000 or $16,000, refundable.', 'EIC expanded for workers without children, and the investment income limit rose to $10,000.', 'Restaurant meals 100% deductible for businesses.', 'Cash charity without itemizing: $300, or $600 on a joint return.', 'Form 7202 credits continue through September 30, 2021.', 'Premium tax credit expanded with no 400% income cliff.', 'Unemployment is fully taxable again.'],
    2022: ['Standard mileage rate changed mid-year: 58.5¢ through June, 62.5¢ from July.', 'Child tax credit, dependent care credit and EIC return to pre-2021 rules.', 'No charitable deduction for non-itemizers.', 'Restaurant meals 100% deductible for the last year.', 'Last year of 100% bonus depreciation.', 'Clean vehicles bought after August 16, 2022 need final assembly in North America.', 'The return asks about digital assets, not virtual currency.', 'Residential clean energy credit back to 30%.'],
    2023: ['Bonus depreciation falls to 80%.', 'New clean vehicle credit rules with income and price caps, and a used vehicle credit up to $4,000.', 'Energy efficient home improvement credit: 30%, up to $1,200 a year plus $2,000 for heat pumps.', 'Required minimum distribution age rises to 73.', 'Business meals back to 50%.', 'Large inflation adjustments to brackets and the standard deduction.'],
    2024: ['Bonus depreciation falls to 60%.', 'Form 1099-K threshold of $5,000 for the year.', 'Clean vehicle credit can be transferred to the dealer at the time of sale.', 'New penalty exceptions for emergency expenses and domestic abuse victims.', 'IRA limit rises to $7,000.', 'Direct File available in some states.'],
    2025: ['One Big Beautiful Bill Act: higher standard deduction ($15,750 single, $31,500 joint).', 'New Schedule 1-A: deductions for qualified tips (up to $25,000), qualified overtime (up to $12,500, or $25,000 joint), new car loan interest (up to $10,000) and a $6,000 deduction for each person 65 or older.', 'State and local tax cap raised to $40,000.', 'Child tax credit $2,200, and the taxpayer needs an SSN valid for work.', 'Bonus depreciation back to 100% for property acquired after January 19, 2025. Section 179 limit $2,500,000.', 'Clean vehicle credits end for vehicles acquired after September 30, 2025.', 'Home energy credits end for property installed after December 31, 2025.', 'Form 1099-K threshold back to $20,000 and 200 transactions. First year of Form 1099-DA for digital asset sales.'],
    2026: ['Preview year: forms and instructions are not final. Check each figure before relying on it.', 'Form 1099-NEC and 1099-MISC reporting threshold rises to $2,000.', 'Non-itemizers can deduct up to $1,000 of cash charity ($2,000 joint). Itemized charity counts only above 0.5% of AGI.', 'Clean vehicle and home energy credits are no longer available.', 'Mortgage insurance premiums deductible again.', 'Tips, overtime, car loan interest and senior deductions continue through 2028.', 'Gambling losses limited to 90% of losses, up to winnings.', 'Trump accounts for children open for contributions.'],
  };

  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(k => k !== null && k !== undefined && k !== false && e.append(k));
    return e;
  };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  /* ---------- storage ---------- */
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { store = null; }
  if (!store || !Array.isArray(store.clients) || !store.clients.length) store = { clients: [sampleClient()], cur: { cid: 'sample', year: 2024, sec: 'schC' } };
  let saveT;
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(store)); setSaved(true); } catch (e) { setSaved(false); } }, 250); };
  const setSaved = ok => { const s = $('#saveState'); if (s) s.textContent = ok ? 'Saved on this device' : 'Not saved: storage is unavailable here. Download the client file to keep it.'; };

  const client = () => store.clients.find(c => c.id === store.cur.cid) || store.clients[0];
  const year = () => store.cur.year;
  const Y = () => YEARS[year()];
  const ans = () => { const c = client(); c.years[year()] = c.years[year()] || {}; return c.years[year()]; };

  function sampleClient() {
    return { id: 'sample', name: 'Jordan Rivera (example)', years: { 2024: {
      tpFirst: 'Jordan', tpLast: 'Rivera (example)', tpDob: '1986-04-12', tpOcc: 'Electrician, self-employed', marital: 'Married', fs: 'Married filing jointly',
      spFirst: 'Casey', spLast: 'Rivera', spDob: '1988-09-30', spOcc: 'Dental hygienist', state: 'TX', homeStatus: 'Own with a mortgage', digitalAssets: 'No', lifeEvents: ['Bought a home'],
      gate_deps: 'Yes', depList: [{ first: 'Sam', last: 'Rivera', dob: '2015-06-02', rel: 'Son', idType: 'SSN valid for work', months: '12 (all year)', care: 'Yes' }],
      gate_w2: 'Yes', w2List: [{ who: 'Spouse', employer: 'Lakeside Dental', b1: '61200', b2: '6850', b3: '64000', b5: '64000', b12: ['D 401(k) deferrals'], b15: 'TX' }],
      gate_ret: 'No', gate_schB: 'Yes', gate_schD: 'No', gate_sch1: 'No', gate_schE: 'No', gate_schF: 'No', gate_schA: 'Yes', gate_schSE: 'Yes', gate_schH: 'No', gate_ctc: 'Yes',
      gate_schC: 'Yes', schC: [{ owner: 'Taxpayer', name: 'Rivera Electric', activity: 'Residential electrical contractor', industry: 'Construction or trades', entity: 'Single-member LLC', addrSame: 'Home address', method: 'Cash', firstYear: 'No', matPart: 'Yes', books: 'Spreadsheet', sepAcct: 'Yes',
        pay1099: 'Yes', filed1099: 'Some filed', w2emp: 'No', necCount: '4', necTotal: '88400', kTotal: '12650', cashInc: '9300', gross: '110350', inv: 'No',
        e8: '1450', e11: '14200', e15: '3100', e17: '950', e22: '11800', e23: '640', o_software: '720', o_tools: '2350', o_phone: '900', phonePct: '75%', o_dues: '310',
        mealsTotal: '1260', mealsMethod: 'Actual receipts', mealsRecords: 'Not sure',
        vehList: [{ yr: '2021', make: 'Ford Transit', type: 'Van', own: 'Financed', totMiles: '21400', bizMiles: '16850', commMiles: '0', otherMiles: '4550', evidence: 'Yes', written: 'Yes', log: 'Mileage app (MileIQ, Everlance, Stride, etc.)', method: 'Compare both and use the larger', offDuty: 'Yes', otherVehicle: 'Yes', parking: '185', gas: '5200', insurance: '1900', repairs: '1350' }],
        ho: 'Yes', hoTest: ['Where I do the administrative work, with no other fixed office'], hoSqft: '180', hoTotSqft: '2100', hoMonths: '12', hoMethod: 'Compare both and use the larger', hoOwn: 'Own', hoMortInt: '11200', hoTax: '5400', hoIns: '2100', hoUtil: '3600',
        assetList: [{ desc: 'Cable puller and conduit bender set', cat: 'Tools (5 or 7-year)', cost: '3800', cond: 'New', bizPct: '100', method: 'Section 179 (expense it all this year)' }],
        sehi: 'No', retPlan: 'Want to open one', estPaid: 'Yes', sstb: 'No' }],
      iMort: '11200', tRe: '5400', cCash: '2400', cAck: 'Yes',
    } } };
  }

  /* ---------- schema walking ---------- */
  const txt = (v, ...args) => typeof v === 'function' ? v(Y(), ...args) : v;
  const yrOk = x => !x.y || (year() >= x.y[0] && year() <= x.y[1]);
  const vis = (x, a, g, p) => {
    if (!yrOk(x)) return false;
    const w = x.w; if (!w) return true;
    if (typeof w === 'string') return a[w] === 'Yes';
    if (Array.isArray(w)) return w.slice(1).includes(a[w[0]]);
    return !!w(a, g, Y(), p);
  };
  const secOf = id => VIEWS[id] || TI.secs[id];
  const activeSecs = () => ORDER.map(secOf).filter(s => s && yrOk(s));
  const gateOf = (s, g) => s.gate ? g['gate_' + s.id] : 'Yes';
  const open = (s, g) => { const v = gateOf(s, g); return v === 'Yes' || v === 'Not sure'; };
  const scopes = (s, g) => { if (!s.repeat) return [g]; if (!Array.isArray(g[s.id])) g[s.id] = []; return g[s.id]; };
  const isInput = it => it.t !== 'note' && it.t !== 'box';
  const filled = v => Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '';
  function walk(s, g, fn) {
    if (!s.groups || !open(s, g)) return;
    scopes(s, g).forEach((a, i) => s.groups.forEach(grp => {
      if (!vis(grp, a, g, g)) return;
      const run = (sc, p, j) => grp.items.forEach(it => vis(it, sc, g, p) && fn(it, sc, { sec: s, i, grp, j, p }));
      if (grp.repeat) (a[grp.repeat.key] || []).forEach((inst, j) => run(inst, a, j)); else run(a, g, null);
    }));
  }
  const instLabel = (rep, inst, i) => { let nm = ''; try { nm = rep.name ? rep.name(inst) : ''; } catch (e) { nm = ''; } return rep.label + ' ' + (i + 1) + (nm ? ': ' + nm : ''); };
  const where = (c) => { const parts = []; if (c.sec.repeat) parts.push(instLabel(c.sec.repeat, scopes(c.sec, ans())[c.i], c.i)); if (c.grp.repeat && c.j !== null) parts.push(instLabel(c.grp.repeat, c.p[c.grp.repeat.key][c.j], c.j)); return parts.join(' / '); };
  function progress(s, g) {
    let total = 0, done = 0;
    walk(s, g, (it, a) => { if (isInput(it)) { total++; if (filled(a[it.id])) done++; } });
    return { total, done };
  }
  const fmt = (it, v) => {
    if (!filled(v)) return '';
    if (it.t === 'usd') return usdf(n(v));
    if (it.t === 'num') return numf(n(v)) + (it.u ? (it.u === '%' ? '%' : ' ' + it.u) : '');
    if (it.t === 'multi') return v.join('; ');
    return String(v);
  };
  function collect() {
    const g = ans(), flags = [], unsure = [], docs = new Set(), rows = [];
    activeSecs().forEach(s => {
      if (!s.groups) return;
      const gv = gateOf(s, g);
      if (s.gate && filled(gv)) rows.push({ sec: s, where: '', ln: '', q: s.gate.q, v: gv });
      if (s.gate && gv === 'Not sure') unsure.push({ sec: s, q: s.gate.q });
      if (!open(s, g)) return;
      if (s.gate && gv === 'Yes') (s.docs || []).forEach(d => docs.add(d));
      walk(s, g, (it, a, c) => {
        const v = it.t === 'box' ? null : a[it.id], loc = where(c);
        if (it.t === 'box') {
          let r = null; try { r = it.fn(a, g, Y(), c.p); } catch (e) { r = null; }
          if (r && r.rows) rows.push({ sec: s, where: loc, ln: '', q: it.q, box: r });
        } else if (isInput(it) && filled(v)) {
          rows.push({ sec: s, where: loc, ln: it.ln || '', q: txt(it.q), v: fmt(it, v) });
          if (v === 'Not sure') unsure.push({ sec: s, q: txt(it.q), where: loc });
          if (it.doc && (it.t !== 'sel' || !it.o.includes('Yes') || v === 'Yes') && (it.t !== 'usd' && it.t !== 'num' || n(v) > 0)) docs.add(it.doc);
        }
        let f = null;
        if (typeof it.flag === 'string') { if (v === 'Yes') f = it.flag; } else if (it.flag) { try { f = it.flag(v, a, g, Y(), c.p); } catch (e) { f = null; } }
        if (it.flagNo && v === 'No') f = it.flagNo;
        if (f) flags.push({ sec: s, text: f, where: loc });
      });
    });
    return { flags, unsure, docs: [...docs], rows };
  }

  /* ---------- rendering ---------- */
  let live = [];
  const main = () => $('#main');

  function control(it, a, id) {
    const set = v => { if (filled(v)) a[it.id] = v; else delete a[it.id]; if (it.id === 'tpFirst' || it.id === 'tpLast') syncName(); persist(); refresh(); };
    const v = a[it.id];
    if (it.t === 'sel') {
      const s = el('select', { id, onchange: e => set(e.target.value) }, el('option', { value: '', text: 'Select…' }), it.o.map(o => el('option', { value: o, text: o })));
      const opts = it.o.includes(v) || !filled(v) ? null : s.append(el('option', { value: v, text: v }));
      s.value = filled(v) ? v : ''; void opts; return s;
    }
    if (it.t === 'multi') {
      const cur = () => Array.isArray(a[it.id]) ? a[it.id] : [];
      const sumEl = el('summary', { id });
      const paint = () => { const c = cur(); sumEl.textContent = c.length ? (c.length <= 2 ? c.join(', ') : c.length + ' selected') : 'Select all that apply…'; sumEl.classList.toggle('has', c.length > 0); };
      const box = el('div', { class: 'multi-list' }, it.o.map(o => {
        const cb = el('input', { type: 'checkbox', checked: cur().includes(o), onchange: e => { let c = cur().filter(x => x !== o); if (e.target.checked) c = o === 'None' || o === 'None of these' ? [o] : c.filter(x => x !== 'None' && x !== 'None of these').concat(o); set(c); box.querySelectorAll('input').forEach((i, k) => { i.checked = c.includes(it.o[k]); }); paint(); } });
        return el('label', {}, cb, el('span', { text: o }));
      }));
      paint(); return el('details', { class: 'multi' }, sumEl, box);
    }
    if (it.t === 'long') { const t = el('textarea', { id, rows: 3, oninput: e => set(e.target.value) }); t.value = v || ''; return t; }
    if (it.t === 'date') { const d = el('input', { id, type: 'date', onchange: e => set(e.target.value), min: '1900-01-01', max: '2035-12-31' }); d.value = v || ''; return d; }
    const isNum = it.t === 'usd' || it.t === 'num';
    const inp = el('input', { id, type: 'text', inputmode: isNum ? 'decimal' : null, placeholder: it.ph || (it.t === 'usd' ? '0' : null), autocomplete: 'off', oninput: e => set(e.target.value),
      onblur: e => { if (/^(tpSsn|spSsn|ssn)$/.test(it.id)) { const d = e.target.value.replace(/\D/g, ''); if (d.length === 9) { e.target.value = d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5); a[it.id] = e.target.value; persist(); } } if (isNum && filled(e.target.value)) { const x = n(e.target.value); e.target.value = it.t === 'usd' ? x.toLocaleString('en-US', { maximumFractionDigits: 2 }) : x.toLocaleString('en-US', { maximumFractionDigits: 2 }); a[it.id] = String(x); persist(); } } });
    inp.value = filled(v) ? (isNum ? n(v).toLocaleString('en-US', { maximumFractionDigits: 2 }) : v) : '';
    if (it.t === 'usd') return el('div', { class: 'affix' }, el('span', { class: 'pre', text: '$' }), inp);
    if (it.t === 'num' && it.u) return el('div', { class: 'affix' }, inp, el('span', { class: 'post', text: it.u }));
    return inp;
  }

  function renderItem(it, a, g, p, path) {
    let node, update = null;
    if (it.t === 'note') node = el('p', { class: 'note', text: txt(it.text) });
    else if (it.t === 'box') {
      node = el('div', { class: 'smart' });
      update = () => {
        let r = null; try { r = it.fn(a, g, Y(), p); } catch (e) { r = null; }
        node.replaceChildren(); node.dataset.empty = r ? '' : '1'; if (!r) return;
        node.append(el('div', { class: 'smart-h' }, el('span', { class: 'tag', text: 'Smart box' }), el('strong', { text: it.q })));
        if (r.rows) node.append(el('dl', {}, r.rows.map((row, k) => el('div', { class: k === r.rows.length - 1 && r.rows.length > 2 ? 'last' : null }, el('dt', { text: row[0] }), el('dd', { text: row[1] })))));
        if (r.note) node.append(el('p', { class: 'smart-note', text: r.note }));
      };
    } else {
      const id = 'q-' + path + '-' + it.id;
      const help = txt(it.h);
      node = el('div', { class: 'q' + (it.t === 'long' ? ' wide' : '') },
        el('label', { for: id }, it.ln ? el('span', { class: 'ln', text: it.ln }) : null, el('span', { text: txt(it.q) })),
        el('div', { class: 'ctl' }, control(it, a, id)),
        help ? el('p', { class: 'help', text: help }) : null);
    }
    live.push({ node, show: () => vis(it, a, g, p) && !(it.t === 'box' && node.dataset.empty === '1'), update });
    return node;
  }

  function removeBtn(label, fn) {
    let armed = false, t;
    const b = el('button', { type: 'button', class: 'btn ghost sm danger', text: 'Remove', 'aria-label': 'Remove ' + label, onclick: () => { if (armed) return fn(); armed = true; b.textContent = 'Click again to remove'; t = setTimeout(() => { armed = false; b.textContent = 'Remove'; }, 3500); void t; } });
    return b;
  }

  function renderGroups(s, a, g, path) {
    return s.groups.filter(yrOk).map((grp, gi) => {
      const body = el('div', { class: 'grp-body' });
      if (grp.repeat) {
        const rep = grp.repeat; if (!Array.isArray(a[rep.key])) a[rep.key] = [];
        if (rep.min && !a[rep.key].length) a[rep.key].push({});
        a[rep.key].forEach((inst, j) => {
          const title = el('h4', { text: instLabel(rep, inst, j) });
          live.push({ node: title, show: () => true, update: () => { title.textContent = instLabel(rep, inst, j); } });
          body.append(el('div', { class: 'inst' }, el('div', { class: 'inst-h' }, title, removeBtn(rep.label, () => { a[rep.key].splice(j, 1); persist(); render(); })),
            el('div', { class: 'qs' }, grp.items.filter(yrOk).map(it => renderItem(it, inst, g, a, path + '-' + gi + '-' + j)))));
        });
        if (!a[rep.key].length) body.append(el('p', { class: 'empty', text: 'None added yet.' }));
        body.append(el('button', { type: 'button', class: 'btn add', text: '+ ' + rep.add, onclick: () => { a[rep.key].push({}); persist(); render(); focusLast(); } }));
      } else body.append(el('div', { class: 'qs' }, grp.items.filter(yrOk).map(it => renderItem(it, a, g, g, path + '-' + gi))));
      const node = el('section', { class: 'grp' }, el('header', {}, el('h3', { text: grp.t }), grp.d ? el('p', { text: grp.d }) : null), body);
      live.push({ node, show: () => vis(grp, a, g, g), update: null });
      return node;
    });
  }
  const focusLast = () => { const i = main().querySelectorAll('.inst'); const last = i[i.length - 1]; if (last) { const f = last.querySelector('input,select,textarea'); if (f) f.focus(); } };

  function gateRow(s, g, compact) {
    const id = 'gate-' + s.id;
    const sel = el('select', { id, onchange: e => { const v = e.target.value; if (v) g['gate_' + s.id] = v; else delete g['gate_' + s.id]; if (open(s, g) && s.repeat && !scopes(s, g).length) g[s.id].push({}); persist(); compact ? refresh() : render(); } }, el('option', { value: '', text: 'Select…' }), YN.map(o => el('option', { value: o, text: o })));
    sel.value = g['gate_' + s.id] || '';
    return el('div', { class: 'q gate' + (compact ? ' compact' : '') },
      el('label', { for: id }, el('span', { class: 'ln', text: s.form }), el('span', { text: s.gate.q })),
      el('div', { class: 'ctl' }, sel),
      s.gate.h ? el('p', { class: 'help', text: s.gate.h }) : null,
      compact ? el('button', { type: 'button', class: 'link', text: 'Open ' + s.nav, onclick: () => go(s.id) }) : null);
  }

  function renderSection(s) {
    const g = ans(), out = [];
    if (s.gate) out.push(el('section', { class: 'grp gatebox' }, gateRow(s, g, false)));
    if (!open(s, g)) {
      out.push(el('p', { class: 'empty big', text: gateOf(s, g) === 'No' ? 'Marked as not applicable for ' + year() + '. Change the answer above to open these questions.' : 'Answer the question above to open this schedule.' }));
      return out;
    }
    if (s.repeat) {
      const list = scopes(s, g); if (!list.length) list.push({});
      list.forEach((inst, i) => {
        const title = el('h3', { text: instLabel(s.repeat, inst, i) });
        live.push({ node: title, show: () => true, update: () => { title.textContent = instLabel(s.repeat, inst, i); } });
        out.push(el('div', { class: 'biz' }, el('div', { class: 'biz-h' }, title, list.length > 1 ? removeBtn(s.repeat.label, () => { list.splice(i, 1); persist(); render(); }) : null), renderGroups(s, inst, g, s.id + i)));
      });
      out.push(el('button', { type: 'button', class: 'btn add', text: '+ ' + s.repeat.add, onclick: () => { list.push({}); persist(); render(); } }));
    } else out.push(...renderGroups(s, g, g, s.id));
    return out;
  }

  function renderScreen() {
    const g = ans();
    return PARTS.map(part => {
      const secs = activeSecs().filter(s => s.gate && s.part === part); if (!secs.length) return null;
      return el('section', { class: 'grp' }, el('header', {}, el('h3', { text: part })), el('div', { class: 'grp-body' }, secs.map(s => gateRow(s, g, true))));
    });
  }

  function renderYear() {
    const y = Y(), rows = [
      ['Standard deduction', `${usdf(y.std.s)} single or married filing separately, ${usdf(y.std.mfj)} married filing jointly, ${usdf(y.std.hoh)} head of household`],
      ['Additional for age 65 or blind', `${usdf(y.addl.s)} unmarried, ${usdf(y.addl.m)} married, per condition`],
      ['Business mileage rate', miTxt(y)], ['Medical mileage rate', miMedTxt(y)], ['Charity mileage rate', '14¢ a mile'],
      ['Business meals', y.meals], ['Home office, simplified method', '$5 per square foot, up to 300 square feet ($1,500)'],
      ['Section 179 limit', usdf(y.s179)], ['Bonus depreciation', y.bonus], ['De minimis safe harbor', '$2,500 per item or invoice'],
      ['Social Security wage base', usdf(y.ssBase)], ['Self-employment tax', '15.3% on 92.35% of net earnings (12.4% up to the wage base, 2.9% on all)'],
      ['QBI deduction income threshold', `${usdf(y.qbiS)}, or ${usdf(y.qbiJ)} married filing jointly`],
      ['Form 1099-NEC threshold', usdf(y.nec) + ' or more'], ['Form 1099-K threshold', y.k1099],
      ['State and local tax deduction cap', usdf(y.salt) + (y.saltNote ? ' (' + y.saltNote + ')' : '')],
      ['Charity without itemizing', y.charNI || 'Not available'], ['Educator expenses', usdf(y.educator) + ' per educator'],
      ['IRA contribution limit', `${usdf(y.ira)}, plus ${usdf(y.iraCatch)} at age 50 or older`], ['401(k) deferral limit', usdf(y.k401)], ['SEP-IRA limit', usdf(y.sep)],
      ['HSA limit', `${usdf(y.hsaS)} self-only, ${usdf(y.hsaF)} family, plus $1,000 at age 55 or older`],
      ['Child tax credit', y.ctc], ['EIC investment income limit', usdf(y.eicInv)], ['Household employee wage threshold', usdf(y.hh)], ['Required minimum distribution age', String(y.rmdAge)],
    ];
    return [
      el('section', { class: 'grp' }, el('header', {}, el('h3', { text: 'What is different in ' + year() })), el('ul', { class: 'bullets' }, (YEAR_NOTES[year()] || []).map(t => el('li', { text: t })))),
      el('section', { class: 'grp' }, el('header', {}, el('h3', { text: year() + ' figures' }), el('p', { text: 'Interview prompts only. Confirm against the IRS form instructions for the year before filing.' })),
        el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' }, el('tbody', {}, rows.map(r => el('tr', {}, el('th', { scope: 'row', text: r[0] }), el('td', { text: r[1] }))))))),
    ];
  }

  /* ---------- summary and export ---------- */
  function summaryText(c) {
    const g = ans(), L = [];
    L.push(`TAX INTERVIEW SUMMARY: ${client().name}`, `Tax year ${year()}   Filing status: ${g.fs || 'not selected'}`, '');
    L.push('PREPARER FLAGS'); c.flags.length ? c.flags.forEach(f => L.push(` - [${f.sec.nav}${f.where ? ', ' + f.where : ''}] ${f.text}`)) : L.push(' (none)');
    L.push('', 'FOLLOW UP ("Not sure" answers)'); c.unsure.length ? c.unsure.forEach(f => L.push(` - [${f.sec.nav}${f.where ? ', ' + f.where : ''}] ${f.q}`)) : L.push(' (none)');
    L.push('', 'DOCUMENTS TO REQUEST'); c.docs.length ? c.docs.forEach(d => L.push(' [ ] ' + d)) : L.push(' (none)');
    let cur = '';
    c.rows.forEach(r => {
      const head = r.sec.form + ': ' + r.sec.title + (r.where ? ' / ' + r.where : '');
      if (head !== cur) { cur = head; L.push('', head.toUpperCase()); }
      if (r.box) { L.push(` * ${r.q}`); r.box.rows.forEach(x => L.push(`     ${x[0]}: ${x[1]}`)); }
      else L.push(` ${r.ln ? '(' + r.ln + ') ' : ''}${r.q}: ${r.v}`);
    });
    L.push('', 'Estimates in this summary come from interview answers and are not a tax computation.');
    return L.join('\n');
  }
  const csvCell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  function summaryCsv(c) {
    const out = [['Schedule', 'Section', 'Item', 'Line', 'Question', 'Answer'].map(csvCell).join(',')];
    c.rows.forEach(r => { if (r.box) r.box.rows.forEach(x => out.push([r.sec.form, r.sec.title, r.where, 'Smart box', r.q + ': ' + x[0], x[1]].map(csvCell).join(','))); else out.push([r.sec.form, r.sec.title, r.where, r.ln, r.q, r.v].map(csvCell).join(',')); });
    return out.join('\r\n');
  }
  const fileBase = () => (client().name || 'client').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client';

  async function saveFile(filename, text) {
    try {
      const d = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (d) { await d.save({ filename, data: text }); toast('Saved ' + filename); return; }
    } catch (e) { if (e && e.code === 'declined') return; }
    if (!inFrame) {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); const a = el('a', { href: url, download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); return;
    }
    showText(filename, text);
  }
  function showText(title, text) {
    const ta = el('textarea', { readonly: true, rows: 16, 'aria-label': title }); ta.value = text;
    openDialog(title, [el('p', { text: 'Downloads are not available in this view. Copy the text and save it in a file with this name.' }), ta], [['Copy', async () => { await copy(text); }]]);
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (e) { toast('Copy was blocked. Select the text and copy it by hand.'); } }
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }

  function renderSummary() {
    const c = collect(), g = ans();
    let total = 0, done = 0; activeSecs().forEach(s => { if (s.groups) { const p = progress(s, g); total += p.total; done += p.done; } });
    const tiles = el('div', { class: 'tiles' },
      [['Questions answered', done + ' of ' + total], ['Preparer flags', String(c.flags.length)], ['Follow-ups', String(c.unsure.length)], ['Documents to request', String(c.docs.length)]].map(t => el('div', { class: 'tile' }, el('span', { text: t[0] }), el('strong', { text: t[1] }))));
    const actions = el('div', { class: 'actions' },
      el('button', { type: 'button', class: 'btn primary', text: 'Copy summary', onclick: () => copy(summaryText(collect())) }),
      el('button', { type: 'button', class: 'btn', text: 'Download summary (.txt)', onclick: () => saveFile(`${fileBase()}-${year()}-interview.txt`, summaryText(collect())) }),
      el('button', { type: 'button', class: 'btn', text: 'Download answers (.csv)', onclick: () => saveFile(`${fileBase()}-${year()}-answers.csv`, summaryCsv(collect())) }),
      !inFrame ? el('button', { type: 'button', class: 'btn', text: 'Print', onclick: () => window.print() }) : null);
    const list = (title, items, render, empty) => el('section', { class: 'grp' }, el('header', {}, el('h3', { text: title })), items.length ? el('ul', { class: 'bullets ' + (title === 'Preparer flags' ? 'flags' : '') }, items.map(render)) : el('p', { class: 'empty', text: empty }));
    const secLink = (s, w) => el('button', { type: 'button', class: 'link', text: s.nav + (w ? ', ' + w : ''), onclick: () => go(s.id) });
    const out = [tiles, actions,
      list('Preparer flags', c.flags, f => el('li', {}, el('span', { text: f.text + ' ' }), secLink(f.sec, f.where)), 'No flags raised by the answers so far.'),
      list('Follow up with the client', c.unsure, f => el('li', {}, el('span', { text: f.q + ' ' }), secLink(f.sec, f.where)), 'No "Not sure" answers.'),
      list('Documents to request', c.docs, d => el('li', { text: d }), 'Nothing yet. Documents appear as questions are answered.')];
    const bySec = new Map(); c.rows.forEach(r => { const k = r.sec.id; if (!bySec.has(k)) bySec.set(k, []); bySec.get(k).push(r); });
    bySec.forEach((rows, id) => {
      const s = secOf(id);
      out.push(el('section', { class: 'grp' }, el('header', {}, el('h3', { text: s.form + ': ' + s.title })), el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl ans' }, el('tbody', {}, rows.flatMap(r => r.box
        ? [el('tr', { class: 'boxrow' }, el('td', { class: 'lncell', text: 'Smart' }), el('th', { scope: 'row', text: (r.where ? r.where + ' · ' : '') + r.q }), el('td', { text: r.box.rows.map(x => x[0] + ': ' + x[1]).join('\n') }))]
        : [el('tr', {}, el('td', { class: 'lncell', text: r.ln }), el('th', { scope: 'row', text: (r.where ? r.where + ' · ' : '') + r.q }), el('td', { text: r.v }))]))))));
    });
    if (!c.rows.length) out.push(el('p', { class: 'empty big', text: 'No answers yet for ' + year() + '.' }));
    return out;
  }

  /* ---------- shell ---------- */
  function statusOf(s, g) {
    if (!s.groups) return { cls: '', text: '' };
    if (s.gate && !filled(gateOf(s, g))) return { cls: 'todo', text: 'Ask' };
    if (!open(s, g)) return { cls: 'na', text: 'N/A' };
    const p = progress(s, g);
    return p.total && p.done === p.total ? { cls: 'done', text: 'Done' } : { cls: p.done ? 'part' : 'todo', text: p.done + '/' + p.total };
  }
  function renderNav() {
    const g = ans(), nav = $('#nav'), jump = $('#jump'); nav.replaceChildren(); jump.replaceChildren();
    PARTS.forEach(part => {
      const secs = activeSecs().filter(s => s.part === part); if (!secs.length) return;
      const og = el('optgroup', { label: part });
      nav.append(el('div', { class: 'nav-part', text: part }), el('ul', {}, secs.map(s => {
        const st = statusOf(s, g);
        og.append(el('option', { value: s.id, text: s.nav + (st.text ? '  (' + st.text + ')' : '') }));
        return el('li', {}, el('button', { type: 'button', class: 'nav-item' + (s.id === store.cur.sec ? ' on' : '') + (st.cls === 'na' ? ' dim' : ''), 'aria-current': s.id === store.cur.sec ? 'page' : null, onclick: () => go(s.id) }, el('span', { text: s.nav }), st.text ? el('span', { class: 'chip ' + st.cls, text: st.text }) : null));
      })));
      jump.append(og);
    });
    jump.value = store.cur.sec;
  }
  function refresh() {
    live.forEach(l => { if (l.update) l.update(); });
    live.forEach(l => { l.node.hidden = !l.show(); });
    renderNav();
  }
  function go(id) { store.cur.sec = id; persist(); render(); window.scrollTo(0, 0); const h = $('#main h2'); if (h) h.focus({ preventScroll: true }); }

  function render() {
    const c = client(); if (!YEARS[store.cur.year]) store.cur.year = 2025;
    if (!activeSecs().some(s => s.id === store.cur.sec)) store.cur.sec = 'client';
    const s = secOf(store.cur.sec), g = ans();
    const cs = $('#clientSel'); cs.replaceChildren(...store.clients.map(x => el('option', { value: x.id, text: x.name || 'Unnamed client' }))); cs.value = c.id;
    const ys = $('#yearSel'); ys.replaceChildren(...Object.keys(YEARS).map(y => el('option', { value: y, text: y + (YEARS[y].preview ? ' (preview)' : '') + (c.years[y] && Object.keys(c.years[y]).length ? ' •' : '') }))); ys.value = String(year());
    live = [];
    const m = main(); m.replaceChildren();
    const others = Object.keys(c.years).filter(y => +y !== year() && Object.keys(c.years[y]).length).sort();
    if (!Object.keys(g).length && others.length) {
      const src = others.filter(y => +y < year()).pop() || others[others.length - 1];
      m.append(el('div', { class: 'banner' }, el('p', { text: `No ${year()} interview for ${c.name} yet. Start blank, or bring over names, dependents, business and property details from ${src}. Dollar amounts are not copied.` }), el('button', { type: 'button', class: 'btn primary', text: 'Copy profile from ' + src, onclick: () => { carry(+src); persist(); render(); toast('Profile copied from ' + src); } })));
    }
    if (Y().preview) m.append(el('div', { class: 'banner warn' }, el('p', { text: `${year()} is a preview year. Forms and instructions are not final, so treat every figure as provisional.` })));
    m.append(el('header', { class: 'sec-h' }, el('span', { class: 'formtag', text: s.form + ' · ' + year() }), el('h2', { tabindex: '-1', text: s.title }), s.sub ? el('p', { text: s.sub }) : null));
    const body = s.id === 'screen' ? renderScreen() : s.id === 'year' ? renderYear() : s.id === 'summary' ? renderSummary() : renderSection(s);
    m.append(...body.filter(Boolean));
    const act = activeSecs(), i = act.findIndex(x => x.id === s.id);
    m.append(el('div', { class: 'pager' }, i > 0 ? el('button', { type: 'button', class: 'btn', text: '← ' + act[i - 1].nav, onclick: () => go(act[i - 1].id) }) : el('span'), i < act.length - 1 ? el('button', { type: 'button', class: 'btn primary', text: act[i + 1].nav + ' →', onclick: () => go(act[i + 1].id) }) : el('span')));
    refresh();
  }

  function carry(fromYear) {
    const src = client().years[fromYear], dst = ans();
    const keep = it => isInput(it) && it.t !== 'usd' && it.t !== 'num';
    const copyItems = (items, a, b) => items.forEach(it => { if (keep(it) && filled(a[it.id])) b[it.id] = JSON.parse(JSON.stringify(a[it.id])); });
    Object.values(TI.secs).forEach(s => {
      if (!yrOk(s) || !s.groups.some(x => x.cf)) return;
      if (s.gate && src['gate_' + s.id]) dst['gate_' + s.id] = src['gate_' + s.id];
      const from = s.repeat ? (src[s.id] || []) : [src]; const to = s.repeat ? (dst[s.id] = from.map(() => ({}))) : [dst];
      from.forEach((a, i) => s.groups.filter(x => x.cf && yrOk(x)).forEach(grp => {
        if (grp.repeat) to[i][grp.repeat.key] = (a[grp.repeat.key] || []).map(inst => { const o = {}; copyItems(grp.items, inst, o); return o; });
        else copyItems(grp.items, a, to[i]);
      }));
    });
  }
  function syncName() { const g = ans(), nm = [g.tpFirst, g.tpLast].filter(Boolean).join(' ').trim(); if (nm) { client().name = nm; const o = $('#clientSel').selectedOptions[0]; if (o) o.textContent = nm; } }

  /* ---------- dialogs ---------- */
  function openDialog(title, body, buttons) {
    const d = $('#dlg'); d.replaceChildren(el('h3', { text: title }), el('div', { class: 'dlg-body' }, body), el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn', text: 'Close', onclick: () => d.close() }), (buttons || []).map(b => el('button', { type: 'button', class: 'btn primary', text: b[0], onclick: async () => { const keepOpen = await b[1](); if (!keepOpen) d.close(); } }))));
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function newClient() {
    const name = el('input', { type: 'text', id: 'ncName', placeholder: 'Client name' });
    const yr = el('select', { id: 'ncYear' }, Object.keys(YEARS).map(y => el('option', { value: y, text: y + (YEARS[y].preview ? ' (preview)' : '') }))); yr.value = String(year());
    openDialog('New client', [el('label', { for: 'ncName', text: 'Client name' }), name, el('label', { for: 'ncYear', text: 'Tax year to start with' }), yr], [['Create client', () => {
      const nm = name.value.trim(); if (!nm) { name.focus(); return true; }
      const parts = nm.split(' '); const id = uid(); const a = { tpFirst: parts.slice(0, -1).join(' ') || nm, tpLast: parts.length > 1 ? parts[parts.length - 1] : '' };
      store.clients.push({ id, name: nm, years: { [yr.value]: a } }); store.cur = { cid: id, year: +yr.value, sec: 'client' }; persist(); render();
    }]]);
    setTimeout(() => name.focus(), 50);
  }
  function fileMenu() {
    const c = client();
    const imp = el('input', { type: 'file', id: 'impFile', accept: '.json,application/json', onchange: async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text()); const list = Array.isArray(data.clients) ? data.clients : [data];
        let added = 0; list.forEach(x => { if (x && typeof x === 'object' && x.years && typeof x.years === 'object') { const id = uid(); store.clients.push({ id, name: String(x.name || 'Imported client'), years: x.years }); store.cur.cid = id; added++; } });
        if (!added) throw new Error('none');
        const ys = Object.keys(client().years).filter(y => YEARS[y]).sort(); if (ys.length) store.cur.year = +ys[ys.length - 1];
        store.cur.sec = 'client'; persist(); $('#dlg').close(); render(); toast('Imported ' + added + (added === 1 ? ' client' : ' clients'));
      } catch (err) { toast('That file is not a client file from this app.'); }
    } });
    let armed = false;
    const del = el('button', { type: 'button', class: 'btn danger', text: 'Delete this client', onclick: () => {
      if (!armed) { armed = true; del.textContent = 'Click again to delete ' + c.name + ' for all years'; return; }
      store.clients = store.clients.filter(x => x.id !== c.id); if (!store.clients.length) store.clients.push({ id: uid(), name: 'New client', years: {} });
      store.cur.cid = store.clients[0].id; store.cur.sec = 'client'; persist(); $('#dlg').close(); render();
    } });
    openDialog('Client files', [
      el('p', { text: 'Answers, including Social Security and bank account numbers, are kept unencrypted in this browser only. Nothing is sent anywhere. Download a client file as a backup or to move it to another computer, and store it the way you store other client tax records.' }),
      el('div', { class: 'actions col' },
        el('button', { type: 'button', class: 'btn', text: 'Download ' + c.name + ' (.json, all years)', onclick: () => saveFile(fileBase() + '-tax-interview.json', JSON.stringify({ app: 'tax-interview', name: c.name, years: c.years }, null, 1)) }),
        el('button', { type: 'button', class: 'btn', text: 'Download all clients (.json)', onclick: () => saveFile('tax-interview-all-clients.json', JSON.stringify({ app: 'tax-interview', clients: store.clients.map(x => ({ name: x.name, years: x.years })) }, null, 1)) })),
      el('label', { for: 'impFile', text: 'Import a client file' }), imp,
      el('hr'), del,
    ]);
  }

  $('#clientSel').addEventListener('change', e => { store.cur.cid = e.target.value; const ys = Object.keys(client().years).filter(y => YEARS[y]).sort(); if (ys.length && !client().years[year()]) store.cur.year = +ys[ys.length - 1]; persist(); render(); });
  $('#yearSel').addEventListener('change', e => { store.cur.year = +e.target.value; persist(); render(); });
  $('#jump').addEventListener('change', e => go(e.target.value));
  $('#btnNew').addEventListener('click', newClient);
  $('#btnFiles').addEventListener('click', fileMenu);
  $('#btnSummary').addEventListener('click', () => go('summary'));
  document.addEventListener('click', e => { document.querySelectorAll('details.multi[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
  render();
  try { localStorage.setItem(KEY, JSON.stringify(store)); setSaved(true); } catch (e) { setSaved(false); }
})();

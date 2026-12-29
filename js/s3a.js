
window.RS = {
  KG: {'Супериор':['Стандарт'],'Премиум':['Улучшенный'],'Премиум с террасой':['Улучшенный'],'Каюты':['Стандарт','Эконом'],'Полулюкс':['Люкс/сьют'],'Люкс':['Люкс/сьют'],'Коттедж':['Коттедж/дом']},
  kg: (c) => /^Каюта/.test(String(c)) ? 'Каюты' : c,
  gen: (r) => r.hotel === 'Бухта Коприно' ? ((RS.KG[RS.kg(r.cls)] || [])[0] || r.cls) : r.cls,
  match: (r, k) => k === 'any' || (r.hotel === 'Бухта Коприно' ? RS.kg(r.cls) === k : (RS.KG[k] || []).includes(r.cls)),
  H: ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'],
  CLS: ['Стандарт','Улучшенный','Семейный','Люкс/сьют','Коттедж/дом','Эконом','Другое'],
  p: () => { const q = dash.params(); return {occ: q.rs_occ || 'A2', cls: ((v) => { const o = {'Стандарт':'Супериор','Улучшенный':'Премиум','Семейный':'Полулюкс','Люкс/сьют':'Полулюкс','Коттедж/дом':'Коттедж','Эконом':'Каюты','Каюта Боцман':'Каюты','Каюта Мичман':'Каюты','Каюта Капитан':'Каюты'}; return o[v] || v || 'Супериор'; })(q.rs_cls), meal: q.rs_meal || 'bbplus', ref: q.rs_ref || 'any', from: q.rs_from || '', to: q.rs_to || '', date: q.rs_date || '', ocls: q.rs_ocls || 'all', omeal: q.rs_omeal || 'all'}; },
  okMeal: (r, p) => p.meal === 'any' || (p.meal === 'bbplus' ? r.meal !== 'RO' : r.meal === p.meal),
  money: (v) => v == null ? '—' : Math.round(v).toLocaleString('ru-RU'),
  dlabel: (d) => d.slice(8,10) + '.' + d.slice(5,7) + ' ' + ['вс','пн','вт','ср','чт','пт','сб'][new Date(d + 'T00:00:00Z').getUTCDay()],
  dfull: (d) => d.slice(8,10) + '.' + d.slice(5,7) + '.' + d.slice(0,4)
};
dash.calc('rate_grid', {
  title: 'Календарь цен', description: 'Минимальная цена каждого отеля по дате заезда для выбранного размещения, категории номера, питания и отмены; средняя цена конкурентов и отклонение Коприно к ней.',
  inputs: ['rates'],
  fn: (rates) => {
    const q = dash.params();
    const p = {occ: q.rs_occ || 'A2', cls: ((v) => { const o = {'Стандарт':'Супериор','Улучшенный':'Премиум','Семейный':'Полулюкс','Люкс/сьют':'Полулюкс','Коттедж/дом':'Коттедж','Эконом':'Каюты','Каюта Боцман':'Каюты','Каюта Мичман':'Каюты','Каюта Капитан':'Каюты'}; return o[v] || v || 'Супериор'; })(q.rs_cls), meal: q.rs_meal || 'bbplus', ref: q.rs_ref || 'any', from: q.rs_from || '', to: q.rs_to || ''};
    const KG = {'Супериор':['Стандарт'],'Премиум':['Улучшенный'],'Премиум с террасой':['Улучшенный'],'Каюты':['Стандарт','Эконом'],'Полулюкс':['Люкс/сьют'],'Люкс':['Люкс/сьют'],'Коттедж':['Коттедж/дом']}; const cm = (r, h) => p.cls === 'any' || (h === 'Бухта Коприно' ? (/^Каюта/.test(String(r.cls)) ? 'Каюты' : r.cls) === p.cls : (KG[p.cls] || []).includes(r.cls));
    const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const rs = rates.filter(r => r.occ === p.occ);
    const dates = [...new Set(rs.map(r => r.date))].sort().filter(d => (!p.from || d >= p.from) && (!p.to || d <= p.to));
    const by = new Map(); for (const r of rs) { const k = r.date + '|' + r.hotel; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    return dates.map(d => {
      const row = {date: d};
      H.forEach((h, i) => {
        const key = i === 0 ? 'k' : 'h' + i; const xs = by.get(d + '|' + h) || [];
        const ok = xs.filter(r => !r.sold && cm(r, h) && (p.meal === 'any' || (p.meal === 'bbplus' ? r.meal !== 'RO' : r.meal === p.meal)) && (p.ref !== 'yes' || r.refundable));
        row[key] = ok.length ? Math.min(...ok.map(r => r.price)) : null;
        row['s_' + key] = xs.some(r => r.sold);
      });
      const comp = [1,2,3,4,5,6,7].map(i => row['h' + i]).filter(v => v != null).sort((a, b) => a - b);
      row.med = comp.length ? (comp.length % 2 ? comp[(comp.length - 1) / 2] : (comp[comp.length / 2 - 1] + comp[comp.length / 2]) / 2) : null;
      row.cmin = comp.length ? comp[0] : null; row.cmax = comp.length ? comp[comp.length - 1] : null;
      row.idx = row.k != null && row.med ? Math.round((row.k / row.med - 1) * 1000) / 10 : null;
      row.comp_sold = [1,2,3,4,5,6,7].some(i => row['s_h' + i]);
      return row;
    });
  }
});
dash.calc('rate_kpi', {
  title: 'Позиция Коприно по цене', description: 'Средний отклонение Коприно к средней цене конкурентов за выбранные даты и число дат, где Коприно дороже или дешевле рынка более чем на 10%.',
  inputs: ['rate_grid'],
  fn: (grid) => { const g = (grid || []).filter(r => r.idx != null);
    return [{idx: g.length ? Math.round(g.reduce((s, r) => s + r.idx, 0) / g.length * 10) / 10 : null, dearer: g.filter(r => r.idx > 10).length, cheaper: g.filter(r => r.idx < -10).length, n: g.length, comp_sold: (grid || []).filter(r => r.comp_sold).length}]; }
});
dash.calc('room_map', {
  title: 'Сопоставление категорий', description: 'Какие номера каждого отеля отнесены к какой общей категории.',
  inputs: ['rates'],
  fn: (rates) => { const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const C = ['Стандарт','Улучшенный','Семейный','Люкс/сьют','Коттедж/дом','Эконом','Другое']; const KG = {'Супериор':['Стандарт'],'Премиум':['Улучшенный'],'Премиум с террасой':['Улучшенный'],'Каюты':['Стандарт','Эконом'],'Полулюкс':['Люкс/сьют'],'Люкс':['Люкс/сьют'],'Коттедж':['Коттедж/дом']}; const KO = Object.keys(KG); const m = new Map();
    for (const r of rates) { if (r.sold || !r.cls) continue; const k = r.hotel + '|' + (r.hotel === 'Бухта Коприно' ? (/^Каюта/.test(String(r.cls)) ? 'Каюты' : r.cls) : r.cls); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(String(r.room).replace(/\s+\+.*$/, '')); }
    return [...m].map(([k, v]) => { const h = k.split('|')[0], c = k.split('|')[1]; return {id: k, hotel: h, cls: h === 'Бухта Коприно' && KG[c] ? (c === 'Супериор' ? 'Стандарт + Супериор' : c) + ' ≈ ' + KG[c].join(' и ') : c, o: h === 'Бухта Коприно' ? KO.indexOf(c) : C.indexOf(c), rooms: [...v].sort().join('; ')}; })
      .sort((a, b) => H.indexOf(a.hotel) - H.indexOf(b.hotel) || a.o - b.o); }
});
[['rs-occ','rs_occ'],['rs-cls','rs_cls'],['rs-meal','rs_meal'],['rs-ref','rs_ref'],['rs-ocls','rs_ocls']].forEach(([id, k]) => {
  document.querySelectorAll('#' + id).forEach(el => el.addEventListener('change', () => dash.setParams({[k]: el.value})));
});
document.querySelectorAll('#rs-reset').forEach(b => b.addEventListener('click', () => dash.setParams({rs_occ: null, rs_cls: null, rs_meal: null, rs_ref: null, rs_from: null, rs_to: null, rs_date: null, rs_ocls: null, rs_omeal: null, rs_month: null, rs_pick: null})));
dash.onData(() => { const p = RS.p();
  [['#rs-occ', p.occ], ['#rs-cls', p.cls], ['#rs-meal', p.meal], ['#rs-ref', p.ref], ['#rs-ocls', p.ocls]].forEach(([sel, v]) => document.querySelectorAll(sel).forEach(el => { if (document.activeElement !== el) el.value = v; })); });
dash.draw('rs_shop', (el) => { const m = dash.data('rates_meta');
  if (m.status !== 'ok' || !m.data.length) { el.textContent = '—'; return; }
  const v = m.data[0].shop_at; el.setAttribute('data-row', '0'); el.textContent = v.slice(8,10) + '.' + v.slice(5,7) + '.' + v.slice(0,4) + ' в ' + v.slice(11,16); });
dash.draw('rs_missing', (el) => { const m = dash.data('rates_meta');
  const v = m.status === 'ok' && m.data.length ? m.data[0].missing : ''; el.setAttribute('data-row', '0'); el.textContent = v ? 'Не удалось собрать: ' + v + '. ' : ''; });
const RSdate = (name, field) => dash.draw(name, (el) => {
  const r = dash.data('rates'); const ds = r.status === 'ok' ? [...new Set(r.data.map(x => x.date))].sort() : [];
  if (ds.length) { el.min = ds[0]; el.max = ds[ds.length - 1]; }
  const v = dash.params()[field]; if (document.activeElement !== el) el.value = v || (ds.length ? (field === 'rs_from' ? ds[0] : ds[ds.length - 1]) : '');
  el.onchange = () => { if (el.value && el.validity.valid) dash.setParams({[field]: el.value}); };
  el.onblur = () => { const v2 = dash.params()[field]; el.value = v2 || (ds.length ? (field === 'rs_from' ? ds[0] : ds[ds.length - 1]) : ''); };
});
RSdate('rs_from', 'rs_from'); RSdate('rs_to', 'rs_to');
const RSk = (f, fmt) => (el) => { const k = dash.data('rate_kpi');
  if (k.status !== 'ok' || !k.data || !k.data[0]) { el.textContent = '—'; return; } el.setAttribute('data-row', '0'); el.textContent = fmt(k.data[0][f]); };

document.querySelectorAll('.km-pickable').forEach(c => {
  const go = () => { const v = c.dataset.pick; dash.setParams({rs_pick: dash.params().rs_pick === v ? null : v}); };
  c.addEventListener('click', go); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
});
document.querySelectorAll('#rs-pick-clear').forEach(b => b.addEventListener('click', () => dash.setParams({rs_pick: null})));
RS.pickOk = (r, pick) => pick === 'dear' ? r.idx > 10 : pick === 'cheap' ? r.idx < -10 : pick === 'sold' ? r.comp_sold : true;
dash.onData(() => { const pick = dash.params().rs_pick || '';
  document.querySelectorAll('.km-pickable').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.pick === pick)));
  document.querySelectorAll('#rs-picklist').forEach(el => { el.hidden = !pick; }); });
dash.draw('rs_pick_title', (el) => { const pick = dash.params().rs_pick;
  el.textContent = pick === 'dear' ? 'Даты, где Коприно дороже рынка' : pick === 'cheap' ? 'Даты, где Коприно дешевле рынка' : pick === 'sold' ? 'Даты, где закрыт хотя бы один конкурент' : '—'; });
dash.draw('rs_pick_chips', (el) => {
  const g = dash.data('rate_grid'); el.replaceChildren(); const pick = dash.params().rs_pick;
  if (g.status !== 'ok' || !g.data || !pick) return;
  const xs = g.data.filter(r => RS.pickOk(r, pick));
  if (!xs.length) { el.textContent = 'Таких дат нет.'; return; }
  for (const r of xs) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'km-chip';
    const d = document.createElement('span'); d.textContent = RS.dlabel(r.date);
    const i = document.createElement('i');
    if (pick === 'sold') { const H = ['','Воздвиженское','Пересвет','Яхонты','Романов Лес','Доброград','AZIMUT','Вятское']; i.textContent = [1,2,3,4,5,6,7].filter(k => r['s_h' + k]).map(k => H[k]).join(', '); }
    else i.textContent = (r.idx > 0 ? '+' : '−') + Math.abs(Math.round(r.idx)) + '% · ' + RS.money(r.k);
    b.append(d, i);
    b.addEventListener('click', () => { dash.setParams({rs_date: r.date, rs_month: null}); document.querySelectorAll('#rs-offers-card').forEach(c => c.scrollIntoView({behavior: 'smooth', block: 'start'})); });
    el.append(b);
  }
});

document.querySelectorAll('.km-area').forEach(btn => btn.addEventListener('click', () => {
  const a = btn.dataset.area;
  document.querySelectorAll('.km-area').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
  document.querySelectorAll('[data-area-panel]').forEach(p => { p.hidden = p.id !== a; });
  dash.setLink(a);
}));
(() => { const h = (location.hash || '').slice(1);
  const marketTabs = ['market','changes','meals','dynamics','archive'];
  if (marketTabs.includes(h)) { document.querySelectorAll('#area-market-btn').forEach(b => b.click()); if (h !== 'market') document.querySelectorAll('.km-tab').forEach(t => { if (t.dataset.tab === h) t.click(); }); } })();
dash.calc('rate_headline', {
  title: 'Отклонение Коприно к рынку (по умолчанию)', description: 'Средний отклонение цены Коприно к средней цене конкурентов: Супериор Коприно против Стандарта конкурентов, 2 взрослых, тарифы с завтраком и выше, все собранные даты.',
  inputs: ['rates'],
  fn: (rates) => { const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const m = new Map(); for (const r of rates) { if (r.sold || r.occ !== 'A2' || r.cls !== (r.hotel === 'Бухта Коприно' ? 'Супериор' : 'Стандарт') || r.meal === 'RO') continue; const k = r.date + '|' + r.hotel; if (!m.has(k) || r.price < m.get(k)) m.set(k, r.price); }
    const ds = [...new Set(rates.map(r => r.date))]; const xs = [];
    for (const d of ds) { const k = m.get(d + '|' + H[0]); const c = H.slice(1).map(h => m.get(d + '|' + h)).filter(v => v != null).sort((a, b) => a - b); if (k == null || !c.length) continue;
      const med = c.length % 2 ? c[(c.length - 1) / 2] : (c[c.length / 2 - 1] + c[c.length / 2]) / 2; xs.push(k / med - 1); }
    return [{idx: xs.length ? Math.round(xs.reduce((s, v) => s + v, 0) / xs.length * 1000) / 10 : null, n: xs.length}]; }
});
dash.draw('area_rate', (el) => { const h = dash.data('rate_headline');
  if (h.status !== 'ok' || !h.data || !h.data[0] || h.data[0].idx == null) { el.textContent = '—'; return; }
  const v = h.data[0].idx; el.setAttribute('data-row', '0'); el.textContent = (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ru-RU') + '%'; });
dash.draw('area_market', (el) => { const s = dash.data('week_stats');
  if (s.status !== 'ok' || !s.data || !s.data.length) { el.textContent = '—'; return; }
  const r = s.data[s.data.length - 1]; el.setAttribute('data-where', 'date=' + r.date); el.textContent = String(r.added + r.removed); });
dash.draw('rs_k_idx', RSk('idx', v => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ru-RU') + '%'));
dash.draw('rs_k_dear', RSk('dearer', String)); dash.draw('rs_k_cheap', RSk('cheaper', String)); dash.draw('rs_k_n', RSk('n', String)); dash.draw('rs_k_sold', RSk('comp_sold', String));
dash.draw('rs_sw0', (el) => { el.style.background = '#1f8a8a'; });
dash.draw('rs_chart', {
  mount: (el) => { el.replaceChildren(); const tip = document.createElement('div'); tip.className = 'km-tip'; tip.hidden = true; el.append(tip); return {tip}; },
  update: (el, {tip}) => {
    const g = dash.data('rate_grid'); el.querySelectorAll('svg, .km-msg').forEach(x => x.remove());
    const msg = (t) => { const p = document.createElement('p'); p.className = 'km-note km-msg'; p.textContent = t; el.append(p); };
    if (g.status === 'error') return msg('Не удалось загрузить цены.');
    if (g.status !== 'ok' || !g.data) return;
    if (!g.data.length) return msg('Нет дат в выбранном периоде.');
    const rows = g.data, W = el.clientWidth || 600, Hh = 260, m = {t: 12, r: 10, b: 26, l: 52}; const pd = (d) => new Date(d + 'T00:00:00Z');
    const ext = d3.extent(rows, r => pd(r.date)); if (rows.length === 1) { ext[0] = new Date(+ext[0] - 864e5); ext[1] = new Date(+ext[1] + 864e5); }
    const x = d3.scaleUtc().domain(ext).range([m.l, W - m.r]);
    const ymax = d3.max(rows, r => Math.max(r.cmax || 0, r.k || 0)) || 1;
    const y = d3.scaleLinear().domain([0, ymax]).nice().range([Hh - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('height', Hh).attr('role', 'img').attr('aria-label', 'Цена Коприно на фоне диапазона цен конкурентов по датам заезда');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(v => (v / 1000) + ' тыс').tickSize(-(W - m.l - m.r))).call(a => { a.select('.domain').remove(); a.selectAll('line').style('stroke', 'var(--cds-chart-grid)'); });
    svg.append('g').attr('transform', `translate(0,${Hh - m.b})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.min(rows.length, Math.floor(W / 90)))).tickFormat(d3.utcFormat('%d.%m'))).call(a => a.selectAll('line,path').style('stroke', 'var(--cds-chart-axis)'));
    const band = rows.filter(r => r.cmin != null);
    svg.append('path').datum(band).attr('d', d3.area().x(r => x(pd(r.date))).y0(r => y(r.cmin)).y1(r => y(r.cmax))).style('fill', 'var(--cds-chart-muted)').style('opacity', 0.45);
    svg.append('path').datum(band).attr('d', d3.line().x(r => x(pd(r.date))).y(r => y(r.med))).style('fill', 'none').style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '4 3');
    svg.append('path').datum(rows).attr('d', d3.line().defined(r => r.k != null).x(r => x(pd(r.date))).y(r => y(r.k))).style('fill', 'none').style('stroke', '#1f8a8a').style('stroke-width', 2.5);
    const sel = RS.p().date;
    svg.append('g').selectAll('circle').data(rows.filter(r => r.k != null)).join('circle').attr('cx', r => x(pd(r.date))).attr('cy', r => y(r.k)).attr('r', r => r.date === sel ? 5 : 2.5).style('fill', '#1f8a8a');
    const step = rows.length > 1 ? (W - m.l - m.r) / (rows.length - 1) : 40;
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', r => x(pd(r.date)) - step / 2).attr('width', step).attr('y', m.t).attr('height', Hh - m.b - m.t).style('fill', 'transparent').style('cursor', 'pointer')
      .on('click', (e, r) => dash.setParams({rs_date: r.date, rs_month: null}))
      .on('mousemove', (e, r) => { const b = el.getBoundingClientRect(); tip.hidden = false; tip.replaceChildren();
        const t1 = document.createElement('b'); t1.textContent = RS.dlabel(r.date);
        const t2 = document.createElement('div'); t2.textContent = 'Коприно: ' + (r.k != null ? RS.money(r.k) : (r.s_k ? 'нет мест' : '—'));
        const t3 = document.createElement('div'); t3.textContent = 'Рынок: ' + (r.cmin != null ? RS.money(r.cmin) + ' – ' + RS.money(r.cmax) + ', средняя цена ' + RS.money(r.med) : '—');
        tip.append(t1, t2, t3); tip.style.left = Math.min(e.clientX - b.left + 12, b.width - 220) + 'px'; tip.style.top = (e.clientY - b.top + 12) + 'px'; })
      .on('mouseleave', () => { tip.hidden = true; });
  }
});
dash.draw('rs_grid_rows', (tb) => {
  const g = dash.data('rate_grid'); tb.replaceChildren();
  if (g.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 11; td.textContent = 'Не удалось загрузить цены.'; return; }
  if (g.status !== 'ok' || !g.data) return;
  if (!g.data.length) { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 11; td.textContent = 'Нет дат в выбранном периоде.'; return; }
  const sel = RS.p().date; const pick = dash.params().rs_pick;
  for (const r of g.data.filter(x => !pick || RS.pickOk(x, pick))) {
    const tr = tb.insertRow(); tr.dataset.key = r.date; const dow = new Date(r.date + 'T00:00:00Z').getUTCDay();
    tr.className = (dow === 5 || dow === 6 ? 'km-rs-we ' : '') + (r.date === sel ? 'km-sel' : '');
    tr.addEventListener('click', () => dash.setParams({rs_date: r.date, rs_month: null}));
    tr.insertCell().textContent = RS.dlabel(r.date);
    const k = tr.insertCell(); k.className = 'km-num km-rs-k'; k.textContent = r.k != null ? RS.money(r.k) : (r.s_k ? 'нет мест' : '—');
    const md = tr.insertCell(); md.className = 'km-num'; md.textContent = RS.money(r.med);
    const ix = tr.insertCell(); ix.className = 'km-num ' + (r.idx > 10 ? 'km-rs-up' : r.idx < -10 ? 'km-rs-down' : '');
    ix.textContent = r.idx == null ? '—' : (r.idx > 0 ? '+' : r.idx < 0 ? '−' : '') + Math.abs(Math.round(r.idx)) + '%';
    for (let i = 1; i <= 7; i++) { const v = r['h' + i]; const td = tr.insertCell(); td.className = 'km-num';
      if (v == null) { td.textContent = r['s_h' + i] ? 'нет мест' : '—'; td.classList.add('km-rs-sold'); continue; }
      td.textContent = RS.money(v); if (r.k != null) { if (v < r.k) td.classList.add('km-rs-cheap'); else if (v >= r.k * 1.2) td.classList.add('km-rs-dear'); } }
  }
});
dash.draw('rs_odate', (sel) => {
  const g = dash.data('rate_grid'); const ds = g.status === 'ok' && g.data ? g.data.map(r => r.date) : [];
  sel.replaceChildren(...ds.map(d => new Option(RS.dlabel(d) + '.' + d.slice(0, 4), d)));
  const p = RS.p(); sel.value = ds.includes(p.date) ? p.date : (ds[0] || '');
  sel.onchange = () => dash.setParams({rs_date: sel.value, rs_month: null});
});
RS.code = (x) => ({RO:'без питания',BB:'завтрак',HB:'полупансион',FB:'полный пансион',AI:'всё включено'}[x.meal] || x.meal || '—') + ', ' + (x.refundable ? 'можно отменить' : 'без возврата');
RS.sign = (v, unit) => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + (unit === '%' ? Math.abs(Math.round(v)) + '%' : Math.abs(Math.round(v)).toLocaleString('ru-RU'));
dash.calc('rate_day', {
  title: 'Один день подробно', description: 'Для выбранной даты заезда: самый дешёвый подходящий тариф каждого отеля по фильтрам вверху, разница с Коприно и изменение минимальной цены со вчерашнего сбора.',
  inputs: ['rates', 'rate_grid', 'rate_history'],
  fn: (rates, grid, hist) => {
    const q = dash.params(); const p = {occ: q.rs_occ || 'A2', cls: ((v) => { const o = {'Стандарт':'Супериор','Улучшенный':'Премиум','Семейный':'Полулюкс','Люкс/сьют':'Полулюкс','Коттедж/дом':'Коттедж','Эконом':'Каюты','Каюта Боцман':'Каюты','Каюта Мичман':'Каюты','Каюта Капитан':'Каюты'}; return o[v] || v || 'Супериор'; })(q.rs_cls), meal: q.rs_meal || 'bbplus', ref: q.rs_ref || 'any'};
    const KG = {'Супериор':['Стандарт'],'Премиум':['Улучшенный'],'Премиум с террасой':['Улучшенный'],'Каюты':['Стандарт','Эконом'],'Полулюкс':['Люкс/сьют'],'Люкс':['Люкс/сьют'],'Коттедж':['Коттедж/дом']}; const cm = (r) => p.cls === 'any' || (r.hotel === 'Бухта Коприно' ? (/^Каюта/.test(String(r.cls)) ? 'Каюты' : r.cls) === p.cls : (KG[p.cls] || []).includes(r.cls));
    const code = (x) => ({RO:'без питания',BB:'завтрак',HB:'полупансион',FB:'полный пансион',AI:'всё включено'}[x.meal] || x.meal || '—') + ', ' + (x.refundable ? 'можно отменить' : 'без возврата');
    if (!grid || !grid.length) return [];
    const d = grid.some(r => r.date === q.rs_date) ? q.rs_date : grid[0].date;
    const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const mealOk = (r) => p.meal === 'any' || (p.meal === 'bbplus' ? r.meal !== 'RO' : r.meal === p.meal);
    const shops = [...new Set((hist || []).map(h => h.shop))].sort(); const cur = shops[shops.length - 1], prev = shops[shops.length - 2];
    const hm = (shop, h) => { const x = (hist || []).find(z => z.shop === shop && z.hotel === h && z.date === d && z.occ === p.occ); if (!x) return null; return p.ref === 'yes' ? x.min_ref : (p.meal === 'any' ? x.min_any : x.min_bb); };
    const out = H.map((h, i) => {
      const xs = rates.filter(r => r.hotel === h && r.date === d && r.occ === p.occ);
      const sold = xs.some(r => r.sold); const ok = xs.filter(r => !r.sold && mealOk(r) && (p.ref !== 'yes' || r.refundable));
      const exact = ok.filter(cm);
      const pool = exact.length ? exact : ok; const best = pool.length ? pool.reduce((a, b) => (b.price < a.price ? b : a)) : null;
      const a = prev ? hm(cur, h) : null, b = prev ? hm(prev, h) : null;
      return {id: 'd' + i, date: d, hotel: h, own: i === 0, sold: sold && !best, price: best ? best.price : null,
        code: best ? code(best) + ((/\(мин\. (\d+)/.exec(best.rate || '') || [])[1] ? ', от ' + /\(мин\. (\d+)/.exec(best.rate)[1] + ' ночей' : '') : '', room: best ? best.room : '', rate: best ? best.rate : '', cls: best ? best.cls : '',
        sub: !!best && (!exact.length || /по прайсу сайта/.test(best.rate || '')), subwhy: !best ? '' : (!exact.length ? 'другая категория: ' + best.cls : (/по прайсу сайта/.test(best.rate || '') ? 'доплата за ребёнка по прайсу сайта' : '')),
        dyn: a != null && b != null ? a - b : null};
    });
    const k = out[0].price; out.forEach(r => { r.diff = r.price != null && k != null && !r.own ? r.price - k : null; });
    return out.sort((x, y) => (x.price == null) - (y.price == null) || (x.price || 0) - (y.price || 0));
  }
});
dash.draw('rs_month_tabs', (box) => {
  const g = dash.data('rate_grid'); box.replaceChildren(); if (g.status !== 'ok' || !g.data || !g.data.length) return;
  const ms = [...new Set(g.data.map(r => r.date.slice(0, 7)))]; const sd = g.data.some(r => r.date === RS.p().date) ? RS.p().date : g.data[0].date; const cur = ms.includes(dash.params().rs_month) ? dash.params().rs_month : sd.slice(0, 7);
  const NM = ['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
  for (const m of ms) { const b = document.createElement('button'); b.type = 'button'; b.className = 'km-chip' + (m === cur ? ' is-on' : ''); b.setAttribute('aria-pressed', String(m === cur));
    b.textContent = NM[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4); b.addEventListener('click', () => dash.setParams({rs_month: m})); box.append(b); }
});
dash.draw('rs_month', (box) => {
  const g = dash.data('rate_grid'); box.replaceChildren();
  if (g.status === 'error') { box.textContent = 'Не удалось загрузить цены.'; return; }
  if (g.status !== 'ok' || !g.data || !g.data.length) return;
  const ms = [...new Set(g.data.map(r => r.date.slice(0, 7)))]; const sd = g.data.some(r => r.date === RS.p().date) ? RS.p().date : g.data[0].date; const m = ms.includes(dash.params().rs_month) ? dash.params().rs_month : sd.slice(0, 7);
  const by = new Map(g.data.map(r => [r.date, r])); const sel = g.data.some(r => r.date === RS.p().date) ? RS.p().date : g.data[0].date; const pick = dash.params().rs_pick;
  const first = new Date(m + '-01T00:00:00Z'); const lead = (first.getUTCDay() + 6) % 7; const days = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
  for (let i = 0; i < lead; i++) { const e = document.createElement('div'); e.className = 'km-cday is-empty'; box.append(e); }
  for (let n = 1; n <= days; n++) {
    const d = m + '-' + String(n).padStart(2, '0'); const r = by.get(d);
    const c = document.createElement(r ? 'button' : 'div'); const wd = new Date(d + 'T00:00:00Z').getUTCDay(); c.className = 'km-cday' + (wd === 5 || wd === 6 ? ' is-we' : '') + (r ? '' : ' is-dim') + (d === sel ? ' is-sel' : '') + (r && pick && !RS.pickOk(r, pick) ? ' is-dim' : '');
    const hd = document.createElement('div'); hd.className = 'km-cday-d'; const b = document.createElement('b'); b.textContent = String(n); hd.append(b);
    if (r && r.comp_sold) { const dot = document.createElement('span'); dot.className = 'km-cday-dot'; dot.textContent = '●'; dot.title = 'Закрыт хотя бы один конкурент'; hd.append(dot); }
    c.append(hd);
    if (r) { c.type = 'button'; c.setAttribute('aria-label', RS.dlabel(d));
      const pr = document.createElement('div'); pr.className = 'km-cday-p' + (r.k == null ? ' is-na' : ''); pr.textContent = r.k != null ? RS.money(r.k) : (r.s_k ? 'нет мест' : 'нет тарифа'); c.append(pr);
      const mm = document.createElement('div'); mm.className = 'km-cday-m'; mm.append('рынок ' + RS.money(r.med) + ' ');
      if (r.idx != null) { const s = document.createElement('span'); s.className = r.idx > 10 ? 'km-rs-up' : r.idx < -10 ? 'km-rs-down' : ''; s.textContent = RS.sign(r.idx, '%'); mm.append(s); }
      c.append(mm);
      const bar = document.createElement('div'); bar.className = 'km-cday-bar';
      if (r.k != null && r.cmin != null) { const i = document.createElement('i'); const span = r.cmax - r.cmin; const pos = span > 0 ? (r.k - r.cmin) / span : 0.5; i.style.left = Math.max(0, Math.min(1, pos)) * 100 + '%'; bar.append(i); }
      c.append(bar); c.addEventListener('click', () => dash.setParams({rs_date: d})); }
    box.append(c);
  }
});
dash.draw('rs_day_title', (el) => { const r = dash.data('rate_day'); el.textContent = r.status === 'ok' && r.data && r.data.length ? RS.dfull(r.data[0].date) + ', ' + ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'][new Date(r.data[0].date + 'T00:00:00Z').getUTCDay()] : '—'; });
dash.draw('rs_day_kpi', (box) => {
  const r = dash.data('rate_day'); box.replaceChildren(); if (r.status !== 'ok' || !r.data || !r.data.length) return;
  const own = r.data.find(x => x.own); const real = (x) => x.price != null && !(x.sub && x.subwhy.startsWith('другая')); const comp = r.data.filter(x => !x.own && real(x)).map(x => x.price).sort((a, b) => a - b);
  const med = comp.length ? (comp.length % 2 ? comp[(comp.length - 1) / 2] : (comp[comp.length / 2 - 1] + comp[comp.length / 2]) / 2) : null;
  const priced = r.data.filter(real); const rank = own.price != null ? priced.findIndex(x => x.own) + 1 : null;
  const closed = r.data.filter(x => !x.own && x.sold).length;
  const add = (lab, val, sub, cls) => { const d = document.createElement('div'); d.className = 'km-dk'; const s = document.createElement('span'); s.textContent = lab; const b = document.createElement('b'); b.textContent = val; d.append(s, b); if (sub) { const e = document.createElement('em'); e.textContent = sub; if (cls) e.className = cls; d.append(e); } box.append(d); };
  add('Коприно', own.price != null ? RS.money(own.price) : (own.sold ? 'нет мест' : '—'), own.dyn != null ? RS.sign(own.dyn) + ' со вчера' : 'изменение со вчера — с завтрашнего дня', own.dyn > 0 ? 'km-rs-up' : own.dyn < 0 ? 'km-rs-down' : '');
  const ix = own.price != null && med ? (own.price / med - 1) * 100 : null;
  add('Средняя цена конкурентов', RS.money(med), ix == null ? '' : 'Коприно ' + RS.sign(ix, '%'), ix > 10 ? 'km-rs-up' : ix < -10 ? 'km-rs-down' : '');
  add('Цены конкурентов: от и до', comp.length ? RS.money(comp[0]) + '–' + RS.money(comp[comp.length - 1]) : '—', comp.length + ' из 7 с ценой в этой категории');
  add('Место Коприно по цене', rank ? rank + ' из ' + priced.length : '—', '1 — самый дешёвый');
  add('Закрыты продажи', String(closed), closed ? 'конкурентов без мест на 1 ночь' : 'все конкуренты продают', closed ? 'km-rs-up' : '');
});
dash.draw('rs_day_rows', (tb) => {
  const r = dash.data('rate_day'); tb.replaceChildren();
  if (r.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'Не удалось посчитать.'; return; }
  if (r.status !== 'ok' || !r.data) return;
  for (const x of r.data) { const tr = tb.insertRow(); tr.dataset.key = x.id; if (x.own) tr.className = 'km-own';
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = x.own ? 'Бухта Коприно (мы)' : x.hotel;
    if (x.price == null) { const td = tr.insertCell(); td.colSpan = 5; td.className = 'km-rs-sold'; td.textContent = x.sold ? 'нет мест на 1 ночь' : 'нет тарифа под фильтры'; continue; }
    const c = tr.insertCell(); c.className = 'km-code'; c.textContent = x.code; c.title = x.rate;
    const pr = tr.insertCell(); pr.className = 'km-num'; pr.textContent = RS.money(x.price); if (x.sub) { const s = document.createElement('sup'); s.textContent = '*'; s.title = x.subwhy; pr.append(s); }
    const df = tr.insertCell(); df.className = 'km-num ' + (x.diff > 0 ? 'km-rs-up' : x.diff < 0 ? 'km-rs-down' : ''); df.textContent = x.own ? '0' : RS.sign(x.diff);
    const dy = tr.insertCell(); dy.className = 'km-num ' + (x.dyn > 0 ? 'km-rs-up' : x.dyn < 0 ? 'km-rs-down' : ''); dy.textContent = x.dyn == null ? '—' : RS.sign(x.dyn);
    tr.insertCell().textContent = x.room + (x.sub && x.subwhy.startsWith('другая') ? ' (' + x.cls + ')' : ''); }
});

const VZ = {
  H: ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'],
  GR: ['#1c6e7d','#7a4b2a','#2f5d8a','#8a3b5c','#3f6b3a','#5b4a8a','#a2552c','#3a6b6b'],
  med: (a) => { const c = a.filter(v => v != null).sort((x, y) => x - y); return c.length ? (c.length % 2 ? c[(c.length - 1) / 2] : (c[c.length / 2 - 1] + c[c.length / 2]) / 2) : null; },
  avg: (a) => { const c = a.filter(v => v != null); return c.length ? c.reduce((s, v) => s + v, 0) / c.length : null; },
  pc: (v) => { if (v == null || !isFinite(v)) return '—'; const n = Math.round(v); return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%'; },
  svg: (w, h) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('preserveAspectRatio', 'none'); return s; },
  line: (svg, vals, w, h, lo, hi, attrs) => { const n = vals.length; if (n < 2) return; let d = '', pen = false;
    vals.forEach((v, i) => { if (v == null) { pen = false; return; } const x = i / (n - 1) * w, y = h - 2 - (hi > lo ? (v - lo) / (hi - lo) : .5) * (h - 4); d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pen = true; });
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('vector-effect', 'non-scaling-stroke');
    for (const k in attrs) p.setAttribute(k, attrs[k]); svg.append(p); },
  we: (d) => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w === 5 || w === 6; },
  el: (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
};
dash.draw('rs_pulse', (box) => {
  const g = dash.data('rate_grid'); box.replaceChildren();
  if (g.status === 'error') { box.append(VZ.el('p', 'km-note', 'Не удалось загрузить цены.')); return; }
  if (g.status !== 'ok' || !g.data || !g.data.length) return;
  const all = g.data, near = all.slice(0, 14);
  const k14 = VZ.avg(near.map(r => r.k)), m14 = VZ.avg(near.map(r => r.med));
  const closed = all.map(r => [1,2,3,4,5,6,7].filter(i => r['s_h' + i]).length);
  const tile = (lab, val, sub, subCls, series, color, series2) => { const t = VZ.el('div', 'km-pt'); t.append(VZ.el('div', 'km-pt-l', lab), VZ.el('div', 'km-pt-v', val)); const s = VZ.el('div', 'km-pt-s ' + (subCls || ''), sub); t.append(s);
    if (series) { const sv = VZ.svg(200, 34); const vals = series.concat(series2 || []).filter(v => v != null); const lo = Math.min(...vals), hi = Math.max(...vals);
      if (series2) VZ.line(sv, series2, 200, 34, lo, hi, {stroke: 'var(--color-fg-muted)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3'});
      VZ.line(sv, series, 200, 34, lo, hi, {stroke: color, 'stroke-width': 2}); t.append(sv); } box.append(t); };
  const ix = k14 && m14 ? (k14 / m14 - 1) * 100 : null;
  tile('Коприно, средняя цена', RS.money(k14), ix == null ? '' : VZ.pc(ix) + ' к рынку', ix > 3 ? 'km-rs-up' : ix < -3 ? 'km-rs-down' : '', all.map(r => r.k), 'var(--km-accent)', all.map(r => r.med));
  tile('Средняя цена рынка', RS.money(m14), 'линия — 60 дней вперёд', '', all.map(r => r.med), 'var(--color-fg)');
  const fs = all.filter(r => VZ.we(r.date)); const fsIx = VZ.avg(fs.map(r => r.idx));
  tile('Пятницы и субботы', VZ.pc(fsIx), 'Коприно к средней цене рынка в выходные, ' + fs.length + ' дат', fsIx > 3 ? 'km-rs-up' : fsIx < -3 ? 'km-rs-down' : '', fs.map(r => r.idx), 'var(--km-accent)');
  const y = dash.data('yx_sum'); const yk = y.status === 'ok' && y.data ? y.data.find(r => r.hotel === 'Бухта Коприно') : null;
  if (yk) tile('Коприно на Яндексе', VZ.pc(yk.avg), yk.closed ? 'закрыт на Яндексе ' + yk.closed + ' дн. при открытом сайте' : 'к цене своего сайта', yk.closed || yk.avg < -1 ? 'km-rs-up' : '', null);
  else tile('Закрытые конкуренты', String(closed.slice(0, 14).reduce((s, v) => s + v, 0)), 'отель-дат без мест в ближайшие 14 дней', '', closed, '#8a6bd1');
});
dash.draw('rs_feed', (box) => {
  const h = dash.data('rate_history'), ch = dash.data('changes'), yd = dash.data('yandex'); box.replaceChildren();
  const ev = []; let shopD = '';
  if (h.status === 'ok' && h.data) {
    const shops = [...new Set(h.data.map(x => x.shop))].sort(); const cur = shops[shops.length - 1], prev = shops[shops.length - 2]; shopD = cur || '';
    if (prev) { const P = new Map(h.data.filter(x => x.shop === prev && x.occ === 'A2').map(x => [x.hotel + '|' + x.date, x]));
      for (const x of h.data.filter(x => x.shop === cur && x.occ === 'A2')) { const o = P.get(x.hotel + '|' + x.date); if (!o) continue;
        if (x.sold && !o.sold) ev.push({t: 'sold', w: 50, tag: 'Продажи', hotel: x.hotel, txt: 'закрыл продажи на ' + RS.dfull(x.date)});
        else if (x.min_bb && o.min_bb) { const d = (x.min_bb / o.min_bb - 1) * 100; if (Math.abs(d) >= 8) ev.push({t: d > 0 ? 'up' : 'down', w: Math.abs(d), tag: 'Цена', hotel: x.hotel, txt: (d > 0 ? 'поднял' : 'снизил') + ' цену на ' + RS.dfull(x.date) + ': ' + RS.money(o.min_bb) + ' → ' + RS.money(x.min_bb) + ' (' + VZ.pc(d) + ')'}); } }
      ev.sort((a, b) => b.w - a.w); ev.splice(12); ev.forEach(e => { e.d = cur; });
      if (!ev.length) ev.push({t: '', d: cur, w: -1, tag: 'Цены', hotel: '', txt: 'со вчерашнего сбора цены стандартных номеров заметно (на 8%+) не менялись'}); }
    else ev.push({t: '', d: cur, w: -1, tag: 'Цены', hotel: '', txt: 'изменения цен конкурентов появятся после второго ежедневного сбора'});
  }
  const yD = yd.status === 'ok' && yd.data && yd.data[0] ? String(yd.data[0].shop_at).slice(0, 10) : shopD;
  const y = dash.data('yx_sum'); if (y.status === 'ok' && y.data) for (const r of y.data) { if (r.absent) continue;
    if (r.closed >= 3) ev.push({t: 'yx', d: yD, w: 20 + r.closed, tag: 'Яндекс', hotel: r.hotel, txt: 'закрыт на Яндексе ' + r.closed + ' из 14 дней, хотя на сайте продаёт'});
    else if (r.cheaper >= 5) ev.push({t: 'yx', d: yD, w: 20 + r.cheaper, tag: 'Яндекс', hotel: r.hotel, txt: 'на Яндексе дешевле своего сайта в ' + r.cheaper + ' из ' + r.n + ' дней'}); }
  if (ch.status === 'ok' && ch.data && ch.data.length) { const last = ch.data.map(x => x.date).sort().pop();
    for (const c of ch.data.filter(x => x.date === last && x.kind !== 'Рейтинг').slice(0, 8)) ev.push({t: 'promo', d: last, w: 10, tag: c.kind === 'Убрано' ? 'убрал' : 'акция', hotel: c.hotel, txt: String(c.text).replace(/\s+/g, ' ')}); }
  ev.sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')) || (b.w || 0) - (a.w || 0));
  for (const e of ev) { const r = VZ.el('div', 'km-ev' + (e.t ? ' t-' + e.t : '')); r.append(VZ.el('i'), VZ.el('span', 'km-ev-d', e.d ? e.d.slice(8, 10) + '.' + e.d.slice(5, 7) : '')); const b = VZ.el('div'); b.title = (e.hotel ? e.hotel + ' ' : '') + e.txt; b.append(VZ.el('span', 'km-ev-tag', e.tag)); if (e.hotel) { b.append(VZ.el('b', '', e.hotel)); b.append(' '); } b.append(e.txt); r.append(b); box.append(r); }
});
dash.draw('rs_heat', (box) => {
  const g = dash.data('rate_grid'); box.replaceChildren();
  if (g.status !== 'ok' || !g.data || !g.data.length) return;
  const D = g.data; box.style.gridTemplateColumns = `140px repeat(${D.length}, minmax(12px, 1fr))`; const sel = RS.p().date || D[0].date;
  box.append(VZ.el('div')); let pm = '';
  for (const r of D) { const m = r.date.slice(5, 7); const c = VZ.el('div', 'hm-h' + (VZ.we(r.date) ? ' we' : ''), r.date.slice(8)); if (m !== pm) { c.title = ''; c.style.borderLeft = '1px solid var(--color-border-line)'; } pm = m; box.append(c); }
  const cls = (v) => v == null ? '' : v <= -20 ? 'hm-c2' : v < -3 ? 'hm-c1' : v <= 3 ? 'hm-0' : v < 20 ? 'hm-d1' : 'hm-d2';
  VZ.H.forEach((h, i) => { const key = i ? 'h' + i : 'k'; box.append(VZ.el('div', 'hm-n' + (i ? '' : ' own'), i ? h : 'Средняя цена рынка'));
    for (const r of D) { const v = r[key]; let c, tip;
      if (v == null) { c = r['s_' + key] ? 'hm-s' : ''; tip = r['s_' + key] ? 'нет мест' : 'нет номера этой категории'; }
      else if (!i) { const dm = r.med && r.k ? (r.med / r.k - 1) * 100 : null; c = dm == null ? '' : cls(dm); tip = 'средняя цена ' + RS.money(r.med) + ' · Коприно ' + RS.money(v) + ' (' + VZ.pc(r.idx) + ' к рынку)'; }
      else { const d = r.k ? (v / r.k - 1) * 100 : null; c = d == null ? 'hm-0' : cls(d); tip = RS.money(v) + (d == null ? '' : ' · ' + VZ.pc(d) + ' к Коприно'); }
      const cell = VZ.el('div', 'hm ' + c + (VZ.we(r.date) ? ' we' : '') + (r.date === sel ? ' sel' : '')); cell.title = h + ' · ' + RS.dlabel(r.date) + ': ' + tip;
      cell.addEventListener('click', () => dash.setParams({rs_date: r.date, rs_month: null})); box.append(cell); } });
});
dash.draw('rs_cards', (box) => {
  const g = dash.data('rate_grid'); box.replaceChildren();
  if (g.status !== 'ok' || !g.data || !g.data.length) return;
  const D = g.data, near = D.slice(0, 14), rt = dash.data('ratings'), it = dash.data('items'), y = dash.data('yx_sum');
  const lastR = rt.status === 'ok' && rt.data ? rt.data.map(x => x.date).sort().pop() : null; const lastI = it.status === 'ok' && it.data ? it.data.map(x => x.date).sort().pop() : null;
  VZ.H.forEach((h, i) => { if (!i) return; const key = 'h' + i;
    const d14 = VZ.avg(near.map(r => r[key] != null && r.k ? (r[key] / r.k - 1) * 100 : null));
    const dfs = VZ.avg(D.filter(r => VZ.we(r.date)).map(r => r[key] != null && r.k ? (r[key] / r.k - 1) * 100 : null));
    const cl = D.filter(r => r['s_' + key]).length; const p14 = VZ.avg(near.map(r => r[key]));
    const c = VZ.el('div', 'km-cc'); const top = VZ.el('div', 'km-cc-top'); top.style.background = `linear-gradient(135deg, ${VZ.GR[i]}, color-mix(in srgb, ${VZ.GR[i]} 55%, #000))`;
    top.append(VZ.el('b', '', h));
    const rs = lastR ? rt.data.filter(x => x.date === lastR && x.hotel === h && x.value != null) : []; const ya = rs.find(x => x.platform === 'Яндекс') || rs[0];
    const fv = (x) => String(x.value).replace('.', ','); top.append(VZ.el('span', '', rs.length ? rs.map(x => x.platform + ' ' + fv(x)).join(' · ') : 'рейтинги — нет данных'));
    if (ya) top.append(VZ.el('div', 'km-cc-badge', '★ ' + fv(ya)));
    c.append(top); const b = VZ.el('div', 'km-cc-body');
    const big = VZ.el('div', 'km-cc-big ' + (d14 > 3 ? 'km-rs-up' : d14 < -3 ? 'km-rs-down' : ''), VZ.pc(d14)); big.append(VZ.el('small', '', 'к Коприно · 14 дней, в среднем ' + RS.money(p14))); b.append(big);
    const st = VZ.el('div', 'km-cc-stats'); const stat = (l, v, cls) => { const x = VZ.el('div', '', l); x.prepend(VZ.el('b', cls || '', v)); st.append(x); };
    stat('пт и сб к Коприно', VZ.pc(dfs), dfs > 3 ? 'km-rs-up' : dfs < -3 ? 'km-rs-down' : '');
    stat('дат без мест', String(cl), cl ? 'km-rs-up' : '');
    const yr = y.status === 'ok' && y.data ? y.data.find(r => r.hotel === h) : null;
    stat('Яндекс к сайту', yr ? (yr.absent ? 'нет на Яндексе' : yr.n ? VZ.pc(yr.avg) : 'закрыт') : '—', yr && !yr.absent && (yr.cheaper >= 5) ? 'km-rs-down' : '');
    b.append(st);
    const sv = VZ.svg(240, 40); const vals = D.map(r => r[key]).concat(D.map(r => r.k)).filter(v => v != null);
    if (vals.length) { const lo = Math.min(...vals), hi = Math.max(...vals); VZ.line(sv, D.map(r => r.k), 240, 40, lo, hi, {stroke: 'var(--color-fg-muted)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3'}); VZ.line(sv, D.map(r => r[key]), 240, 40, lo, hi, {stroke: VZ.GR[i], 'stroke-width': 2}); }
    b.append(sv);
    const pr = VZ.el('div', 'km-cc-pr'); const acts = lastI ? it.data.filter(x => x.date === lastI && x.hotel === h && /Акции|Новый год|Зима/.test(x.section) && x.text.length > 20 && !/^(Акций|Отдельных|Зимних акций|Цены на сайте нет)/.test(x.text)).sort((a, b) => a.text.length - b.text.length).slice(0, 2) : [];
    if (acts.length) acts.forEach(a => pr.append(VZ.el('div', '', a.text))); else pr.append(VZ.el('em', '', 'актуальных акций на сайте нет'));
    b.append(pr); c.append(b); box.append(c); });
});

const RSTR = (rates, yx) => { const H = VZ.H; const occ = RS.p().occ; const by = new Map();
  for (const r of rates) { if (r.occ !== occ) continue; const k = r.hotel + '|' + r.date; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const yst = new Map((yx || []).filter(x => x.kind === 'st').map(x => [x.hotel + '|' + x.date, x.status]));
  const dates = [...new Set(rates.map(r => r.date))].sort(); const p = RS.p(); const D = dates.filter(d => (!p.from || d >= p.from) && (!p.to || d <= p.to));
  const st = (h, d) => { const xs = by.get(h + '|' + d) || []; const sold = xs.length && xs.every(x => x.sold); const ok = xs.filter(x => !x.sold);
    const m = ok.filter(x => /\(мин\. \d/.test(x.rate || '')), one = ok.filter(x => !/\(мин\. \d/.test(x.rate || ''));
    const y = String(yst.get(h + '|' + d) || ''); return {s: sold ? 'sold' : m.length && !one.length ? 'min' : m.length ? 'pkg' : '', yx: /^minstay/.test(y) ? y.split(':')[1] : ''}; };
  return {H, D, st}; };
dash.draw('rs_restr', (box) => { const r = dash.data('rates'), y = dash.data('yandex'); box.replaceChildren(); if (r.status !== 'ok' || !r.data) return;
  const {H, D, st} = RSTR(r.data, y.status === 'ok' ? y.data : []); box.style.gridTemplateColumns = `140px repeat(${D.length}, minmax(12px, 1fr))`;
  box.append(VZ.el('div')); for (const d of D) box.append(VZ.el('div', 'hm-h' + (VZ.we(d) ? ' we' : ''), d.slice(8)));
  const lab = {min: 'только от 2 ночей', pkg: 'на 1 ночь — только пакет; обычный тариф от 2 ночей', sold: 'нет мест'};
  H.forEach((h, i) => { box.append(VZ.el('div', 'hm-n' + (i ? '' : ' own'), h));
    for (const d of D) { const x = st(h, d); const c = VZ.el('div', 'hm ' + (x.s === 'min' ? 'rl-min' : x.s === 'pkg' ? 'rl-pkg' : x.s === 'sold' ? 'hm-s' : '') + (x.yx ? ' yx' : '') + (VZ.we(d) ? ' we' : ''));
      c.title = h + ' · ' + RS.dlabel(d) + ': ' + (lab[x.s] || 'продаётся на 1 ночь') + (x.yx ? ' · на Яндексе от ' + x.yx + ' ночей' : ''); box.append(c); } });
});
dash.draw('rs_restr_sum', (box) => { const r = dash.data('rates'), y = dash.data('yandex'); box.replaceChildren(); if (r.status !== 'ok' || !r.data) return;
  const {H, D, st} = RSTR(r.data, y.status === 'ok' ? y.data : []);
  const ranges = (h, kind) => { const out = []; let a = null, b = null; for (const d of D) { if (st(h, d).s === kind) { if (!a) a = d; b = d; } else if (a) { out.push([a, b]); a = null; } } if (a) out.push([a, b]);
    return out.map(([a, b]) => a === b ? RS.dfull(a).slice(0, 5) : RS.dfull(a).slice(0, 5) + '–' + RS.dfull(b).slice(0, 5)).join(', '); };
  H.forEach((h, i) => { const mn = ranges(h, 'min'), pk = ranges(h, 'pkg'), sd = ranges(h, 'sold'); const it = VZ.el('div', 'km-rs-item' + (i ? '' : ' own')); it.append(VZ.el('b', '', h));
    if (!mn && !pk && !sd) it.append(VZ.el('i', '', 'ограничений на 1 ночь нет'));
    if (mn) it.append(VZ.el('div', '', 'Только от 2 ночей: ' + mn)); if (pk) it.append(VZ.el('div', '', 'На 1 ночь только пакет: ' + pk)); if (sd) it.append(VZ.el('div', '', 'Нет мест: ' + sd)); box.append(it); });
});
const RS_MEAL = {RO: 'Без питания', BB: 'Завтрак', HB: 'Полупансион', FB: 'Полный пансион', AI: 'Всё включено'};
dash.draw('rs_omeal_chips', (box) => {
  const r = dash.data('rates'), g = dash.data('rate_grid'); box.replaceChildren();
  if (r.status !== 'ok' || g.status !== 'ok' || !g.data || !g.data.length) return;
  const p = RS.p(); const d = g.data.some(x => x.date === p.date) ? p.date : g.data[0].date;
  const cnt = {all: 0}; for (const x of r.data) { if (x.sold || x.occ !== p.occ || x.date !== d || (p.ocls !== 'all' && RS.gen(x) !== p.ocls)) continue; cnt.all++; cnt[x.meal] = (cnt[x.meal] || 0) + 1; }
  for (const [k, lab] of [['all', 'Все'], ['RO', 'Без питания'], ['BB', 'Завтрак'], ['HB', 'Полупансион'], ['FB', 'Полный пансион'], ['AI', 'Всё включено']]) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'km-chip' + (p.omeal === k ? ' is-on' : '');
    b.setAttribute('aria-pressed', String(p.omeal === k)); b.disabled = k !== 'all' && !cnt[k] && p.omeal !== k;
    b.append(lab + ' '); const i = document.createElement('i'); i.textContent = String(cnt[k] || 0); b.append(i);
    b.addEventListener('click', () => dash.setParams({rs_omeal: k === 'all' ? null : k})); box.append(b); }
});
dash.draw('rs_offer_rows', (tb) => {
  const r = dash.data('rates'), g = dash.data('rate_grid'); tb.replaceChildren();
  if (r.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 8; td.textContent = 'Не удалось загрузить тарифы.'; return; }
  if (r.status !== 'ok' || g.status !== 'ok' || !g.data || !g.data.length) return;
  const p = RS.p(); const d = g.data.some(x => x.date === p.date) ? p.date : g.data[0].date;
  const xs = r.data.filter(x => x.occ === p.occ && x.date === d && (x.sold || ((p.ocls === 'all' || RS.gen(x) === p.ocls) && (p.omeal === 'all' || x.meal === p.omeal))))
    .sort((a, b) => RS.H.indexOf(a.hotel) - RS.H.indexOf(b.hotel) || (a.sold - b.sold) || (RS.CLS.indexOf(RS.gen(a)) - RS.CLS.indexOf(RS.gen(b))) || (a.price - b.price));
  let prev = null;
  for (const x of xs) {
    const tr = tb.insertRow(); tr.dataset.key = x.id; if (x.hotel === 'Бухта Коприно') tr.className = 'km-own';
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = x.hotel === prev ? '' : x.hotel; prev = x.hotel;
    if (x.sold) { const td = tr.insertCell(); td.colSpan = 7; td.className = 'km-rs-sold'; td.textContent = 'нет мест на 1 ночь'; continue; }
    tr.insertCell().textContent = x.cls; tr.insertCell().textContent = x.room; tr.insertCell().textContent = x.rate; const mc = tr.insertCell(); mc.textContent = RS_MEAL[x.meal] || x.meal || '—'; mc.title = x.meal || '';
    const pr = tr.insertCell(); pr.className = 'km-num'; pr.textContent = RS.money(x.price);
    const c = tr.insertCell(); c.textContent = x.refundable ? 'бесплатная' : 'со штрафом'; c.title = x.cancel || '';
    const l = tr.insertCell(); l.className = 'km-num'; l.textContent = x.left == null ? '' : String(x.left);
    if (!(RS.okMeal(x, p) && (p.ref !== 'yes' || x.refundable) && RS.match(x, p.cls))) tr.style.opacity = '0.45';
  }
  if (!xs.length) { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 8; td.textContent = 'Нет тарифов для этой даты, категории и питания.'; }
});
dash.draw('rs_map_rows', (tb) => { const m = dash.data('room_map'); tb.replaceChildren();
  if (m.status !== 'ok' || !m.data) return;
  let prev = null; for (const r of m.data) { const tr = tb.insertRow(); tr.dataset.key = r.id;
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = r.hotel === prev ? '' : r.hotel; prev = r.hotel;
    tr.insertCell().textContent = r.cls; tr.insertCell().textContent = r.rooms; } });

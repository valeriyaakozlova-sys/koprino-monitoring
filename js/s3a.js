
window.RS = {
  H: ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'],
  CLS: ['Стандарт','Улучшенный','Семейный','Люкс/сьют','Коттедж/дом','Эконом','Другое'],
  p: () => { const q = dash.params(); return {occ: q.rs_occ || 'A2', cls: q.rs_cls || 'Стандарт', meal: q.rs_meal || 'bbplus', ref: q.rs_ref || 'any', from: q.rs_from || '', to: q.rs_to || '', date: q.rs_date || '', ocls: q.rs_ocls || 'all'}; },
  okMeal: (r, p) => p.meal === 'any' || (p.meal === 'bbplus' ? r.meal !== 'RO' : r.meal === p.meal),
  money: (v) => v == null ? '—' : Math.round(v).toLocaleString('ru-RU'),
  dlabel: (d) => d.slice(8,10) + '.' + d.slice(5,7) + ' ' + ['вс','пн','вт','ср','чт','пт','сб'][new Date(d + 'T00:00:00Z').getUTCDay()],
  dfull: (d) => d.slice(8,10) + '.' + d.slice(5,7) + '.' + d.slice(0,4)
};
dash.calc('rate_grid', {
  title: 'Календарь цен', description: 'Минимальная цена каждого отеля по дате заезда для выбранного размещения, категории номера, питания и отмены; медиана конкурентов и индекс Коприно к ней.',
  inputs: ['rates'],
  fn: (rates) => {
    const q = dash.params();
    const p = {occ: q.rs_occ || 'A2', cls: q.rs_cls || 'Стандарт', meal: q.rs_meal || 'bbplus', ref: q.rs_ref || 'any', from: q.rs_from || '', to: q.rs_to || ''};
    const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const rs = rates.filter(r => r.occ === p.occ);
    const dates = [...new Set(rs.map(r => r.date))].sort().filter(d => (!p.from || d >= p.from) && (!p.to || d <= p.to));
    const by = new Map(); for (const r of rs) { const k = r.date + '|' + r.hotel; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    return dates.map(d => {
      const row = {date: d};
      H.forEach((h, i) => {
        const key = i === 0 ? 'k' : 'h' + i; const xs = by.get(d + '|' + h) || [];
        const ok = xs.filter(r => !r.sold && (p.cls === 'any' || r.cls === p.cls) && (p.meal === 'any' || (p.meal === 'bbplus' ? r.meal !== 'RO' : r.meal === p.meal)) && (p.ref !== 'yes' || r.refundable));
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
  title: 'Позиция Коприно по цене', description: 'Средний индекс Коприно к медиане конкурентов за выбранные даты и число дат, где Коприно дороже или дешевле рынка более чем на 10%.',
  inputs: ['rate_grid'],
  fn: (grid) => { const g = (grid || []).filter(r => r.idx != null);
    return [{idx: g.length ? Math.round(g.reduce((s, r) => s + r.idx, 0) / g.length * 10) / 10 : null, dearer: g.filter(r => r.idx > 10).length, cheaper: g.filter(r => r.idx < -10).length, n: g.length, comp_sold: (grid || []).filter(r => r.comp_sold).length}]; }
});
dash.calc('room_map', {
  title: 'Сопоставление категорий', description: 'Какие номера каждого отеля отнесены к какой общей категории.',
  inputs: ['rates'],
  fn: (rates) => { const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const C = ['Стандарт','Улучшенный','Семейный','Люкс/сьют','Коттедж/дом','Эконом','Другое']; const m = new Map();
    for (const r of rates) { if (r.sold || !r.cls) continue; const k = r.hotel + '|' + r.cls; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(String(r.room).replace(/\s+\+.*$/, '')); }
    return [...m].map(([k, v]) => ({id: k, hotel: k.split('|')[0], cls: k.split('|')[1], rooms: [...v].sort().join('; ')}))
      .sort((a, b) => H.indexOf(a.hotel) - H.indexOf(b.hotel) || C.indexOf(a.cls) - C.indexOf(b.cls)); }
});
[['rs-occ','rs_occ'],['rs-cls','rs_cls'],['rs-meal','rs_meal'],['rs-ref','rs_ref'],['rs-ocls','rs_ocls']].forEach(([id, k]) => {
  document.querySelectorAll('#' + id).forEach(el => el.addEventListener('change', () => dash.setParams({[k]: el.value})));
});
document.querySelectorAll('#rs-reset').forEach(b => b.addEventListener('click', () => dash.setParams({rs_occ: null, rs_cls: null, rs_meal: null, rs_ref: null, rs_from: null, rs_to: null, rs_date: null, rs_ocls: null, rs_pick: null})));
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
    b.addEventListener('click', () => { dash.setParams({rs_date: r.date}); document.querySelectorAll('#rs-offers-card').forEach(c => c.scrollIntoView({behavior: 'smooth', block: 'start'})); });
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
  title: 'Индекс Коприно к рынку (по умолчанию)', description: 'Средний индекс цены Коприно к медиане конкурентов: Стандарт, 2 взрослых, тарифы с завтраком и выше, все собранные даты.',
  inputs: ['rates'],
  fn: (rates) => { const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const m = new Map(); for (const r of rates) { if (r.sold || r.occ !== 'A2' || r.cls !== 'Стандарт' || r.meal === 'RO') continue; const k = r.date + '|' + r.hotel; if (!m.has(k) || r.price < m.get(k)) m.set(k, r.price); }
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
      .on('click', (e, r) => dash.setParams({rs_date: r.date}))
      .on('mousemove', (e, r) => { const b = el.getBoundingClientRect(); tip.hidden = false; tip.replaceChildren();
        const t1 = document.createElement('b'); t1.textContent = RS.dlabel(r.date);
        const t2 = document.createElement('div'); t2.textContent = 'Коприно: ' + (r.k != null ? RS.money(r.k) : (r.s_k ? 'нет мест' : '—'));
        const t3 = document.createElement('div'); t3.textContent = 'Рынок: ' + (r.cmin != null ? RS.money(r.cmin) + ' – ' + RS.money(r.cmax) + ', медиана ' + RS.money(r.med) : '—');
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
    tr.addEventListener('click', () => dash.setParams({rs_date: r.date}));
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
  sel.onchange = () => dash.setParams({rs_date: sel.value});
});
dash.draw('rs_offer_rows', (tb) => {
  const r = dash.data('rates'), g = dash.data('rate_grid'); tb.replaceChildren();
  if (r.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 8; td.textContent = 'Не удалось загрузить тарифы.'; return; }
  if (r.status !== 'ok' || g.status !== 'ok' || !g.data || !g.data.length) return;
  const p = RS.p(); const d = g.data.some(x => x.date === p.date) ? p.date : g.data[0].date;
  const xs = r.data.filter(x => x.occ === p.occ && x.date === d && (x.sold || p.ocls === 'all' || x.cls === p.ocls))
    .sort((a, b) => RS.H.indexOf(a.hotel) - RS.H.indexOf(b.hotel) || (a.sold - b.sold) || (RS.CLS.indexOf(a.cls) - RS.CLS.indexOf(b.cls)) || (a.price - b.price));
  let prev = null;
  for (const x of xs) {
    const tr = tb.insertRow(); tr.dataset.key = x.id; if (x.hotel === 'Бухта Коприно') tr.className = 'km-own';
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = x.hotel === prev ? '' : x.hotel; prev = x.hotel;
    if (x.sold) { const td = tr.insertCell(); td.colSpan = 7; td.className = 'km-rs-sold'; td.textContent = 'нет мест на 1 ночь'; continue; }
    tr.insertCell().textContent = x.cls; tr.insertCell().textContent = x.room; tr.insertCell().textContent = x.rate; tr.insertCell().textContent = x.meal;
    const pr = tr.insertCell(); pr.className = 'km-num'; pr.textContent = RS.money(x.price);
    const c = tr.insertCell(); c.textContent = x.refundable ? 'бесплатная' : 'со штрафом'; c.title = x.cancel || '';
    const l = tr.insertCell(); l.className = 'km-num'; l.textContent = x.left == null ? '' : String(x.left);
    if (!(RS.okMeal(x, p) && (p.ref !== 'yes' || x.refundable) && (p.cls === 'any' || x.cls === p.cls))) tr.style.opacity = '0.45';
  }
  if (!xs.length) { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 8; td.textContent = 'Нет тарифов для этой даты и категории.'; }
});
dash.draw('rs_map_rows', (tb) => { const m = dash.data('room_map'); tb.replaceChildren();
  if (m.status !== 'ok' || !m.data) return;
  let prev = null; for (const r of m.data) { const tr = tb.insertRow(); tr.dataset.key = r.id;
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = r.hotel === prev ? '' : r.hotel; prev = r.hotel;
    tr.insertCell().textContent = r.cls; tr.insertCell().textContent = r.rooms; } });

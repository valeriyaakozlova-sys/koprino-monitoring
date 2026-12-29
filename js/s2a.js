
dash.draw('week', (sel) => {
  const d = KM.dates();
  sel.replaceChildren(...d.slice().reverse().map(x => new Option(KM.fmtY(x) + ' (' + ['вс','пн','вт','ср','чт','пт','сб'][new Date(x + 'T00:00:00Z').getUTCDay()] + ')', x)));
  sel.value = KM.week() || '';
  sel.onchange = () => dash.setParams({week: sel.value});
});
dash.draw('weeklabel', (el) => { const w = KM.week(); el.textContent = w ? KM.fmtY(w) : '—'; });
dash.draw('lede', (el) => {
  const n = dash.data('notes');
  if (n.status !== 'ok') return KM.dashify(el);
  const w = KM.week(); el.setAttribute('data-where', 'date=' + w);
  const r = n.data.find(x => x.date === w);
  el.replaceChildren();
  if (!r || !r.week) { el.textContent = '—'; return; }
  const txt = r.week.charAt(0).toUpperCase() + r.week.slice(1);
  const NAMES = ['Воздвиженск[а-яё]*','Пересвет[а-яё]*','Яхонт[а-яё]*','Романов[а-яё]* Лес[а-яё]*','Доброград[а-яё]*','AZIMUT','Вятск[а-яё]*','Коприно','[Рр]ейтинг[а-яё]*'];
  const re = new RegExp('(' + NAMES.join('|') + ')', 'g');
  const fill = (node, t) => { let last = 0; t.replace(re, (m, g, i) => { if (i > last) node.append(document.createTextNode(t.slice(last, i))); const b = document.createElement('b'); b.textContent = m; node.append(b); last = i + m.length; return m; }); if (last < t.length) node.append(document.createTextNode(t.slice(last))); };
  const cut = txt.search(/Для Коприно[:,]/);
  const market = (cut >= 0 ? txt.slice(0, cut) : txt).trim();
  const todo = cut >= 0 ? txt.slice(cut).replace(/^Для Коприно[:,]\s*/, '') : '';
  const parts = market.split(/(?<=[.;])\s+(?=[А-ЯЁA-Z«])/).map(x => x.trim()).filter(Boolean);
  if (parts.length > 1) { const hd = document.createElement('p'); hd.className = 'km-lead1'; fill(hd, parts.shift().replace(/[;.]$/, '') + '.'); el.append(hd); }
  const ul = document.createElement('ul'); ul.className = 'km-pts';
  for (const p of parts) { const li = document.createElement('li'); fill(li, p.replace(/[;.]$/, '')); ul.append(li); }
  el.append(ul);
  if (todo) { const d = document.createElement('div'); d.className = 'km-todo'; const h = document.createElement('span'); h.className = 'km-todo-h'; h.textContent = 'Рекомендации для Бухта Коприно'; d.append(h); const t = document.createElement('span'); t.textContent = todo.charAt(0).toUpperCase() + todo.slice(1); d.append(t); el.append(d); }
});
['added','removed','hotels','ratings'].forEach(f => dash.draw('k_' + f, (el) => {
  const s = dash.data('week_stats');
  if (s.status !== 'ok' || !s.data) return KM.dashify(el);
  const w = KM.week(); el.setAttribute('data-where', 'date=' + w);
  const r = s.data.find(x => x.date === w);
  el.textContent = r ? String(r[f]) : '—';
}));

dash.draw('heat', {
  mount: (el) => { el.replaceChildren(); const tip = document.createElement('div'); tip.className = 'km-tip'; tip.hidden = true; el.append(tip); return {tip}; },
  update: (el, {tip}) => {
    const a = dash.data('activity');
    el.querySelectorAll('svg, .km-msg').forEach(x => x.remove());
    if (a.status === 'error') { const p = document.createElement('p'); p.className = 'km-note km-msg'; p.textContent = 'Не удалось загрузить данные.'; el.append(p); return; }
    if (a.status !== 'ok' || !a.data) return;
    const rows = a.data, dts = [...new Set(rows.map(r => r.date))].sort();
    const hotels = KM.HOTELS.slice(0,7);
    const W = el.clientWidth || 600, left = Math.min(130, W*0.32), top = 22, cellH = 26;
    const x = d3.scaleBand().domain(dts).range([left, W-4]).padding(0.08);
    const y = d3.scaleBand().domain(hotels).range([top, top + cellH*hotels.length]).padding(0.08);
    const max = d3.max(rows, r => r.n) || 1;
    const svg = d3.select(el).append('svg').attr('height', top + cellH*hotels.length + 4).attr('role','img')
      .attr('aria-label','Все отели по дням: число изменений на сайтах конкурентов по проверкам');
    const sel = KM.week();
    svg.append('g').selectAll('text').data(dts).join('text').attr('x', d => x(d) + x.bandwidth()/2).attr('y', 14).attr('text-anchor','middle')
      .text(d => KM.fmt(d)).style('font-weight', d => d === sel ? '600' : null).style('fill', d => d === sel ? 'var(--color-fg)' : null);
    svg.append('g').selectAll('text').data(hotels).join('text').attr('x', left - 8).attr('y', d => y(d) + y.bandwidth()/2 + 4).attr('text-anchor','end').text(d => d);
    const g = svg.append('g').selectAll('g').data(rows).join('g').style('cursor','pointer')
      .on('click', (e, d) => dash.setParams({week: d.date}))
      .on('mousemove', (e, d) => {
        const b = el.getBoundingClientRect();
        tip.hidden = false;
        tip.replaceChildren();
        const t1 = document.createElement('b'); t1.textContent = d.hotel + ', ' + KM.fmtY(d.date);
        const t2 = document.createElement('div'); t2.textContent = d.n ? ('новых: ' + d.added + ' · убрано: ' + d.removed) : 'без изменений';
        tip.append(t1, t2);
        const px = e.clientX - b.left + 12; tip.style.left = Math.min(px, b.width - 200) + 'px'; tip.style.top = (e.clientY - b.top + 12) + 'px';
      })
      .on('mouseleave', () => { tip.hidden = true; });
    g.append('rect').attr('x', d => x(d.date)).attr('y', d => y(d.hotel)).attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('rx', 3)
      .style('fill', d => d.n ? '#1c6e7d' : 'var(--color-border-line)')
      .style('fill-opacity', d => d.n ? 0.18 + 0.82*(d.n/max) : 0.35)
      .style('stroke', d => d.date === sel ? 'var(--color-fg)' : 'none').style('stroke-width', 1.5);
    g.append('text').attr('x', d => x(d.date) + x.bandwidth()/2).attr('y', d => y(d.hotel) + y.bandwidth()/2 + 4).attr('text-anchor','middle')
      .text(d => d.n || '').style('fill', d => d.n/max > 0.55 ? 'var(--color-bg)' : 'var(--color-fg)').style('pointer-events','none');
  }
});

dash.draw('changes_rows', (box) => {
  const c = dash.data('changes'); box.replaceChildren();
  const el = (t, cl, x) => { const e = document.createElement(t); if (cl) e.className = cl; if (x != null) e.textContent = x; return e; };
  if (c.status === 'error') { box.append(el('p', 'km-note', 'Не удалось загрузить изменения.')); return; }
  if (c.status !== 'ok') return;
  const w = KM.week(); const rows = c.data.filter(r => r.date === w);
  if (!rows.length) { box.append(el('p', 'km-note', w === KM.dates()[0] ? 'Это первая проверка — сравнивать пока не с чем.' : 'С прошлой проверки ничего не поменялось.')); return; }
  const GR = ['#1c6e7d','#7a4b2a','#2f5d8a','#8a3b5c','#3f6b3a','#5b4a8a','#a2552c','#3a6b6b'];
  const HH = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
  const quiet = [];
  for (const h of KM.HOTELS.slice(0, 7)) { const xs = rows.filter(r => r.hotel === h).sort((a, b) => (a.kind === 'Рейтинг') - (b.kind === 'Рейтинг') || (a.kind === 'Убрано') - (b.kind === 'Убрано'));
    if (!xs.length) { quiet.push(h); continue; }
    const card = el('div', 'km-chc'); const top = el('div', 'km-chc-top'); const gi = Math.max(0, HH.indexOf(h)); top.style.background = `linear-gradient(135deg, ${GR[gi]}, color-mix(in srgb, ${GR[gi]} 55%, #000))`;
    const nN = xs.filter(r => r.kind !== 'Убрано' && r.kind !== 'Рейтинг').length, nD = xs.filter(r => r.kind === 'Убрано').length, nR = xs.filter(r => r.kind === 'Рейтинг').length;
    top.append(el('b', '', h), el('span', '', [nN ? '+' + nN + ' новое' : '', nD ? '−' + nD + ' убрано' : '', nR ? '★ ' + nR : ''].filter(Boolean).join(' · ')));
    const ul = el('ul'); for (const r of xs) { const li = el('li'); li.dataset.key = r.id; const b = el('span', 'km-badge ' + (r.kind === 'Убрано' ? 'km-b-del' : r.kind === 'Рейтинг' ? 'km-b-rat' : 'km-b-new'), r.kind === 'Убрано' ? '− убрано' : r.kind === 'Рейтинг' ? '★ рейтинг' : '+ новое');
      const t = el('div', r.kind === 'Убрано' ? 'km-gone' : '', r.text); t.append(el('small', '', r.section)); li.append(b, t); ul.append(li); }
    card.append(top, ul); box.append(card); }
  if (quiet.length) box.append(el('div', 'km-chg-quiet', 'Без изменений на сайте: ' + quiet.join(', ') + '.'));
});

const PK = {discount: '#e0675a', holiday: '#1f8a8a', package: '#4a7fd1', longstay: '#8a6bd1', personal: '#8a8a8a', event: '#e0b000'};
const PKN = {discount: 'скидка', holiday: 'праздник', package: 'пакет', longstay: 'длительное', personal: 'отдельным гостям', event: 'событие'};
const pdate = (d) => d.slice(8, 10) + '.' + d.slice(5, 7);
dash.draw('op_checked', (el) => { const r = dash.data('promos'); el.textContent = r.status === 'ok' && r.data && r.data[0] ? 'по сайту koprino.com на ' + pdate(r.data[0].checked) : '—'; });
dash.draw('own_promos', (box) => {
  const r = dash.data('promos'); box.replaceChildren(); if (r.status !== 'ok' || !r.data) return;
  const el = (t, cl, x) => { const e = document.createElement(t); if (cl) e.className = cl; if (x != null) e.textContent = x; return e; };
  const own = r.data.filter(x => x.hotel === 'Бухта Коприно');
  const groups = [['На даты', own.filter(x => !x.always)], ['Действуют постоянно', own.filter(x => x.always)]];
  for (const [g, xs] of groups) { if (!xs.length) continue; box.append(el('div', 'km-op-h', g));
    for (const x of xs) { const t = el('div', 'km-opt pk-' + x.kind); t.append(el('div', 'km-opt-top')); const b = el('div', 'km-opt-b');
      b.append(el('div', 'km-opt-badge', x.badge), el('div', 'km-opt-t', x.title), el('div', 'km-opt-p', (x.always ? 'постоянно' : pdate(x.start) + ' – ' + pdate(x.end)) + ' · ' + PKN[x.kind]));
      if (x.limits && x.limits.length) { const lm = el('div', 'km-lim'); x.limits.forEach(t => lm.append(el('span', '', t))); b.append(lm); }
      b.append(el('div', 'km-opt-n', x.note));
      if (x.url) { const a = el('a', '', 'Подробнее на сайте ↗'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; b.append(a); }
      t.append(b); box.append(t); } }
});
dash.draw('pc_filter', (box) => { box.replaceChildren(); const q = dash.params(); const k = q.pc_k || 'all', a = q.pc_a !== 'hide';
  const mk = (val, lab, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'km-chip' + (on ? ' is-on' : ''); b.setAttribute('aria-pressed', String(on)); b.textContent = lab; b.addEventListener('click', fn); box.append(b); };
  mk('all', 'Все', k === 'all', () => dash.setParams({pc_k: null})); mk('discount', 'Скидки', k === 'discount', () => dash.setParams({pc_k: 'discount'})); mk('holiday', 'Праздники и пакеты', k === 'holiday', () => dash.setParams({pc_k: 'holiday'}));
  mk('a', a ? 'Скрыть постоянные' : 'Показать постоянные', !a, () => dash.setParams({pc_a: a ? 'hide' : null})); });
dash.draw('promo_cal', (box) => {
  const r = dash.data('promos'); box.replaceChildren(); if (r.status !== 'ok' || !r.data) return;
  const el = (t, cl, x) => { const e = document.createElement(t); if (cl) e.className = cl; if (x != null) e.textContent = x; return e; };
  const q = dash.params(); const fk = q.pc_k || 'all', showA = q.pc_a !== 'hide';
  const S = Date.UTC(2026, 11, 29), E = Date.UTC(2027, 2, 31); const T = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)); const span = (E - S) / 864e5 + 1;
  const L = (d) => Math.max(0, Math.min(100, (T(d) - S) / 864e5 / span * 100)); const today = new Date(); const td = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const bands = [['2026-12-31', '2027-01-08'], ['2027-02-14', '2027-02-14'], ['2027-02-21', '2027-02-23'], ['2027-03-06', '2027-03-08']];
  const track = (withBands) => { const t = el('div', 'km-pc-tr'); if (withBands) { for (const [a, b] of bands) { const x = el('div', 'km-pc-band'); x.style.left = L(a) + '%'; x.style.width = (L(b) - L(a) + 100 / span) + '%'; t.append(x); }
      if (td >= S && td <= E) { const x = el('div', 'km-pc-today'); x.style.left = ((td - S) / 864e5 / span * 100) + '%'; t.append(x); } } return t; };
  const hd = el('div', 'km-pc-row hd'); hd.append(el('div')); const ht = el('div', 'km-pc-tr'); ht.style.height = '18px';
  for (const [d, n] of [['2026-12-29', 'дек'], ['2027-01-01', 'январь'], ['2027-02-01', 'февраль'], ['2027-03-01', 'март']]) { const m = el('div', 'km-pc-mon', n); m.style.left = L(d) + '%'; ht.append(m); }
  hd.append(ht); box.append(hd);
  const GR = ['#1c6e7d','#7a4b2a','#2f5d8a','#8a3b5c','#3f6b3a','#5b4a8a','#a2552c','#3a6b6b'];
  const HH = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
  HH.forEach((h, i) => { const xs = r.data.filter(x => x.hotel === h && (fk === 'all' || (fk === 'holiday' ? ['holiday', 'package', 'event'].includes(x.kind) : x.kind === fk)) && (showA || !x.always))
      .sort((a, b) => a.always - b.always || a.start.localeCompare(b.start));
    const hh = el('div', 'km-pc-hotel' + (i ? '' : ' own')); const ic = el('i'); ic.style.background = GR[i]; hh.append(ic, h + (xs.length ? '' : ' — акций нет')); const row0 = el('div', 'km-pc-row'); row0.append(hh); box.append(row0);
    for (const x of xs) { const row = el('div', 'km-pc-row'); row.append(el('div', 'km-pc-lab', x.title)); const t = track(true);
      const left = L(x.start), w = L(x.end) - left + 100 / span; const bar = el('div', 'km-pc-bar pk-' + x.kind + (x.always ? ' always' : '') + (x.kind === 'event' && x.start === x.end ? ' ev' : ''));
      bar.style.left = left + '%'; bar.style.width = w + '%'; bar.title = x.hotel + ' · ' + x.title + ' (' + (x.always ? 'постоянно' : pdate(x.start) + '–' + pdate(x.end)) + ') · ' + x.badge + (x.limits && x.limits.length ? '\nОграничения: ' + x.limits.join(', ') : '') + '\n' + x.note;
      if (!(x.kind === 'event' && x.start === x.end) && w > 9) bar.textContent = x.badge + ' · ' + x.title; t.append(bar);
      if (!(x.kind === 'event' && x.start === x.end) && w <= 9) { const o = el('div', 'km-pc-out', x.badge); o.style.left = (left + w) + '%'; t.append(o); }
      if (x.kind === 'event' && x.start === x.end) { const o = el('div', 'km-pc-out', x.badge); o.style.left = (left + 1) + '%'; t.append(o); }
      row.append(t); box.append(row); } });
});
dash.draw('rladder', (box) => {
  const r = dash.data('ratings'); box.replaceChildren(); if (r.status !== 'ok' || !r.data || !r.data.length) return;
  const el = (t, cl, x) => { const e = document.createElement(t); if (cl) e.className = cl; if (x != null) e.textContent = x; return e; };
  const last = KM.week() && r.data.some(x => x.date === KM.week()) ? KM.week() : r.data.map(x => x.date).sort().pop(); const first = r.data.map(x => x.date).sort()[0];
  const GR = ['#1c6e7d','#b07a4f','#4a7fd1','#b5577f','#5f9a57','#8a73c9','#d0743e','#4f9a9a'];
  const HH = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
  for (const pl of ['Т-Путешествия', 'Островок', 'Google', '2ГИС', 'Яндекс']) {
    const xs = r.data.filter(x => x.date === last && x.platform === pl && x.value != null); if (!xs.length) continue;
    const sc = Math.max(...xs.map(x => x.value)) > 5.5 ? 10 : 5; const lo = sc === 10 ? 7 : 3.5, hi = sc;
    const row = el('div', 'km-rl-row'); row.append(el('div', 'km-rl-p', pl)); const t = el('div', 'km-rl-tr');
    for (let v = lo; v <= hi + 1e-9; v += sc === 10 ? 1 : 0.5) { const a = el('div', 'ax', String(v).replace('.', ',')); a.style.left = ((v - lo) / (hi - lo) * 100) + '%'; t.append(a); }
    const sorted = xs.slice().sort((a, b) => b.value - a.value);
    const seen = {};
    for (const x of xs) { const i = HH.indexOf(x.hotel); const d = el('div', 'km-rl-dot' + (i === 0 ? ' own' : '')); const kv = String(x.value); const n = seen[kv] = (seen[kv] || 0) + 1; if (i !== 0 && n > 1) d.style.top = 'calc(50% + ' + ((n % 2 ? 1 : -1) * Math.ceil((n - 1) / 2) * 9) + 'px)'; d.style.left = Math.max(0, Math.min(100, (x.value - lo) / (hi - lo) * 100)) + '%'; d.style.background = GR[Math.max(0, i)];
      const f = r.data.find(y => y.date === first && y.platform === pl && y.hotel === x.hotel); const dl = f && f.value != null ? Math.round((x.value - f.value) * 10) / 10 : 0;
      d.title = x.hotel + ': ' + String(x.value).replace('.', ',') + (dl ? ' (' + (dl > 0 ? '+' : '') + String(dl).replace('.', ',') + ' с начала мониторинга)' : ''); t.append(d);
      if (i === 0) { const lb = el('div', 'km-rl-lab', 'Коприно ' + String(x.value).replace('.', ',')); lb.style.left = d.style.left; t.append(lb); } }
    const ko = xs.find(x => x.hotel === 'Бухта Коприно'); const rk = ko ? 1 + xs.filter(x => x.value > ko.value).length : 0; const tie = ko ? xs.filter(x => x.value === ko.value).length > 1 : false; row.append(t, el('div', 'km-rl-rank', ko ? (tie ? 'делит ' : '') + rk + '-е из ' + xs.length : '—')); box.append(row); }
  const lg = el('div', 'km-rl-legend'); HH.forEach((h, i) => { const s = el('span'); const c = el('i'); c.style.background = GR[i]; s.append(c, h); lg.append(s); }); box.append(lg);
});
dash.draw('quiet', (el) => {
  const c = dash.data('changes');
  if (c.status !== 'ok' || KM.week() === KM.dates()[0]) { el.textContent = ''; return; }
  const w = KM.week();
  const changed = new Set(c.data.filter(r => r.date === w && r.kind !== 'Рейтинг').map(r => r.hotel));
  const q = KM.HOTELS.slice(0,7).filter(h => !changed.has(h));
  el.textContent = '';
});

dash.draw('meals_rows', (tb) => {
  const m = dash.data('meals');
  tb.replaceChildren();
  if (m.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 9; td.textContent = 'Не удалось загрузить матрицу питания.'; return; }
  if (m.status !== 'ok') return;
  const w = KM.week(), pw = KM.prevWeek(w);
  const prev = new Map(m.data.filter(r => r.date === pw).map(r => [r.hotel, r]));
  const keys = ['hotel','bb','hb','fb','ai','breakfast','dinner','kids','comment'];
  for (const r of m.data.filter(r => r.date === w)) {
    const tr = tb.insertRow(); tr.dataset.key = r.id; if (r.hotel === 'Бухта Коприно') tr.className = 'km-own';
    const p = prev.get(r.hotel);
    keys.forEach((k,i) => {
      const td = tr.insertCell(); td.textContent = r[k] ?? '';
      if (i === 0) td.className = 'km-hotel';
      else if (p && KM.norm(p[k]) !== KM.norm(r[k])) { td.className = 'km-changed'; td.title = 'Было: ' + (p[k] ?? ''); }
    });
  }
});
dash.draw('meal_notes', (ul) => {
  const n = dash.data('notes');
  ul.replaceChildren();
  if (n.status !== 'ok') return;
  const w = KM.week(); ul.setAttribute('data-where', 'date=' + w);
  const r = n.data.find(x => x.date === w);
  (r && r.general ? r.general.split(' || ') : []).forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.append(li); });
});

dash.draw('sw0', (el) => { el.style.background = dash.colors[0]; });
dash.draw('sw1', (el) => { el.style.background = dash.colors[1]; });
dash.draw('weekly', {
  mount: (el) => { el.replaceChildren(); const tip = document.createElement('div'); tip.className = 'km-tip'; tip.hidden = true; el.append(tip); return {tip}; },
  update: (el, {tip}) => {
    const s = dash.data('week_stats');
    el.querySelectorAll('svg').forEach(x => x.remove());
    if (s.status !== 'ok' || !s.data) return;
    const rows = s.data.slice(1);
    const W = el.clientWidth || 600, H = 220, m = {t: 10, r: 8, b: 26, l: 30};
    const x = d3.scaleBand().domain(rows.map(r => r.date)).range([m.l, W - m.r]).padding(0.25);
    const x2 = d3.scaleBand().domain(['added','removed']).range([0, x.bandwidth()]).padding(0.08);
    const y = d3.scaleLinear().domain([0, d3.max(rows, r => Math.max(r.added, r.removed)) || 1]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('height', H).attr('role','img').attr('aria-label','Столбцы: добавленные и убранные акции и предложения у конкурентов по проверкам');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r))).call(g => { g.select('.domain').remove(); g.selectAll('line').style('stroke','var(--cds-chart-grid)'); });
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat(KM.fmt).tickSizeOuter(0)).call(g => g.selectAll('line,path').style('stroke','var(--cds-chart-axis)'));
    const sel = KM.week();
    const g = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', d => `translate(${x(d.date)},0)`).style('cursor','pointer')
      .on('click', (e, d) => dash.setParams({week: d.date}))
      .on('mousemove', (e, d) => { const b = el.getBoundingClientRect(); tip.hidden = false; tip.replaceChildren(); const t1 = document.createElement('b'); t1.textContent = 'Проверка ' + KM.fmtY(d.date); const t2 = document.createElement('div'); t2.textContent = 'новых: ' + d.added + ' · убрано: ' + d.removed; tip.append(t1, t2); tip.style.left = Math.min(e.clientX - b.left + 12, b.width - 180) + 'px'; tip.style.top = (e.clientY - b.top + 12) + 'px'; })
      .on('mouseleave', () => { tip.hidden = true; });
    ['added','removed'].forEach((k,i) => g.append('rect').attr('x', x2(k)).attr('width', x2.bandwidth()).attr('y', d => y(d[k])).attr('height', d => y(0) - y(d[k])).attr('rx', 2)
      .style('fill', dash.colors[i]).style('opacity', d => d.date === sel ? 1 : 0.55));
  }
});

dash.draw('ratings_rows', (tb) => {
  const r = dash.data('ratings_wide');
  tb.replaceChildren();
  if (r.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 6; td.textContent = 'Не удалось загрузить рейтинги.'; return; }
  if (r.status !== 'ok' || !r.data) return;
  const nf = (v) => v === null || v === undefined ? 'нет' : v.toFixed(1).replace('.', ',');
  for (const row of r.data) {
    const tr = tb.insertRow(); tr.dataset.key = row.hotel; if (row.hotel === 'Бухта Коприно') tr.className = 'km-own';
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = row.hotel;
    for (const k of ['t','o','g','gis','y']) {
      const td = tr.insertCell(); td.className = 'km-num'; td.textContent = nf(row[k]);
      const d = row['d_' + k];
      if (d) { const s = document.createElement('span'); s.className = d > 0 ? 'km-delta-up' : 'km-delta-down'; s.textContent = ' (' + (d > 0 ? '+' : '−') + Math.abs(d).toFixed(1).replace('.', ',') + ')'; td.append(s); }
    }
  }
});

const KMfilter = () => {
  const o = dash.data('offers');
  if (o.status !== 'ok' || !o.data) return null;
  const {q, hotel, sec, st} = KM.arch; const qq = KM.norm(q);
  return o.data.filter(r => (!hotel || r.hotel === hotel) && (!sec || r.section === sec) && (!st || r.status === st) && (!qq || KM.norm(r.text).includes(qq)))
    .sort((a,b) => (a.last < b.last) - (a.last > b.last) || KM.HOTELS.indexOf(a.hotel) - KM.HOTELS.indexOf(b.hotel));
};
dash.draw('arch_count', (el) => {
  const rows = KMfilter();
  if (!rows) return KM.dashify(el);
  el.textContent = 'Найдено: ' + rows.length + (rows.length > 300 ? ' · показаны первые 300, уточните поиск' : '') + ' · свежие сверху';
});
dash.draw('offers_rows', (tb) => {
  tb.replaceChildren();
  const o = dash.data('offers');
  if (o.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 7; td.textContent = 'Не удалось загрузить архив.'; return; }
  const rows = KMfilter(); if (!rows) return;
  for (const r of rows.slice(0, 300)) {
    const tr = tb.insertRow(); tr.dataset.key = r.id;
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = r.hotel;
    tr.insertCell().textContent = r.section;
    const t = tr.insertCell(); t.textContent = r.text; if (r.status === 'ушла') t.style.color = 'var(--color-fg-muted)';
    const f = tr.insertCell(); f.className = 'km-num'; f.textContent = KM.fmtY(r.first);
    const l = tr.insertCell(); l.className = 'km-num'; l.textContent = KM.fmtY(r.last);
    const n = tr.insertCell(); n.className = 'km-num'; n.textContent = r.weeks;
    const s = tr.insertCell(); const b = document.createElement('span'); b.className = 'km-badge ' + (r.status === 'действует' ? 'km-b-new' : 'km-b-del'); b.textContent = r.status; s.append(b);
  }
});

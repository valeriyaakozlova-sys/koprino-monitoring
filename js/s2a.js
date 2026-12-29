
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
      .attr('aria-label','Тепловая карта: число изменений на сайтах конкурентов по проверкам');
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

dash.draw('changes_rows', (tb) => {
  const c = dash.data('changes');
  tb.replaceChildren();
  if (c.status === 'error') { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 4; td.textContent = 'Не удалось загрузить изменения.'; return; }
  if (c.status !== 'ok') return;
  const w = KM.week();
  const rows = c.data.filter(r => r.date === w)
    .sort((a,b) => KM.HOTELS.indexOf(a.hotel) - KM.HOTELS.indexOf(b.hotel) || (a.kind === 'Убрано') - (b.kind === 'Убрано') || a.section.localeCompare(b.section));
  if (!rows.length) { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 4; td.textContent = w === KM.dates()[0] ? 'Это первая проверка — сравнивать пока не с чем.' : 'С прошлой проверки ничего не поменялось.'; return; }
  let prev = null;
  for (const r of rows) {
    const tr = tb.insertRow(); tr.dataset.key = r.id;
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = r.hotel === prev ? '' : r.hotel; prev = r.hotel;
    tr.insertCell().textContent = r.section;
    const k = tr.insertCell(); const b = document.createElement('span');
    b.className = 'km-badge ' + (r.kind === 'Убрано' ? 'km-b-del' : r.kind === 'Рейтинг' ? 'km-b-rat' : 'km-b-new');
    b.textContent = r.kind === 'Убрано' ? '− убрано' : r.kind === 'Рейтинг' ? '★ рейтинг' : '+ новое'; k.append(b);
    const t = tr.insertCell(); t.textContent = r.text; if (r.kind === 'Убрано') t.className = 'km-gone';
  }
});
dash.draw('quiet', (el) => {
  const c = dash.data('changes');
  if (c.status !== 'ok' || KM.week() === KM.dates()[0]) { el.textContent = ''; return; }
  const w = KM.week();
  const changed = new Set(c.data.filter(r => r.date === w && r.kind !== 'Рейтинг').map(r => r.hotel));
  const q = KM.HOTELS.slice(0,7).filter(h => !changed.has(h));
  el.textContent = q.length ? 'Без изменений на сайте: ' + q.join(', ') + '.' : '';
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


(() => {
const NOYX = ['Пересвет'];
const yxCtx = (rates, yx) => {
  const q = dash.params(); const p = {occ: q.rs_occ || 'A2', meal: q.rs_meal || 'bbplus', ref: q.rs_ref || 'any', from: q.rs_from || '', to: q.rs_to || ''};
  const mealOk = (r) => p.meal === 'any' || (p.meal === 'bbplus' ? r.meal !== 'RO' : r.meal === p.meal);
  const ok = (r) => mealOk(r) && (p.ref !== 'yes' || r.refundable);
  const offers = (yx || []).filter(r => r.kind === 'offer'); const st = new Map((yx || []).filter(r => r.kind === 'st').map(r => [r.hotel + '|' + r.date, r.status]));
  const dates = [...new Set((yx || []).map(r => r.date))].sort().filter(d => (!p.from || d >= p.from) && (!p.to || d <= p.to));
  const H = ['Бухта Коприно','Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
  const cell = (h, d) => {
    const site = (rates || []).filter(r => r.hotel === h && r.date === d && r.occ === 'A2' && !r.sold && r.price != null && ok(r));
    const ys = offers.filter(r => r.hotel === h && r.date === d && ok(r));
    const sb = site.length ? site.reduce((a, b) => b.price < a.price ? b : a) : null; const yb = ys.length ? ys.reduce((a, b) => b.price < a.price ? b : a) : null;
    return {site: sb ? sb.price : null, siteRoom: sb ? sb.room : '', yx: yb ? yb.price : null, y: yb, status: st.get(h + '|' + d) || '', diff: sb && yb ? (yb.price / sb.price - 1) * 100 : null};
  };
  return {p, H, dates, cell, offers};
};
dash.calc('yx_sum', {
  title: 'Одинаковая цена сайт / Яндекс по отелям', description: 'За даты сбора Яндекса: сколько дат Яндекс дешевле, в одинаковая ценае (±1%) или дороже официального сайта, сколько дат отель закрыт на Яндексе при открытом сайте, средняя разница и акции на Яндексе.',
  inputs: ['rates', 'yandex'],
  fn: (rates, yx) => { const c = yxCtx(rates, yx);
    return c.H.map(h => { if (NOYX.includes(h)) return {hotel: h, absent: true};
      let n = 0, ch = 0, pa = 0, de = 0, cl = 0, sum = 0; const pr = new Set();
      for (const d of c.dates) { const x = c.cell(h, d);
        if (x.diff != null) { n++; sum += x.diff; if (x.diff < -1) ch++; else if (x.diff > 1) de++; else pa++; }
        else if (x.site != null && x.yx == null && /^(none|minstay)/.test(x.status)) cl++; }
      for (const o of c.offers) if (o.hotel === h && o.promos) o.promos.split('; ').forEach(t => pr.add(t.replace(/\s*[−-]\d+%\s*/, ' ').replace(/\s+/g, ' ').trim()));
      return {hotel: h, n, cheaper: ch, parity: pa, dearer: de, closed: cl, avg: n ? Math.round(sum / n * 10) / 10 : null, promos: [...pr].join('; ')}; }); }
});
dash.calc('yx_day', {
  title: 'Сайт и Яндекс на дату', description: 'Для выбранной даты: самый дешёвый тариф каждого отеля на сайте и на Яндексе по фильтрам питания и отмены, обычная (зачёркнутая) цена на Яндексе, скидки и кешбэк.',
  inputs: ['rates', 'yandex'],
  fn: (rates, yx) => { const c = yxCtx(rates, yx); if (!c.dates.length) return [];
    const q = dash.params(); const d = c.dates.includes(q.rs_date) ? q.rs_date : c.dates[0];
    return c.H.map((h, i) => { const x = c.cell(h, d); const y = x.y || {};
      return {id: 'x' + i, date: d, hotel: h, absent: NOYX.includes(h), site: x.site, siteRoom: x.siteRoom, yx: x.yx, regular: y.regular || null, diff: x.diff, promos: y.promos || '', plus: y.plus || '', room: y.room || '', code: y.meal ? ({RO:'без питания',BB:'завтрак',HB:'полупансион',FB:'полный пансион',AI:'всё включено'}[y.meal] || y.meal) + ', ' + (y.refundable ? 'можно отменить' : 'без возврата') : '', status: x.status}; }); }
});
dash.draw('yx_shop', (el) => { const y = dash.data('yandex'); const r = y.status === 'ok' && y.data && y.data[0]; el.textContent = r ? new Date(r.shop_at).toLocaleString('ru-RU', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'}) : '—'; });
const pc = (v) => { if (v == null) return '—'; const n = Math.round(v); return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n) + '%'; };
dash.draw('yx_sum_rows', (tb) => { const s = dash.data('yx_sum'); tb.replaceChildren();
  if (s.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 8; td.textContent = 'Нет данных Яндекса.'; return; }
  if (s.status !== 'ok' || !s.data) return;
  for (const r of s.data) { const tr = tb.insertRow(); tr.dataset.key = r.hotel; if (r.hotel === 'Бухта Коприно') tr.className = 'km-own';
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = r.hotel;
    if (r.absent) { const td = tr.insertCell(); td.colSpan = 7; td.className = 'km-rs-sold'; td.textContent = 'нет на Яндекс Путешествиях'; continue; }
    tr.insertCell().textContent = String(r.n);
    const a = tr.insertCell(); a.textContent = String(r.cheaper); if (r.cheaper) a.className = r.hotel === 'Бухта Коприно' ? 'km-rs-up' : 'km-rs-down';
    tr.insertCell().textContent = String(r.parity); tr.insertCell().textContent = String(r.dearer);
    const cl = tr.insertCell(); cl.textContent = String(r.closed); if (r.closed) cl.className = 'km-rs-up';
    const av = tr.insertCell(); av.textContent = pc(r.avg);
    tr.insertCell().textContent = r.promos || '—'; } });
dash.draw('yx_date', (sel) => { const r = dash.data('yandex'); const ds = r.status === 'ok' && r.data ? [...new Set(r.data.map(x => x.date))].sort() : [];
  sel.replaceChildren(...ds.map(d => new Option(RS.dlabel(d) + '.' + d.slice(0, 4), d)));
  const p = RS.p(); sel.value = ds.includes(p.date) ? p.date : (ds[0] || ''); sel.onchange = () => dash.setParams({rs_date: sel.value, rs_month: null}); });
dash.draw('yx_day_rows', (tb) => { const s = dash.data('yx_day'); tb.replaceChildren();
  if (s.status !== 'ok' || !s.data) return;
  if (!s.data.length) { const td = tb.insertRow().insertCell(); td.colSpan = 8; td.textContent = 'Нет дат Яндекса в выбранном периоде.'; return; }
  for (const r of s.data) { const tr = tb.insertRow(); tr.dataset.key = r.id; if (r.hotel === 'Бухта Коприно') tr.className = 'km-own';
    const h = tr.insertCell(); h.className = 'km-hotel'; h.textContent = r.hotel;
    if (r.absent) { const td = tr.insertCell(); td.colSpan = 7; td.className = 'km-rs-sold'; td.textContent = 'нет на Яндекс Путешествиях'; continue; }
    const si = tr.insertCell(); si.className = 'km-num'; si.textContent = r.site != null ? RS.money(r.site) : 'нет тарифа';
    const yx = tr.insertCell(); yx.className = 'km-num';
    if (r.yx != null) yx.textContent = RS.money(r.yx); else { yx.textContent = /^none/.test(r.status) ? 'закрыт' : /^minstay/.test(r.status) ? 'мин. ' + r.status.split(':')[1] + ' ночи' : 'нет тарифа'; yx.classList.add('km-rs-sold'); if (r.site != null) yx.classList.add('km-rs-up'); }
    const rg = tr.insertCell(); rg.className = 'km-num'; if (r.regular) { const st = document.createElement('s'); st.textContent = RS.money(r.regular); rg.append(st); } else rg.textContent = '—';
    const df = tr.insertCell(); df.className = 'km-num ' + (r.diff < -1 ? 'km-rs-down' : r.diff > 1 ? 'km-rs-up' : ''); df.textContent = pc(r.diff);
    tr.insertCell().textContent = r.promos ? r.promos.replace(/; /g, ' · ') : '—';
    tr.insertCell().textContent = r.plus || '—';
    const rm = tr.insertCell(); rm.textContent = r.room || '—'; if (r.code) { const sm = document.createElement('span'); sm.className = 'km-yx-small'; sm.textContent = r.code; rm.append(sm); } } });
})();

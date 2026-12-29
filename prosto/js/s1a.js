
window.KM = (() => {
  const HOTELS = ['Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*','Бухта Коприно'];
  const fmt = (iso) => iso ? iso.slice(8,10) + '.' + iso.slice(5,7) : '—';
  const fmtY = (iso) => iso ? fmt(iso) + '.' + iso.slice(0,4) : '—';
  const norm = (s) => String(s ?? '').replace(/\s+/g,' ').trim().toLowerCase();
  const dates = () => { const n = dash.data('notes'); return n.status === 'ok' ? n.data.map(r => r.date).sort() : []; };
  const week = () => { const d = dates(); const p = dash.params().week; return d.includes(p) ? p : d[d.length-1]; };
  const prevWeek = (w) => { const d = dates(); const i = d.indexOf(w); return i > 0 ? d[i-1] : null; };
  const dashify = (el) => { el.replaceChildren(document.createTextNode('—')); };
  return {HOTELS, fmt, fmtY, norm, dates, week, prevWeek, dashify, arch: {q:'', hotel:'', sec:'', st:''}};
})();

dash.calc('week_stats', {
  title: 'Итоги проверки', description: 'Сколько акций и предложений появилось и убрано, у скольких конкурентов были изменения и сколько поменялось рейтингов — по каждой проверке.',
  inputs: ['changes','notes'],
  fn: (changes, notes) => notes.map(n => {
    const c = changes.filter(x => x.date === n.date);
    return {date: n.date,
      added: c.filter(x => x.kind === 'Новое / изменено').length,
      removed: c.filter(x => x.kind === 'Убрано').length,
      hotels: new Set(c.filter(x => x.kind !== 'Рейтинг').map(x => x.hotel)).size,
      ratings: c.filter(x => x.kind === 'Рейтинг').length};
  }).sort((a,b) => a.date < b.date ? -1 : 1)
});

dash.calc('activity', {
  title: 'Активность по отелям', description: 'Сколько акций и предложений каждый конкурент добавил и убрал к каждой проверке.',
  inputs: ['changes','notes'],
  fn: (changes, notes) => {
    const hotels = ['Воздвиженское','Пересвет','Яхонты Ногинск','Романов Лес','Доброград Grand','AZIMUT Переславль','Вятское 4*'];
    const out = [];
    notes.slice(1).forEach(n => hotels.forEach(h => {
      const c = changes.filter(x => x.date === n.date && x.hotel === h && x.kind !== 'Рейтинг');
      out.push({date: n.date, hotel: h, n: c.length, added: c.filter(x => x.kind === 'Новое / изменено').length, removed: c.filter(x => x.kind === 'Убрано').length});
    }));
    return out;
  }
});

dash.calc('ratings_wide', {
  title: 'Рейтинги на дату проверки', description: 'Оценка каждого отеля на 5 площадках на дату проверки и изменение с начала мониторинга.',
  inputs: ['ratings'],
  fn: (ratings) => {
    const ds = [...new Set(ratings.map(r => r.date))].sort();
    const p = dash.params().week; const w = ds.includes(p) ? p : ds[ds.length-1];
    const key = {'Т-Путешествия':'t','Островок':'o','Google':'g','2ГИС':'gis','Яндекс':'y'};
    const hotels = [...new Set(ratings.map(r => r.hotel))];
    return hotels.map(h => {
      const row = {hotel: h};
      for (const [lab,k] of Object.entries(key)) {
        const rs = ratings.filter(r => r.hotel === h && r.platform === lab && r.value !== null && r.date <= w).sort((a,b) => a.date < b.date ? -1 : 1);
        const cur = rs.find(r => r.date === w);
        row[k] = cur ? cur.value : null;
        row['d_'+k] = cur && rs.length > 1 ? Math.round((cur.value - rs[0].value)*10)/10 : null;
      }
      return row;
    });
  }
});

dash.calc('offers', {
  title: 'Архив акций и предложений', description: 'Все акции и предложения с сайтов конкурентов: первая и последняя проверка, когда они были на сайте, сколько проверок продержались и действуют ли сейчас.',
  inputs: ['items'],
  fn: (items) => {
    const last = items.reduce((m,i) => i.date > m ? i.date : m, '');
    const map = new Map();
    for (const it of items) {
      const k = it.hotel + '|' + it.section + '|' + String(it.text).replace(/\s+/g,' ').trim().toLowerCase();
      let v = map.get(k);
      if (!v) { v = {id: 'p' + (map.size + 1), hotel: it.hotel, section: it.section, text: it.text, first: it.date, last: it.date, weeks: 0}; map.set(k, v); }
      if (it.date < v.first) v.first = it.date;
      if (it.date > v.last) v.last = it.date;
      v.weeks += 1; v.text = it.text;
    }
    return [...map.values()].map(v => ({...v, status: v.last === last ? 'действует' : 'ушла'}));
  }
});

// вкладки
document.querySelectorAll('.km-tab').forEach(btn => btn.addEventListener('click', () => {
  const t = btn.dataset.tab;
  document.querySelectorAll('.km-tab').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
  document.querySelectorAll('[data-tabpanel]').forEach(s => { s.hidden = s.id !== t; });
  dash.setLink(t);
}));
(() => {
  const h = (location.hash || '').slice(1);
  const b = [...document.querySelectorAll('.km-tab')].find(x => x.dataset.tab === h);
  if (b) b.click();
})();

// фильтры архива
[['arch-q','q','input'],['arch-hotel','hotel','change'],['arch-sec','sec','change'],['arch-st','st','change']].forEach(([id,k,ev]) => {
  document.querySelectorAll('#' + id).forEach(el => el.addEventListener(ev, () => { KM.arch[k] = el.value; dash.draw('offers_rows'); dash.draw('arch_count'); }));
});

dash.onData(() => {
  const n = dash.data('notes');
  if (n.status !== 'ok') return;
  const row = n.data.find(r => r.date === KM.week());
  const empty = !row || !row.week;
  document.querySelectorAll('#lede-empty').forEach(p => { p.hidden = !empty; });
  document.querySelectorAll('[data-draw="lede"]').forEach(p => { p.hidden = empty; });
  document.querySelectorAll('.dash-skeleton').forEach(e => e.classList.remove('dash-skeleton'));
});

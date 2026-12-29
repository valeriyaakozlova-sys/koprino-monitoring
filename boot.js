(async () => {
  const G = window.__GH__, q = '?v=' + G.v;
  const txt = (f) => fetch(f + q).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); });
  const decode = (text) => {
    const lines = text.split('\n'); const head = JSON.parse(lines[0]); const dict = {}; let i = 1;
    for (; i < lines.length && lines[i] !== '#rows'; i++) { const o = JSON.parse(lines[i]); (dict[o.d] = dict[o.d] || []).push(o.v); }
    const out = [];
    for (i++; i < lines.length; i++) { if (!lines[i]) continue; const a = JSON.parse(lines[i]); const r = {};
      head.cols.forEach((c, k) => { const v = a[k]; if (v === null || v === undefined) return; r[c] = dict[c] && typeof v === 'number' ? dict[c][v] : v; }); out.push(r); }
    return out;
  };
  try {
    const data = {};
    await Promise.all(Object.entries(G.data).map(async ([n, files]) => { data[n] = decode((await Promise.all(files.map(txt))).join('\n')); }));
    window.__DATA__ = data;
    for (const group of G.js) { const code = (await Promise.all(group.map(txt))).join(''); (0, eval)(code); }
    window.__run();
    document.getElementById('km-loading').remove();
  } catch (e) { document.getElementById('km-loading').textContent = 'Не удалось загрузить данные: ' + e; console.error(e); }
})();

// Мини-среда вместо дашборда Claude: данные встроены, фильтры хранятся в адресе страницы (#...)
(function () {
  const DATA = window.__DATA__;
  const calcs = {}, draws = {}, ons = [], cache = {};
  let params = {};
  try { const h = decodeURIComponent(location.hash.slice(1)); if (h.startsWith('{')) params = JSON.parse(h); } catch (e) {}
  const rows = (v) => Array.isArray(v) ? v : [];
  window.dash = {
    colors: ['#2f6fdb', '#d9822b', '#3a9d5d', '#9b59b6', '#c0392b', '#16a085', '#7f8c8d'],
    data(id) {
      if (DATA[id]) { const d = DATA[id]; return {status: 'ok', data: d, columns: d.length ? Object.keys(d[0]) : []}; }
      const c = calcs[id]; if (!c) return {status: 'missing', data: []};
      if (!(id in cache)) { try { cache[id] = c.fn(...c.inputs.map(i => dash.data(i).data)); } catch (e) { console.error(id, e); cache[id] = null; return {status: 'error', data: null, message: String(e)}; } }
      return {status: 'ok', data: cache[id]};
    },
    calc(id, o) { calcs[id] = o; },
    onData(f) { ons.push(f); },
    params() { return params; },
    setParams(p) { for (const [k, v] of Object.entries(p)) { if (v === null || v === undefined || v === '') delete params[k]; else params[k] = v; } try { history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify(params))); } catch (e) {} for (const k in cache) delete cache[k]; run(); },
    resetParams() { dash.setParams(Object.fromEntries(Object.keys(params).map(k => [k, null]))); },
    setLink() {}, refresh() {},
    draw(n, f) { if (f === undefined) return go(n); draws[n] = f; }
  };
  function visible(el) { return !el.closest('[hidden]'); }
  function go(n) { const f = draws[n]; if (!f) return; document.querySelectorAll(`[data-draw="${n}"]`).forEach(el => { if (!visible(el)) return; try { if (typeof f === 'function') f(el); else { if (!el.__m) el.__m = f.mount(el) || {}; f.update(el, el.__m); } } catch (e) { console.error(n, e); } }); }
  function run() { ons.forEach(f => { try { f(); } catch (e) { console.error(e); } }); Object.keys(draws).forEach(go); }
  window.__run = run;
  let pend = false; new MutationObserver((ms) => { if (ms.some(m => (m.oldValue !== null) !== m.target.hasAttribute('hidden')) && !pend) { pend = true; requestAnimationFrame(() => { pend = false; run(); }); } }).observe(document.body, {attributes: true, subtree: true, attributeFilter: ['hidden'], attributeOldValue: true});
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(run, 150); });
})();

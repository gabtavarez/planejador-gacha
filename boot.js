// Carrega os dados (JSON) e depois inicia o app.
(async () => {
  const GAMES = ['zzz', 'wuwa', 'sp'];
  const ACC = { zzz: '#f0c04a', wuwa: '#5fc4b3', sp: '#d4b06a' };
  const bust = sessionStorage.getItem('pg-bust') || '';
  const get = (p) => fetch(p + (bust ? `?v=${bust}` : ''), bust ? { cache: 'reload' } : {}).then((r) => {
    if (!r.ok) throw new Error(p + ' ' + r.status);
    return r.json();
  });
  const el = document.getElementById('app');
  try {
    const spdbP = get('/data/auto/sp-db.json');
    spdbP.catch(() => {});
    const [meta, ...rest] = await Promise.all([
      get('/data/meta.json'),
      ...GAMES.flatMap((g) => [get(`/data/curated/${g}.json`), get(`/data/auto/${g}.json`), get(`/data/auto/tiers-${g}.json`)]),
    ]);
    const games = [], icons = {}, els = {}, tiers = {};
    GAMES.forEach((gid, i) => {
      const cur = rest[i * 3], auto = rest[i * 3 + 1], tl = rest[i * 3 + 2];
      const g = { ...cur, acc: ACC[gid], mono: cur.short, chars: auto.chars, version: auto.version, autoUpdated: auto.updated };
      games.push(g);
      icons[gid] = Object.fromEntries(auto.chars.filter((c) => c.img).map((c) => [c.id, `/img/${gid}/${c.id}.webp`]));
      els[gid] = cur.elimg || {};
      tiers[gid] = tl;
    });
    for (const gid of ['wuwa', 'zzz']) {
      try {
        const g = games.find((x) => x.id === gid), ab = (await get(`/data/auto/builds-${gid}.json`)).b || {};
        const byN = Object.fromEntries(g.chars.map((c) => [c.n.toLowerCase().replace(/[^a-z0-9]/g, ''), c.n]));
        g.b = { ...g.b };
        for (const k in ab) { const n = byN[k.toLowerCase().replace(/[^a-z0-9]/g, '')]; if (n && !g.b[n]) g.b[n] = { ...ab[k], auto: 1, set: (ab[k].set || []).map((x) => x.replace(/\s*\(\d-PC\)/i, '')) }; }
        g.bmiss = g.chars.map((c) => c.n).filter((n) => !g.b[n]);
      } catch (e) {}
    }
    window.GDATA = { games, meta };
    window.GICONS = icons;
    window.GEL = els;
    window.GTIER = tiers;
    window.GDB = {};
    window.loadSPDB = async () => {
      if (window.GDB.sp) return window.GDB.sp;
      const d = await spdbP;
      d.icons = Object.fromEntries([...d.icons, '11201001', '11201002', '11201003', '11201004', '12220001', '12230001', '12240001', '12250001'].map((id) => [id, `/img/mat/sp/${id}.webp`]));
      return (window.GDB.sp = d);
    };
    window.loadKits = async (gid) => {
      window.GKIT = window.GKIT || {};
      if (!window.GKIT[gid]) window.GKIT[gid] = await get(`/data/auto/kits-${gid}.json`).catch(() => ({}));
      return window.GKIT[gid];
    };
    await window.loadSPDB();
    try { const wm = await get('/data/curated/wuwa-mats.json').catch(() => ({})); const wa = await get('/data/auto/wuwa-mats.json').catch(() => ({})); const wi = await get('/data/auto/wuwa-mat-icons.json').catch(() => ({})); window.__wwwp = await get('/data/auto/wuwa-wp-mats.json').catch(() => ({})); const cl = (n) => (n ? String(n).replace(/\s*Map$/, '') : n); const fx = (v) => ({ ...v, e: (v.e || []).map(cl), f: (v.f || []).map(cl), b: cl(v.b), s: cl(v.s), w: cl(v.w) }); const mm = {}; for (const k in wa) mm[k] = fx(wa[k]); for (const k in wm) mm[k] = { ...(mm[k] || {}), ...wm[k] }; const wg = games.find((x) => x.id === 'wuwa'); if (wg && window.buildWWDB) { const db = window.buildWWDB(mm, wg); for (const n in wi) db.icons['w:' + cl(n)] = wi[n]; window.GDB.wuwa = db; } } catch (e) {}
    const s = document.createElement('script');
    const ver = (window.PGV || '') + (bust ? '-' + bust : '');
    window.PGBUST = ver ? `?v=${ver}` : '';
    s.src = '/app.js' + window.PGBUST;
    s.onload = () => { const p = document.createElement('script'); p.src = '/sp-page.js' + window.PGBUST; document.body.appendChild(p); const q = document.createElement('script'); q.src = '/sp-plan.js' + window.PGBUST; document.body.appendChild(q); const r = document.createElement('script'); r.src = '/sp-inv.js' + window.PGBUST; document.body.appendChild(r); { const z = document.createElement('script'); z.src = '/search.js' + window.PGBUST; document.body.appendChild(z); const x = document.createElement('script'); x.src = '/extra.js' + window.PGBUST; x.onload = () => { const t = document.createElement('script'); t.src = '/tools.js' + window.PGBUST; t.onload = () => window.PG && window.PG.render && (['pulls','banco','times','inv','meu','eventos'].includes(window.PG.st().tab)) && window.PG.render(); document.body.appendChild(t); }; document.body.appendChild(x); } };
    document.body.appendChild(s);
  } catch (e) {
    el.innerHTML = `<div class="page"><h1>Não consegui carregar os dados</h1><p class="lead">${String(e.message || e)}</p><p><button onclick="location.reload()">Tentar de novo</button></p></div>`;
  }
})();

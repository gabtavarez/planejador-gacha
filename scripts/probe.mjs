// Sonda: descobre o formato de armas e ecos do nanoka (roda no GitHub Actions, que tem internet).
import fs from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 planejador-gacha' };
const out = {};
const get = async (u) => { try { const r = await fetch(u, { headers: UA }); const t = await r.text(); return { s: r.status, t }; } catch (e) { return { s: 0, t: String(e) }; } };
const man = JSON.parse((await get('https://static.nanoka.cc/manifest.json')).t);
out.manifest = man.ww; const v = man.ww.live, base = `https://static.nanoka.cc/ww/${v}`;
for (const n of ['weapon', 'echo', 'item', 'monster', 'character']) {
  for (const p of [`${base}/${n}.json`, `${base}/en/${n}.json`, `${base}/en/${n}/index.json`]) {
    const r = await get(p); const e = { s: r.s };
    if (r.s === 200) { try { const j = JSON.parse(r.t); const ks = Object.keys(j); e.n = ks.length; e.sample = ks.slice(0, 2).map((k) => [k, JSON.stringify(j[k]).slice(0, 700)]); e.ids = ks.slice(0, 5); } catch { e.raw = r.t.slice(0, 200); } }
    out[p.replace('https://static.nanoka.cc/', '')] = e;
  }
}
const ids = {};
for (const n of ['weapon', 'echo']) { const r = await get(`${base}/${n}.json`); if (r.s === 200) { const j = JSON.parse(r.t); ids[n] = Object.keys(j).slice(0, 2); } }
for (const n in ids) for (const id of ids[n]) { const r = await get(`${base}/en/${n}/${id}.json`); out[`detail/${n}/${id}`] = { s: r.s, t: r.t.slice(0, 2600) }; }
fs.mkdirSync('data/auto', { recursive: true });
fs.writeFileSync('data/auto/_probe.json', JSON.stringify(out, null, 1));

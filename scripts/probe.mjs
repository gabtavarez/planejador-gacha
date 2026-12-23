// Sonda 2: chaves dos detalhes de arma/eco e onde ficam os nomes dos sets (sonata).
import fs from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 planejador-gacha' };
const get = async (u) => { try { const r = await fetch(u, { headers: UA }); return { s: r.status, t: await r.text() }; } catch (e) { return { s: 0, t: String(e) }; } };
const man = JSON.parse((await get('https://static.nanoka.cc/manifest.json')).t); const base = `https://static.nanoka.cc/ww/${man.ww.live}`;
const out = {};
const shape = (o, d = 0) => (o && typeof o === 'object' && d < 3) ? (Array.isArray(o) ? [o.length ? shape(o[0], d + 1) : []] : Object.fromEntries(Object.keys(o).slice(0, 14).map((k) => [k, shape(o[k], d + 1)]))) : (typeof o === 'string' ? o.slice(0, 90) : o);
for (const [n, id] of [['weapon', '21010011'], ['weapon', '21050126'], ['echo', '6000039']]) { const r = await get(`${base}/en/${n}/${id}.json`); try { const j = JSON.parse(r.t); delete j.stats; delete j.model; out[`${n}/${id}`] = shape(j); if (j.skill) out[`${n}/${id}/skill`] = JSON.stringify(j.skill).slice(0, 900); } catch { out[`${n}/${id}`] = r.t.slice(0, 100); } }
const w = JSON.parse((await get(`${base}/weapon.json`)).t); out.wtypes = [...new Set(Object.values(w).map((x) => x.type))]; out.wsubs = [...new Set(Object.values(w).map((x) => x.sub))];
const e = JSON.parse((await get(`${base}/echo.json`)).t); out.groups = [...new Set(Object.values(e).flatMap((x) => x.group || []))];
for (const f of ['fetter', 'echo_group', 'echo_set', 'phantom_fetter', 'sonata', 'group', 'fetter_group', 'echo_fetter']) for (const p of [`${base}/${f}.json`, `${base}/en/${f}.json`]) { const r = await get(p); if (r.s === 200) out[p.replace(base, '')] = r.t.slice(0, 900); }
const nn = await get(`${base}/en/noun.json`); out.noun = nn.s;
fs.writeFileSync('data/auto/_probe.json', JSON.stringify(out, null, 1));

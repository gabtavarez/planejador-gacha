// Tradução automática (EN→PT-BR) das descrições do Silver Palace que ainda não têm tradução manual em ptd.js.
// Saída: data/auto/ptd-auto.json  { set:{nome:{s:hash,t:texto}}, ep:{...}, cat:{...} }  (cache por hash: só traduz o que é novo ou mudou)
// Também grava data/auto/ptd-missing.json: nomes sem tradução em names-pt.js (pra revisar). Nunca derruba a rotina: qualquer falha só pula.
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const rj = async (f, d) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return d; } };
const h = (s) => crypto.createHash('md5').update(s).digest('hex').slice(0, 10);
const GL = [['Ultimate Charge Efficiency', 'Eficiência de Carga da Ultimate'], ['Resonance CRIT Multiplier', 'Multiplicador CRIT de Ressonância'], ['Resonance Accumulation Efficiency', 'Eficiência de Acúmulo de Ressonância'],
  ['Resonance CRIT', 'Ressonância CRIT'], ['Tactical Assault', 'Ataque Tático'], ['Break Exploit', 'Exploração de Quebra'], ['Reactor Attribute', 'Atributo do Reator'], ['Charged Attack', 'Ataque Carregado'], ['Basic Attack', 'Ataque Básico'],
  ['Skill DMG', 'Dano de Habilidade'], ['Break DMG', 'Dano de Quebra'], ['Ultimate DMG', 'Dano de Ultimate'], ['CRIT Rate', 'Taxa CRIT'], ['CRIT DMG', 'Dano CRIT'], ['Silverdrips', 'Gotas de Prata'], ['Healing Efficiency', 'Eficiência de Cura'],
  ['Ultimate Energy', 'Energia de Ultimate'], ['RES Penetration', 'Penetração de RES'], ['Stamina', 'Vigor'], ['holder', 'portador'], ['Ultimate', 'Ultimate'], ['ATK', 'ATQ'], ['DEF', 'DEF'], ['Parry', 'Defesa'], ['Dodge', 'Esquiva'], ['Stardust', 'Poeira Estelar']];
const clean = (s) => String(s || '').replace(/\{\d+\}\|plural\([^)]*\)/g, '').replace(/\s+\n/g, '\n').trim();
async function gt(text) {
  const prot = []; let t = text;
  const keep = (re, mk) => { t = t.replace(re, (m) => { prot.push(mk(m)); return ` ZQ${prot.length - 1}Z `; }); };
  keep(/\{\d+\}/g, (m) => m);
  for (const [en, pt] of GL) keep(new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\b|'s)`, 'g'), () => pt);
  const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=' + encodeURIComponent(t);
  const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } }); if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json(); let out = (j[0] || []).map((x) => x[0]).join('');
  for (let i = 0; i < prot.length; i++) { const re = new RegExp(`\\s*Z\\s*Q\\s*${i}\\s*Z\\s*`, 'i'); if (!re.test(out)) throw new Error('marcador perdido'); out = out.replace(re, ' ' + prot[i] + ' '); }
  return out.replace(/\s+([.,;:%!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}
const src = await rj('data/auto/sp-build.json', {}), db = await rj('data/auto/sp-db.json', {});
const manual = await (async () => { try { const s = await fs.readFile('ptd.js', 'utf8'); const w = {}; new Function('window', s)(w); return w.PTD || {}; } catch { return {}; } })();
const todo = { set: {}, ep: {}, cat: {} };
for (const [n, v] of Object.entries(src.suits || {})) if (v.d) todo.set[n] = clean(v.d);
for (const [n, v] of Object.entries(src.eps || {})) if (v.d) todo.ep[n] = clean(v.d);
for (const i of db.items || []) if (/^215/.test(i[0]) && i[1] && i[4]) todo.cat[i[1]] = clean(i[4]).replace(/\{0\}/g, 'X');
const old = await rj('data/auto/ptd-auto.json', { set: {}, ep: {}, cat: {} });
const out = { set: {}, ep: {}, cat: {} }; let nNew = 0, nFail = 0, nKeep = 0;
for (const k of Object.keys(todo)) for (const [n, en] of Object.entries(todo[k])) {
  if (manual[k] && manual[k][n]) continue;
  const s = h(en), o = old[k] && old[k][n];
  if (o && o.s === s) { out[k][n] = o; nKeep++; continue; }
  try { out[k][n] = { s, t: await gt(en) }; nNew++; } catch (e) { nFail++; if (o) out[k][n] = o; if (nFail > 4 && !nNew) break; }
}
await fs.writeFile('data/auto/ptd-auto.json', JSON.stringify(out));
// nomes sem tradução manual em names-pt.js
try {
  const s = await fs.readFile('names-pt.js', 'utf8'); const w = {}; new Function('window', s)(w); const P = w.PTN || {};
  const miss = { cat: [], mot: [] };   // nomes de sets/epifanias já vêm em PT da própria fonte (sp-build.json)
  for (const i of db.items || []) if (/^215/.test(i[0]) && i[1] && !(P.cat || {})[i[1]]) miss.cat.push(i[1]);
  for (const n of Object.keys(src.mots || {})) if (!(P.mot || {})[n]) miss.mot.push(n);
  await fs.writeFile('data/auto/ptd-missing.json', JSON.stringify(miss, null, 1));
  console.log('nomes sem PT:', Object.entries(miss).map(([k, v]) => k + ' ' + v.length).join(', '));
} catch (e) { console.log('missing falhou', String(e).slice(0, 100)); }
console.log(`traduções: novas ${nNew}, mantidas ${nKeep}, falhas ${nFail}`);

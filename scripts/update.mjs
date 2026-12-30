// Atualiza os dados do planejador a partir de nanoka.cc, Prydwen e SP Everness.
// Cada fonte é independente: se uma falhar, as outras continuam e o arquivo antigo é mantido.
import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const D = (...p) => path.join(ROOT, 'data', ...p);
const UA = { 'user-agent': 'planejador-gacha-bot (uso pessoal; github.com/gabtavarez/planejador-gacha)' };
const today = new Date().toISOString();
const log = (...a) => console.log('[update]', ...a);
const readJSON = async (f, def) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return def; } };
const writeJSON = async (f, v, pretty = false) => {
  const txt = JSON.stringify(v, null, pretty ? 1 : 0);
  const old = await fs.readFile(f, 'utf8').catch(() => '');
  if (old !== txt) { await fs.writeFile(f, txt); log('escrito', path.relative(ROOT, f)); return true; }
  return false;
};
const getJSON = async (u) => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); };
const getText = async (u) => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.text(); };
async function pool(items, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]).catch((e) => { log('erro', String(e).slice(0, 160)); return null; }); } })); return out; }
const exists = (f) => fs.access(f).then(() => true, () => false);

const meta = await readJSON(D('meta.json'), { sources: {} });
meta.sources ||= {};
const mark = (k, ok, extra = {}) => { meta.sources[k] = { ok, at: today, ...extra }; };

// ---------- nanoka: personagens, ícones e kits (ZZZ e WuWa) ----------
const strip = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/\n+/g, '\n').trim();

async function iconZZZ(url, out) {
  const buf = Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer());
  await sharp(buf).trim().resize({ height: 420, withoutEnlargement: true }).webp({ quality: 85 }).toFile(out);
}
async function iconPlain(url, out, size = 256) {
  const buf = Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer());
  await sharp(buf).resize({ width: size, withoutEnlargement: true }).webp({ quality: 86 }).toFile(out);
}

async function nanoka(gid, key) {
  const man = await getJSON('https://static.nanoka.cc/manifest.json');
  const m = man[key];
  const live = m.live, latest = m.latest;
  const base = (v) => `https://static.nanoka.cc/${key}/${v}`;
  const autoF = D('auto', `${gid}.json`);
  const auto = await readJSON(autoF, { chars: [] });
  const known = Object.fromEntries(auto.chars.map((c) => [c.id, c]));
  const listLive = await getJSON(`${base(live)}/character.json`);
  const listLatest = await getJSON(`${base(latest)}/character.json`).catch(() => listLive);
  // aprende os códigos de elemento/função a partir dos personagens já conhecidos
  const elMap = {}, spMap = {};
  const elCode = (x) => gid === 'zzz' ? x.element : x.element;
  const spCode = (x) => gid === 'zzz' ? x.type : x.weapon;
  for (const [id, x] of Object.entries(listLatest)) if (known[id]) { elMap[elCode(x)] = known[id].e; spMap[spCode(x)] = known[id].s; }
  const chars = [];
  for (const [id, x] of Object.entries(listLatest)) {
    if (gid === 'wuwa' && /^Rover/i.test(x.en || '')) continue;
    if (!x.en) continue;
    const isNew = !listLive[id];
    const r = gid === 'zzz' ? (x.rank >= 4 ? 'S' : 'A') : String(x.rank);
    const num = gid === 'wuwa' ? parseInt((String(x.icon).match(/IconRoleHead256_(\d+)_/) || [])[1] || '0', 10) : parseInt(id, 10);
    const c = { ...(known[id] || {}), id, n: known[id]?.n || x.en, r, e: elMap[elCode(x)] || known[id]?.e || String(elCode(x)), s: spMap[spCode(x)] ?? known[id]?.s ?? '', o: num };
    if (isNew) c.new = true; else delete c.new;
    const imgF = path.join(ROOT, 'img', gid, `${id}.webp`);
    if (!(await exists(imgF))) {
      try {
        if (gid === 'zzz') await iconZZZ(`https://static.nanoka.cc/assets/zzz/${x.icon}.webp`, imgF);
        else await iconPlain(`https://static.nanoka.cc/assets/ww/UIResources/Common/Image/IconRoleHead256/T_IconRoleHead256_${num}_UI.webp`, imgF);
        log('ícone novo', gid, c.n);
      } catch (e) { log('sem ícone', gid, c.n, String(e).slice(0, 80)); }
    }
    c.img = await exists(imgF);
    chars.push(c);
  }
  chars.sort((a, b) => (a.r === b.r ? b.o - a.o : String(b.r).localeCompare(String(a.r))));
  await writeJSON(autoF, { game: gid, updated: today, version: live, latest, chars }, true);

  // kits
  const kitsF = D('auto', `kits-${gid}.json`);
  const kits = await readJSON(kitsF, {});
  if (gid === 'zzz') {
    const noun = await getJSON(`${base(live)}/en/noun.json`).catch(() => ({}));
    const nounL = await getJSON(`${base(latest)}/en/noun.json`).catch(() => noun);
    const clean = (s, nn) => String(s || '').replace(/<Term:(\d+)><\/Term>/g, (q, i) => nn[i]?.name || '').replace(/<IconMap:Icon_(\w+)>/g, (q, a) => `[${a}]`).replace(/<[^>]+>/g, '').replace(/\n+/g, '\n').trim();
    await pool(chars, 6, async (c) => {
      const v = c.new ? latest : live, nn = c.new ? nounL : noun;
      const d = await getJSON(`${base(v)}/en/character/${c.id}.json`);
      const cat = { basic: 'bas', dodge: 'dod', assist: 'ast', special: 'spe', chain: 'cha' }, sk = {};
      for (const k in cat) sk[cat[k]] = (d.skill?.[k]?.description || []).filter((x) => x.name && x.desc).slice(0, 7).map((x) => [clean(x.name, nn), clean(x.desc, nn).slice(0, 420)]);
      const lv = Object.values(d.passive?.level || {}); const last = lv[lv.length - 1] || {};
      kits[c.id] = { f: Object.values(d.camp || {})[0] || '', full: d.partner_info?.full_name || '', bio: clean(d.partner_info?.profile_desc, nn).slice(0, 400), sk,
        core: (last.name || []).map((nm, i) => [clean(nm, nn), clean((last.desc || [])[i], nn).slice(0, 700)]),
        tal: Object.values(d.talent || {}).map((t) => [clean(t.name, nn), clean(t.desc, nn).slice(0, 300)]) };
    });
  } else {
    const clean = (s, p) => String(s || '').replace(/\{(\d+)\}/g, (q, i) => (p && p[i] != null ? p[i] : '')).replace(/\{Cus:[^}]*?(PC|S)=([^ }]+)[^}]*\}/g, '$2').replace(/<te[^>]*>|<\/te>/g, '').replace(/<size=\d+><\/size>/g, '').replace(/<[^>]+>/g, '').replace(/\n+/g, '\n').trim();
    await pool(chars, 6, async (c) => {
      const d = await getJSON(`${base(c.new ? latest : live)}/en/character/${c.id}.json`);
      const sk = [];
      for (const n of Object.values(d.skill_trees || {})) if (n.skill?.name && n.node_type <= 2) {
        const p = n.skill.param ? (Array.isArray(n.skill.param[0]) ? n.skill.param.map((a) => a[a.length - 1]) : n.skill.param) : null;
        sk.push([clean(n.skill.name), clean(n.skill.desc, p).slice(0, 520)]);
      }
      kits[c.id] = { tags: Object.values(d.tag || {}).map((t) => t.name), bio: clean(d.desc).slice(0, 380), sk: sk.slice(0, 12), ch: Object.values(d.chains || {}).map((x) => [clean(x.name), clean(x.desc, x.param).slice(0, 320)]) };
    });
  }
  await writeJSON(kitsF, kits);
  return { live, latest, chars: chars.length, novos: chars.filter((c) => c.new).map((c) => c.n) };
}

// ---------- Prydwen: tier lists ----------
const nameOf = ($, el) => ($(el).attr('alt') || $(el).closest('a').attr('aria-label') || $(el).closest('a').find('span').first().text() || '').trim();
async function prydwenTeams(url) {
  const $ = cheerio.load(await getText(url));
  const box = $('.custom-tier-list-ww-teams').first().length ? $('.custom-tier-list-ww-teams').first() : $('body');
  const teams = [];
  box.find('.custom-tier').each((_, t) => {
    const tier = $(t).find('.tier-rating').first().text().trim().replace(/\s+/g, ' ');
    $(t).find('.single-team').each((__, tm) => {
      const name = $(tm).find('p').first().text().replace(/\s+/g, ' ').trim();
      const tags = $(tm).find('p span').first().text().trim();
      const slots = [];
      $(tm).find('.team-setup').first().children('div').each((___, s) => {
        const names = [];
        $(s).find('a').each((____, a) => { const n = ($(a).attr('aria-label') || $(a).find('img').attr('alt') || $(a).find('span').first().text() || '').trim(); if (n && !names.includes(n)) names.push(n); });
        if (names.length) slots.push(names);
      });
      if (name && slots.length) teams.push({ tier: tier.match(/T[\d.]+/)?.[0] || tier, name: name.replace(tags, '').trim(), tags, slots });
    });
  });
  if (teams.length < 3) throw new Error('poucos times lidos em ' + url);
  return teams;
}
async function prydwenChars(url, listSel) {
  const $ = cheerio.load(await getText(url));
  const box = $(listSel).first();
  const chars = {}, list = [];
  box.find('.custom-tier').each((_, t) => {
    const tier = $(t).find('.tier-rating').first().text().trim().match(/T[\d.]+/)?.[0];
    if (!tier) return;
    $(t).find('.custom-tier-burst').each((__, col) => {
      const role = ($(col).attr('class') || '').replace('custom-tier-burst', '').trim();
      $(col).find('a').each((___, a) => {
        const n = ($(a).attr('aria-label') || $(a).find('img').first().attr('alt') || '').trim();
        const nn = n === 'Detective' ? 'The Detective' : n;
        if (n) list.push({ n: nn, tier, role });
        if (n && !chars[nn]) chars[nn] = { tier, role: { dps: 'DPS', anomaly: 'Anomalia', support: 'Suporte', 'sub-dps': 'Sub-DPS', amplifier: 'Amplificador', sustain: 'Sustain', stunner: 'Stunner' }[role] || role };
      });
    });
  });
  if (Object.keys(chars).length < 5) throw new Error('poucos personagens lidos em ' + url);
  return { chars, list };
}
async function tiers(gid, teamsUrl, charsUrl, sel, mode) {
  const f = D('auto', `tiers-${gid}.json`);
  const cur = await readJSON(f, { teams: [], chars: {} });
  let ok = false;
  if (teamsUrl) { try { cur.teams = await prydwenTeams(teamsUrl); cur.src = teamsUrl; ok = true; } catch (e) { log('times', gid, String(e).slice(0, 120)); } }
  try { const r = await prydwenChars(charsUrl, sel); cur.chars = r.chars; cur.list = r.list; cur.charsSrc = charsUrl; cur.charsUpdated = today; if (!teamsUrl) cur.src = charsUrl; ok = true; } catch (e) { log('tier personagens', gid, String(e).slice(0, 120)); }
  if (ok) { cur.updated = today; cur.mode = mode; await writeJSON(f, cur, true); }
  return { ok, teams: cur.teams.length, chars: Object.keys(cur.chars).length };
}

// ---------- SP Everness: kits e custos ----------
async function spEverness() {
  const q = async (query, variables = {}) => {
    const r = await fetch('https://sp.everness.info/api/graphql', { method: 'POST', headers: { ...UA, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    const j = await r.json(); if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 200)); return j.data;
  };
  const clean = (s) => String(s || '').replace(/<img[^>]*>/g, '').replace(/<[^>]+>/g, '').replace(/\\n/g, '\n').replace(/\n+/g, '\n').trim();
  const list = (await q('{characters(locale:"en",limit:200,offset:0){id name}}')).characters;
  const BI = 'id amount';
  const sk = { melee: 'bas', skill: 'ski', ultimate: 'ult', qte: 'tac' };
  const db = await readJSON(D('auto', 'sp-db.json'), {});
  const kits = await readJSON(D('auto', 'kits-sp.json'), {});
  const auto = await readJSON(D('auto', 'sp.json'), { chars: [] });
  try {
    const sc = await q('{__schema{queryType{fields{name args{name} type{name kind ofType{name kind ofType{name}}}}} types{name kind fields{name type{name kind ofType{name kind ofType{name}}}}}}}');
    const types = {}; for (const t of sc.__schema.types) if (t.kind === 'OBJECT' && !t.name.startsWith('__') && t.fields) types[t.name] = t.fields.map((f) => f.name + ':' + (f.type.name || f.type.ofType?.name || f.type.ofType?.ofType?.name));
    await writeJSON(D('auto', 'sp-schema.json'), { query: sc.__schema.queryType.fields.map((f) => f.name + '(' + f.args.map((a) => a.name).join(',') + ')'), types });
  } catch (e) { log('SP schema', e.message); }
  db.chars ||= {};
  for (const c of list) {
    const d = (await q(`query($id:ID!){character(id:$id,locale:"en"){id name rarity elementName tagName teamHeadIconUrl breakthrough{level items{${BI}}} abilities{type typeName name briefIntro intro materials{level items{${BI}}} nodes{name materials{${BI}}}} persona{name desc} bio{description}}}`, { id: c.id })).character;
    if (!d) continue;
    const n = /TextMask/.test(d.name) ? 'Cinderella' : d.name === 'Munin' ? 'The Detective' : d.name;
    const pair = (l) => (l || []).map((x) => [x.id, x.amount]);
    const e = { bt: (d.breakthrough || []).map((b) => [parseInt(b.level, 10), pair(b.items)]), sk: {}, nodes: [] };
    for (const a of d.abilities || []) { if (sk[a.type]) e.sk[sk[a.type]] = (a.materials || []).filter((m) => m.level).map((m) => [parseInt(m.level, 10), pair(m.items)]); for (const nd of a.nodes || []) e.nodes.push(pair(nd.materials)); }
    db.chars[n] = e;
    kits[n] = { role: d.tagName, bio: clean(d.bio?.description).slice(0, 400), sk: (d.abilities || []).map((a) => [a.typeName || a.type, clean(a.name), clean(a.briefIntro).slice(0, 300), clean(a.intro || a.briefIntro).slice(0, 520)]), ps: (d.persona || []).map((p) => [clean(p.name), clean(p.desc).slice(0, 260)]) };
    if (!auto.chars.some((x) => x.n === n)) {
      const id = String(d.id), imgF = path.join(ROOT, 'img', 'sp', `${id}.webp`);
      if (d.teamHeadIconUrl && !(await exists(imgF))) await iconPlain(d.teamHeadIconUrl, imgF, 200).catch(() => {});
      auto.chars.push({ id, n, r: String(d.rarity), e: d.elementName, s: d.tagName, o: 0, img: await exists(imgF), new: true });
      log('SP: personagem novo', n);
    }
    // arte vertical grande pros cards (mesma imagem do ícone de time, em resolução maior)
    {
      const ac = auto.chars.find((x) => x.n === n), cardF = path.join(ROOT, 'img', 'card', 'sp', `${ac ? ac.id : d.id}.webp`);
      if (d.teamHeadIconUrl && !(await exists(cardF))) {
        await fs.mkdir(path.dirname(cardF), { recursive: true });
        try { const buf = Buffer.from(await (await fetch(d.teamHeadIconUrl, { headers: UA })).arrayBuffer()); await sharp(buf).resize({ height: 520, withoutEnlargement: true }).webp({ quality: 82 }).toFile(cardF); } catch (e) { log('SP card', n, e.message); }
      }
    }
  }
  await writeJSON(D('auto', 'sp-db.json'), db);
  await writeJSON(D('auto', 'kits-sp.json'), kits);
  auto.updated = today;
  await writeJSON(D('auto', 'sp.json'), auto, true);
  return { chars: list.length };
}


// ---------- Abismo / Experimento Mental (sp.encore.moe): guarda o texto cru das páginas pra eu montar o parser depois ----------
function parseAbyss(id, text) {
  const dec = (x) => x.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const L = text.split('\n').map((l) => dec(l.trim())).filter(Boolean);
  const out = { id, name: L[0].split(' | ')[0], floors: [] };
  let f = null;
  for (let i = 0; i < L.length; i++) {
    const l = L[i], m = /^Floor (\d+)$/.exec(l);
    if (m) { f = { n: +m[1], dur: null, fx: [], en: [] }; out.floors.push(f); continue; }
    if (!f) continue;
    if (l === 'Duration') { f.dur = parseInt(L[i + 1]) || null; i++; continue; }
    const lv = /^Level (\d+)$/.exec(l);
    if (lv) { const sc = /HP ×([\d.]+) · ATK ×([\d.]+)/.exec(L[i + 3] || ''); f.en.push({ lv: +lv[1], n: L[i + 1], hp: sc ? +sc[1] : null, atk: sc ? +sc[2] : null }); i += 3; continue; }
    if (/^Complete the challenge|^Enemy scale|^Floor|^Level|^HP ×/.test(l)) continue;
    const t = /^Team (\d+) gains the following effects: (.+)$/.exec(l);
    if (t) f.fx.push({ team: +t[1], t: t[2] }); else if (f.en.length === 0 && f.dur && l.length > 25) f.fx.push({ team: 0, t: l });
  }
  return out;
}

async function eneImgs() {
  // imagens dos inimigos que faltam (abismo): pega /enemy/<id> do encore.moe, casa pelo título e salva em img/ene/<slug>.webp
  const raw = JSON.parse(await fs.readFile(D('auto', 'abyss-raw.json'), 'utf8'));
  const cur = JSON.parse(await fs.readFile('data/curated/sp-enemies.json', 'utf8'));
  const falta = []; for (const e of cur.list) { try { await fs.access(e.img.slice(1)); } catch { falta.push(e); } }
  const dbg = { falta: falta.map((e) => e.n), tent: [] };
  if (falta.length) {
    const ids = [...new Set(Object.values(raw.pages).flatMap((p) => p.enemies || []))];
    const norm = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
    for (const id of ids) {
      try {
        const r = await fetch(`https://sp.encore.moe/enemy/${id}?lang=en`, { headers: UA }); if (!r.ok) { dbg.tent.push([id, r.status]); continue; }
        const h = await r.text();
        const title = (/<title>([^<|]+)/.exec(h)?.[1] || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
        const e = falta.find((x) => norm(title).startsWith(norm(x.n)) || norm(x.n) === norm(title));
        const imgs = [...h.matchAll(/(?:src|content)="([^"]+\.(?:png|webp|jpg)[^"]*)"/g)].map((m) => m[1]);
        dbg.tent.push([id, title, imgs.slice(0, 4)]);
        if (!e) continue;
        const u = imgs.find((x) => /enemy|monster|boss|icon|head/i.test(x)) || imgs[0]; if (!u) continue;
        const url = u.startsWith('http') ? u : 'https://sp.encore.moe' + (u.startsWith('/') ? '' : '/') + u;
        const buf = Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer());
        await fs.mkdir('img/ene', { recursive: true });
        await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 80 }).toFile(e.img.slice(1));
        log('ene-img', e.n, 'ok');
      } catch (err) { dbg.tent.push([id, String(err).slice(0, 80)]); }
    }
  }
  await writeJSON(D('auto', 'ene-dbg.json'), dbg);
  return { falta: falta.length };
}

async function abyssRaw() {
  const out = { updated: today, pages: {}, index: null };
  const txt = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  const get = async (u) => { const r = await fetch(u, { headers: UA }); log('abismo', u, r.status); return r.ok ? await r.text() : null; };
  try {
    const idx = await get('https://sp.encore.moe/abyss?lang=en');
    if (idx) out.index = { text: txt(idx).slice(0, 6000), links: [...new Set([...idx.matchAll(/href="(\/abyss\/[^"?]+)/g)].map((m) => m[1]))] };
    const ids = new Set(['2000', '2001', '2002', '2003', '1000', '1001', '1002', '3000', '3001']);
    for (const l of out.index?.links || []) ids.add(l.split('/').pop());
    for (const id of ids) {
      const h = await get(`https://sp.encore.moe/abyss/${id}?lang=en`).catch(() => null);
      if (h) out.pages[id] = { text: txt(h).slice(0, 14000), enemies: [...new Set([...h.matchAll(/\/enemy\/(\d+)/g)].map((m) => m[1]))] };
    }
  } catch (e) { log('abismo erro', String(e).slice(0, 160)); }
  return out;
}

// ---------- SP Everness: imagens e dados da página de build ----------
async function spBuild() {
  const q = async (query) => {
    const r = await fetch('https://sp.everness.info/api/graphql', { method: 'POST', headers: { ...UA, 'content-type': 'application/json' }, body: JSON.stringify({ query }) });
    const j = await r.json(); if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 200)); return j.data;
  };
  const out = { updated: today, chars: {}, mots: {}, suits: {}, eps: {}, cats: {}, stats: {} };
  const imgs = {}, epFull = {};
  const want = (key, url, h) => { if (url && !imgs[key]) imgs[key] = [url, h]; return key; };
  const nm = (n) => (/TextMask/.test(n) ? 'Cinderella' : n === 'Munin' ? 'The Detective' : n);
  const list = (await q('{characters(locale:"en",limit:200){id name}}')).characters;
  for (const c of list) {
    const r = (await q(`{character(id:"${c.id}",locale:"en"){name title identityName tagName elementName portraitUrl stats{id name iconUrl} abilities{type typeName name briefIntro iconUrl nodes{type name iconUrl}} persona{name iconUrl}}}`)).character;
    if (!r) continue;
    const seen = new Set(), ab = [];
    for (const a of r.abilities || []) {
      if (seen.has(a.type) && a.type === 'passive') continue; seen.add(a.type);
      const nodes = [...new Map((a.nodes || []).map((x) => [x.name, x])).values()].map((x) => { out.stats[x.name] ||= want('stat/' + x.type, x.iconUrl, 64); return { n: x.name, i: want('stat/' + x.type, x.iconUrl, 64) }; });
      ab.push({ t: a.type, tn: a.typeName, n: a.name, b: a.briefIntro, i: want(`sk/${c.id}_${a.type}`, a.iconUrl, 128), nodes });
    }
    for (const st of r.stats || []) out.stats[st.name] = want('stat/' + st.id, st.iconUrl, 64);
    out.chars[nm(r.name)] = { id: c.id, title: r.title, idn: r.identityName, tag: r.tagName, el: r.elementName, portrait: want('portrait/' + c.id, r.portraitUrl, 760), ab, ps: (r.persona || []).map((p) => p.name), psi: want('ps', r.persona?.[0]?.iconUrl, 64) };
  }
  for (const m of (await q('{motives(locale:"en",limit:300){id name rarity iconUrl identityName stats{name bShowPercent values} effect{name desc params{refine values}}}}')).motives)
    out.mots[m.name] = { r: m.rarity, i: want('mot/' + m.id, m.iconUrl, 160), id: m.identityName, st: (m.stats || []).map((x) => [x.name, Array.isArray(x.values) ? x.values[x.values.length - 1] : x.values, x.bShowPercent ? 1 : 0]), en: m.effect?.name, d: m.effect?.desc, p: m.effect?.params?.[0]?.values, p5: m.effect?.params?.[m.effect.params.length - 1]?.values };
  for (const e of (await q('{equipments(locale:"en",limit:1000){id name rarity slotName iconUrl desc suit{name desc}}}')).equipments) {
    const id = e.id.split('_')[0];
    if (e.suit && e.rarity === 5) { out.suits[e.suit.name] ||= { d: e.suit.desc, i: {} }; out.suits[e.suit.name].i[e.slotName] = want('eq/' + id, e.iconUrl, 128); }
    if (e.slotName === 'Epiphanies') {
      const cur = out.eps[e.name], canon = /^725/.test(e.id);
      // raridade real: a da entrada canônica (id 725…); sem ela, a da primeira entrada. Guarda todas as vistas em rs.
      if (!cur) out.eps[e.name] = { r: e.rarity, d: e.desc, i: want('ep/' + id, e.iconUrl, 128), rs: [e.rarity], _c: canon };
      else { if (!cur.rs.includes(e.rarity)) cur.rs.push(e.rarity); if (canon && !cur._c) { cur.r = e.rarity; cur._c = true; cur.i = want('ep/' + id, e.iconUrl, 128); } }
      if (canon) epFull[e.name] = e.desc;
      console.log('EP', e.id, e.name, 'r' + e.rarity);
    }
  }
  for (const [n, d] of Object.entries(epFull)) if (out.eps[n]) out.eps[n].d = d;
  // ---- tradução PT-BR (mesmos ids, outro locale). Testa variações de locale e usa a 1ª que traduz de fato.
  // ---- peças de implemento: stats principais e de upgrade por raridade/nível (formato cru da API, pra montar a tela de sets)
  out.eq = {}; out.eqDbg = [];
  {
    const tries = [
      'mainStats{id name bShowPercent values} subStats{id name bShowPercent values}',
      'mainStats{id name values} subStats{id name values}',
      'mainStats{name values} subStats{name values}',
      'affix{name desc attributeType attributeValue}',
    ];
    let raw = null, used = '';
    for (const t of tries) {
      try {
        raw = (await q(`{equipments(locale:"en",limit:1000){id originalId level rarity name slotName equipType suit{name desc bonuses{pieceCount attributes{type name icon value bShowPercent}}} ${t}}}`)).equipments; used = t; out.eqDbg.push('ok: ' + t); break;
      } catch (e) { out.eqDbg.push('erro: ' + t + ' -> ' + String(e).slice(0, 300)); }
    }
    if (raw) {
      raw = raw.filter((e) => e.slotName !== 'Epiphanies' && e.suit);
      out.eqDbg.push('total com suit: ' + raw.length + ' amostra: ' + JSON.stringify(raw[0]).slice(0, 700));
      for (const e of raw) { const st = (out.eq[e.suit.name] ||= { bonuses: e.suit.bonuses || null, items: {} }); (st.items[e.slotName] ||= []).push({ id: e.id, n: e.name, r: e.rarity, lv: e.level, m: e.mainStats, s: e.subStats, a: e.affix }); }
    }
    log('eq', JSON.stringify(out.eqDbg).slice(0, 600));
  }
  out.pt = { eps: {}, suits: {}, mots: {}, loc: null };
  try {
    const enEq = (await q('{equipments(locale:"en",limit:1000){id name slotName desc suit{name desc}}}')).equipments;
    for (const loc of ['pt-BR', 'pt', 'pt_BR', 'pt-br']) {
      let list; try { list = (await q(`{equipments(locale:"${loc}",limit:1000){id name slotName desc suit{name desc}}}`)).equipments; } catch (e) { log('pt', loc, 'falhou'); continue; }
      const byId = new Map(list.map((x) => [x.id, x])); let diff = 0;
      for (const e of enEq) { const t = byId.get(e.id); if (t && t.name && t.name !== e.name) diff++; }
      log('pt', loc, 'nomes diferentes:', diff);
      if (diff < 3) continue;
      out.pt.loc = loc;
      for (const e of enEq) {
        const t = byId.get(e.id); if (!t) continue;
        if (e.slotName === 'Epiphanies' && out.eps[e.name] && t.name) { const cur = out.pt.eps[e.name]; if (!cur || /^725/.test(e.id)) out.pt.eps[e.name] = { n: t.name, d: t.desc }; }
        if (e.suit && t.suit && t.suit.name) out.pt.suits[e.suit.name] ||= { n: t.suit.name, d: t.suit.desc };
      }
      try {
        const ml = (await q(`{motives(locale:"${loc}",limit:300){id name}}`)).motives, mi = new Map(ml.map((m) => [m.id, m.name]));
        const en = (await q('{motives(locale:"en",limit:300){id name}}')).motives;
        for (const m of en) if (mi.get(m.id) && mi.get(m.id) !== m.name) out.pt.mots[m.name] = mi.get(m.id);
      } catch (e) { log('pt mot falhou'); }
      log('pt ok', loc, Object.keys(out.pt.eps).length, 'epifanias', Object.keys(out.pt.suits).length, 'sets', Object.keys(out.pt.mots).length, 'motives');
      break;
    }
  } catch (e) { log('pt erro', String(e).slice(0, 160)); }
  for (const v of Object.values(out.eps)) { v.rs.sort((a, b) => a - b); delete v._c; }
  for (const x of (await q('{items(locale:"en",limit:5000){id name iconUrl desc}}')).items.filter((x) => /^215/.test(x.id)))
    (out.cats[x.name] ||= []).push({ d: x.desc, i: want('cat/' + x.iconUrl.split('/').pop().replace('.webp', ''), x.iconUrl, 96) });
  // Cinderella não existe na API do Everness: arte oficial vem do silverpalacebuild
  out.extra = { Cinderella: { portrait: want('portrait/cin', 'https://www.silverpalacebuild.com/images/characters/cinderella/cinderella-official.webp', 760) } };
  let got = 0;
  await pool(Object.entries(imgs), 8, async ([k, [u, h]]) => {
    const f = path.join(ROOT, 'img', 'spb', k + '.webp'); if (await exists(f)) return;
    await fs.mkdir(path.dirname(f), { recursive: true });
    const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(u + ' ' + r.status);
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ height: h, withoutEnlargement: true }).webp({ quality: h > 300 ? 82 : 90 }).toFile(f); got++;
  });
  const prev = await readJSON(D('auto', 'sp-build.json'), {});
  const { updated: _a, ...a } = prev; const { updated: _b, ...b } = out;
  if (JSON.stringify(a) !== JSON.stringify(b)) await writeJSON(D('auto', 'sp-build.json'), out);
  return { chars: Object.keys(out.chars).length, novasImagens: got };
}


// ---------- ZZZ: itens, W-Engines e discos (nanoka.cc) ----------
async function zzzDb() {
  const J = async (u) => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); };
  const man = await J('https://static.nanoka.cc/manifest.json');
  const ver = man.zzz.latest, B = `https://static.nanoka.cc/zzz/${ver}`;
  const [wp, eq, it] = await Promise.all([J(`${B}/weapon.json`), J(`${B}/equipment.json`), J(`${B}/en/item.json`)]);
  const clean = (t) => String(t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const base = (p) => String(p).split('/').pop().replace(/\.png$/i, '');
  const imgs = new Set();
  const out = { updated: today, ver, items: {}, wp: {}, eq: {} };
  for (const [id, w] of Object.entries(wp)) {
    const n = w.en; if (!n || /^Item_/.test(n)) continue;
    out.wp[id] = [n, w.rank, w.type, w.atk, w.sub || '', w.icon, clean(w.desc)]; imgs.add(w.icon);
  }
  for (const [id, e] of Object.entries(eq)) {
    const x = e.en; if (!x || !x.name) continue;
    const ic = base(e.icon); out.eq[id] = [x.name, clean(x.desc2), clean(x.desc4), ic]; imgs.add(ic);
  }
  const KEEP = new Set([2, 4, 6, 10, 12, 13, 14, 17, 29, 37, 71, 73]);
  const seen = new Set();
  for (const [id, x] of Object.entries(it)) {
    const n = clean(x.name); if (!n || /^Item_|_name$|\{0\}|^test-|Coop_Message|Skin_/i.test(n)) continue;
    if (!(KEEP.has(x.class) || (x.class === 1 && x.rank >= 3))) continue;
    const key = x.class + '|' + n; if (seen.has(key)) continue; seen.add(key);
    const ic = base(x.icon); out.items[id] = [n, x.rank, x.class, ic]; imgs.add(ic);
  }
  // arte grande dos agentes (IconRoleNN no nanoka) -> img/zzz-full/<id>.webp
  const chars = await J(`${B}/character.json`);
  let gotC = 0;
  await pool(Object.entries(chars).filter(([, c]) => c.icon && c.rank >= 3), 6, async ([id, c]) => {
    const f = path.join(ROOT, 'img', 'zzz-full', id + '.webp'); if (await exists(f)) return;
    const r = await fetch(`https://static.nanoka.cc/assets/zzz/${c.icon}.webp`, { headers: UA }); if (!r.ok) return;
    await fs.mkdir(path.dirname(f), { recursive: true });
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ height: 1000, withoutEnlargement: true }).webp({ quality: 85 }).toFile(f); gotC++;
  });
  let got = 0, miss = 0;
  await pool([...imgs], 8, async (k) => {
    const f = path.join(ROOT, 'img', 'zzz', k + '.webp'); if (await exists(f)) return;
    const r = await fetch(`https://static.nanoka.cc/assets/zzz/${k}.webp`, { headers: UA }); if (!r.ok) { miss++; return; }
    await fs.mkdir(path.dirname(f), { recursive: true });
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ height: 128, withoutEnlargement: true }).webp({ quality: 88 }).toFile(f); got++;
  });
  const prev = await readJSON(D('auto', 'zzz-db.json'), {});
  const { updated: _a, ...a } = prev; const { updated: _b, ...b } = out;
  if (JSON.stringify(a) !== JSON.stringify(b)) await writeJSON(D('auto', 'zzz-db.json'), out);
  return { ver, itens: Object.keys(out.items).length, wengines: Object.keys(out.wp).length, discos: Object.keys(out.eq).length, novasImagens: got, artes: gotC, semImagem: miss };
}


// ---------- ícones oficiais dos jogos (ícone do app na App Store) ----------
async function eventImgs() {
  // imagens dos eventos do Silver Palace (calendário): baixa uma vez e guarda em img/ev/<nome>.webp
  const map = JSON.parse(await fs.readFile('data/curated/sp-remote-imgs.json', 'utf8'));   // chave = pasta/nome (ev/…, ene/…)
  for (const [k, url] of Object.entries(map)) {
    const out = `img/${k}.webp`;
    await fs.mkdir(out.slice(0, out.lastIndexOf('/')), { recursive: true });
    try { await fs.access(out); continue; } catch {}
    try {
      const buf = Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer());
      await sharp(buf).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
      log('evento', k, 'ok');
    } catch (e) { log('evento', k, e.message); }
  }
}
async function matIcons() {
  // ícones dos livros de EXP e marcadores de Motive (não vêm na lista de materiais): img/mat/sp/<id>.webp
  for (const id of ['11201001', '11201002', '11201003', '11201004', '12220001', '12230001', '12240001', '12250001']) {
    const out = `img/mat/sp/${id}.webp`;
    try { await fs.access(out); continue; } catch {}
    try {
      const r = await fetch('https://sp.everness.info/api/graphql', { method: 'POST', headers: { ...UA, 'content-type': 'application/json' }, body: JSON.stringify({ query: `{item(id:"${id}",locale:"en"){iconUrl}}` }) });
      const url = (await r.json()).data.item.iconUrl;
      const buf = Buffer.from(await (await fetch(url, { headers: UA })).arrayBuffer());
      await sharp(buf).resize({ width: 128, withoutEnlargement: true }).webp({ quality: 85 }).toFile(out);
      log('mat-icon', id, 'ok');
    } catch (e) { log('mat-icon', id, e.message); }
  }
}
async function icImgs() {
  // fotos dos parceiros do Illusion Connect: Re (gacha.gg) -> img/ic/<id>.webp
  const d = await readJSON(D('auto', 'ic.json'), { chars: [] });
  await fs.mkdir('img/ic', { recursive: true });
  let ok = 0;
  for (const c of d.chars) {
    const out = `img/ic/${c.id}.webp`;
    try { await fs.access(out); continue; } catch {}
    try {
      const r = await fetch(`https://www.gacha.gg/img/illusion-connect-re/dm/chars/${c.id}-face.webp`, { headers: UA });
      if (!r.ok) throw new Error(String(r.status));
      await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: 160, withoutEnlargement: true }).webp({ quality: 85 }).toFile(out);
      ok++;
    } catch (e) { log('ic-img', c.id, e.message); }
  }
  return { novas: ok };
}
async function gameIcons() {
  const W = { zzz: 'Zenless Zone Zero', wuwa: 'Wuthering Waves', sp: 'Silver Palace' };
  const out = {};
  for (const [id, name] of Object.entries(W)) {
    const f = path.join(ROOT, 'img', 'game', id + '.webp');
    if (await exists(f)) { out[id] = 'ok'; continue; }
    const j = await getJSON('https://itunes.apple.com/search?entity=software&limit=10&term=' + encodeURIComponent(name));
    const hit = (j.results || []).find((r) => r.trackName && r.trackName.toLowerCase().startsWith(name.toLowerCase()));
    if (!hit) { out[id] = 'não achei'; continue; }
    await fs.mkdir(path.dirname(f), { recursive: true });
    const buf = Buffer.from(await (await fetch(hit.artworkUrl512 || hit.artworkUrl100, { headers: UA })).arrayBuffer());
    await sharp(buf).resize(96, 96).webp({ quality: 90 }).toFile(f);
    out[id] = hit.trackName + ' / ' + hit.sellerName;
  }
  await writeJSON(D('auto', 'game-icons.json'), out);
  return out;
}

// ---------- SilverPalaceBuild: segunda fonte de builds ----------
async function spbBuilds() {
  const base = 'https://www.silverpalacebuild.com';
  const idx = cheerio.load(await getText(base + '/characters'));
  const slugs = [...new Set(idx('a[href^="/characters/"]').map((_, a) => (idx(a).attr('href') || '').split('/')[2]).get().filter(Boolean))];
  const NAME = { detective: 'The Detective', 'chief-inspector-lorin': 'Lorin', 'cynthia-ii': 'Cynthia II', 'captain-kaboom': 'Captain Kaboom', 'red-rose': 'Red Rose' };
  const LB = /(Signature|Best in slot|Alternative|Budget|Free|Our pick|[A-Z][a-z]+ teams)$/;
  const out = { updated: today, src: base, chars: {} };
  // artes dos cards (alta resolução) da lista de personagens
  try {
    const auto = await readJSON(D('auto', 'sp.json'), { chars: [] }), seen = {};
    idx('a[href^="/characters/"]').each((_, a) => {
      const slug = (idx(a).attr('href') || '').split('/')[2]; const im = idx(a).find('img').first();
      let src = im.attr('src') || im.attr('data-src') || ''; const ss = im.attr('srcset') || '';
      if (ss) src = ss.split(',').map((x) => x.trim().split(' ')[0]).pop() || src;
      if (slug && src && !seen[slug]) seen[slug] = src;
    });
    await writeJSON(D('auto', 'spb-imgs.json'), seen);
    let n = 0;
    await pool(Object.entries(seen), 4, async ([slug, src]) => {
      let u = src.startsWith('http') ? src : base + src;
      const m = u.match(/[?&]url=([^&]+)/); if (m) u = (decodeURIComponent(m[1]).startsWith('http') ? '' : base) + decodeURIComponent(m[1]);
      const name = NAME[slug] || slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
      const c = auto.chars.find((x) => x.n.toLowerCase() === name.toLowerCase()); if (!c) return;
      const f = path.join(ROOT, 'img', 'card', 'sp', `${c.id}.webp`);
      if (await exists(f)) { const md = await sharp(f).metadata(); if (md.width >= 300) return; }
      await fs.mkdir(path.dirname(f), { recursive: true });
      const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(u + ' ' + r.status);
      await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: 480, height: 640, fit: 'cover', position: 'top', withoutEnlargement: true }).webp({ quality: 84 }).toFile(f); n++;
    });
    log('SPB cards HD', n);
  } catch (e) { log('SPB cards', e.message); }
  await pool(slugs, 4, async (slug) => {
    const $ = cheerio.load(await getText(`${base}/characters/${slug}/build`));
    const toks = [];
    const walk = (el) => { for (const n of el.children || []) { if (n.type === 'text') { const t = n.data.replace(/\s+/g, ' ').trim(); if (t) toks.push({ k: 't', t }); } else if (n.type === 'tag') { if (n.name === 'script' || n.name === 'style') continue; if (n.name === 'h2' || n.name === 'h3') toks.push({ k: n.name, t: $(n).text().replace(/\s+/g, ' ').trim() }); else walk(n); } } };
    walk($('body')[0]);
    const secs = []; let cur = null;
    for (const t of toks) { if (t.k === 'h2') { cur = { t: t.t.toLowerCase(), toks: [] }; secs.push(cur); } else if (cur) cur.toks.push(t); }
    const S = (re) => secs.find((x) => re.test(x.t));
    const ranked = (sec) => { if (!sec) return []; const r = []; let buf = []; for (const t of sec.toks) { if (t.k === 'h3') { const lab = buf.filter((x) => !/^\d+$/.test(x) && !/★/.test(x)).join(' '); r.push({ n: t.t, l: (lab.match(LB) || [''])[0] }); buf = []; } else buf.push(t.t); } return r; };
    const txt = (sec) => (sec ? sec.toks.filter((x) => x.k === 't').map((x) => x.t) : []);
    const r = { slug, mot: ranked(S(/^best motive/)), set: ranked(S(/^best implement/)), ep: ranked(S(/^best epiph/)) };
    const st = txt(S(/ stats$/)); const a = st.findIndex((x) => /ADDENDUM/i.test(x));
    let main = st.slice(0, a < 0 ? st.length : a).filter((x) => !/^\d+$/.test(x) && !/^(BEST FIRST|THEN|AFTER|NEXT|FIRST)$/i.test(x));
    const cut = main.findIndex((x) => /^Base stats/i.test(x)); if (cut >= 0) main = main.slice(0, cut);
    r.main = main; r.add = []; st.slice(a < 0 ? st.length : a).forEach((x, i, arr) => { if (/^LINE \d/i.test(x)) r.add.push(arr[i + 1]); });
    const sk = txt(S(/skill priority/)); const si = sk.findIndex((x) => /UPGRADE IN THIS ORDER/i.test(x)); r.sk = []; for (let j = si + 1; si >= 0 && j < sk.length && !/^\d+$/.test(sk[j]); j++) r.sk.push(sk[j]);
    const ps = txt(S(/psyche/)); const pi = ps.findIndex((x) => /BEST VALUE/i.test(x)); if (pi > 1) r.psy = [ps[pi - 2], ps[pi - 1]];
    if (r.mot.length && r.set.length) out.chars[NAME[slug] || slug[0].toUpperCase() + slug.slice(1)] = r;
  });
  if (Object.keys(out.chars).length < 5) throw new Error('poucas builds lidas');
  const prev = await readJSON(D('auto', 'spb.json'), {});
  if (JSON.stringify(prev.chars) !== JSON.stringify(out.chars)) await writeJSON(D('auto', 'spb.json'), out);
  return { chars: Object.keys(out.chars).length };
}

// ---------- WuWa: banco de armas, ecos e sets (nanoka) ----------
async function wuwaDb() {
  const man = await getJSON('https://static.nanoka.cc/manifest.json');
  const v = man.ww.live, base = `https://static.nanoka.cc/ww/${v}`;
  const fill = (txt, param) => {
    const t = String(txt || ''); const idx = [...t.matchAll(/\{(\d+)\}/g)].map((m) => +m[1]); const need = idx.length ? Math.max(...idx) + 1 : 0;
    if (!param || !param.length) return strip(t);
    const byPh = true;   // param[placeholder][rank]
    const val = (i, r) => (byPh ? param[i]?.[r] : param[r]?.[i]);
    return strip(t.replace(/\{(\d+)\}/g, (q, i) => { const a = val(+i, 0), b = val(+i, 4); return a == null ? '' : (b != null && b !== a ? `${a} → ${b}` : a); }));
  };
  const icon = (ic) => String(ic || '').replace(/^\/Game\/Aki\/UI\//, '').replace(/\.[^./]+$/, '');
  const dl = async (ic, f) => { const out = path.join(ROOT, 'img', 'wuwa-db', f + '.webp'); if (await exists(out)) return; await fs.mkdir(path.dirname(out), { recursive: true }); await iconPlain(`https://static.nanoka.cc/assets/ww/${icon(ic)}.webp`, out, 160); };
  const sonata = await getJSON(`${base}/en/sonata.json`);
  for (const [id, x] of Object.entries(sonata)) await dl(x.icon, `s${id}`).catch(() => {});
  const sets = {}; for (const [id, x] of Object.entries(sonata)) sets[id] = { n: x.name, e: Object.fromEntries(Object.entries(x.set || {}).map(([k, y]) => [k, fill(y.desc, y.param ? y.param.map((q) => [q]) : null)])) };
  const wl = await getJSON(`${base}/weapon.json`);
  const wids = Object.keys(wl);
  const weapons = (await pool(wids, 8, async (id) => {
    const d = await getJSON(`${base}/en/weapon/${id}.json`); const x = wl[id];
    await dl(x.icon, `w${id}`).catch(() => {});
    return { id, n: x.en, r: x.rank, t: x.type, sub: x.sub || '', atk: x.atk, en: d.effect_name || '', ef: fill(d.effect, d.param), d: strip(d.desc).slice(0, 220) };
  })).filter(Boolean);
  const el = await getJSON(`${base}/echo.json`);
  const eids = Object.keys(el);
  const echoes = (await pool(eids, 8, async (id) => {
    const d = await getJSON(`${base}/en/echo/${id}.json`); const x = el[id];
    await dl(x.icon, `e${id}`).catch(() => {});
    const sk = d.skill || {}; const pr = (sk.param || [])[4] || (sk.param || [])[0] || [];
    return { id, n: x.en, c: d.intensity || '', ty: d.type || '', pl: d.place || '', g: x.group || [], rk: x.rank || [], s: strip(sk.simple_desc), d: strip(String(sk.desc || '').replace(/\{(\d+)\}/g, (q, i) => pr[+i] ?? '')).slice(0, 700) };
  })).filter(Boolean);
  weapons.sort((a, b) => b.r - a.r || a.n.localeCompare(b.n)); echoes.sort((a, b) => a.n.localeCompare(b.n));
  await writeJSON(D('auto', 'wuwa-db.json'), { version: v, updated: today, sets, weapons, echoes });
  return { v, armas: weapons.length, ecos: echoes.length, sets: Object.keys(sets).length };
}

// ---------- WuWa: arte grande (splash) dos personagens ----------
const FULL_OV = { 1213: 'https://static.wikia.nocookie.net/wutheringwaves/images/1/1f/Anna_Splash_Art.png/revision/latest/scale-to-width-down/1000?cb=20261120222310' };
async function wuwaFull() {
  for (const [id, u] of Object.entries(FULL_OV)) {
    const f = path.join(ROOT, 'img', 'wuwa-full', `${id}.webp`), mk = f + '.ov';
    if (await exists(mk)) continue;
    try { await fs.mkdir(path.dirname(f), { recursive: true }); await iconPlain(u, f, 1000); await fs.writeFile(mk, u); } catch (e) { console.log('override falhou', id, String(e).slice(0, 80)); }
  }
  const ch = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'auto', 'wuwa.json'), 'utf8')).chars || [];
  const ok = [], miss = [];
  await pool(ch, 5, async (c) => {
    const f = path.join(ROOT, 'img', 'wuwa-full', `${c.id}.webp`);
    if (await exists(f)) { ok.push(c.id); return; }
    const slug = String(c.n || c.name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) return;
    await fs.mkdir(path.dirname(f), { recursive: true });
    for (const u of [`https://cdn.prydwen.gg/images/wuthering-waves/characters/${slug}_full.webp`, `https://cdn.prydwen.gg/images/ww/characters/${slug}_full.webp`]) {
      try { await iconPlain(u, f, 1000); ok.push(c.id); return; } catch {}
    }
    miss.push(slug);
  });
  await writeJSON(D('auto', '_full-miss.json'), miss, true);
  return { baixados: ok.length, faltam: miss.length };
}

async function wuwaArt() {
  const man = await getJSON('https://static.nanoka.cc/manifest.json');
  const v = man.ww.live, base = `https://static.nanoka.cc/ww/${v}`;
  const list = await getJSON(`${base}/character.json`);
  const ids = Object.keys(list);
  const probe = {};
  const pick = (o, acc = []) => { if (o && typeof o === 'object') for (const x of Object.values(o)) pick(x, acc); else if (typeof o === 'string' && /\/Game\/Aki\/UI\//.test(o)) acc.push(o); return acc; };
  const out = [];
  await pool(ids, 6, async (id) => {
    let d; try { d = await getJSON(`${base}/en/character/${id}.json`); } catch { return; }
    const paths = [...new Set(pick(d))];
    if (id === ids[0] || id === ids[5]) probe[id] = { keys: Object.keys(d), paths: paths.slice(0, 60) };
    const best = paths.find((x) => /RolePile/i.test(x)) || paths.find((x) => /Pile|Splash|Card/i.test(x));
    if (!best) return;
    const f = path.join(ROOT, 'img', 'wuwa-art', `${id}.webp`);
    if (await exists(f)) { out.push(id); return; }
    await fs.mkdir(path.dirname(f), { recursive: true });
    try { await iconPlain(`https://static.nanoka.cc/assets/ww/${best.replace(/^\/Game\/Aki\/UI\//, '').replace(/\.[^./]+$/, '')}.webp`, f, 900); out.push(id); } catch (e) { probe['err_' + id] = String(e).slice(0, 120); }
  });
  await writeJSON(D('auto', '_probe.json'), probe, true);
  return { baixados: out.length, total: ids.length };
}

// ---------- Silver Palace: ícones quadrados do Prydwen (seletor de times) ----------
async function spIcons() {
  const $ = cheerio.load(await getText('https://www.prydwen.gg/silver-palace/tier-list'));
  const src = {};
  $('.custom-tier-list-sp a[href*="/silver-palace/characters/"]').each((_, a) => {
    const n = ($(a).attr('aria-label') || '').trim(), slug = $(a).attr('href').split('/').pop();
    if (n && slug) src[n === 'Detective' ? 'The Detective' : n] = slug;
  });
  const { chars = [] } = await readJSON(D('auto', 'sp.json'), {});
  await fs.mkdir(path.join(ROOT, 'img', 'icon', 'sp'), { recursive: true });
  const novos = [], faltam = [];
  for (const c of chars) {
    const f = path.join(ROOT, 'img', 'icon', 'sp', `${c.id}.webp`);
    if (await exists(f)) continue;
    const slug = src[c.n] || c.n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try { await iconPlain(`https://cdn.prydwen.gg/images/silver-palace/characters/${slug}_icon.webp`, f, 128); novos.push(c.n); } catch { faltam.push(c.n); }
  }
  return { novos, faltam };
}


// ---------- WuWa: nomes dos materiais de cada personagem (ascensão e forte) ----------
// Lê o "Total" de wuthering.th.gl/ascension-planner/char_<id>. Os itens têm contagens fixas, então o papel de cada um sai da quantidade:
// 29/40/52/61 = drops comuns LF/MF/HF/FF, 46 = chefe, 60 = item local, 25/28/55/67 = forja (4 níveis), 26 = chefe semanal.


// Stats das epifanias (atributo principal, nível e substats do cartão) — silverpalacebuild.com/epiphanies
async function spbEps() {
  const base = 'https://www.silverpalacebuild.com';
  const html = await getText(base + '/epiphanies'); const $ = cheerio.load(html);
  const names = Object.keys((await readJSON(D('auto', 'sp-build.json'), {})).eps || {});
  const toks = [];
  const walk = (el) => { for (const n of el.children || []) { if (n.type === 'text') { const t = n.data.replace(/\s+/g, ' ').trim(); if (t) toks.push(t); } else if (n.type === 'tag') { if (n.name === 'script' || n.name === 'style') continue; walk(n); } } };
  walk($('body')[0]);
  const lower = new Map(names.map((n) => [n.toLowerCase(), n]));
  const idx = []; toks.forEach((t, i) => { const n = lower.get(t.toLowerCase()); if (n) idx.push([i, n]); });
  const out = {};
  const VAL = /^[+-]?\d[\d.,]*%?$/;
  idx.forEach(([i, n], k) => {
    const seg = toks.slice(i + 1, k + 1 < idx.length ? idx[k + 1][0] : i + 40);
    const r = out[n] || (out[n] = { main: null, lv: null, subs: [] });
    const si = seg.findIndex((t) => /^substats$/i.test(t));
    const head = si >= 0 ? seg.slice(0, si) : seg.slice(0, 6);
    for (const t of head) { const m = t.match(/^([A-Za-z][A-Za-z .]*?)\s*\+\s*([\d.]+%?)(?:\s*[·•]\s*LV\.?\s*(\d+))?/i); if (m && !r.main) { r.main = [m[1].trim(), '+' + m[2]]; if (m[3]) r.lv = +m[3]; } const l = t.match(/LV\.?\s*(\d+)/i); if (l && !r.lv) r.lv = +l[1]; }
    if (si >= 0 && !r.subs.length) {
      const s = seg.slice(si + 1);
      for (let j = 0; j < s.length && r.subs.length < 3; j++) {
        const one = s[j].match(/^([A-Za-z][A-Za-z .]*?)\s*\+\s*([\d.]+%?)$/);
        if (one) { r.subs.push([one[1].trim(), '+' + one[2]]); continue; }
        if (/^[A-Za-z][A-Za-z .]+$/.test(s[j]) && s[j + 1] && /^\+\s*[\d.]+%?$/.test(s[j + 1])) { r.subs.push([s[j].trim(), s[j + 1].replace(/\s+/g, '')]); j++; } else if (r.subs.length) break;
      }
    }
  });
  const got = Object.entries(out).filter(([, v]) => v.main || v.subs.length);
  const dbg = { found: idx.length, withStats: got.length, tokens: toks.slice(0, 120), sample: got.slice(0, 3) };
  await writeJSON(D('auto', '_eps-dbg.json'), dbg, true);
  if (got.length < 5) throw new Error('poucas epifanias lidas: ' + got.length + ' de ' + names.length);
  await writeJSON(D('auto', 'sp-eps-stats.json'), Object.fromEntries(got));
  return { epifanias: got.length, de: names.length };
}

// Materiais de ARMA do WuWa: nomes reais por arma (drop comum x4 tiers + forja x4 tiers), em EN e PT, e ícones. Roda antes de wuwaMats (que grava ícones e mapa PT).
const WW_EXTRA = { icons: {}, pt: {} };
async function wuwaWpMats() {
  const ws = (await readJSON(D('auto', 'wuwa-db.json'), {})).weapons || [];
  const out = {};
  const clean = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
  const rowsOf = (html) => { const t = html.replace(/<\/(tr|li|p|div|h\d)>/g, '\n').replace(/<\/(td|th)>/g, ' | ').replace(/<[^>]+>/g, ''); const r = []; for (const l of t.split('\n')) { const m = l.match(/^\s*([A-Za-zÀ-ÿ][^|]{2,70}?)\s*\|\s*(\d[\d.,]*)\s*\|/); if (m) r.push([m[1].replace(/\s*(Map|Mapa)$/, '').trim(), +m[2].replace(/[.,]/g, '')]); } return r; };
  const split = (rows, en = true) => {   // a página só traz o TOTAL do planejador, em ordem de 1ª aparição: A0 A1 B0 A2 B1 B2 A3 B3 (A = drop comum, B = forja)
    const k = rows.findIndex((r) => r[1] >= 5000); if (k < 0) return null;
    const m = rows.slice(k + 1, k + 9).map((r) => r[0]); if (m.length < 8) return null;
    const a = [m[0], m[1], m[3], m[6]], b = [m[2], m[4], m[5], m[7]];
    const lw = (x) => String(x).trim().split(/\s+/).pop(), fam = (x) => x.every((n) => lw(n) === lw(x[0]));
    return !en || (/^LF\b/.test(a[0]) && /^MF\b/.test(a[1]) && /^HF\b/.test(a[2]) && /^FF\b/.test(a[3])) || (fam(a) && fam(b) && lw(a[0]) !== lw(b[0])) ? { a, b } : null;
  };
  const grab = (html, name) => { if (WW_EXTRA.icons[name]) return; const i = html.indexOf('>' + name); const k = i >= 0 ? i : html.indexOf(name); if (k <= 0) return; const seg = html.slice(Math.max(0, k - 900), k); const im = [...seg.matchAll(/<img[^>]*>/g)].pop(); if (!im) return; let u = (im[0].match(/\ssrc="([^"]+)"/) || [])[1] || ''; const q = u.match(/[?&]url=([^&]+)/); if (q) u = decodeURIComponent(q[1]); if (!u) return; const tg = im[0], op = tg.match(/object-position:\s*(-?\d+)px\s+(-?\d+)px/), w = +(tg.match(/\swidth="(\d+)"/) || [])[1], h = +(tg.match(/\sheight="(\d+)"/) || [])[1]; WW_EXTRA.icons[name] = { u: new URL(u, 'https://wuthering.th.gl').href, x: op ? -op[1] : 0, y: op ? -op[2] : 0, w: w || 0, h: h || 0, sprite: !!op }; };
  const seen = {};   // todas as armas da mesma família repetem os mesmos materiais: só baixa páginas novas
  await pool(ws, 4, async (w) => {
    try {
      const html = clean(await getText(`https://wuthering.th.gl/ascension-planner/weapon_${w.id}`));
      const rw = rowsOf(html), r = split(rw); if (!r) { if (!WW_EXTRA.dbg) WW_EXTRA.dbg = { id: w.id, rows: rw.slice(0, 40), head: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 900) }; return; }
      out[w.id] = r;
      const key = [...r.a, ...r.b].join('|');
      for (const n of [...r.a, ...r.b]) grab(html, n);
      if (seen[key]) return; seen[key] = 1;
      try { const p = split(rowsOf(clean(await getText(`https://wuthering.th.gl/pt/ascension-planner/weapon_${w.id}`))), false); if (p) ['a', 'b'].forEach((k) => p[k].forEach((n, i) => { WW_EXTRA.pt[n] = r[k][i]; })); } catch {}
    } catch {}
  });
  if (Object.keys(out).length) await writeJSON(D('auto', 'wuwa-wp-mats.json'), out, true);
  if (WW_EXTRA.dbg) await writeJSON(D('auto', '_wp-dbg.json'), WW_EXTRA.dbg, true);
  return { armas: Object.keys(out).length, de: ws.length, ptNomes: Object.keys(WW_EXTRA.pt).length };
}

async function wuwaMats() {
  const ch = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'auto', 'wuwa.json'), 'utf8')).chars || [];
  const out = {}, dbg = {}, icons = { ...WW_EXTRA.icons }, ptMap = { ...WW_EXTRA.pt };
  const SIG = { 29: ['e', 0], 40: ['e', 1], 52: ['e', 2], 61: ['e', 3], 46: ['b'], 60: ['s'], 25: ['f', 0], 28: ['f', 1], 55: ['f', 2], 67: ['f', 3], 26: ['w'] };
  const clean = (n) => n.replace(/\s*Map$/, '').trim();
  await pool(ch, 4, async (c) => {
    try {
      const html = (await getText(`https://wuthering.th.gl/ascension-planner/char_${c.id}`)).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
        .replace(/&amp;/g, '&').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
      const txt = html.replace(/<\/(tr|li|p|div|h\d)>/g, '\n').replace(/<\/(td|th)>/g, ' | ').replace(/<[^>]+>/g, '');
      const rows = [];
      for (const line of txt.split('\n')) { const m = line.match(/^\s*([A-Za-z][^|]{2,60}?)\s*\|\s*(\d[\d,]*)\s*\|/); if (m) rows.push([clean(m[1]), +m[2].replace(/,/g, '')]); }
      const r = { e: [], f: [] }; let hit = 0;
      for (const [name, n] of rows) {
        const s = SIG[n]; if (!s) continue; hit++;
        if (s[0] === 'e' || s[0] === 'f') r[s[0]][s[1]] = name; else r[s[0]] = name;
        if (!icons[name]) {                       // ícone = última <img> logo antes do nome na página
          const i = html.indexOf(name + ' ') >= 0 ? html.indexOf('>' + name) : -1;
          const k = i >= 0 ? i : html.indexOf(name);
          if (k > 0) { const seg = html.slice(Math.max(0, k - 900), k); const im = [...seg.matchAll(/<img[^>]*>/g)].pop(); if (im) { let u = (im[0].match(/\ssrc="([^"]+)"/) || [])[1] || ''; const q = u.match(/[?&]url=([^&]+)/); if (q) u = decodeURIComponent(q[1]); if (u) { const tg = im[0], op = tg.match(/object-position:\s*(-?\d+)px\s+(-?\d+)px/), w = +(tg.match(/\swidth="(\d+)"/) || [])[1], h = +(tg.match(/\sheight="(\d+)"/) || [])[1]; icons[name] = { u: new URL(u, 'https://wuthering.th.gl').href, x: op ? -op[1] : 0, y: op ? -op[2] : 0, w: w || 0, h: h || 0, sprite: !!op }; } } }
        }
      }
      try {   // nomes em português (mesma ordem/contagens da página em inglês) pra casar com o scanner do jogo em PT-BR
        const h2 = (await getText(`https://wuthering.th.gl/pt/ascension-planner/char_${c.id}`)).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
        const t2 = h2.replace(/<\/(tr|li|p|div|h\d)>/g, '\n').replace(/<\/(td|th)>/g, ' | ').replace(/<[^>]+>/g, '');
        const pr = []; for (const line of t2.split('\n')) { const m = line.match(/^\s*([A-Za-zÀ-ÿ][^|]{2,70}?)\s*\|\s*(\d[\d.,]*)\s*\|/); if (m) pr.push([m[1].replace(/\s*Mapa$/, '').trim(), +m[2].replace(/[.,]/g, '')]); }
        const used = new Set();
        for (const [en, n] of rows) { if (!SIG[n]) continue; const k = pr.findIndex((x, i) => x[1] === n && !used.has(i)); if (k >= 0) { used.add(k); ptMap[pr[k][0]] = en; } }
      } catch (e) { if (!dbg.ptErr) dbg.ptErr = String(e).slice(0, 160); }
      if (hit >= 8) out[c.id] = r; else if (!dbg.row) dbg.row = { id: c.id, hit, rows: rows.slice(0, 30), head: txt.slice(0, 1500) };
      if (!dbg.img) dbg.img = [...html.matchAll(/<img[^>]*>/g)].slice(0, 12).map((m) => m[0].slice(0, 300));
    } catch (e) { if (!dbg.err) dbg.err = String(e).slice(0, 200); }
  });
  if (Object.keys(out).length) await writeJSON(D('auto', 'wuwa-mats.json'), out, true);
  if (Object.keys(ptMap).length) await writeJSON(D('auto', 'wuwa-mats-pt.json'), ptMap, true);
  await fs.mkdir('img/wuwa-ico', { recursive: true });
  const map = {}; let ok = 0; const sheets = {};
  const sheet = (url) => (sheets[url] ||= fetch(url, { headers: UA }).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return Buffer.from(await r.arrayBuffer()); }));
  await pool(Object.entries(icons), 6, async ([name, ic]) => {
    const f = 'img/wuwa-ico/' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.webp';
    try { await fs.access(f); map[name] = '/' + f; ok++; return; } catch {}
    try {
      const buf = await sheet(ic.u); let p = sharp(buf);
      if (ic.sprite && ic.w && ic.h) { const md = await sharp(buf).metadata(); p = p.extract({ left: Math.max(0, ic.x), top: Math.max(0, ic.y), width: Math.min(ic.w, md.width - ic.x), height: Math.min(ic.h, md.height - ic.y) }); }
      await p.resize(96, 96, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88 }).toFile(f);
      map[name] = '/' + f; ok++;
    } catch (e) { if (!dbg.iconErr) dbg.iconErr = name + ' ' + ic.u + ' ' + e.message; }
  });
  if (ok) await writeJSON(D('auto', 'wuwa-mat-icons.json'), map, true);
  dbg.icons = { found: Object.keys(icons).length, saved: ok, sample: Object.entries(icons).slice(0, 3).map(([n, v]) => [n, v.u, v.x, v.y, v.w, v.h]) };
  await writeJSON(D('auto', '_mats-dbg.json'), dbg, true);
  return { personagens: Object.keys(out).length, de: ch.length, icones: ok };
}

// ---------- Prydwen: build recomendada de TODOS os personagens (WuWa e ZZZ) ----------
async function prydBuilds(game) {
  const cfg = game === 'wuwa'
    ? { base: 'https://www.prydwen.gg/wuthering-waves', skm: { 'res. skill': 'ski', 'forte circuit': 'for', 'res. liberation': 'lib', 'basic attack': 'bas', 'intro skill': 'int' } }
    : { base: 'https://www.prydwen.gg/zenless', skm: { 'basic attack': 'bas', dodge: 'dod', assist: 'ast', 'special attack': 'spe', 'chain attack': 'cha', 'core skill': 'cor' } };
  const idx = cheerio.load(await getText(cfg.base + '/characters'));
  const slugs = [...new Set(idx(`a[href^="${new URL(cfg.base).pathname}/characters/"]`).map((_, a) => (idx(a).attr('href') || '').split('/')[3]).get().filter(Boolean))];
  const T = (e) => e.text().replace(/\s+/g, ' ').trim();
  const out = {}, skIcons = {};
  const CL = (x) => { x = String(x || '').trim(); while (/^[\d.]*%/.test(x)) x = x.replace(/^[\d.]*%/, ''); return x.trim(); };
  const getR = async (u) => { for (let i = 0; i < 5; i++) { try { return await getText(u); } catch (e) { if (!/429|503/.test(e.message) || i === 4) throw e; await new Promise((r) => setTimeout(r, 2500 * (i + 1))); } } };
  await pool(slugs, 2, async (slug) => {
    try {
      await new Promise((r) => setTimeout(r, 300));
      const $ = cheerio.load(await getR(`${cfg.base}/characters/${slug}`));
      const name = (($('title').text() || '').split(' Best Build')[0] || '').trim();
      const root = $('.build-tips').first().closest('.tab-inside');
      if (!name || !root.length) return;
      const items = (tip) => tip.children('.single-item').map((_, it) => {
        const $it = $(it); const nm = T($it.find('img').first().length ? $it.find('.zzz-weapon-name,.ww-weapon-name,.pw-accordion-button').first() : $it);
        const info = $it.next('.information'); return { n: nm.replace(/^[\d.%\s]+(?=[A-Za-z])/, '').trim() || T($it).replace(/^[\d.%\s]+/, ''), d: T(info) };
      }).get();
      const tips = root.find('.build-tips').toArray().map((x) => $(x));
      const b = { src: `${cfg.base}/characters/${slug}` };
      if (game === 'wuwa') {
        const wt = tips.find((t) => t.find('.ww-weapon-name').length);
        b.w = wt ? wt.find('.ww-weapon-name').map((_, e) => T($(e))).get() : [];
        b.wd = wt ? wt.children('.information').map((_, e) => T($(e)).slice(0, 320)).get() : [];
        const st = tips.find((t) => t.find('h6').length);
        b.set = []; b.sd = []; b.eco = [];
        if (st) st.children('.single-item').each((_, it) => { const nm = T($(it)).replace(/^\d+/, '').trim(); b.set.push(nm); const inf = $(it).next('.information'); b.sd.push(T(inf.find('p').first()).slice(0, 300)); inf.find('.ww-echo-name').each((__, e) => { const en = T($(e)); if (!b.eco.includes(en)) b.eco.push(en); }); });
        b.x = b.eco[0] || '';
        const mt = tips.find((t) => t.find('strong').length && /cost/i.test(t.text()) && /Substats/i.test(t.text()));
        if (mt) {
          const rows = mt.find('strong').map((_, e) => [[T($(e)), T($(e).parent().next())]]).get().filter((r) => /cost/i.test(r[0]));
          b.ec = rows.map((r) => [r[0].replace(/\s*cost/i, ''), r[1]]);
          b.main = [...new Set(rows.map((r) => r[0].replace(/\s*cost/i, '') + 'c: ' + r[1]))].join(' · ');
          b.sub = T(mt.find('p:contains("Substats")').first()).replace(/^Substats:?\s*/i, '');
        }
      } else {
        const wt = tips.find((t) => t.find('.zzz-weapon-name,.zzz-engine').length && /W-Engine/i.test(t.text()));
        const dt = tips.find((t) => /Disk 4/i.test(t.text()));
        const items2 = (tip) => tip.children('.single-item').map((_, it) => ({ n: T($(it).find('img').first().attr('alt') ? $(it).find('img').first() : $(it)) , raw: T($(it)), d: T($(it).next('.information')).slice(0, 320) })).get();
        if (wt) { const it = items2(wt); b.w = it.map((x) => CL(x.n || x.raw)); b.wd = it.map((x) => x.d); }
        const dtips = tips.filter((t) => t !== dt && t.find('.zzz-weapon-name').length && !/W-Engine/i.test(t.text()));
        const st = dtips[0] || tips.find((t) => /\(4-PC\)|\(2-PC\)/.test(t.text()));
        if (st) { const it = st.children('.single-item').map((_, e) => T($(e)).replace(/^\d+/, '').trim()).get(); b.set = it.map(CL); b.sd = st.children('.information').map((_, e) => T($(e)).slice(0, 300)).get(); }
        if (dt) { const tx = dt.text().replace(/\s+/g, ' '); const g = (n) => (tx.match(new RegExp('Disk ' + n + '\\s*(.*?)(?=Disk \\d|Substats|$)')) || [])[1]; b.main = ['4', '5', '6'].map((n) => 'Disco ' + n + ': ' + (g(n) || '').trim()).join(' · '); b.sub = (((tx.match(/Substats:?\s*(.*?)(?= Disk|$)/) || [])[1] || '').split(/Best Endgame/)[0]).trim(); }
      }
      const sk = root.find('.skill-priority .skill').map((_, e) => cfg.skm[T($(e)).toLowerCase()]).get().filter(Boolean);
      if (game === 'zzz') root.find('.skill-priority .skill').each((_, e) => { const k = cfg.skm[T($(e)).toLowerCase()], u = $(e).find('img').attr('src'); if (k && u && /^https:/.test(u)) skIcons[k] = u; });
      if (sk.length) b.sk = sk;
      const endTxt = []; root.find('.section-analysis li').each((_, e) => endTxt.push(T($(e))));
      if (endTxt.length) b.end = endTxt;
      const nt = T(root.find('.section-analysis .review p').first()); if (nt) b.note = nt.slice(0, 300);
      if ((b.w || []).length) out[name] = b;
    } catch (e) { log('prydBuilds', game, slug, String(e.message).slice(0, 80)); }
  });
  if (Object.keys(out).length < 5) throw new Error('poucas builds lidas ' + game);
  for (const [k, u] of Object.entries(skIcons)) { const f = path.join(ROOT, 'img', 'zzz-sk', k + '.webp'); if (await exists(f)) continue; try { await fs.mkdir(path.dirname(f), { recursive: true }); await iconPlain(u, f, 64); } catch (e) { log('zzz-sk', k, String(e.message).slice(0, 60)); } }
  await writeJSON(D('auto', `builds-${game}.json`), { updated: today, b: out });
  return { game, builds: Object.keys(out).length, de: slugs.length };
}

const jobs = [
  ['nanoka-zzz', () => nanoka('zzz', 'zzz')],
  ['nanoka-wuwa', () => nanoka('wuwa', 'ww')],
  ['wuwa-db', wuwaDb],
  ['builds-wuwa', () => prydBuilds('wuwa')],
  ['builds-zzz', () => prydBuilds('zzz')],
  ['wuwa-art', wuwaArt],
  ['wuwa-full', wuwaFull],
  ['wuwa-wp-mats', wuwaWpMats],
  ['wuwa-mats', wuwaMats],
  ['prydwen-zzz', () => tiers('zzz', null, 'https://www.prydwen.gg/zenless/tier-list', '.custom-tier-list-zzz', 'Shiyu Defense e Deadly Assault')],
  ['prydwen-wuwa', () => tiers('wuwa', 'https://www.prydwen.gg/wuthering-waves/team-tier-list', 'https://www.prydwen.gg/wuthering-waves/tier-list', '.custom-tier-list-ww', 'Tower of Adversity')],
  ['prydwen-sp', () => tiers('sp', 'https://www.prydwen.gg/silver-palace/team-tier-list', 'https://www.prydwen.gg/silver-palace/tier-list', '.custom-tier-list-sp', 'Experimento Mental')],
  ['everness-sp', spEverness],
  ['everness-sp-build', spBuild],
  ['encore-inimigos', async () => eneImgs()],
  ['encore-abismo', async () => { const o = await abyssRaw(); await writeJSON(D('auto', 'abyss-raw.json'), o); await writeJSON(D('auto', 'abyss.json'), { updated: today, list: Object.entries(o.pages).map(([id, p]) => parseAbyss(id, p.text)).filter((a) => a.floors.length) }); return { paginas: Object.keys(o.pages).length }; }],
  ['prydwen-sp-icones', spIcons],
  ['silverpalacebuild', spbBuilds],
  ['sp-epifanias', spbEps],
  ['game-icons', gameIcons],
  ['event-imgs', eventImgs],
  ['mat-icons', matIcons],
  ['ic-imgs', icImgs],
  ['zzz-db', zzzDb],
];
let anyOk = false;
for (const [k, fn] of jobs) {
  try { const r = await fn(); mark(k, true, r); anyOk = true; log(k, 'ok', JSON.stringify(r)); }
  catch (e) { mark(k, false, { error: String(e).slice(0, 200) }); log(k, 'FALHOU', String(e).slice(0, 200)); }
}
if (anyOk) meta.updated = today;
await writeJSON(D('meta.json'), meta, true);
// run 1797977504
// run 1797977764

/* Banco de WuWa (armas, ecos, sets) + detalhes nas builds. Dados: data/auto/wuwa-db.json (robô, nanoka). */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nk=s=>String(s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9]/g,'');
let DB=null,bt='armas',q='',ty='all',rk='all',lim=60;
const TY2={1:'Espadão',2:'Espada',3:'Pistolas',4:'Manoplas',5:'Retificador'};
const TY={1:'Espada larga',2:'Espada',3:'Pistolas',4:'Manoplas',5:'Retificador'};
const SUB={ATK:'ATK%','Crit. DMG':'Dano CRIT','Crit. Rate':'Taxa CRIT','Energy Regen':'Recarga de energia',DEF:'DEF%',HP:'HP%'};
const CL={'':'', 'Overlord':'Overlord','Calamity':'Calamity','Elite':'Elite','Common':'Comum','Boss':'Boss'};
function prep(d){
  d.wm={};d.weapons.forEach(w=>{d.wm[nk(w.n)]=w});
  d.sl=Object.entries(d.sets).map(([id,s])=>({id,n:s.n,k:nk(s.n),e:s.e}));
  d.sm={};d.sl.forEach(s=>{d.sm[s.id]=s});
  DB=d;
}
fetch('/data/auto/wuwa-db.json'+(window.PGBUST||'')).then(r=>r.ok?r.json():null).then(d=>{if(d){prep(d);if(window.PG&&PG.st&&PG.gameById&&PG.gameById(PG.st().game)&&PG.gameById(PG.st().game).id==='wuwa')PG.render()}}).catch(()=>{});
const wimg=w=>`<img class="wdi" loading="lazy" src="/img/wuwa-db/w${w.id}.webp" alt="" onerror="this.style.visibility='hidden'">`;
const eimg=e=>`<img class="wdi" loading="lazy" src="/img/wuwa-db/e${e.id}.webp" alt="" onerror="this.style.visibility='hidden'">`;
const stars=n=>'★'.repeat(n);
function weaponCard(w){
  return `<details class="wdc r${w.r}"><summary>${wimg(w)}<div class="wdt"><b>${esc(w.n)}</b><span class="mut">${stars(w.r)} · ${TY[w.t]||''}${w.sub?' · '+esc(SUB[w.sub]||w.sub):''} · ATK base ${w.atk}</span></div></summary>
  <div class="wdb"><p><b>${esc(w.en)}</b></p><p>${esc(w.ef)}</p><p class="mut">Valores do R1 → R5.</p></div></details>`;
}
function echoCard(e){
  const gs=(e.g||[]).map(i=>DB.sm[i]).filter(Boolean);
  return `<details class="wdc"><summary>${eimg(e)}<div class="wdt"><b>${esc(e.n)}</b><span class="mut">${esc(CL[e.c]||e.c||'')}${gs.length?' · '+gs.map(s=>esc(s.n)).join(', '):''}</span></div></summary>
  <div class="wdb"><p>${esc(e.d||e.s)}</p></div></details>`;
}
function setCard(s){
  return `<details class="wdc"><summary><div class="wdt"><b>${esc(s.n)}</b><span class="mut">${esc((s.e['2']||'').slice(0,70))}</span></div></summary>
  <div class="wdb"><p><b>2 peças</b> — ${esc(s.e['2']||'')}</p><p><b>${s.e['3']?'3':'5'} peças</b> — ${esc(s.e['5']||s.e['3']||'')}</p></div></details>`;
}
function view(g){
  if(!DB)return '<p class="lead">Carregando o banco…</p>';
  const m=x=>!q||x.toLowerCase().includes(q);
  let items=[],card,tot=0;
  if(bt==='armas'){items=DB.weapons.filter(w=>m(w.n)&&(ty==='all'||String(w.t)===ty)&&(rk==='all'||String(w.r)===rk));card=weaponCard}
  else if(bt==='ecos'){items=DB.echoes.filter(e=>m(e.n)&&(ty==='all'||(ty==='boss'?(e.c==='Overlord'||e.c==='Calamity'):e.c===ty)));card=echoCard}
  else{items=DB.sl.filter(s=>m(s.n));card=setCard}
  tot=items.length;
  const tabs=[['armas','Armas'],['ecos','Ecos'],['sets','Sets de eco']].map(([k,l])=>`<button class="btn${bt===k?' on':''}" data-wdt="${k}">${l}</button>`).join('');
  const f=bt==='armas'?`<select id="wdty"><option value="all">Todos os tipos</option>${Object.entries(TY).map(([k,v])=>`<option value="${k}"${ty===k?' selected':''}>${v}</option>`).join('')}</select>
    <select id="wdrk"><option value="all">Todas as raridades</option>${[5,4,3,2,1].map(r=>`<option value="${r}"${rk===String(r)?' selected':''}>${r}★</option>`).join('')}</select>`
    :bt==='ecos'?`<select id="wdty"><option value="all">Todas as classes</option><option value="boss"${ty==='boss'?' selected':''}>Boss (Overlord/Calamity)</option>${['Elite','Common'].map(v=>`<option value="${v}"${ty===v?' selected':''}>${CL[v]}</option>`).join('')}</select>`:'';
  return `<p class="lead">Dados do jogo na versão ${esc(DB.version)} (atualizados pelo robô). Toque num item pra ver o efeito.</p>
  <div class="wdbar">${tabs}</div>
  <div class="wdf"><input id="wdq" type="search" placeholder="Buscar…" value="${esc(q)}">${f}</div>
  <p class="mut">${tot} resultado${tot===1?'':'s'}</p>
  <div class="wdg">${items.slice(0,lim).map(card).join('')}</div>
  ${tot>lim?`<button class="btn" data-wdmore>Mostrar mais</button>`:''}`;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-wdt]');if(t){bt=t.dataset.wdt;ty='all';rk='all';lim=60;PG.render();return}
  if(e.target.closest('[data-wdmore]')){lim+=60;PG.render()}
});
document.addEventListener('change',e=>{
  if(e.target.id==='wdty'){ty=e.target.value;lim=60;PG.render()}
  else if(e.target.id==='wdrk'){rk=e.target.value;lim=60;PG.render()}
});
document.addEventListener('input',e=>{
  if(e.target.id!=='wdq')return;q=e.target.value.trim().toLowerCase();lim=60;const p=e.target.selectionStart;PG.render();const n=document.getElementById('wdq');if(n){n.focus();n.setSelectionRange(p,p)}
});
// detalhes pras builds
function weaponDetail(name){
  if(!DB)return '';const w=DB.wm[nk(name)];if(!w)return '';
  return `<details class="wdc mini"><summary>${wimg(w)}<span><b>${esc(w.n)}</b> <span class="mut">${stars(w.r)} · ${esc(w.en)}</span></span></summary><div class="wdb"><p>${esc(w.ef)}</p></div></details>`;
}
function setDetail(str){
  if(!DB)return '';const k=nk(str),out=[];
  for(const s of DB.sl){if(k.includes(s.k)&&!out.includes(s))out.push(s)}
  return out.map(s=>`<details class="wdc mini"><summary><span><b>${esc(s.n)}</b></span></summary><div class="wdb"><p><b>2 peças</b> — ${esc(s.e['2']||'')}</p><p><b>${s.e['3']?'3':'5'} peças</b> — ${esc(s.e['5']||s.e['3']||'')}</p></div></details>`).join('');
}

// ---------- Aba Builds (estilo do Silver Palace) ----------
let wbf='mine';
const simg=(s,c='')=>`<img class="${c}" src="/img/wuwa-db/s${s.id}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
function setsIn(strs){const out=[];for(const t of strs){const k=nk(t);for(const s of DB.sl)if(k.includes(s.k)&&!out.includes(s))out.push(s)}return out}
function echoByName(str){
  if(!DB)return null;
  if(!DB.em){DB.em={};DB.echoes.forEach(e=>{DB.em[nk(e.n)]=e})}
  for(const part of String(str||'').split('/')){const e=DB.em[nk(part)];if(e)return e}return null;
}
window.wwBuildsView=function(g){
  if(!DB)return '<p class="mut">Carregando builds…</p>';
  const own=n=>{const c=g.chars.find(x=>x.n===n);return c&&PG.owned(g,c.id)};
  let names=Object.keys(g.b).sort((a,b)=>(own(b)?1:0)-(own(a)?1:0));
  const nMine=names.filter(own).length;
  if(wbf==='mine'&&nMine)names=names.filter(own);
  const none=g.bmiss||[];
  const card=n=>{
    const c=g.chars.find(x=>x.n===n),b=g.b[n];if(!c)return '';
    const ws=b.w.map(w=>({sig:/assinatura/i.test(w),n:w.replace(/\s*\(.*?\)/g,'').trim()})).map(w=>({...w,d:DB.wm[nk(w.n)]}));
    const w0=ws[0],rest=ws.slice(1);
    const sets=setsIn(b.set),eco=echoByName(b.x);
    const sk=(b.sk||[]).map(k=>PG.skName(g,k)).join(' › ');
    return `<article class="bc" data-info="${c.id}" role="button" tabindex="0" style="--ec:${PG.elCol(g,c)}" aria-label="Build de ${esc(n)}">
    <header>${PG.CARDIMG(g,c)?`<img class="bust" src="${PG.CARDIMG(g,c)}" alt="">`:''}<div><h3>${esc(n)}</h3><span class="bmeta">${PG.elIco(g,c.e,'')}${esc(c.s||'')}</span></div>${own(n)?'':'<span class="pill">Não tem</span>'}</header>
    <div class="brow"><div class="bitem big">${w0.d?wimg(w0.d).replace('class="wdi"','class="mot r'+w0.d.r+'"'):'<span class="noimg mot"></span>'}<div><span class="lab">Arma${w0.sig?' · assinatura':''}</span><b>${esc(w0.n)}</b>${rest.length?`<span class="sm">ou ${esc(rest.map(x=>x.n).join(', '))}</span>`:''}</div></div></div>
    <div class="brow"><div class="bitem">${sets.length?`<span class="wset">${sets.slice(0,3).map(s=>simg(s)).join('')}</span>`:'<span class="noimg sq"></span>'}<div><span class="lab">Set de ecos</span><b>${esc(sets.length?sets.map(s=>s.n).join(' + '):b.set.join(' / '))}</b></div></div></div>
    <div class="brow two">
      ${eco?`<div class="bitem">${eimg(eco).replace('class="wdi"','class="sq"')}<div><span class="lab">${esc(g.bl.x||'Echo principal')}</span><b>${esc(eco.n)}</b></div></div>`:(b.x?`<div class="bitem"><div><span class="lab">Echo principal</span><b>${esc(b.x)}</b></div></div>`:'')}
      <div class="bitem"><div><span class="lab">Atributo principal</span><b>${esc(b.main)}</b></div></div>
    </div>
    <div class="bfoot"><div><span class="lab">Substats</span><b class="wsub">${esc(b.sub)}</b></div><div><span class="lab">Skills</span><span class="wsk">${esc(sk)}</span></div></div>
    </article>`};
  return `<div class="bhead"><p class="lead">Toque num personagem pra ver a ficha. Builds do Prydwen.</p>
  <div class="bctl"><div class="seg" role="group"><button data-wbf="mine" aria-pressed="${wbf==='mine'}">Os meus (${nMine})</button><button data-wbf="all" aria-pressed="${wbf==='all'}">Todos (${Object.keys(g.b).length})</button></div></div></div>
  <div class="bgrid">${names.map(card).join('')}</div>
  ${none.length?`<p class="note">Sem build publicada ainda: ${none.map(esc).join(', ')}.</p>`:''}`;
};
document.addEventListener('click',e=>{const f=e.target.closest('[data-wbf]');if(f){wbf=f.dataset.wbf;PG.render()}});


// ---------- Página do personagem (estilo Silver Palace) ----------
let KW=null;const loadKW=()=>KW||(KW=fetch('/data/auto/kits-wuwa.json').then(r=>r.ok?r.json():{}).catch(()=>({})));
const tidy=t=>esc(String(t||'').replace(/\{[^}]*\}/g,'')).replace(/\n/g,'<br>');
window.openWWPage=async function(g,c){
  const [kits]=await Promise.all([loadKW()]);const k=kits[c.id]||null,b=g.b[c.n],ct=PG.ctier(g,c.n),has=PG.owned(g,c.id);
  const art=`/img/wuwa-full/${c.id}.webp`,col=PG.elCol(g,c);
  const teams=PG.teamPool(g).filter(t=>t.slots.some(s=>s.includes(c.n))).sort((a,b)=>PG.TORD(a.tier)-PG.TORD(b.tier));
  let build='';
  if(b&&DB){
    const ws=b.w.map(w=>({sig:/assinatura/i.test(w),n:w.replace(/\s*\(.*?\)/g,'').trim()})).map(w=>({...w,d:DB.wm[nk(w.n)]}));
    const sets=setsIn(b.set),eco=echoByName(b.x);
    build=`<section id="ww-build"><h2>Build</h2>
    <div class="wpb"><div class="wpc"><span class="lab">Armas</span>${ws.map((w,i)=>`<div class="bitem${i?'':' big'}">${w.d?wimg(w.d).replace('class="wdi"','class="mot r'+w.d.r+'"'):'<span class="noimg mot"></span>'}<div><b>${esc(w.n)}</b><span class="sm">${i?'Alternativa':(w.sig?'Assinatura · melhor':'Melhor')}${w.d&&w.d.tp?' · '+esc(w.d.tp):''}</span></div></div>`).join('')}</div>
    <div class="wpc"><span class="lab">Set de ecos</span>${sets.length?sets.map(s=>`<div class="bitem">${simg(s,'sq')}<div><b>${esc(s.n)}</b></div></div>`).join(''):`<b>${esc(b.set.join(' / '))}</b>`}
    ${eco?`<span class="lab">${esc(g.bl.x||'Echo principal')}</span><div class="bitem">${eimg(eco).replace('class="wdi"','class="sq"')}<div><b>${esc(eco.n)}</b></div></div>`:''}</div>
    <div class="wpc"><span class="lab">Atributo principal</span><b>${esc(b.main)}</b><span class="lab">Substats</span><b class="wsub">${esc(b.sub)}</b></div></div>
    ${(b.sk||[]).length?`<div class="spprio"><span class="lab">Upar skills nessa ordem</span><ol>${b.sk.map((x,i)=>`<li><span class="noimg n">${i+1}</span><span>${esc(PG.skName(g,x))}</span></li>`).join('')}</ol></div>`:''}
    ${b.src?`<p class="note">Fonte: <a href="${esc(b.src)}" target="_blank" rel="noopener">Prydwen</a></p>`:''}</section>`;
  }
  const myE=window.wwMyEchoes(g,c.n);
  if(myE)build=build?build.replace(/<\/section>$/,myE+'</section>'):`<section id="ww-build"><h2>Build</h2>${myE}</section>`;
  const kit=k&&k.sk&&k.sk.length?`<section id="ww-kit"><h2>Habilidades</h2>${k.bio?`<p class="note">${tidy(k.bio.split('\n')[0])}</p>`:''}${k.sk.map(([n,d])=>`<details class="wdd"><summary>${esc(n)}</summary><p>${tidy(d)}</p></details>`).join('')}${k.ch&&k.ch.length?`<h3>Sequências</h3>${k.ch.map((x,i)=>`<details class="wdd"><summary>S${i+1}${Array.isArray(x)?' · '+esc(x[0]):''}</summary><p>${tidy(Array.isArray(x)?x[1]:x)}</p></details>`).join('')}`:''}</section>`:'';
  const tm=`<section id="ww-times"><h2>Times</h2>${PG.bestTeamHTML(g,c)}<div class="tlist">${teams.map(t=>PG.teamRow(g,PG.resolve(g,t,new Set(),false,c.n))).join('')}</div></section>`;
  let el=document.getElementById('spp');if(!el){el=document.createElement('div');el.id='spp';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
  el.innerHTML=`<div class="spp-bar"><button class="back" data-spclose>‹ Voltar</button><nav>${build?'<a href="#ww-build">Build</a>':''}${kit?'<a href="#ww-kit">Habilidades</a>':''}${tm?'<a href="#ww-times">Times</a>':''}</nav><button class="own ${has?'on':''}" data-wwown="${c.id}">${has?'Na sua conta':'Marcar como meu'}</button></div>
  <div class="spp-in"><header class="sph" style="--ec:${col}"><div class="sph-art"><img src="${art}" alt="" onerror="this.onerror=null;this.src='/img/wuwa-art/${c.id}.webp'"></div>
  <div class="sph-txt"><h1>${esc(c.n)}</h1><div class="sph-chips"><span class="chip">${PG.elIco(g,c.e,'')}${esc((g.el[c.e]||[c.e])[0])}</span>${c.s?`<span class="chip">${esc(c.s)}</span>`:''}<span class="chip">${esc(g.rlabel[c.r]||c.r)}</span>${ct?`<span class="chip tierc"><span class="tier t${String(PG.TORD(ct.tier)).replace('.','_')}">${esc(ct.tier)}</span>${esc(ct.role)}</span>`:''}</div></div></header>
  ${build}${kit}${tm}<p class="note">Textos do jogo em inglês · dados do Prydwen e Nanoka.</p></div>`;
  el._cur=[g,c];el.hidden=false;el.scrollTop=0;document.body.style.overflow='hidden';el.querySelector('.back').focus();
};
document.addEventListener('click',e=>{const o=e.target.closest('[data-wwown]');if(!o)return;const g=PG.gameById('wuwa'),id=o.dataset.wwown,arr=(PG.st().own.wuwa=PG.st().own.wuwa||[]),i=arr.indexOf(id);i<0?arr.push(id):arr.splice(i,1);PG.save();PG.render();window.openWWPage(g,g.chars.find(x=>x.id===id))});


// ---------- Ecos equipados de um personagem ----------
const nz=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'').replace(/[l1]/g,'i');
const isChar=(by,n)=>{const a=nz(by),b=nz(n);if(a===b)return true;if(/guardia/.test(nz(by).replace(/i/g,'i'))&&/costa/.test(a)&&b===nz('Shorekeeper'))return true;return false};
window.wwMyEchoes=function(g,n){
  const D=(PG.st().ecos||{}).wuwa;if(!D||!D.list)return '';
  const L=D.list.filter(e=>e.by&&isChar(e.by,n));
  if(!L.length)return `<h3>Ecos equipados</h3><p class="note">${D.list.length?'Nenhum eco equipado nesse personagem no último scan.':''}</p>`;
  return `<h3>Ecos equipados <span class="mut">${L.length}</span></h3><div class="ecl">${L.map(ecoRow).join('')}</div>`;
};


window.wwWeapon=name=>DB?DB.wm[nk(String(name||'').replace(/\(.*?\)/g,''))]||null:null;
window.wwWeapons=type=>DB?DB.weapons.filter(x=>!type||nk(TY2[x.t])===nk(type)).slice().sort((a,b)=>b.r-a.r||a.n.localeCompare(b.n)):[];
window.wwWeaponSub=w=>SUB[w.sub]||w.sub||'';
window.wwWr=name=>{if(!DB)return 0;const x=DB.wm[nk(String(name||'').replace(/\(.*?\)/g,''))];return x?x.r:0};
// Confere os ecos equipados do personagem com a build (set e atributo principal). Só avisa quando tem certeza.
const ELM={electro:/electro|elet|raio/i,glacio:/glacio|gelo/i,fusion:/fusion|fus[aã]o|fogo/i,aero:/aero|vento/i,spectro:/spectro|espectro/i,havoc:/havoc|devast|caos/i};
function mainOk(tok,lab,val){
  const t=tok.trim().toLowerCase(),pct=/%/.test(val);
  if(/crit/.test(t))return /crit/i.test(lab);
  for(const k in ELM)if(t.includes(k))return ELM[k].test(lab);
  if(/^er\b|recarga|energy/.test(t))return /recarga|energy|regen/i.test(lab);
  if(/heal|cura/.test(t))return /cura|heal/i.test(lab);
  if(/atk|atq/.test(t))return /atq|atk|ataque/i.test(lab)&&pct;
  if(/hp/.test(t))return /\bhp\b|vida/i.test(lab)&&pct;
  if(/def/.test(t))return /\bdef/i.test(lab)&&pct;
  return null;
}
window.wwEchoCheck=function(g,c){
  const E=((PG.st().ecos||{}).wuwa||{}).list;if(!E||!E.length||!DB)return null;
  const b=g.b[c.n];if(!b)return [];
  const mine=E.filter(e=>e.by&&isChar(e.by,c.n)),out=[];
  if(!mine.length)return null;
  if(mine.length<5)out.push(`só ${mine.length} de 5 slots de eco equipados`);
  const sets=setsIn(b.set||[]);
  if(sets.length){const ids=sets.map(s=>+s.id);let fit=0,known=0;
    for(const e of mine){const d=echoByName(e.n);if(!d||!d.g)continue;known++;if(d.g.some(x=>ids.includes(x)))fit++}
    if(known>=3&&fit<2)out.push(`quase nenhum eco fecha o set da build (${sets.map(s=>s.n).join(' / ')})`)}
  const parts=String(b.main||'').split('/').map(s=>s.trim()).filter(Boolean);
  if(parts.length){for(const e of mine){const m=(e.stats||[])[0];if(!m||!e.cost)continue;
    let toks=parts.length===3?[parts[e.cost===4?0:e.cost===3?1:2]]:parts;
    if(e.cost===1&&parts.length===3&&/ATK|HP|DEF/i.test(parts[2])===false)continue;
    const r=toks.map(t=>mainOk(t,m[0],m[1]));
    if(r.every(x=>x===false))out.push(`${e.n||'eco'} (custo ${e.cost}) tem ${m[0]} como principal; a build pede ${toks.join(' / ')}`)}}
  return out;
};
// ---------- Resumo da conta em texto, pra colar no chat ----------
window.wwSummaryText=function(g){
  const st=PG.st(),plan=(st.plan||{}).wuwa||{},own=new Set((st.own||{}).wuwa||[]),E=((st.ecos||{}).wuwa||{}),list=E.list||[],B=g.bl;
  const has=g.chars.filter(c=>own.has(c.id)),el=c=>(g.el[c.e]||[c.e])[0]+(c.s?', '+c.s:'');
  const sk=o=>B.skills.map(([k])=>(o.s||{})[k]||1).join('/');
  const eco=e=>`${e.n||'?'} (custo ${e.cost||'?'}, +${e.lv==null?'?':e.lv}): ${(e.stats||[]).map(([l,v])=>`${l} ${v}`).join(', ')||'sem atributos lidos'}`;
  const L=[`Wuthering Waves — minha conta (${new Date().toLocaleDateString('pt-BR')})`,'',
    `Personagens (nível · ${B.wl} · skills ${B.skills.map(x=>x[1]).join('/')} · meta · ecos equipados):`];
  const rank=c=>plan[c.id]?0:1;
  for(const c of has.slice().sort((a,b)=>rank(a)-rank(b)||(plan[b.id]?plan[b.id].c.lv:0)-(plan[a.id]?plan[a.id].c.lv:0))){
    const p=plan[c.id],ec=list.filter(e=>e.by&&isChar(e.by,c.n)),t=[];
    if(p){t.push(`Nv ${p.c.lv}/${B.lvmax}`,`${B.wl} Nv ${p.c.wp}`,`skills ${sk(p.c)}`,`meta Nv ${p.t.lv}, ${B.wl} ${p.t.wp}, skills ${sk(p.t)}`)}else t.push('níveis não registrados');
    if(list.length&&(p||ec.length))t.push(ec.length?`${ec.length} eco${ec.length>1?"s":""} equipado${ec.length>1?"s":""}`:'nenhum eco equipado no último scan');
    L.push(`- ${c.n} [${el(c)}]: ${t.join(' · ')}`,...ec.map(e=>`    · ${eco(e)}`))}
  if(!has.length)L.push('Nenhum personagem marcado.');
  const free=list.filter(e=>!e.by);
  L.push('',list.length?`Ecos lidos${E.when?` em ${E.when}`:''}: ${list.length}, sendo ${free.length} sem dono.`:'Ecos: nenhum scan importado.');
  const no=g.chars.filter(c=>!own.has(c.id)&&!c.new).map(c=>c.n);if(no.length)L.push('','Não tenho: '+no.join(', '));
  return L.join('\n');
};

// ---------- Meus ecos (importados do scanner) ----------
let ecF={q:'',cost:'all',who:'all'};
const ST=()=>{const st=PG.st();st.ecos=st.ecos||{};return st.ecos};
function ecoRow(e){
  const m=(e.stats||[]).slice(0,2),sub=(e.stats||[]).slice(2);
  return `<div class="ecr"><div class="ecn"><b>${esc(e.n||'?')}</b><span class="pill">+${e.lv==null?'?':e.lv}</span><span class="pill">custo ${e.cost||'?'}</span></div>
  <div class="ecs">${m.map(([l,v])=>`<span class="ecm"><em>${esc(l)}</em> ${esc(v)}</span>`).join('')}${sub.map(([l,v])=>`<span class="ecu"><em>${esc(l)}</em> ${esc(v)}</span>`).join('')}</div></div>`;
}
window.wwEcosView=function(g){
  const D=ST().wuwa;
  if(!D||!D.list||!D.list.length)return '<p class="lead">Nenhum eco importado ainda.</p><p class="note">Rode o scanner do Wuthering Waves em "Ecos (bolsa)" (F11) e cole o resultado aqui (Ctrl+V, em qualquer aba do WuWa).</p>';
  const L=D.list,q=ecF.q;
  const ok=e=>(!q||(e.n||'').toLowerCase().includes(q)||(e.by||'').toLowerCase().includes(q)||(e.stats||[]).some(s=>s[0].toLowerCase().includes(q)))&&(ecF.cost==='all'||String(e.cost)===ecF.cost);
  const by={};L.filter(ok).forEach(e=>{const k=e.by||'';(by[k]=by[k]||[]).push(e)});
  const names=Object.keys(by).filter(k=>k).sort((a,b)=>by[b].length-by[a].length);
  const eq=L.filter(e=>e.by).length;
  const chip=(k,l)=>`<button class="btn${ecF.cost===k?' on':''}" data-ecc="${k}">${l}</button>`;
  const sect=(k)=>{const c=k&&g.chars.find(x=>x.n===k);const im=c&&PG.CARDIMG(g,c);
    return `<section class="ecg"><header>${k?`<span class="rcp sm" ${c?`data-info="${c.id}" role="button"`:''}>${im?`<img src="${im}" alt="">`:''}</span><h3>${esc(k)} <span class="mut">${by[k].length} eco${by[k].length>1?'s':''}</span></h3>`:`<h3>Sem dono <span class="mut">${by[k].length}</span></h3>`}</header>${by[k].map(ecoRow).join('')}</section>`};
  return `<p class="lead">${L.length} ecos lidos${D.when?' em '+esc(D.when):''}. ${eq} estão equipados em personagens.</p>
  <div class="wdf"><input id="ecq" type="search" placeholder="Buscar eco, personagem ou atributo…" value="${esc(q)}">${chip('all','Todos')}${chip('4','Custo 4')}${chip('3','Custo 3')}${chip('1','Custo 1')}</div>
  <div class="ecl">${names.map(sect).join('')}${by['']?sect(''):''}</div>`;
};
document.addEventListener('click',e=>{const c=e.target.closest('[data-ecc]');if(c){ecF.cost=c.dataset.ecc;PG.render()}});
document.addEventListener('input',e=>{if(e.target.id!=='ecq')return;ecF.q=e.target.value.trim().toLowerCase();const p=e.target.selectionStart;PG.render();const n=document.getElementById('ecq');if(n){n.focus();n.setSelectionRange(p,p)}});
window.wwBancoView=view;window.wwWeaponDetail=weaponDetail;window.wwSetDetail=setDetail;
})();

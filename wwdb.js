/* Banco de WuWa (armas, ecos, sets) + detalhes nas builds. Dados: data/auto/wuwa-db.json (robô, nanoka). */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nk=s=>String(s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z0-9]/g,'');
let DB=null,bt='armas',q='',ty='all',rk='all',lim=60;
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
window.wwBancoView=view;window.wwWeaponDetail=weaponDetail;window.wwSetDetail=setDetail;
})();

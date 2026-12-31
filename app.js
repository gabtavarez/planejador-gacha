{
const G=window.GDATA, ICON=window.GICONS;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='gacha-planner-v1';
let st;try{st=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(!st)st={game:'all',tab:'conta',own:{}};if(st.game!=='all'&&!window.GDATA.games.some(g=>g.id===st.game))st.game='all';if(!st.tab)st.tab='conta';
for(const g of G.games)if(!st.own[g.id])st.own[g.id]=[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}try{window.PGAuth&&PGAuth.changed(st)}catch(e){}};
const gameById=id=>G.games.find(g=>g.id===id);
const owned=(g,id)=>st.own[g.id].includes(id);
const byName=(g,n)=>g.chars.find(c=>c.n.toLowerCase()===n.toLowerCase());
const hasName=(g,n)=>{if(g.always.includes(n))return true;const c=byName(g,n);return c?owned(g,c.id):false};
const elIco=(g,e,cls='eli')=>{const u=window.GEL&&GEL[g.id]&&GEL[g.id][e];return u?`<img class="${cls}" src="${u}" alt="">`:''};
const pic=(g,c,col)=>{const im=c&&ICON[g.id]&&ICON[g.id][c.id];return `<span class="pic" style="background:color-mix(in oklab,${col||'#777'} 34%,var(--card2))">${im?`<img src="${im}" alt="" loading="lazy" decoding="async">`:esc((c?c.n:'?')[0])}${c?`<span class="elb">${elIco(g,c.e,'')}</span>`:''}</span>`};
const elCol=(g,c)=>(g.el[c.e]||['', '#555'])[1];

const ACC={zzz:'#f0c04a',wuwa:'#5fc4b3',sp:'#d4b06a',ic:'#b58cf0'};const accOf=g=>ACC[g.id]||g.acc;
function setAcc(){const g=gameById(st.game);document.documentElement.style.setProperty('--acc',g?accOf(g):'#d4b06a')}
const lead3=g=>{const t=g.teams.find(t=>t.now)||g.teams[0];return t.m.map(n=>byName(g,n)).filter(Boolean).slice(0,3)};
const emb=g=>`<span class="emb" style="--c:${g.acc}" aria-hidden="true">${esc(g.mono)}</span>`;
const imgOf=(g,c)=>c&&ICON[g.id]&&ICON[g.id][c.id]?`<img src="${ICON[g.id][c.id]}" alt="">`:'';
const TABS=g=>[['conta',g.id==='sp'?'Meus personagens':'Minha conta'],...(g.id==='wuwa'?[['ecos','Meus ecos']]:[]),['meu','Meu plano'],['plano','Planejador'],...(g.id==='sp'||g.id==='wuwa'||g.id==='zzz'?[['inv','Inventário']]:[]),['builds','Builds'],...(window.GDB&&GDB[g.id]&&g.id!=='sp'&&g.id!=='wuwa'?[['itens','Itens']]:[]),['ascensao','Guia de ascensão'],['pulls','Pulls'],['eventos',g.id==='sp'?'Eventos':'Resets'],['times','Times'],...(g.id==='ic'||g.id==='sp'||g.id==='wuwa'?[['tier','Tier list']]:[]),...(g.id==='sp'||g.id==='wuwa'?[['banco','Banco']]:[])];
const NAVG=[['Conta',['conta','ecos','meu','inv']],['Planejar',['plano','pulls','eventos','ascensao']],['Consultar',['builds','times','tier','banco','itens']]];
const SVG=p=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const NICO={eventos:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7 14h4M13 17h4"/>',conta:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',meu:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5L7.5 17"/>',plano:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',inv:'<path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16Z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/>',builds:'<path d="M14.5 4.5 19.5 9.5 9 20H4v-5Z"/><path d="m12.5 6.5 5 5"/>',itens:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',ascensao:'<path d="M4 20h5v-5h5v-5h6"/><path d="m16 6 4 4-4 0"/>',pulls:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.8 6.7 19.4l1.2-6L3.4 9.3l6-.7Z"/>',times:'<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9" r="3"/><path d="M2.5 20c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5M11.5 18.5c.9-2.3 2.7-3.5 5-3.5 2.5 0 4.4 1.7 5 5"/>',banco:'<path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3Z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',all:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'};
let railMin=(()=>{try{return localStorage.getItem('pg-rail')==='min'}catch(e){return false}})();
const GINI={zzz:'ZZZ',wuwa:'WW',sp:'SP',ic:'IC'};
const meChip=()=>window.PGAuth?PGAuth.chip():'';
function rail(g){
  const tabs=g?TABS(g):[],has=k=>tabs.some(t=>t[0]===k),lab=k=>(tabs.find(t=>t[0]===k)||[])[1];
  return `<aside class="rail ${railMin?'min':''}"><div class="rtop"><div class="brand">${railMin?'<span class="mono">P</span>':'Planejador<small>Contas gacha</small>'}</div>
  <button class="rtog" data-railtog type="button" aria-label="${railMin?'Abrir barra lateral':'Recolher barra lateral'}" title="${railMin?'Abrir barra lateral':'Recolher barra lateral'}" aria-expanded="${!railMin}">${SVG(railMin?'<path d="m9 6 6 6-6 6"/>':'<path d="m15 6-6 6 6 6"/>')}</button></div>
  ${meChip()}<button class="srch-btn" data-search type="button" aria-label="Buscar (Ctrl+K)" title="Buscar (Ctrl+K)">${SVG(NICO.search)}<span class="rl">Buscar</span><kbd>Ctrl K</kbd></button>
  <nav class="rgroup" aria-label="Jogo"><button class="gbtn back" data-g="all" type="button" title="Voltar à tela inicial"><i class="gi">${SVG('<path d="m15 6-6 6 6 6"/>')}</i><span class="rl">Todos os jogos</span><em></em></button>
  ${g?`<div class="gcur" style="--c:${accOf(g)}"><i class="gi gt gimg"><img src="/img/game/${g.id}.webp?v=1" alt="" onerror="this.parentNode.classList.remove('gimg');this.replaceWith(document.createTextNode('${GINI[g.id]||''}'))"></i><span class="rl">${esc(g.name)}</span></div>`:''}</nav>
  ${g?NAVG.map(([gn,ks])=>{const L=ks.filter(has);return L.length?`<nav class="nav rgroup" role="tablist" aria-label="${gn}"><span>${gn}</span>${L.map(k=>`<button role="tab" data-t="${k}" aria-selected="${st.tab===k}" title="${esc(lab(k))}">${SVG(NICO[k]||NICO.itens)}<span class="rl">${esc(lab(k))}</span></button>`).join('')}</nav>`:''}).join(''):''}
  <div class="rfoot"><p>Dados de ${fmtDate(G.meta.updated)}. Atualizam sozinhos todo dia.</p><p>Fontes: Prydwen, SilverPalaceBuild, nanoka.cc, SP Everness.</p><p><button class="lnk" data-export>Exportar</button> · <button class="lnk" data-import>Importar</button> · <button class="lnk" data-lang title="PT / EN">${window.LANG==='en'?'PT':'EN'}</button></p></div></aside>`;
}
function pageHead(g){
  const t=g.teams.find(t=>t.now)||g.teams[0],miss=teamStatus(g,t),np=nextPull(g);
  return `<header class="ph"><div><h1>${esc(g.name)}</h1><p class="facts">
  <span><b>${st.own[g.id].length}</b> de ${g.chars.length} personagens</span>
  <span>Próximo pull: <b>${np?esc(np.c):'nenhum'}</b></span>
  <span class="${miss.length?'bad':'ok'}">Time principal: <b>${miss.length?'falta '+miss.length:'completo'}</b></span></p></div>
  <div class="phr">${g.id==='sp'?'<a class="refresh dl" href="https://github.com/gabtavarez/planejador-gacha/releases/download/scanner-latest/Gacha-Scanner.exe" title="Baixa a versão mais recente do SP Scanner (Windows). Ele se atualiza sozinho depois.">Baixar scanner</a>':''}<button class="refresh" data-refresh title="Buscar os dados mais recentes">Atualizar</button></div></header>`;
}
function shell(g,inner){
  const tab=TABS(g).find(x=>x[0]===st.tab)||TABS(g)[0];
  return `<div class="app ${railMin?'rmin':''}">${rail(g)}<main class="page">${pageHead(g)}<h2 class="tt">${esc(tab[1])}</h2>${inner}</main></div>`;
}
function teamStatus(g,t){const miss=t.m.filter(n=>!hasName(g,n));return miss}
function teamCard(g,t){
  const miss=teamStatus(g,t);
  return `<article class="team ${miss.length?'':'full'}"><header class="th"><h3>${esc(t.name)}</h3>${miss.length?`<span class="pill miss">Falta ${miss.length}</span>`:'<span class="pill ok">Completo</span>'}</header>
  <div class="mem">${t.m.map(n=>{const c=byName(g,n);const has=hasName(g,n);return `<div class="mini ${has?'':'no'}" style="--ec:${c?elCol(g,c):'#666'}">${pic(g,c,c?elCol(g,c):'#666')}<span class="mn">${esc(n)}</span>${c&&c.s?`<span class="mr">${esc(c.s)}</span>`:''}</div>`}).join('')}</div>
  <p class="tn">${esc(t.note)}</p>
  ${t.src&&t.src.length?`<div class="srcs">${t.src.map(s=>`<span>${esc(s)}</span>`).join('')}</div>`:''}</article>`;
}
const pullGone=p=>{if(!p.until)return false;const d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return p.until<t};
function nextPull(g){return g.pulls.find(p=>p.dec!=='Pular'&&!pullGone(p)&&!(byName(g,p.c)&&owned(g,byName(g,p.c).id)))}

function viewAll(){
  return `<div class="app home"><main class="page">
  <header class="ph hometop" style="grid-template-columns:1fr auto auto auto"><div><h1>Planejador gacha</h1><p class="facts"><span>Escolha um jogo pra marcar o elenco, planejar upgrades e decidir os próximos pulls.</span></p></div>${meChip()}<button class="srch-btn" data-search type="button" aria-label="Buscar (Ctrl+K)">${SVG(NICO.search)}<span class="rl">Buscar</span><kbd>Ctrl K</kbd></button><button class="lnk" data-lang title="PT / EN" style="margin-left:10px">${window.LANG==='en'?'PT':'EN'}</button></header>
  <div class="accts">${G.games.map(g=>{const np=nextPull(g);const t=g.teams.find(t=>t.now)||g.teams[0];const miss=teamStatus(g,t);
  return `<button class="acct" data-g="${g.id}" style="--c:${accOf(g)}">
  <div><h2>${esc(g.name)}</h2><div class="sub">${st.own[g.id].length} de ${g.chars.length} personagens na conta</div></div>
  <div class="strip">${lead3(g).map(c=>`<span>${imgOf(g,c)}</span>`).join('')}</div>
  <dl><dt>Próximo pull</dt><dd>${np?esc(np.c)+' <span class="mut">'+esc(np.win)+'</span>':'Nenhum pendente'}</dd><dt>Time principal</dt><dd>${miss.length?'Falta '+miss.map(esc).join(', '):'Completo'}</dd></dl>
  <span class="open">Abrir</span></button>`}).join('')}</div>
  ${window.pgAllResets?window.pgAllResets():''}
  <p class="note">As marcações ficam salvas só neste navegador.</p></main></div>`;
}

let q='',filt='all',fel='all',frar='all',sortBy='def',frole='all';
const TCOL={'T0':'#ff5c8a','T0.5':'#ff8a3d','T1':'#f2c94c','T1.5':'#b58cff','T2':'#5aa9ff','T3':'#4fd1c5','T4':'#8a93a6','T5':'#8a93a6'};
const CARDIMG=(g,c)=>g.id==='sp'?`/img/card/sp/${c.id}.webp?v=2`:(ICON[g.id]&&ICON[g.id][c.id])||'';
let GALV=false;
function gcard(g,c,r){
  const own=owned(g,c.id),col=elCol(g,c),ct=ctier(g,c.n),tc=ct?(TCOL[ct.tier]||'#8a93a6'):null,fb=(ICON[g.id]&&ICON[g.id][c.id])||'';
  const sp=g.id==='sp'||GALV;
  const inner=`<span class="gc-art">${CARDIMG(g,c)?`<img src="${CARDIMG(g,c)}" alt="" loading="lazy" decoding="async"${fb&&sp?` onerror="this.onerror=null;this.src='${fb}';this.classList.add('fb')"`:''}>`:''}</span>
    ${ct?`<span class="gc-tier" style="--tc:${tc}" title="Tier ${esc(ct.tier)} (Prydwen)">${esc(ct.tier)}</span>`:''}
    <span class="gc-rk">${esc(g.rshort[r]||r)}</span>
    <span class="gc-foot"><span class="gc-meta">${elIco(g,c.e)}${esc(c.s||(g.el[c.e]||[c.e])[0])}</span><span class="gc-nm" style="--fs:${Math.max(...c.n.split(' ').map(w=>w.length))>9?17:c.n.length>12?19:22}px">${esc(c.n)}</span>${c.new?'<span class="pill free">em breve</span>':''}</span>`;
  return sp
    ?`<div class="gc" data-info="${c.id}" role="button" tabindex="0" aria-pressed="${own}" aria-label="Abrir ${esc(c.n)}" style="--ec:${col}"><span class="otog" data-otog="${c.id}" role="button" tabindex="0" aria-label="${own?'Tirar da conta':'Marcar como meu'}" title="${own?'Na sua conta':'Marcar como meu'}">${own?'✓':'+'}</span>${inner}<span class="gc-go" aria-hidden="true">↗</span></div>`
    :`<button class="gc" data-id="${c.id}" aria-pressed="${own}" style="--ec:${col}"><span class="info" data-info="${c.id}" role="button" tabindex="0" aria-label="Ficha de ${esc(c.n)}" title="Ver ficha">↗</span><span class="gc-own" aria-hidden="true">✓</span>${inner}</button>`;
}
function viewConta(g,gal){
  GALV=!!gal;try{return viewContaX(g,gal)}finally{GALV=false}
}
function viewContaX(g,gal){
  const SORT={def:null,new:(a,b)=>b.o-a.o,old:(a,b)=>a.o-b.o,az:(a,b)=>a.n.localeCompare(b.n),za:(a,b)=>b.n.localeCompare(a.n)};
  const list=g.chars.filter(c=>{const t=(c.n+' '+c.e+' '+(c.s||'')).toLowerCase();if(q&&!t.includes(q))return false;if(fel!=='all'&&c.e!==fel)return false;if(frar!=='all'&&c.r!==frar)return false;if(frole!=='all'&&c.s!==frole)return false;if(filt==='own')return owned(g,c.id);if(filt==='miss')return !owned(g,c.id);return true});
  if(SORT[sortBy])list.sort(SORT[sortBy]);
  const groups=[...new Set(g.chars.map(c=>c.r))];
  return `<p class="lead">${gal?'Toque num personagem pra abrir a build completa. O + marca quem você tem.':'Toque nos personagens que você tem. Pulls e times se ajustam na hora.'} ${g.always.length?esc(g.always.join(', '))+' já conta como seu.':''}</p>
  <div class="tools"><input id="q" type="search" placeholder="Buscar nome, elemento ou função" value="${esc(q)}" aria-label="Buscar">
  <div class="seg" role="group" aria-label="Mostrar">${['all:Todos','own:Tenho','miss:Não tenho'].map(x=>{const[k,v]=x.split(':');return `<button data-f="${k}" aria-pressed="${filt===k}">${v}</button>`}).join('')}</div>
  <select id="frar" aria-label="Raridade"><option value="all">Todas as raridades</option>${groups.map(r=>`<option value="${esc(r)}" ${frar===r?'selected':''}>${esc(g.rlabel[r]||r)}</option>`).join('')}</select>
  <select id="sort" aria-label="Ordenar"><option value="def" ${sortBy==='def'?'selected':''}>Ordem padrão</option><option value="new" ${sortBy==='new'?'selected':''}>Mais recentes</option><option value="old" ${sortBy==='old'?'selected':''}>Mais antigos</option><option value="az" ${sortBy==='az'?'selected':''}>A → Z</option><option value="za" ${sortBy==='za'?'selected':''}>Z → A</option></select>
  <button id="copy">Copiar lista</button><span id="msg" class="mut" role="status"></span></div>
  <div class="elrow" role="group" aria-label="Filtrar por elemento"><button data-fel="all" aria-pressed="${fel==='all'}">Todos</button>${Object.keys(g.el).map(k=>`<button data-fel="${esc(k)}" aria-pressed="${fel===k}" style="--ec:${g.el[k][1]}">${elIco(g,k)}${esc(g.el[k][0])}</button>`).join('')}</div>
  ${(()=>{const rs=[...new Set(g.chars.map(c=>c.s).filter(Boolean))].sort();return rs.length>1?`<div class="elrow rolerow" role="group" aria-label="Filtrar por função"><span class="rl">Função</span><button data-frole="all" aria-pressed="${frole==='all'}">Todas</button>${rs.map(r=>`<button data-frole="${esc(r)}" aria-pressed="${frole===r}">${esc(r)} <em>${g.chars.filter(c=>c.s===r).length}</em></button>`).join('')}</div>`:''})()}

  ${groups.map(r=>{const cs=list.filter(c=>c.r===r);return cs.length?`<h3 class="grp">${esc(g.rlabel[r]||r)} <span class="mut">${cs.filter(c=>owned(g,c.id)).length} de ${cs.length}</span></h3><div class="roster cards">${cs.map(c=>gcard(g,c,r)).join('')}</div>`:''}).join('')}`;
}

function viewAsc(g){
  const a=g.asc;
  if(!a.prio||!a.prio.length||!a.order)return `<p class="lead">${esc(a.lead||'')}</p><p class="mut">Ainda não tem guia de ascensão pra este jogo.</p>`;
  return `<p class="lead">${esc(a.lead)}</p>
  <h2 class="sec">Prioridade entre personagens</h2>
  <div class="scroll"><table class="stack"><thead><tr><th>#</th><th>Personagem</th><th>Papel</th><th>Time</th><th>Status</th></tr></thead><tbody>
  ${a.prio.map((p,i)=>{const has=hasName(g,p[0]);return `<tr><td data-l="#">${i+1}</td><td data-l="Personagem"><strong>${esc(p[0])}</strong></td><td data-l="Papel">${esc(p[1])}</td><td data-l="Time">${esc(p[2])}</td><td data-l="Status">${has?'<span class="pill ok">tem</span>':'<span class="pill miss">não tem</span>'}</td></tr>`}).join('')}
  </tbody></table></div>
  <h2 class="sec">Ordem de upgrade</h2><ol class="steps">${a.order.map(s=>`<li><strong>${esc(s[0])}</strong> <span class="mut">${esc(s[1])}</span></li>`).join('')}</ol>
  <h2 class="sec">Metas de nível</h2>
  <div class="scroll"><table class="stack"><thead><tr>${a.tHead.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${a.targets.map(r=>`<tr>${r.map((c,i)=>`<td data-l="${esc(a.tHead[i])}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  ${a.gloss?`<h2 class="sec">Glossário (Genshin)</h2><div class="scroll"><table class="stack"><thead><tr><th>${esc(g.short)}</th><th>Genshin</th></tr></thead><tbody>${a.gloss.map(r=>`<tr><td data-l="${esc(g.short)}">${esc(r[0])}</td><td data-l="Genshin">${esc(r[1])}</td></tr>`).join('')}</tbody></table></div>`:''}
  <p class="note">${esc(a.foot||'')}</p>`;
}

function viewPulls(g){
  return `${g.id==='sp'&&window.spBannersView?window.spBannersView(g)+'<h2 class="sec">Ordem recomendada</h2>':''}<p class="lead">${esc(g.pullLead)}</p>
  <div class="scroll"><table class="stack"><thead><tr><th>Ordem</th><th>Personagem</th><th>Janela</th><th>Decisão</th><th>Por quê</th></tr></thead><tbody>
  ${g.pulls.map((p,i)=>{const c=byName(g,p.c);const has=c&&owned(g,c.id);const gone=pullGone(p);const cls=p.dec==='Pular'?'miss':p.dec.startsWith('Grátis')?'free':'ok';
  return `<tr style="${has||gone?'opacity:.5':''}"><td data-l="Ordem">${i+1}</td><td data-l="Personagem"><strong>${esc(p.c)}</strong>${has?' <span class="pill ok">já tem</span>':''}</td><td data-l="Janela">${esc(p.win)}${gone?' <span class="pill miss">saiu do banner</span>':''}</td><td data-l="Decisão"><span class="pill ${gone?'miss':cls}">${gone?'Perdeu':esc(p.dec)}</span></td><td data-l="Por quê">${esc(p.why)}</td></tr>`}).join('')}
  </tbody></table></div>${recView(g)}`;
}
/* outros personagens que valem a pena pra ESSA conta: completam times que faltam 1–2 peças + tier */
function recChars(g){
  const sc={};const add=(n,p,why)=>{const o=sc[n]=sc[n]||{p:0,why:[]};o.p+=p;if(why)o.why.push(why)};
  const inPull=new Set(g.pulls.map(p=>p.c)),skip=new Set(g.pulls.filter(p=>p.dec==='Pular'||pullGone(p)).map(p=>p.c));
  for(const t of teamPool(g)){const w=Math.max(0,4-TORD(t.tier));if(!w)continue;const mem=resolve(g,t).mem,miss=mem.filter(m=>!m.own&&byName(g,m.n));
    if(miss.length===1)add(miss[0].n,w*3,{t:t.name,tier:t.tier,k:1,m:mem.map(m=>m.n)});else if(miss.length===2)for(const m of miss)add(m.n,w,{t:t.name,tier:t.tier,k:2,m:mem.map(q=>q.n)})}
  for(const c of g.chars){if(owned(g,c.id))continue;const ct=ctier(g,c.n);if(ct)add(c.n,Math.max(0,4-TORD(ct.tier))*2,null)}
  return Object.entries(sc).map(([n,o])=>({n,c:byName(g,n),p:o.p,why:o.why,ct:ctier(g,n)})).filter(x=>x.c&&!owned(g,x.c.id)&&x.p>0&&!skip.has(x.n))
    .sort((a,b)=>b.p-a.p||TORD((a.ct||{}).tier)-TORD((b.ct||{}).tier)).slice(0,10).map(x=>({...x,inPull:inPull.has(x.n)}));
}
function recView(g){
  if(!(GTIER[g.id]||{}).teams)return '';const L=recChars(g);if(!L.length)return '';
  const av=(n,me)=>{const c=byName(g,n);const im=c&&CARDIMG(g,c);return `<span class="rcav${me?' me':''}${c&&owned(g,c.id)?'':' no'}" ${c?`data-info="${c.id}" role="button" tabindex="0"`:''} title="${esc(n)}${me?' (falta)':''}">${im?`<img src="${im}" alt="" loading="lazy">`:''}<em>${esc(n.split(' ')[0])}</em></span>`};
  return `<h2 class="sec">Outros bons personagens pra sua conta</h2><p class="lead">Ranqueados por quanto ajudam o que você já tem: times fortes que ficam completos com eles, e o tier do personagem. Não tenho a data de banner deles, então confira no jogo.</p>
  <div class="rcl">${L.map((x,i)=>{const one=x.why.filter(w=>w.k===1).sort((a,b)=>TORD(a.tier)-TORD(b.tier));const two=x.why.filter(w=>w.k===2).sort((a,b)=>TORD(a.tier)-TORD(b.tier));
    const tm=w=>`<div class="rct"><span class="rcn">${esc(w.t)} <span class="mut">${esc(w.tier)}</span></span><span class="rcm">${w.m.map(n=>av(n,n===x.n)).join('')}</span></div>`;
    const teams=(one.length?one:two).slice(0,3);
    return `<article class="rc" style="--ec:${elCol(g,x.c)}"><span class="rk">${i+1}</span>
    <div class="rcp" data-info="${x.c.id}" role="button" tabindex="0">${CARDIMG(g,x.c)?`<img src="${CARDIMG(g,x.c)}" alt="" loading="lazy">`:''}</div>
    <div class="rcb"><h3 data-info="${x.c.id}" role="button" tabindex="0" style="cursor:pointer">${esc(x.n)} ${x.ct?`<span class="pill">${esc(x.ct.tier)}</span>`:''}${x.inPull?' <span class="pill ok">na lista acima</span>':''}</h3>
      <span class="mut">${esc(x.c.s||'')}</span>
      <p class="rcw">${one.length?`Fecha ${one.length===1?'este time':one.length+' times'} que você já quase tem:`:two.length?'Entra em times fortes (faltam mais peças):':'Bem ranqueado, mas não encaixa nos seus times agora.'}</p>
      ${teams.map(tm).join('')}</div></article>`}).join('')}</div>`;
}

/* ---------- Times: motor de recomendação ---------- */
const ALIAS={wuwa:{'the shorekeeper':'Shorekeeper','yangyang xuanling':'Yangyang: Xuanling'},sp:{'detective':'The Detective','ashley':'Cinderella'},
 zzz:{'jane doe':'Jane','billy - starlight':'Starlight - Billy','billy: starlight':'Starlight - Billy','anby: soldier 0':'Soldier 0 - Anby','billy (kid)':'Billy','anby (demara)':'Anby','nicole demara':'Nicole','ukinami yuzuha':'Yuzuha','remielle dan':'Remielle','burnice white':'Burnice','hoshimi miyabi':'Miyabi','asaba harumasa':'Harumasa','tsukishiro yanagi':'Yanagi','caesar king':'Caesar','pan yinhu':'Pan Yinhu'}};
function canon(g,n){const k=String(n).toLowerCase().trim();if(/^rover/.test(k))return 'Rover';const a=(ALIAS[g.id]||{})[k];if(a)return a;const c=byName(g,n);return c?c.n:String(n)}
const TORD=t=>{const m=/(\d+(?:\.\d+)?)/.exec(t||'');return m?parseFloat(m[1]):9};
function ctier(g,n){const ch=(GTIER[g.id]||{}).chars||{};for(const k in ch)if(canon(g,k)===n)return ch[k];return null}
function teamPool(g){
  const tl=(GTIER[g.id]||{}).teams||[];
  const out=tl.map(t=>({name:t.name,tier:t.tier,tags:t.tags||'',slots:t.slots.map(s=>s.map(n=>canon(g,n))),src:'Prydwen'}));
  for(const p of g.pool||[]){const slots=p.slots.map(s=>s.map(n=>canon(g,n)));const ct=ctier(g,slots[0][0]);out.push({name:p.name,tier:p.tier||(ct?ct.tier:'—'),tags:'',slots,src:p.src||'Guia',derived:!p.tier})}
  return out.sort((a,b)=>TORD(a.tier)-TORD(b.tier));
}
function resolve(g,t,used=new Set(),subs=false,force=null){
  const loc=new Set(used);
  const mem=t.slots.map(s=>{let pick=force&&s.includes(force)&&!loc.has(force)?force:s.find(n=>hasName(g,n)&&!loc.has(n));const own=!!pick&&hasName(g,pick);if(!pick)pick=s.find(n=>!loc.has(n))||s[0];loc.add(pick);return{n:pick,own,alts:s.filter(x=>x!==pick),need:s}});
  let ns=0;if(subs)for(const [i,m] of mem.entries()){if(m.own||i===0||ns>=2)continue;const roles=new Set(m.need.map(n=>(byName(g,n)||{}).s).filter(Boolean));
    const cand=g.chars.filter(c=>owned(g,c.id)&&roles.has(c.s)&&!loc.has(c.n)).sort((a,b)=>TORD((ctier(g,a.n)||{}).tier)-TORD((ctier(g,b.n)||{}).tier)||String(b.r).localeCompare(String(a.r)));
    if(cand[0]){m.sub=cand[0].n;m.subFor=m.n;loc.add(cand[0].n);ns++}}
  return{t,mem,miss:mem.filter(m=>!m.own&&!m.sub),subs:mem.filter(m=>m.sub)};
}
const MODE={zzz:['Deadly Assault',3],wuwa:['Torre da Adversidade',2],sp:['Experimento Mental',2],ic:['Batalhas em equipe',2]};
function bestCombo(g){
  const n=MODE[g.id][1],pool=teamPool(g),used=new Set(),pick=[];
  for(const pass of [false,true])for(const t of pool){if(pick.length>=n)break;if(pick.some(p=>p.t===t))continue;const r=resolve(g,t,used,pass);if(r.miss.length)continue;if(pick.some(p=>p.t.slots[0].includes(r.mem[0].n)))continue;pick.push(r);r.mem.forEach(m=>used.add(m.sub||m.n))}
  return pick.sort((a,b)=>TORD(a.t.tier)-TORD(b.t.tier));
}
function onBanner(g,n){const p=g.pulls.find(p=>p.c===n&&p.dec!=='Pular');return p}
function teamRow(g,r,opts={}){
  const t=r.t;
  return `<article class="trow ${r.miss.length?'':'full'}">
  <div class="trh"><span class="tier t${String(TORD(t.tier)).replace('.','_')}">${esc(t.tier)}</span><h3>${esc(t.name)}</h3>${t.tags?`<span class="pill">${esc(t.tags)}</span>`:''}
  ${r.miss.length?`<span class="pill miss">Falta ${r.miss.map(m=>esc(m.n)).join(', ')}</span>`:r.subs&&r.subs.length?'<span class="pill free">Com substituto</span>':'<span class="pill ok">Pronto</span>'}</div>
  <div class="mem">${r.mem.map(m0=>{const m=m0.sub?{...m0,n:m0.sub,own:true,alts:[],subFor:m0.n}:m0;const c=byName(g,m.n);return `<div class="mini ${m.own?'':'no'}" style="--ec:${c?elCol(g,c):'#666'}" ${c?`data-info="${c.id}" role="button" tabindex="0" aria-label="Ficha de ${esc(m.n)}"`:''}>${pic(g,c,c?elCol(g,c):'#666')}<span class="mn">${esc(m.n)}</span>${m.subFor?`<span class="mr ban">no lugar de ${esc(m.subFor)}</span>`:''}${m.alts.length?`<span class="mr">ou ${m.alts.slice(0,3).map(esc).join(', ')}</span>`:''}${!m.own&&onBanner(g,m.n)?`<span class="mr ban">no banner: ${esc(onBanner(g,m.n).win)}</span>`:''}</div>`}).join('')}</div>
  <div class="srcs"><span>${esc(t.src)}${t.derived?' · tier do DPS':''}</span></div></article>`;
}
let timesTab='agora';
function viewTimes(g){
  const pool=teamPool(g),res=pool.map(t=>resolve(g,t)),tl=GTIER[g.id]||{};
  const ready=res.filter(r=>!r.miss.length),near=res.filter(r=>r.miss.length===1),far=res.filter(r=>r.miss.length===2);
  const combo=bestCombo(g),[mode,n]=MODE[g.id];
  const seg=`<div class="seg tabs2" role="tablist">${[['agora','Agora'],['montar','Montar time'],...(g.id==='sp'?[['rot','Rotação e checagem'],['dano','Calculadora de dano']]:[]),['futuro','Futuro'],['tier','Tier list']].map(([k,v])=>`<button role="tab" data-tt="${k}" aria-pressed="${timesTab===k}">${v}</button>`).join('')}</div>`;
  let body='';
  if(timesTab==='montar'){body=window.teamBuilderView?window.teamBuilderView(g):''}
  else if(timesTab==='rot'&&g.id==='sp'){body=window.spRotView?window.spRotView(g):''}
  else if(timesTab==='dano'&&g.id==='sp'){body=window.spDmgView?window.spDmgView(g):''}
  else if(timesTab==='agora'){
    body=(g.id==='sp'&&window.spCatTeamsView?window.spCatTeamsView(g):'')+`<h2 class="sec">Melhor combinação pra ${esc(mode)}</h2><p class="mut">${n} times sem repetir personagem, montados com quem você tem. Quando falta alguém, entra o melhor personagem seu da mesma função.</p>
    ${combo.length?`<div class="tlist">${combo.map(r=>teamRow(g,r)).join('')}</div>`:'<p>Nenhum time completo ainda. Veja a aba Futuro.</p>'}
    <h2 class="sec">Todos os times que você já monta</h2>${ready.length?`<div class="tlist">${ready.map(r=>teamRow(g,r)).join('')}</div>`:'<p class="mut">Nenhum.</p>'}`;
  }else if(timesTab==='futuro'){
    body=`<h2 class="sec">Falta 1 personagem</h2><p class="mut">Ordenados pelo tier do time. Quem está no banner aparece marcado.</p>${near.length?`<div class="tlist">${near.map(r=>teamRow(g,r)).join('')}</div>`:'<p class="mut">Nenhum.</p>'}
    <h2 class="sec">Falta 2 personagens</h2>${far.length?`<div class="tlist">${far.slice(0,8).map(r=>teamRow(g,r)).join('')}</div>`:'<p class="mut">Nenhum.</p>'}`;
  }else if(g.id==='sp'&&window.spTierView){body=window.spTierView(g)+(res.length?`<h2 class="sec">Times por tier</h2>${[...new Set(res.map(r=>r.t.tier))].map(t=>`<h3 class="tsub">${esc(t)}</h3><div class="tlist">${res.filter(r=>r.t.tier===t).map(r=>teamRow(g,r)).join('')}</div>`).join('')}`:'')
  }else{
    const tiers=[...new Set(res.map(r=>r.t.tier))];
    body=`${tl.teams&&tl.teams.length?'':`<p class="lead">O Prydwen não tem tier list de times pro ${esc(g.short)}. Os times abaixo usam o tier do DPS na tier list de personagens.</p>`}
    ${tiers.map(t=>`<h2 class="sec">${esc(t)}</h2><div class="tlist">${res.filter(r=>r.t.tier===t).map(r=>teamRow(g,r)).join('')}</div>`).join('')}
    ${Object.keys(tl.chars||{}).length?`<h2 class="sec">Tier list de personagens</h2>${charTierTable(g)}`:''}`;
  }
  return `<p class="lead">Recomendações calculadas com o seu elenco e a tier list mais recente${tl.updated?` (${esc(tl.mode||'')}, atualizada em ${fmtDate(tl.updated)})`:''}.</p>${seg}${body}
  ${tl.src?`<p class="note">Fonte: <a href="${esc(tl.src)}" target="_blank" rel="noopener">${esc(tl.src.replace('https://',''))}</a></p>`:''}`;
}
function charTierTable(g){
  const ch=GTIER[g.id].chars,by={};for(const k in ch){(by[ch[k].tier]=by[ch[k].tier]||[]).push([canon(g,k),ch[k].role])}
  return `<div class="ctl">${Object.keys(by).sort((a,b)=>TORD(a)-TORD(b)).map(t=>`<div class="ctr"><span class="tier t${String(TORD(t)).replace('.','_')}">${esc(t)}</span><div class="ctc">${by[t].map(([n,role])=>{const c=byName(g,n);return `<span class="cti ${c&&owned(g,c.id)?'':'no'}" ${c?`data-info="${c.id}" role="button" tabindex="0"`:''} title="${esc(n)} · ${esc(role)}">${pic(g,c,c?elCol(g,c):'#666')}<em>${esc(n)}</em></span>`}).join('')}</div></div>`).join('')}</div>`;
}
const fmtDate=s=>{const d=new Date(/^\d{4}-\d\d-\d\d$/.test(s)?s+'T12:00':s);return isNaN(d)?String(s):d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'})};

/* ---------- Ficha do personagem ---------- */
const SKL={zzz:{bas:'Ataque básico',dod:'Esquiva',ast:'Assistência',spe:'Ataque especial',cha:'Cadeia e Ultimate'}};
let fichaTab='kit';
async function openFicha(gid,id){
  const g=gameById(gid),c=g.chars.find(x=>x.id===id);if(!c)return;
  if(gid==='sp'&&window.openSPPage){closeModal();return openSPPage(g,c)}
  if(gid==='wuwa'&&window.openWWPage){closeModal();return openWWPage(g,c)}
  if(gid==='zzz'&&window.openZZPage){closeModal();return openZZPage(g,c)}
  const kits=await loadKits(gid);const k=g.id==='sp'?kits[c.n]:kits[c.id];
  const ct=ctier(g,c.n),b=g.b[c.n],teams=teamPool(g).filter(t=>t.slots.some(s=>s.includes(c.n)));
  const tabs=[['kit','Kit'],['build','Build'],['times','Times'],['cons',g.id==='zzz'?'Mindscapes':g.id==='wuwa'?'Sequências':'Psyche']];
  const det=(n,d)=>`<details class="sk"><summary>${esc(n)}</summary><p>${esc(d||'')}</p></details>`;
  let kit='<p class="mut">Kit ainda não disponível pra esse personagem.</p>',cons='<p class="mut">Sem dados.</p>';
  if(k&&g.id==='zzz'){kit=`${k.core&&k.core.length?`<h4>Core Passive</h4>${k.core.map(([n,d])=>det(n,d)).join('')}`:''}${Object.entries(SKL.zzz).map(([key,lab])=>(k.sk[key]||[]).length?`<h4>${lab}</h4>${k.sk[key].map(([n,d])=>det(n,d)).join('')}`:'').join('')}`;cons=(k.tal||[]).map(([n,d],i)=>det(`M${i+1} · ${n}`,d)).join('')}
  if(k&&g.id==='wuwa'){kit=(k.sk||[]).map(([n,d])=>det(n,d)).join('');cons=(k.ch||[]).map(([n,d],i)=>det(`S${i+1} · ${n}`,d)).join('')}
  if(k&&g.id==='sp'){kit=(k.sk||[]).map(s=>det(`${s[0]} · ${s[1]}`,s[3]||s[2])).join('');cons=(k.ps||[]).map(([n,d],i)=>det(`P${i+1} · ${n}`,d)).join('')}
  const pane={kit:kit+`<p class="note">Textos do jogo em inglês (nanoka.cc / SP Everness).</p>`,build:b?`<div class="bbody">${buildBody(g,c.n,b,false)}</div><a class="srclink" href="${b.src}" target="_blank" rel="noopener">Ver no Prydwen</a>`:'<p class="mut">Sem build publicada ainda.</p>',
    times:teams.length?`<div class="tlist">${teams.map(t=>teamRow(g,resolve(g,t))).join('')}</div>`:'<p class="mut">Não aparece nos times da tier list.</p>',cons};
  const has=owned(g,c.id);
  modal(`<div class="fh" style="--ec:${elCol(g,c)}">${pic(g,c,elCol(g,c))}<div><h2>${esc(c.n)}</h2>
  <p class="facts"><span>${esc(g.rlabel[c.r]||c.r)}</span><span class="elt">${elIco(g,c.e)}${esc((g.el[c.e]||[c.e])[0])}</span>${c.s?`<span>${esc(c.s)}</span>`:''}${k&&k.f?`<span>${esc(k.f)}</span>`:''}${ct?`<span>Tier <b>${esc(ct.tier)}</b> · ${esc(ct.role)}</span>`:''}${k&&k.tags&&k.tags.length?`<span>${k.tags.map(esc).join(', ')}</span>`:''}</p>
  ${k&&k.bio?`<p class="bio">${esc(k.bio)}</p>`:''}
  <button class="own ${has?'on':''}" data-fown="${gid}:${c.id}">${has?'Na sua conta':'Marcar como meu'}</button></div></div>
  <div class="seg tabs2" role="tablist">${tabs.map(([kk,v])=>`<button data-ftab="${kk}" aria-pressed="${fichaTab===kk}">${v}</button>`).join('')}</div>
  <div class="fbody">${pane[fichaTab]}</div>`,{gid,id});
}
let modalCtx=null;
function modal(html,ctx){
  modalCtx=ctx||null;let m=document.getElementById('modal');
  if(!m){m=document.createElement('div');m.id='modal';m.innerHTML='<div class="mbg" data-close></div><div class="mbox" role="dialog" aria-modal="true"><button class="mx" data-close aria-label="Fechar">×</button><div class="mc"></div></div>';document.body.appendChild(m)}
  m.querySelector('.mc').innerHTML=html;m.hidden=false;document.body.style.overflow='hidden';m.querySelector('.mx').focus();
}
function closeModal(){const m=document.getElementById('modal');if(m){m.hidden=true;document.body.style.overflow=''}modalCtx=null}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(planOpen){planOpen=false;render();return}closeModal()}if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-info],[data-otog]')){e.preventDefault();e.target.click()}});

/* ---------- Atualizar, exportar, importar ---------- */
function refreshData(){sessionStorage.setItem('pg-bust',String(Date.now()));location.reload()}
function exportState(){const txt=JSON.stringify({app:'planejador-gacha',v:1,state:st});modal(`<h2>Exportar marcações</h2><p class="mut">Copie o texto abaixo e cole em "Importar" no outro navegador ou aparelho.</p><textarea class="ta" readonly>${esc(txt)}</textarea><div class="sact"><button class="pri" data-copyta>Copiar</button></div>`)}
function importState(){modal(`<h2>Importar marcações</h2><p class="mut">Cole aqui o texto exportado (do app antigo ou de outro aparelho). Substitui as marcações atuais.</p><textarea class="ta" id="impta" placeholder='{"app":"planejador-gacha",...}'></textarea><div class="sact"><button class="pri" data-doimport>Importar</button></div><p id="impmsg" class="smsg"></p>`)}
function doImport(){const v=document.getElementById('impta').value;let j;try{j=JSON.parse(v)}catch(e){document.getElementById('impmsg').textContent='Texto inválido: copie de novo o conteúdo inteiro.';return}
  const s=j.state||j;if(!s.own){document.getElementById('impmsg').textContent='Esse texto não tem marcações do planejador.';return}
  st={...st,...s};for(const g of G.games)if(!st.own[g.id])st.own[g.id]=[];save();closeModal();render()}


/* ---------- Builds ---------- */
const skName=(g,k)=>{const s=g.bl.skills.find(x=>x[0]===k);return s?s[1]:k};
function buildBody(g,n,b,compact){
  const L=g.bl;
  const row=(l,v)=>v?`<div class="br"><span class="bl">${esc(l)}</span><span>${v}</span></div>`:'';
  return `${row(L.w,b.w.map((w,i)=>`${i?'':'<b>'}${esc(w)}${i?'':'</b>'}`).join(' · '))}
  ${row(L.set,b.set.map(esc).join('<br>'))}
  ${!compact&&g.id==='wuwa'&&window.wwWeaponDetail?`<div class="wdd">${b.w.map(w=>window.wwWeaponDetail(w.replace(/\s*\(.*?\)/g,''))).join('')}${b.set.map(x=>window.wwSetDetail(x)).join('')}</div>`:''}
  ${compact?'':row(L.x||'',b.x?esc(b.x):'')}
  ${row(L.main,esc(b.main))}
  ${compact?'':row('Substats',esc(b.sub))}
  ${row('Skills (prioridade)',b.sk.map(k=>esc(skName(g,k))).join(' › '))}
  ${!compact&&b.note?row('Nota',esc(b.note)):''}`;
}
function viewBuilds(g){
  if(g.id==='sp'&&window.spBuildsView)return window.spBuildsView(g);
  if(g.id==='wuwa'||g.id==='zzz')return viewConta(g,true);
  const names=Object.keys(g.b);
  names.sort((a,b)=>(hasName(g,b)?1:0)-(hasName(g,a)?1:0));
  return `<p class="lead">Builds recomendadas pelo Prydwen. Os seus aparecem primeiro.</p>
  <div class="builds">${names.map(n=>{const c=byName(g,n),b=g.b[n],has=hasName(g,n);return `<article class="bcard ${has?'':'no'}" style="--ec:${c?elCol(g,c):'#666'}">
    <header>${pic(g,c,c?elCol(g,c):'#666')}<div><h3>${esc(n)}</h3><div class="mut elt">${c?elIco(g,c.e)+esc((g.el[c.e]||[c.e])[0]):''}${c&&c.s?' · '+esc(c.s):''}</div>${has?'<span class="pill on">Na conta</span>':'<span class="pill">Não tem</span>'}</div></header>
    <div class="bbody">${buildBody(g,n,b,false)}</div>
    <a class="srclink" href="${b.src}" target="_blank" rel="noopener">Ver no Prydwen ↗</a></article>`}).join('')}</div>
  ${g.bmiss.length?`<p class="note">Sem build publicada ainda: ${g.bmiss.map(esc).join(', ')}.</p>`:''}`;
}


/* ---------- Banco de dados / materiais ---------- */
const DB=g=>window.GDB&&GDB[g.id];
const nf=n=>n.toLocaleString('pt-BR');
function addC(m,list,k=1){for(const[id,a]of list)m[id]=(m[id]||0)+a*k}
/* EXP e Ounce por nível de personagem (SP): SPLV[i]=[EXP,Ounce] pra ir do nível i+1 ao i+2. Fonte: spcompanion.com */
const SPLV=[[1000,240],[1400,340],[1800,440],[2200,520],[2600,620],[3000,720],[3400,820],[3800,920],[4200,1000],[5000,1200],[5450,1300],[5900,1420],[6350,1520],[6800,1640],[7250,1740],[7700,1840],[8150,1960],[8600,2060],[9050,2180],[10000,2400],[10900,2620],[11800,2840],[12700,3040],[13600,3260],[14500,3480],[15400,3700],[16300,3920],[17200,4120],[18100,4340],[20000,4800],[22800,5480],[25600,6140],[28400,6820],[31200,7480],[34000,8160],[36800,8840],[39600,9500],[42400,10180],[45200,10840],[50000,12000],[52000,12480],[54000,12960],[56000,13440],[58000,13920],[60000,14400],[62000,14880],[64000,15360],[66000,15840],[68000,16320],[75000,18000],[76750,18420],[78500,18840],[80250,19260],[82000,19680],[83750,20100],[85500,20520],[87250,20940],[89000,21360],[90750,21780],[100000,24000],[103500,24840],[107000,25680],[110500,26520],[114000,27360],[117500,28200],[121000,29040],[124500,29880],[128000,30720],[131500,31560],[150000,36000],[153000,36720],[156000,37440],[159000,38160],[162000,38880],[165000,39600],[168000,40320],[171000,41040],[174000,41760],[177000,42480]];
function lvXp(a,b){let x=0,o=0;for(let i=Math.max(1,a)-1;i<Math.min(80,b)-1;i++){x+=SPLV[i][0];o+=SPLV[i][1]}return [x,o]}
window.spLvXp=lvXp;
function costFor(g,c,e){
  const d=DB(g);if(!d||!c)return null;const cd=d.chars[c.n];if(!cd)return {miss:true,m:{},p:{lv:{},sk:{},wp:{}}};
  const m={},p={lv:{},sk:{},wp:{}};const add=(k,it)=>{addC(m,it);addC(p[k],it)};
  for(const[L,it]of cd.bt)if(e.c.lv<=L&&L<e.t.lv)add('lv',it);
  let xp=0;if(g.id==='sp'&&e.t.lv>e.c.lv){const[x,o]=lvXp(e.c.lv,e.t.lv);xp=x;if(o)add('lv',[['1',o]])}
  if(g.id==='wuwa'&&e.t.lv>e.c.lv&&window.wwLvCost){const[x,cr]=wwLvCost(e.c.lv,e.t.lv);add('lv',[['exp',x],['1',cr]])}
  for(const k in cd.sk){const a=e.c.s[k]||1,b=e.t.s[k]||1;for(const[L,it]of cd.sk[k])if(a<L&&L<=b)add('sk',it)}
  // Motive: o equipado (Meu plano) no Silver Palace; senão o recomendado da build
  let wmiss=false;const b=g.b[c.n];const now=g.id==='sp'&&window.spCharNow?window.spCharNow(c.n):null;
  const mn=(now&&now.mot&&d.mots[now.mot])||(b&&b.w[0]&&d.mots[b.w[0]]);
  if(g.id==='wuwa'){if(e.t.wp>e.c.wp&&window.wwWpItems)add('wp',wwWpItems(e.c.wp,e.t.wp,wwRar(g,c,e),((window.wwWeapon&&wwWeapon(wpName(g,c,e)))||{}).id))}
  else if(mn){for(const[L,it]of mn.bt)if(e.c.wp<=L&&L<e.t.wp)add('wp',it)}else if(e.c.wp<e.t.wp)wmiss=true;
  return {m,p,wmiss,xp};
}
let ftSel=null;
const wpName=(g,c,e)=>e&&e.wn||(g.b[c.n]&&g.b[c.n].w&&g.b[c.n].w[0])||'';
const wwRar=(g,c,e)=>{const w=window.wwWeapon&&wwWeapon(wpName(g,c,e));return w?w.r:((e&&e.wr)||0)||5};
function wwWpBlock(g,c,e,id){
  const w=window.wwWeapon&&wwWeapon(wpName(g,c,e)),rec=window.wwWeapon&&g.b[c.n]&&g.b[c.n].w&&wwWeapon(g.b[c.n].w[0]),isRec=!e.wn||(rec&&w&&rec.n===w.n);
  return `<div class="wp-sel">${w?`<img class="wp-img" src="/img/wuwa-db/w${w.id}.webp" alt="" onerror="this.style.visibility='hidden'">`:'<span class="wp-img"></span>'}
    <div><span class="wp-st r${w?w.r:5}">${'★'.repeat(w?w.r:5)}</span><b>${esc(w?w.n:(wpName(g,c,e).replace(/\(.*?\)/g,'').trim()||'Arma não definida'))}</b>${isRec?'<em class="wp-tag">recomendada</em>':''}${w&&wwWeaponSub(w)?`<small>${esc(wwWeaponSub(w))}</small>`:''}</div>
    <button type="button" class="pill" data-wpick="${id}">Trocar arma</button></div>`;
}
function openWpPicker(id){
  const g=gameById(st.game),c=g.chars.find(x=>x.id===id),pe=planOf(g)[id];if(!c||!pe||!window.wwWeapons)return;
  const list=wwWeapons(c.s),cur=wwWeapon(wpName(g,c,pe)),rec=g.b[c.n]&&g.b[c.n].w&&wwWeapon(g.b[c.n].w[0]);
  document.getElementById('wpk')?.remove();const d=document.createElement('div');d.id='wpk';d.className='wpk';
  const row=w=>`<button type="button" class="wpk-i ${cur&&cur.n===w.n?'on':''}" data-wpset="${id}|${esc(w.n)}" data-q="${esc(w.n.toLowerCase())}"><img src="/img/wuwa-db/w${w.id}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><b>${esc(w.n)}</b><small>${'★'.repeat(w.r)} · ${esc(wwWeaponSub(w))}${rec&&rec.n===w.n?' · recomendada':''}</small></span></button>`;
  d.innerHTML=`<div class="wpk-bg" data-wpclose></div><div class="wpk-box" role="dialog" aria-label="Escolher arma"><div class="wpk-h"><b>Arma de ${esc(c.n)}</b><button type="button" class="pill" data-wpclose>Fechar</button></div>
    <input type="search" placeholder="Buscar arma…" class="wpk-q" aria-label="Buscar arma"><div class="wpk-l">${list.map(row).join('')||'<p class="mut">Banco de armas ainda carregando.</p>'}</div></div>`;
  document.body.appendChild(d);d.querySelector('.wpk-q').focus();
}
document.addEventListener('input',e=>{const q=e.target.closest&&e.target.closest('.wpk-q');if(!q)return;const v=q.value.toLowerCase();document.querySelectorAll('.wpk-i').forEach(b=>b.hidden=!!v&&!b.dataset.q.includes(v))});
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-wpick]');if(p){openWpPicker(p.dataset.wpick);return}
  if(e.target.closest('[data-wpclose]')){document.getElementById('wpk')?.remove();return}
  const s=e.target.closest('[data-wpset]');if(s){const g=gameById(st.game),[id,...nm]=s.dataset.wpset.split('|'),pe=planOf(g)[id],w=wwWeapon(nm.join('|'));if(pe&&w){pe.wn=w.n;pe.wr=w.r;save()}document.getElementById('wpk')?.remove();render()}
});
fetch('/data/auto/wuwa-mats-pt.json').then(r=>r.ok?r.json():{}).then(j=>{window.__wwpt=j;window.__wwen=null;try{render()}catch(e){}}).catch(()=>{});
const recWr=(g,c)=>{const b=c&&g.b[c.n];return b&&b.w&&b.w[0]&&window.wwWr?window.wwWr(b.w[0]):0};
function farmBadge(g,c,e){
  if(!DB(g))return '';const r=costFor(g,c,e);if(!r||r.miss)return '';const inv=(st.inv||{})[g.id]||{};
  const ids=Object.keys(r.m);const xt=r.xp?1:0;if(!ids.length&&!xt)return '<span class="pc-farm ok">✓ na meta</span>';
  const miss=ids.filter(id=>(inv[id]||0)<r.m[id]).length+(xt&&window.spInsTotal&&spInsTotal()<r.xp?1:0);
  return `<span class="pc-farm ${miss?'':'ok'}">${miss?`falta farmar ${miss} de ${ids.length+xt}`:'✓ tem tudo pra meta'}</span>`;
}
/* Custo em blocos (estilo Seelie): precisa X; embaixo "falta N" em vermelho ou "tem" em verde */
function xpTile(d,xp){
  const h=window.spInsTotal?spInsTotal():0,f=Math.max(0,xp-h),v4=Math.ceil(f/20000);
  const ico=(d.icons&&d.icons['11201004'])||'/img/mat/sp/11201004.webp';
  return {miss:f?1:0,html:`<button type="button" data-ft="xp" class="ft r4 xp ${f?'':'ok'} ${ftSel==='xp'?'sel':''}" title="EXP de personagem: precisa ${nf(xp)} INS, você tem ${nf(h)} INS em livros (Inventário)"><img src="${ico}" alt="Volume IV"><i>${xp>=1e6?(xp/1e6).toFixed(2).replace('.',',')+' mi':nf(Math.round(xp/1000))+' mil'}</i><b>${f?`falta ${nf(v4)} IV`:'✓ tem'}</b></button>`};
}
function farmTiles(g,m,xp){
  const d=DB(g),inv=(st.inv||{})[g.id]||{};
  const ids=Object.keys(m).sort((x,y)=>(x==='1'?-1:y==='1'?1:(d.mat[y]?.[1]||0)-(d.mat[x]?.[1]||0)));
  const X=xp?xpTile(d,xp):null;
  if(!ids.length&&!X)return '<p class="pm-none">Nada a gastar aqui: já está na meta.</p>';
  let miss=X?X.miss:0;const tot=ids.length+(X?1:0);
  const t=(X?X.html:'')+ids.map(id=>{const info=d.mat[id]||[id,1],need=m[id],h=inv[id]||0,f=Math.max(0,need-h);if(f)miss++;
    return `<button type="button" class="ft r${info[1]} ${f?'':'ok'} ${ftSel===id?'sel':''}" data-ft="${id}" title="${esc(info[0])}: precisa ${nf(need)}, tem ${nf(h)}">${d.icons[id]?`<img src="${d.icons[id]}" alt="">`:`<span class="ftn">${esc(info[0])}</span>`}<i>${nf(need)}</i><b>${f?'falta '+nf(f):'✓ tem'}</b></button>`}).join('');
  const sel=ftSel&&(m[ftSel]!=null||(ftSel==='xp'&&X))?ftSel:null;
  const popXp=sel==='xp'?(()=>{const h=window.spInsTotal?spInsTotal():0,f=Math.max(0,xp-h);
    return `<div class="ft-pop"><div class="ft-pop-h">${d.icons&&d.icons['11201004']?`<img src="${d.icons['11201004']}" alt="">`:''}<b>Livros de EXP</b></div>
      <div class="xpbooks">${[['11201001','I'],['11201002','II'],['11201003','III'],['11201004','IV']].map(([id,r])=>`<label><span>Vol. ${r}</span><input type="number" min="0" inputmode="numeric" data-inv="${id}" value="${inv[id]||0}" aria-label="Livros de EXP volume ${r} que tenho"></label>`).join('')}</div>
      <p class="${f?'bad':'ok'}">${f?`Faltam ${nf(f)} INS (${nf(Math.ceil(f/20000))} Vol. IV) pra esta meta`:'Você tem EXP suficiente pra esta meta'} · você tem ${nf(h)} INS</p></div>`})():'';
  const pop=sel&&sel!=='xp'?(()=>{const info=d.mat[sel]||[sel,1],h=inv[sel]||0,need=m[sel],all=(window.PG&&PG.needs?PG.needs(g)[sel]:0)||need,f=Math.max(0,need-h),fa=Math.max(0,all-h);
    return `<div class="ft-pop"><div class="ft-pop-h">${d.icons[sel]?`<img src="${d.icons[sel]}" alt="">`:''}<b>${esc(info[0])}</b></div>
      <div class="ft-pop-g"><span><b>${nf(need)}</b>pra esta meta</span><span><b>${nf(all)}</b>pra todas as metas</span>
      <label><b><input type="number" min="0" inputmode="numeric" data-ftinv="${sel}" value="${h}" aria-label="Quantos ${esc(info[0])} eu tenho"></b>eu tenho</label></div>
      <p class="${f?'bad':'ok'}">${f?`Faltam ${nf(f)} pra esta meta`:'Você tem o suficiente pra esta meta'}${fa&&fa!==f?` · ${nf(fa)} pra todas`:''}</p></div>`})():'';
  return `<div class="ft-g">${t}</div>${popXp}${pop}<p class="ft-s ${miss?'':'ok'}">${miss?`Falta farmar ${miss} de ${tot} materiais`:'Você já tem tudo pra essa meta'}</p>`;
}
function matList(g,m,inv,editable){
  const d=DB(g);const ids=Object.keys(m).sort((a,b)=>(a==='1'?-1:b==='1'?1:(d.mat[b]?.[1]||0)-(d.mat[a]?.[1]||0)));
  if(!ids.length)return '<p class="mut small">Nada a gastar pra essa meta.</p>';
  return `<div class="mats">${ids.map(id=>{const info=d.mat[id]||[id,1,''];const have=inv?(inv[id]||0):0;const falta=Math.max(0,m[id]-have);return `<div class="mat r${info[1]}" title="${esc(info[0])}">
    <span class="mi">${d.icons[id]?`<img src="${d.icons[id]}" alt="">`:''}</span>
    <span class="mn">${esc(info[0])}</span><b>${nf(m[id])}</b>
    ${editable?`<label class="inv"><span>tenho</span><input type="number" min="0" inputmode="numeric" data-inv="${id}" value="${have}" aria-label="Quantidade de ${esc(info[0])} que tenho"></label><em class="${falta?'':'ok'}">${falta?'falta '+nf(falta):'✓'}</em>`:''}</div>`}).join('')}</div>`;
}
let iq='',ity='all',ilim=120;
function viewItens(g){
  const d=DB(g);const types=[...new Set(d.items.map(i=>i[2]))].sort();
  let L=d.items.filter(i=>(ity==='all'||i[2]===ity)&&(!iq||(i[1]+' '+i[4]).toLowerCase().includes(iq)));
  const tot=L.length;L=L.slice(0,ilim);
  return `<p class="lead">Banco de itens completo do jogo (${nf(d.items.length)} itens). Fonte: SP Everness Database.</p>
  <div class="tools"><input id="iq" type="search" placeholder="Buscar item ou efeito" value="${esc(iq)}" aria-label="Buscar item">
  <select id="ity" aria-label="Tipo">${['all',...types].map(t=>`<option value="${esc(t)}" ${ity===t?'selected':''}>${t==='all'?'Todos os tipos':esc(t)}</option>`).join('')}</select>
  <span class="mut">${nf(tot)} resultados</span></div>
  <div class="ilist">${L.map(i=>`<article class="irow r${i[3]}"><span class="mi">${d.icons[i[0]]?`<img src="${d.icons[i[0]]}" alt="">`:''}</span><div><div class="it"><b>${esc(i[1])}</b><span class="pill">${esc(i[2])}</span>${i[3]?`<span class="stars">${'★'.repeat(i[3])}</span>`:''}</div>${i[4]?`<p>${esc(i[4])}</p>`:''}${i[5]?`<p class="mut small">Onde obter: ${esc(i[5])}</p>`:''}</div></article>`).join('')}</div>
  ${tot>ilim?`<button class="more" data-more>Mostrar mais (${nf(tot-ilim)} restantes)</button>`:''}`;
}

const DIGT={"0":[0.0,0.0,0.1,0.44,0.71,0.71,0.46,0.11,0.01,0.0,0.0,0.13,0.67,0.96,0.86,0.86,0.96,0.69,0.14,0.0,0.06,0.51,0.95,0.62,0.24,0.24,0.6,0.95,0.54,0.06,0.2,0.83,0.77,0.13,0.01,0.01,0.12,0.75,0.86,0.21,0.36,0.99,0.45,0.04,0.02,0.02,0.04,0.42,0.99,0.39,0.55,0.93,0.29,0.03,0.03,0.03,0.03,0.28,0.91,0.59,0.68,0.84,0.23,0.04,0.04,0.04,0.04,0.22,0.82,0.71,0.74,0.8,0.2,0.05,0.05,0.05,0.05,0.19,0.78,0.77,0.76,0.79,0.21,0.07,0.07,0.07,0.07,0.2,0.76,0.8,0.72,0.82,0.24,0.07,0.07,0.07,0.07,0.22,0.8,0.75,0.64,0.89,0.29,0.09,0.09,0.09,0.09,0.28,0.87,0.67,0.49,0.98,0.4,0.11,0.11,0.11,0.11,0.38,0.97,0.52,0.33,0.95,0.63,0.15,0.12,0.12,0.14,0.6,0.96,0.35,0.2,0.72,0.92,0.38,0.11,0.1,0.37,0.91,0.75,0.22,0.13,0.38,0.89,0.88,0.67,0.66,0.87,0.91,0.4,0.13,0.13,0.14,0.41,0.89,1.0,1.0,0.91,0.44,0.14,0.13],"1":[0.0,0.0,0.02,0.06,0.22,0.39,0.55,0.55,0.43,0.28,0.02,0.11,0.28,0.57,0.84,0.98,0.98,1.0,0.78,0.5,0.38,0.62,0.85,0.95,0.79,0.75,0.83,0.96,0.78,0.5,0.96,0.89,0.75,0.51,0.25,0.31,0.68,0.92,0.78,0.51,0.64,0.45,0.23,0.05,0.02,0.24,0.68,0.92,0.78,0.51,0.14,0.08,0.03,0.03,0.03,0.25,0.69,0.92,0.78,0.52,0.04,0.04,0.04,0.04,0.04,0.26,0.69,0.92,0.78,0.52,0.05,0.05,0.05,0.05,0.05,0.26,0.69,0.92,0.79,0.52,0.07,0.07,0.07,0.07,0.06,0.27,0.69,0.92,0.79,0.53,0.08,0.07,0.07,0.07,0.06,0.28,0.7,0.92,0.79,0.53,0.09,0.09,0.09,0.09,0.08,0.29,0.7,0.92,0.79,0.54,0.11,0.1,0.1,0.1,0.09,0.3,0.7,0.92,0.8,0.54,0.11,0.11,0.11,0.11,0.1,0.3,0.7,0.93,0.8,0.55,0.12,0.12,0.12,0.12,0.1,0.3,0.71,0.93,0.8,0.55,0.13,0.12,0.12,0.12,0.11,0.31,0.71,0.93,0.8,0.55,0.13,0.13,0.13,0.13,0.11,0.31,0.71,0.93,0.8,0.55],"2":[0.0,0.02,0.15,0.43,0.66,0.7,0.52,0.22,0.04,0.0,0.02,0.25,0.77,0.93,0.84,0.83,0.91,0.87,0.4,0.04,0.12,0.69,0.91,0.55,0.23,0.2,0.43,0.82,0.86,0.23,0.28,0.95,0.62,0.1,0.01,0.01,0.04,0.45,0.94,0.48,0.33,0.77,0.37,0.02,0.02,0.02,0.02,0.3,0.86,0.63,0.13,0.23,0.12,0.03,0.03,0.03,0.03,0.35,0.89,0.58,0.04,0.04,0.04,0.04,0.04,0.04,0.09,0.57,0.96,0.36,0.05,0.05,0.05,0.05,0.05,0.06,0.37,0.89,0.7,0.16,0.07,0.07,0.07,0.07,0.08,0.3,0.86,0.82,0.29,0.07,0.08,0.08,0.08,0.07,0.25,0.81,0.86,0.38,0.08,0.07,0.09,0.09,0.09,0.22,0.73,0.89,0.46,0.11,0.09,0.09,0.11,0.1,0.22,0.66,0.91,0.52,0.13,0.1,0.1,0.1,0.11,0.2,0.61,0.91,0.59,0.17,0.11,0.11,0.11,0.11,0.17,0.58,0.91,0.65,0.2,0.09,0.1,0.1,0.1,0.1,0.43,0.94,0.99,0.84,0.74,0.73,0.73,0.73,0.73,0.64,0.54,1.0,1.0,1.0,0.99,0.99,0.99,0.99,0.99,0.87],"3":[0.0,0.02,0.13,0.39,0.65,0.71,0.58,0.3,0.07,0.0,0.02,0.24,0.75,0.94,0.86,0.83,0.9,0.93,0.54,0.09,0.11,0.7,0.92,0.58,0.26,0.19,0.37,0.76,0.95,0.36,0.26,0.96,0.65,0.11,0.01,0.01,0.02,0.37,0.9,0.67,0.18,0.5,0.26,0.02,0.02,0.02,0.02,0.25,0.82,0.78,0.04,0.05,0.04,0.03,0.03,0.03,0.03,0.34,0.89,0.66,0.04,0.04,0.04,0.03,0.03,0.05,0.27,0.73,0.92,0.34,0.05,0.05,0.05,0.2,0.71,0.85,0.91,0.83,0.41,0.09,0.07,0.07,0.06,0.22,0.76,0.88,0.91,0.87,0.56,0.18,0.08,0.08,0.07,0.06,0.06,0.1,0.28,0.65,0.96,0.68,0.09,0.09,0.09,0.09,0.09,0.09,0.09,0.19,0.74,0.99,0.26,0.32,0.18,0.1,0.1,0.1,0.1,0.1,0.61,0.99,0.53,0.81,0.41,0.11,0.11,0.11,0.11,0.14,0.66,1.0,0.4,0.98,0.75,0.28,0.11,0.1,0.14,0.43,0.88,0.89,0.19,0.66,0.97,0.84,0.65,0.61,0.73,0.9,0.94,0.45,0.13,0.21,0.55,0.9,0.98,0.98,0.98,0.8,0.39,0.15],"4":[0.0,0.0,0.0,0.0,0.0,0.08,0.6,0.59,0.18,0.0,0.0,0.0,0.0,0.0,0.03,0.44,0.94,0.9,0.33,0.0,0.0,0.0,0.0,0.01,0.2,0.78,0.96,0.9,0.33,0.0,0.01,0.01,0.01,0.06,0.54,0.88,0.72,0.89,0.34,0.01,0.02,0.02,0.02,0.24,0.87,0.61,0.48,0.88,0.34,0.02,0.03,0.03,0.05,0.61,0.83,0.26,0.42,0.89,0.35,0.03,0.04,0.04,0.3,0.85,0.52,0.07,0.42,0.89,0.35,0.04,0.05,0.12,0.68,0.79,0.15,0.04,0.42,0.89,0.36,0.04,0.08,0.44,0.9,0.41,0.06,0.06,0.43,0.89,0.36,0.06,0.24,0.79,0.73,0.13,0.07,0.07,0.43,0.89,0.37,0.06,0.55,0.96,0.55,0.29,0.28,0.28,0.61,0.93,0.53,0.28,0.82,0.97,0.86,0.82,0.82,0.82,0.96,1.0,0.91,0.82,0.55,0.65,0.65,0.65,0.65,0.65,0.83,1.0,0.81,0.65,0.18,0.2,0.2,0.2,0.2,0.19,0.54,0.93,0.48,0.19,0.12,0.12,0.12,0.12,0.12,0.11,0.47,0.89,0.39,0.11,0.13,0.13,0.13,0.13,0.13,0.12,0.47,0.89,0.39,0.12],"5":[0.04,0.36,0.55,0.55,0.55,0.55,0.55,0.55,0.53,0.1,0.11,0.72,0.97,0.89,0.88,0.88,0.88,0.88,0.85,0.17,0.14,0.8,0.79,0.4,0.3,0.3,0.3,0.3,0.29,0.06,0.17,0.88,0.66,0.1,0.0,0.0,0.0,0.0,0.0,0.0,0.2,0.95,0.59,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.25,1.0,0.54,0.09,0.24,0.29,0.16,0.03,0.02,0.02,0.34,1.0,0.72,0.67,0.85,0.87,0.8,0.54,0.14,0.02,0.43,0.99,0.94,0.76,0.58,0.63,0.88,0.95,0.62,0.12,0.26,0.55,0.37,0.11,0.07,0.07,0.24,0.75,0.98,0.38,0.06,0.06,0.06,0.06,0.06,0.06,0.06,0.39,0.91,0.68,0.07,0.07,0.08,0.08,0.08,0.08,0.07,0.27,0.82,0.82,0.22,0.27,0.15,0.09,0.09,0.09,0.09,0.28,0.82,0.81,0.5,0.75,0.36,0.09,0.1,0.1,0.1,0.41,0.91,0.66,0.41,0.97,0.71,0.24,0.1,0.1,0.27,0.74,0.95,0.39,0.19,0.69,0.96,0.82,0.64,0.65,0.83,0.96,0.63,0.18,0.11,0.21,0.58,0.92,0.98,0.98,0.91,0.54,0.19,0.11],"6":[0.0,0.0,0.05,0.26,0.57,0.71,0.62,0.36,0.1,0.01,0.0,0.08,0.48,0.9,0.9,0.83,0.88,0.95,0.66,0.15,0.03,0.37,0.89,0.77,0.38,0.21,0.32,0.69,0.96,0.56,0.13,0.71,0.83,0.28,0.03,0.01,0.01,0.22,0.78,0.88,0.25,0.92,0.56,0.07,0.02,0.02,0.02,0.05,0.3,0.43,0.44,0.91,0.4,0.03,0.14,0.25,0.18,0.06,0.03,0.03,0.59,0.85,0.38,0.45,0.77,0.85,0.82,0.66,0.25,0.05,0.68,0.88,0.75,0.9,0.75,0.63,0.79,0.95,0.84,0.26,0.73,1.0,0.91,0.48,0.12,0.08,0.13,0.51,0.93,0.74,0.72,1.0,0.63,0.14,0.07,0.07,0.07,0.15,0.72,0.98,0.65,0.95,0.46,0.08,0.09,0.09,0.09,0.08,0.59,0.98,0.52,0.95,0.46,0.09,0.1,0.1,0.1,0.1,0.6,0.98,0.34,0.95,0.62,0.16,0.11,0.11,0.11,0.2,0.73,0.97,0.2,0.74,0.89,0.45,0.14,0.1,0.17,0.55,0.93,0.74,0.13,0.38,0.87,0.9,0.71,0.62,0.75,0.93,0.87,0.34,0.13,0.14,0.37,0.79,0.97,0.97,0.96,0.75,0.33,0.13],"7":[0.54,0.55,0.55,0.55,0.55,0.55,0.55,0.55,0.55,0.55,0.86,0.87,0.87,0.87,0.87,0.87,0.87,0.87,0.97,1.0,0.3,0.3,0.3,0.3,0.3,0.3,0.3,0.43,0.89,0.95,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.46,0.93,0.65,0.0,0.0,0.0,0.0,0.0,0.0,0.17,0.76,0.92,0.25,0.02,0.02,0.02,0.02,0.02,0.03,0.49,0.93,0.61,0.08,0.03,0.03,0.03,0.03,0.02,0.21,0.75,0.9,0.26,0.04,0.04,0.04,0.04,0.04,0.05,0.5,0.95,0.56,0.1,0.04,0.05,0.05,0.05,0.05,0.27,0.79,0.85,0.26,0.05,0.05,0.07,0.07,0.06,0.11,0.54,0.95,0.52,0.12,0.06,0.06,0.08,0.08,0.08,0.3,0.81,0.81,0.28,0.07,0.08,0.08,0.1,0.09,0.15,0.55,0.94,0.54,0.14,0.09,0.09,0.09,0.1,0.1,0.3,0.85,0.8,0.3,0.1,0.1,0.1,0.1,0.1,0.15,0.56,0.94,0.55,0.14,0.11,0.11,0.11,0.11,0.11,0.28,0.89,0.8,0.3,0.11,0.11,0.11,0.11,0.11,0.15,0.6,0.95,0.56,0.12,0.11,0.11,0.11,0.11,0.11],"8":[0.0,0.02,0.13,0.41,0.65,0.71,0.55,0.26,0.06,0.0,0.01,0.23,0.74,0.94,0.85,0.82,0.9,0.91,0.49,0.07,0.09,0.63,0.93,0.59,0.25,0.18,0.38,0.78,0.92,0.31,0.19,0.91,0.72,0.16,0.01,0.01,0.03,0.4,0.91,0.59,0.22,0.97,0.59,0.08,0.02,0.02,0.02,0.28,0.84,0.67,0.18,0.87,0.69,0.15,0.03,0.03,0.03,0.38,0.91,0.55,0.1,0.56,0.91,0.52,0.12,0.05,0.27,0.75,0.87,0.26,0.05,0.16,0.57,0.88,0.88,0.85,0.91,0.79,0.36,0.08,0.08,0.32,0.78,0.92,0.87,0.83,0.9,0.91,0.59,0.16,0.26,0.85,0.85,0.43,0.11,0.07,0.23,0.65,0.95,0.59,0.53,0.95,0.5,0.11,0.09,0.09,0.09,0.22,0.77,0.95,0.7,0.86,0.35,0.1,0.1,0.1,0.1,0.1,0.65,1.0,0.68,0.9,0.4,0.1,0.11,0.11,0.11,0.14,0.69,1.0,0.45,0.97,0.69,0.24,0.11,0.1,0.14,0.43,0.88,0.87,0.22,0.71,0.95,0.81,0.64,0.59,0.71,0.89,0.94,0.45,0.13,0.23,0.58,0.91,0.97,0.97,0.96,0.8,0.4,0.15],"9":[0.0,0.02,0.15,0.43,0.66,0.7,0.52,0.22,0.04,0.0,0.02,0.28,0.78,0.95,0.85,0.83,0.91,0.87,0.4,0.04,0.16,0.75,0.91,0.6,0.27,0.22,0.45,0.82,0.87,0.26,0.4,0.96,0.61,0.11,0.01,0.01,0.04,0.39,0.89,0.62,0.62,0.89,0.36,0.02,0.02,0.02,0.02,0.13,0.73,0.91,0.7,0.84,0.3,0.03,0.03,0.03,0.03,0.07,0.68,1.0,0.64,0.9,0.37,0.04,0.04,0.04,0.04,0.17,0.75,1.0,0.39,0.98,0.63,0.14,0.05,0.05,0.08,0.47,0.93,1.0,0.17,0.73,0.96,0.68,0.31,0.26,0.58,0.87,0.91,0.98,0.08,0.26,0.71,0.91,0.96,0.96,0.87,0.55,0.64,0.96,0.09,0.08,0.18,0.43,0.58,0.57,0.35,0.13,0.63,0.97,0.19,0.24,0.15,0.09,0.09,0.09,0.09,0.19,0.74,0.86,0.41,0.74,0.4,0.11,0.11,0.11,0.11,0.4,0.89,0.61,0.35,0.94,0.76,0.28,0.11,0.11,0.3,0.75,0.89,0.33,0.18,0.63,0.96,0.82,0.65,0.66,0.84,0.93,0.55,0.16,0.13,0.21,0.57,0.92,0.97,0.97,0.88,0.5,0.17,0.12]};
/* ---------- Scanner de inventário (prints) ---------- */
const SCAN={busy:false,res:[],msg:''};window.SCAN_=SCAN;
async function loadImg(src){return new Promise((ok,err)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=err;i.src=src})}
const iconCache={};
async function iconPx(id,sz){const k=id+'@'+sz;if(iconCache[k])return iconCache[k];const d=GDB.sp;const im=await loadImg(d.icons[id]);const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,sz,sz);return iconCache[k]=x.getImageData(0,0,sz,sz).data}
function boxBlur(src,N,r){let a=Float32Array.from(src);const b=new Float32Array(a.length);for(let pass=0;pass<3;pass++){for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let ch=0;ch<3;ch++){let s=0,n=0;for(let k=-r;k<=r;k++){const xx=x+k;if(xx<0||xx>=N)continue;s+=a[(y*N+xx)*3+ch];n++}b[(y*N+x)*3+ch]=s/n}for(let y=0;y<N;y++)for(let x=0;x<N;x++)for(let ch=0;ch<3;ch++){let s=0,n=0;for(let k=-r;k<=r;k++){const yy=y+k;if(yy<0||yy>=N)continue;s+=b[(yy*N+x)*3+ch];n++}a[(y*N+x)*3+ch]=s/n}}return a}
function sampleCrop(cv,x0,y0,w,h,N){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,x0,y0,w,h,0,0,N,N);const d=x.getImageData(0,0,N,N).data;const o=new Float32Array(N*N*3);for(let i=0;i<N*N;i++){o[i*3]=d[i*4];o[i*3+1]=d[i*4+1];o[i*3+2]=d[i*4+2]}return o}
async function matchIcon(C,cands){
  const N=40,bg=boxBlur(C,N,7),res=[];let cm=[0,0,0];for(let i=0;i<N*N;i++)for(let ch=0;ch<3;ch++)cm[ch]+=C[i*3+ch]/(N*N);
  for(const id of cands){let best=-9;
    for(const s of[.8,.9,1,1.1]){const sz=Math.round(N*s),ic=await iconPx(id,sz);
      for(const dx of[-2,0,2])for(const dy of[-2,0,2]){const ox=((N-sz)>>1)+dx,oy=((N-sz)>>1)+dy;const comp=Float32Array.from(bg);
        for(let y=Math.max(0,oy);y<Math.min(N,oy+sz);y++)for(let x=Math.max(0,ox);x<Math.min(N,ox+sz);x++){const p=((y-oy)*sz+(x-ox))*4,al=ic[p+3]/255;if(!al)continue;const q=(y*N+x)*3;for(let ch=0;ch<3;ch++)comp[q+ch]=ic[p+ch]*al+comp[q+ch]*(1-al)}
        const m=[0,0,0];for(let i=0;i<N*N;i++)for(let ch=0;ch<3;ch++)m[ch]+=comp[i*3+ch]/(N*N);
        let ab=0,aa=0,bb=0;for(let i=0;i<N*N;i++)for(let ch=0;ch<3;ch++){const a=comp[i*3+ch]-m[ch],b=C[i*3+ch]-cm[ch];ab+=a*b;aa+=a*a;bb+=b*b}
        const sc=ab/Math.sqrt(aa*bb+1e-6);if(sc>best)best=sc}}
    res.push([best,id])}
  return res.sort((a,b)=>b[0]-a[0]);
}
function readDigits(px,W,c,p){
  const x0=Math.round(c.cx-p*.32),x1=Math.round(c.cx+p*.32),y0=c.y0-1,y1=c.y1+2,w=x1-x0,h=y1-y0;
  const reg=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=((y0+y)*W+x0+x)*4;reg[y*w+x]=Math.min(px[i],px[i+1],px[i+2])}
  const col=x=>{for(let y=0;y<h;y++)if(reg[y*w+x]>110)return true;return false};
  let s='',x=0;
  while(x<w){if(!col(x)){x++;continue}let e=x;while(e<w&&col(e))e++;
    let r0=h,r1=-1;for(let y=0;y<h;y++)for(let xx=x;xx<e;xx++)if(reg[y*w+xx]>110){r0=Math.min(r0,y);r1=Math.max(r1,y)}
    const gw=e-x,gh=r1-r0+1,v=new Float32Array(160);
    for(let yy=0;yy<16;yy++)for(let xx=0;xx<10;xx++){const sx=Math.min(gw-1,Math.max(0,(xx+.5)*gw/10-.5)),sy=Math.min(gh-1,Math.max(0,(yy+.5)*gh/16-.5));const X0=Math.floor(sx),Y0=Math.floor(sy),X1=Math.min(gw-1,X0+1),Y1=Math.min(gh-1,Y0+1),fx=sx-X0,fy=sy-Y0;const g=(X,Y)=>reg[(r0+Y)*w+x+X];v[yy*10+xx]=(g(X0,Y0)*(1-fx)+g(X1,Y0)*fx)*(1-fy)+(g(X0,Y1)*(1-fx)+g(X1,Y1)*fx)*fy}
    let mn=1e9,mx=-1e9;for(const t of v){mn=Math.min(mn,t);mx=Math.max(mx,t)}for(let i=0;i<160;i++)v[i]=(v[i]-mn)/(mx-mn+1e-6);
    let bd='?',be=1e9;for(const d in DIGT){let e2=0;const t=DIGT[d];for(let i=0;i<160;i++)e2+=(t[i]-v[i])**2;if(e2<be){be=e2;bd=d}}
    s+=bd;x=e}
  return parseInt(s,10);
}
function findCells(px,W,H){
  const mn=new Uint8Array(W*H),lum=new Float32Array(W*H);for(let i=0;i<W*H;i++){const r=px[i*4],g=px[i*4+1],b=px[i*4+2];mn[i]=Math.min(r,g,b);lum[i]=(r+g+b)/3}
  const wh=new Uint8Array(W*H),xl=Math.floor(W*.7),yl=Math.floor(H*.08);
  for(let y=yl;y<H;y++)for(let x=0;x<xl;x++)if(mn[y*W+x]>140)wh[y*W+x]=1;
  const lab=new Int32Array(W*H),blobs=[],st=[];let n=0;
  for(let i=0;i<W*H;i++){if(!wh[i]||lab[i])continue;n++;let x0=1e9,y0=1e9,x1=-1,y1=-1;st.push(i);lab[i]=n;
    while(st.length){const j=st.pop(),x=j%W,y=(j-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(const k of[j-1,j+1,j-W,j+W]){if(k<0||k>=W*H)continue;if((k===j-1&&x===0)||(k===j+1&&x===W-1))continue;if(wh[k]&&!lab[k]){lab[k]=n;st.push(k)}}}
    const h=y1-y0+1,w=x1-x0+1;if(!(h>W*.007&&h<W*.016&&w<h))continue;
    let s=0,c=0;for(let y=Math.max(0,y0-4);y<Math.min(H,y1+5);y++)for(let x=Math.max(0,x0-4);x<Math.min(W,x1+5);x++){const k=y*W+x;if(!wh[k]){s+=lum[k];c++}}
    if(c&&s/c>75)continue;blobs.push({x0,y0,x1:x1+1,y1:y1+1})}
  blobs.sort((a,b)=>Math.round(a.y1/6)-Math.round(b.y1/6)||a.x0-b.x0);
  const nums=[];for(const b of blobs){const g=nums[nums.length-1];if(g&&Math.abs(g.y1-b.y1)<=3&&b.x0-g.x1<(b.y1-b.y0)*.6){g.x1=b.x1;g.y0=Math.min(g.y0,b.y0)}else nums.push({...b})}
  const cand=[];for(const nb of nums){const cx=(nb.x0+nb.x1)/2;let s=0,c=0;for(let y=nb.y0;y<=nb.y1;y++)for(let x=Math.max(0,Math.round(cx-W*.025));x<Math.min(W,Math.round(cx+W*.025));x++){const k=y*W+x;if(mn[k]<100){s+=lum[k];c++}}if(c&&s/c>=22&&s/c<=44)cand.push({...nb,cx,y0:nb.y0,y1:nb.y1-1})}
  const rows=[];for(const c of cand){let r=rows.find(r=>Math.abs(r.y-c.y1)<=2);if(!r){r={y:c.y1,c:[]};rows.push(r)}r.c.push(c)}
  const diffs=[];for(const r of rows){const xs=r.c.map(c=>c.cx).sort((a,b)=>a-b);for(let i=1;i<xs.length;i++){const d=xs[i]-xs[i-1];if(d>W*.05&&d<W*.12)diffs.push(d)}}
  if(!diffs.length)return{cells:[],p:0};diffs.sort((a,b)=>a-b);const p=diffs[diffs.length>>1];
  const anchor=rows.reduce((a,b)=>b.c.length>a.c.length?b:a);if(anchor.c.length<2)return{cells:[],p};
  const x0=Math.min(...anchor.c.map(c=>c.cx)),rp=p*1.153,al=(v,q)=>Math.abs(v/q-Math.round(v/q))<.08;
  const good=rows.filter(r=>r.c.every(c=>al(c.cx-x0,p))&&al(r.y-anchor.y,rp)).sort((a,b)=>a.y-b.y);
  return{cells:good.flatMap(r=>r.c.sort((a,b)=>a.cx-b.cx)),p};
}
function rarityAt(px,W,c,p){let r=0,g=0,b=0,n=0;const y=Math.round(c.y1-p*.22);for(let yy=y-3;yy<y+3;yy++)for(let x=Math.round(c.cx-p*.42);x<Math.round(c.cx-p*.30);x++){const i=(yy*W+x)*4;r+=px[i];g+=px[i+1];b+=px[i+2];n++}r/=n*255;g/=n*255;b/=n*255;
  const mx=Math.max(r,g,b),mi=Math.min(r,g,b),s=mx?(mx-mi)/mx:0;if(s<.15)return 1;let h=mx===r?((g-b)/(mx-mi))%6:mx===g?(b-r)/(mx-mi)+2:(r-g)/(mx-mi)+4;h=(h*60+360)%360;return h<60||h>=330?5:h<180?2:h<240?3:4}
async function scanImage(src){
  const im=await loadImg(src);const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const x=cv.getContext('2d');x.drawImage(im,0,0);
  const W=cv.width,H=cv.height,px=x.getImageData(0,0,W,H).data;const{cells,p}=findCells(px,W,H);const d=GDB.sp,out=[];
  for(const c of cells){const qty=readDigits(px,W,c,p),r=rarityAt(px,W,c,p);const cands=Object.keys(d.icons).filter(id=>(d.mat[id]||[])[1]===r);
    const bx=Math.round(c.cx-p*.44),by=Math.round(c.y1-p*1.04),bw=Math.round(p*.88),bh=Math.round(p*.89);
    const th=document.createElement('canvas');th.width=th.height=56;th.getContext('2d').drawImage(cv,bx,by,bw,bh,0,0,56,56);
    let id=null,score=0,r2=0;if(cands.length){const m=await matchIcon(sampleCrop(cv,bx,by,bw,bh,40),cands);const[s1,i1]=m[0],s2=m[1]?m[1][0]:0;score=s1;r2=s2;if((s1>=.77&&s1-s2>=.03)||(s1>=.72&&s1-s2>=.15))id=i1}
    out.push({id,qty:isNaN(qty)?0:qty,r,thumb:th.toDataURL(),score,r2,on:!!id})}
  return out;
}
async function scanFiles(files){
  if(!files.length)return;SCAN.busy=true;SCAN.msg='Lendo '+files.length+' print(s)…';render();
  try{for(const f of files){const url=URL.createObjectURL(f);const r=await scanImage(url);URL.revokeObjectURL(url);SCAN.res.push(...r)}
    const ok=SCAN.res.filter(r=>r.id).length;SCAN.msg=`${SCAN.res.length} itens lidos, ${ok} reconhecidos como materiais do planejador.`}
  catch(e){SCAN.msg='Não consegui ler esse print. Use print da tela inteira do inventário.'}
  SCAN.busy=false;render();
}
function viewScan(g){
  const d=GDB.sp;const opts=r=>Object.keys(d.icons).filter(id=>(d.mat[id]||[])[1]===r).sort((a,b)=>d.mat[a][0].localeCompare(d.mat[b][0]));
  return `<section class="scan"><div class="scanh"><div><h2 class="sec" style="margin-top:0">Importar do jogo</h2>
  <p class="mut">Com o app <b>SP Scanner</b> no PC: F8 no inventário e F9 nos personagens. Depois é só apertar Ctrl+V aqui. Sem o app, cole prints do inventário que eu leio do mesmo jeito.</p></div>
  <label class="drop" id="sdrop"><input type="file" id="sfile" accept="image/*" multiple hidden>${SCAN.busy?'Lendo…':'Ctrl+V pra colar o resultado do scanner ou um print'}</label></div>
  ${SCAN.msg?`<p class="smsg">${esc(SCAN.msg)}</p>`:''}
  ${SCAN.res.length?`${(()=>{const row=(r,i)=>`<div class="sr ${r.on?'':'off'}"><input type="checkbox" data-son="${i}" ${r.on?'checked':''} aria-label="Usar este item"><img src="${r.thumb}" alt="">
    <select data-sid="${i}" aria-label="Item"><option value="">Não é material do plano</option>${opts(r.r).map(id=>`<option value="${id}" ${r.id===id?'selected':''}>${esc(d.mat[id][0])}</option>`).join('')}</select>
    <input type="number" min="0" data-sq="${i}" value="${r.qty}" aria-label="Quantidade"></div>`;const L=SCAN.res.map((r,i)=>[r,i]),ok=L.filter(([r])=>r.id),no=L.filter(([r])=>!r.id);return `<div class="sres">${ok.map(([r,i])=>row(r,i)).join('')}</div>${no.length?`<details class="sun"><summary>${no.length} itens não reconhecidos (livros de EXP, objetos de valor etc.). Abra pra corrigir se algum for material.</summary><div class="sres">${no.map(([r,i])=>row(r,i)).join('')}</div></details>`:''}`})()}
  <div class="sact"><button data-sapply class="pri">Aplicar no inventário (${SCAN.res.filter(r=>r.on&&r.id).length})</button><button data-sclear>Limpar</button></div>`:''}
  </section>`;
}

/* ---------- Planejador ---------- */
const PRE={zzz:{jog:[50,7,3],rec:[60,9,6]},wuwa:{jog:[80,6,0],rec:[90,6,0]},sp:{jog:[60,6,0],rec:[70,7,0]},ic:{jog:[60,6,0],rec:[70,7,0]}};
const PRE_TOP={zzz:[12,12],wuwa:[10,10,8],sp:[10,10],ic:[10,10]};
const PRESETS=[['jog','Jogável'],['rec','Recomendado'],['max','Máximo']];
/* Silver Palace: nível de personagem e de Motive não passa do teto do Nível de Crise da conta (NC 1..7) */
const SP_CAP=[30,40,50,60,70,80,80];
const spCap=()=>SP_CAP[Math.max(1,Math.min(7,((st.sp&&st.sp.acc&&st.sp.acc.cl)||3)|0))-1];
function skillOrder(g,c){const b=c&&g.b[c.n];return b?b.sk:g.bl.skills.map(s=>s[0])}
function makePreset(g,c,kind){
  const L=g.bl,o={lv:L.lvmax,wp:L.wmax,s:{},core:L.core?6:0};
  if(kind==='max'){L.skills.forEach(([k])=>o.s[k]=L.smax);return o}
  const p=PRE[g.id][kind];const lv=g.id==='sp'?spCap():p[0];o.lv=lv;o.wp=lv;o.core=L.core?p[2]:0;
  const ord=skillOrder(g,c);L.skills.forEach(([k])=>o.s[k]=p[1]);
  if(kind==='rec')(PRE_TOP[g.id]||[]).forEach((v,i)=>{if(ord[i])o.s[ord[i]]=v});
  return o;
}
function blank(g){const o={lv:1,wp:1,s:{},core:0};g.bl.skills.forEach(([k])=>o.s[k]=1);return o}
let selPlan=null;
function planOf(g){
  st.plan=st.plan||{};
  if(g.id==='sp'&&st.plan.sp&&!st.spCapFix){const cap=spCap();for(const id in st.plan.sp){const t=st.plan.sp[id]&&st.plan.sp[id].t;if(t){if(t.lv>cap)t.lv=cap;if(t.wp>cap)t.wp=cap}}st.spCapFix=1;save()}
  if(!st.plan[g.id]){st.plan[g.id]={};g.asc.prio.forEach(([n])=>{const c=byName(g,n);if(c&&owned(g,c.id))st.plan[g.id][c.id]={c:blank(g),t:makePreset(g,c,'rec')}});save()}
  return st.plan[g.id];
}
function dims(g,e){
  const L=g.bl,d=[['Nível',e.c.lv,e.t.lv],[L.wl,e.c.wp,e.t.wp]];
  const sc=L.skills.reduce((a,[k])=>a+Math.min(e.c.s[k]||1,e.t.s[k]||1),0),stt=L.skills.reduce((a,[k])=>a+(e.t.s[k]||1),0);
  d.push(['Skills',sc,stt]);if(L.core)d.push([L.core[0],Math.min(e.c.core,e.t.core),e.t.core]);
  return d;
}
function pct(g,e){const d=dims(g,e).filter(x=>x[2]>0);return Math.round(100*d.reduce((a,[,c,t])=>a+Math.min(c,t)/t,0)/d.length)}
function planIds(g,plan){const order=g.asc.prio.map(p=>p[0]);return Object.keys(plan).sort((a,b)=>{const na=(g.chars.find(c=>c.id===a)||{}).n,nb=(g.chars.find(c=>c.id===b)||{}).n;const ia=order.indexOf(na),ib=order.indexOf(nb);const ta=(ctier(g,na)||{}).tier,tb=(ctier(g,nb)||{}).tier;return (ta?TORD(ta):99)-(tb?TORD(tb):99)||(ia<0?99:ia)-(ib<0?99:ib)})}
function tasks(g,plan){
  const L=g.bl,out=[];const ids=planIds(g,plan);
  for(const id of ids){const c=g.chars.find(x=>x.id===id),e=plan[id];if(!c)continue;
    if(e.c.lv<e.t.lv)out.push([c,`Nível ${e.c.lv} → ${e.t.lv}`]);
    if(e.c.wp<e.t.wp)out.push([c,`${L.wl} ${e.c.wp} → ${e.t.wp}`]);
    for(const k of skillOrder(g,c)){const a=e.c.s[k]||1,b=e.t.s[k]||1;if(a<b)out.push([c,`${skName(g,k)} ${a} → ${b}`])}
    if(L.core&&e.c.core<e.t.core)out.push([c,`${L.core[0]} ${L.core[1][e.c.core]} → ${L.core[1][e.t.core]}`]);
  }
  return out;
}
const numIn=(id,v,max,lab)=>`<input type="number" inputmode="numeric" id="${id}" min="1" max="${max}" value="${v}" aria-label="${esc(lab)}">`;
let ptab='lv',planOpen=false;
function editor(g,c,e){
  const L=g.bl,b=g.b[c.n];
  // Silver Palace: o "atual" vem do Meu plano (nível, skills, Motive equipado e nível dele)
  const now=g.id==='sp'&&window.spCharNow?window.spCharNow(c.n):null;
  if(now){let ch=0;const up=(o,k,v)=>{if(v&&o[k]!==v){o[k]=v;ch=1}};
    up(e.c,'lv',now.lv);if(now.mot)up(e.c,'wp',now.wp||1);for(const k in now.s)if(now.s[k]&&e.c.s[k]!==now.s[k]){e.c.s[k]=now.s[k];ch=1}
    if(e.t.lv<e.c.lv)e.t.lv=e.c.lv;if(e.t.wp<e.c.wp)e.t.wp=e.c.wp;for(const k in e.c.s)if((e.t.s[k]||1)<e.c.s[k])e.t.s[k]=e.c.s[k];
    if(ch)save()}
  const motHead=now?(now.mot?`<div class="pm-mot"><img src="${esc(now.img||'')}" alt="" class="r${now.r||4}"><div><span class="mut small">Equipado agora</span><b>${esc(window.ptn?ptn('mot',now.mot):now.mot)}</b>${now.ref?`<span class="mut small">Sintonia ${now.ref}</span>`:''}</div><button type="button" class="pm-swap" data-spmotpick="${esc(c.n)}">Trocar</button></div>`:`<div class="pm-mot none"><span class="mut">Nenhum Motive marcado no Meu plano.</span><button type="button" class="pm-swap" data-spmotpick="${esc(c.n)}">Escolher Motive</button></div>`):'';
  const stp=(id,v,max,lab)=>`<span class="pst"><button type="button" data-pstep="${id}" data-d="-1" aria-label="${esc(lab)}: diminuir">−</button>${numIn(id,v,max,lab)}<button type="button" data-pstep="${id}" data-d="1" aria-label="${esc(lab)}: aumentar">+</button></span>`;
  const marks=(max,sk)=>sk?Array.from({length:max},(_,i)=>i+1):[...new Set([1,...Array.from({length:Math.floor(max/10)},(_,i)=>(i+1)*10),max])];
  const track=(id,v,max,sk,lab,cls)=>`<div class="pk ${cls}" data-pk="${id}" data-max="${max}" data-sk="${sk?1:0}" role="group" aria-label="${esc(lab)}">${marks(max,sk).map(x=>`<button type="button" data-pset="${id}" data-v="${x}" class="${x<=v?'on':''}${x===v?' cur':''}" aria-pressed="${x===v}" aria-label="${esc(lab)} ${x}">${x}</button>`).join('')}${numIn(id,v,max,lab)}</div>`;
  const r=(lab,kc,kt,vc,vt,max,sk)=>`<div class="pm-row2"><div class="pm-lh"><span class="elab">${esc(lab)}</span><span class="pm-v">${vc} <i>»</i> ${vt}</span><button type="button" class="pm-eq" data-pdone="${kc}|${kt}" ${vc>=vt?'disabled':''} title="Marcar como concluído: atual vira a meta">✓ cheguei</button></div>
    <div class="pm-line"><span>Atual</span>${track(kc,vc,max,sk,lab+' atual','c')}</div>
    <div class="pm-line"><span>Meta</span>${track(kt,vt,max,sk,lab+' meta','t')}</div></div>`;
  const coreSel=(id,v,lab)=>`<select id="${id}" aria-label="${lab}">${L.core[1].map((x,i)=>`<option value="${i}" ${v===i?'selected':''}>${x}</option>`).join('')}</select>`;
  const head=`<div class="pm-hd2"><span>Atual</span><span></span><span>Meta</span></div>`;
  const tabs=[['lv','Nível'],['sk','Skills'],['wp',L.wl],...(g.id==='sp'?[['psy','Psyche'],['gear','Equipamento']]:[]),...(b||g.id==='wuwa'?[['build','Build']]:[])];
  if(!tabs.some(x=>x[0]===ptab))ptab='lv';
  const cost=(()=>{const rr=costFor(g,c,e);if(!rr)return '';if(rr.miss)return '<p class="mut small">Sem dados de custo pra esse personagem ainda.</p>';
    const lab={lv:'Nível',sk:'Skills',wp:L.wl||'Motive'};
    return Object.keys(lab).map(k=>`<div data-pcost="${k}" ${(ptab===k||(ptab==='build'&&k==='lv'))?'':'hidden'}><div class="ft-h"><span>Custo de ${esc(lab[k])}</span></div>${farmTiles(g,rr.p[k],k==='lv'?rr.xp:0)}</div>`).join('')
      +`<details class="ft-tot"><summary>Total do personagem</summary>${farmTiles(g,rr.m,rr.xp)}</details>`
      +(g.id==='sp'&&window.spInsTotal?`<p class="mut small ft-exp">EXP de personagem já entra na conta (o bloco dos livros, em Vol. IV equivalentes; você tem <b>${nf(spInsTotal())} INS</b>). EXP de Motive ainda não: falta a tabela de EXP por nível. Seus marcadores somam <b>${nf(window.spMotExpTotal?spMotExpTotal():0)}</b> de EXP de Motive.</p>`:'')})();
  return `<div class="pm-box" role="dialog" aria-modal="true" aria-label="Metas de ${esc(c.n)}">
  <header class="pm-top" style="--ec:${elCol(g,c)}">${pic(g,c,elCol(g,c))}<div class="pm-tt"><h3>${esc(c.n)}</h3><span>${pct(g,e)}% da meta</span></div>
    <div class="pm-pre">${PRESETS.map(([k,v])=>`<button data-pre="${k}" title="Meta ${esc(v)}">${v}</button>`).join('')}</div>
    <button class="pm-ic" data-pfin="${c.id}" title="Tudo no meta (concluído)">✓</button><button class="pm-ic" data-rm="${c.id}" title="Tirar do plano"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg></button><button class="pm-ic" data-pclose title="Fechar (Esc)">✕</button></header>
  <nav class="pm-tabs" role="tablist">${tabs.map(([k,v])=>`<button role="tab" data-ptab="${k}" aria-selected="${k===ptab}">${esc(v)}</button>`).join('')}</nav>
  <div class="pm-body">
    <section data-pp="lv" ${ptab==='lv'?'':'hidden'}>${r('Nível','p-c-lv','p-t-lv',e.c.lv,e.t.lv,L.lvmax,false)}${L.core?`<div class="pm-row"><span class="elab">${L.core[0]}</span><div class="pm-ct">${coreSel('p-c-core',e.c.core,'Core atual')}<i>»</i>${coreSel('p-t-core',e.t.core,'Core meta')}</div></div>`:''}</section>
    <section data-pp="sk" ${ptab==='sk'?'':'hidden'}>${skillOrder(g,c).map(k=>r(skName(g,k),'p-c-s-'+k,'p-t-s-'+k,e.c.s[k]||1,e.t.s[k]||1,L.smax,true)).join('')}<p class="mut small">Na ordem de prioridade da build.</p></section>
    <section data-pp="wp" ${ptab==='wp'?'':'hidden'}>${motHead}${g.id==='wuwa'?wwWpBlock(g,c,e,c.id):''}${r(L.wl,'p-c-wp','p-t-wp',e.c.wp,e.t.wp,L.wmax,false)}</section>
    ${g.id==='sp'&&window.spPsyBlock?`<section data-pp="psy" ${ptab==='psy'?'':'hidden'}>${spPsyBlock(c.n)}</section><section data-pp="gear" ${ptab==='gear'?'':'hidden'}>${spGearBlock(c.n)}</section>`:''}
    ${b||g.id==='wuwa'?`<section data-pp="build" ${ptab==='build'?'':'hidden'} class="pm-build">${b?buildBody(g,c.n,b,true):''}${g.id==='wuwa'&&window.wwMyEchoes?window.wwMyEchoes(g,c.n):''}</section>`:''}
  </div>
  <footer class="pm-foot">${cost}</footer>
  </div>`;
}
function addToPlan(g,c){const plan=planOf(g);if(plan[c.id])return;const e={c:blank(g),t:makePreset(g,c,'rec')};const d=g.id==='sp'&&window.spGetChar?spGetChar(c.n):null;if(d){if(d.lv)e.c.lv=d.lv;if(d.wp)e.c.wp=d.wp;for(const k in d.s||{})if(d.s[k])e.c.s[k]=d.s[k]}plan[c.id]=e}

/* escolher personagem pro planejador: ícones, busca, inclui quem você ainda não tem */
function openPlanPicker(){
  const g=gameById(st.game);if(!g)return;const plan=planOf(g);
  const pool=g.chars.filter(c=>!plan[c.id]).sort((x,y)=>{const ta=ctier(g,x.n),tb=ctier(g,y.n);return (ta?TORD(ta.tier):99)-(tb?TORD(tb.tier):99)||x.n.localeCompare(y.n)});
  const mine=pool.filter(c=>owned(g,c.id)),rest=pool.filter(c=>!owned(g,c.id));
  document.getElementById('tbk')?.remove();const d=document.createElement('div');d.id='tbk';d.className='wpk';
  const row=c=>{const t=ctier(g,c.n);return `<button type="button" class="tbk-i" data-ppick="${c.id}" data-q="${esc((c.n+' '+(c.e||'')+' '+(c.s||'')).toLowerCase())}" style="--ec:${elCol(g,c)}"><img src="${CARDIMG(g,c)}" alt="" loading="lazy"><span><b>${esc(c.n)}</b><small>${elIco(g,c.e)}${esc(c.s||'')}</small></span>${t?`<span class="tb-t">${esc(t.tier)}</span>`:''}</button>`};
  const grp=(t,l)=>l.length?`<h4 class="tbk-g" data-grp>${t}</h4>${l.map(row).join('')}`:'';
  d.innerHTML=`<div class="wpk-bg" data-tbclose></div><div class="wpk-box tbk-box" role="dialog" aria-label="Adicionar personagem ao planejador"><div class="wpk-h"><b>Adicionar ao planejador</b><button type="button" class="pill" data-tbclose>Fechar</button></div>
    <input type="search" placeholder="Buscar nome, elemento ou função…" class="wpk-q tbk-q" aria-label="Buscar personagem"><div class="tbk-l">${grp('Na sua conta',mine)}${grp('Ainda não tenho — farmar antes de conseguir',rest)}${pool.length?'':'<p class="mut">Todos os personagens já estão no planejador.</p>'}</div></div>`;
  document.body.appendChild(d);d.querySelector('.tbk-q').focus();
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-pickplan]')){openPlanPicker();return}
  const p=e.target.closest('[data-ppick]');if(p){const g=gameById(st.game),id=p.dataset.ppick,c=g.chars.find(x=>x.id===id);document.getElementById('tbk')?.remove();if(!c)return;addToPlan(g,c);selPlan=id;planOpen=true;ptab='lv';save();render()}
});
/* Meus personagens (SP): tudo que o scanner leu, guardado aqui; o planejador só tem quem você escolher */
function viewMeus(g){
  const plan=planOf(g),own=g.chars.filter(c=>owned(g,c.id));
  const dat=c=>(window.spGetChar&&spGetChar(c.n))||{};
  own.sort((a,b)=>((dat(b).lv||0)-(dat(a).lv||0))||a.n.localeCompare(b.n));
    const S={bas:'Padrão',ski:'Skill',ult:'Ult',tac:'Tático'};
  const card=c=>{const d=dat(c),s=d.s||{},on=!!plan[c.id],has=d.lv||d.wp||Object.keys(s).length,cap=d.cap||60,done=has&&(d.lv||1)>=cap;
    const sk=Object.keys(S).map(k=>`<span>${S[k]}<b>${s[k]??1}</b></span>`).join('')+`<span>Pass.<b>${d.pas?'1':'0'}</b></span>`;
    return `<div class="mp ${has?'':'nd'} ${on?'on':''}" style="--ec:${elCol(g,c)}">
    <div class="mp-art" data-info="${c.id}" role="button" tabindex="0" aria-label="Abrir ficha de ${esc(c.n)}">${CARDIMG(g,c)?`<img src="${CARDIMG(g,c)}" alt="" loading="lazy" decoding="async">`:''}
      <span class="mp-el">${elIco(g,c.e)}</span>
      <div class="mp-b"><b class="mp-nm">${esc(c.n)}</b><span class="mp-lv">${has?`Nv ${d.lv||1}<i>/${cap}</i>${done?' ✓':''}`:'sem dados'}</span></div>
      ${has?`<div class="mp-more"><span>Motive<b>${d.wp??1}</b></span>${sk}</div>`:''}</div>
    <button type="button" class="mp-tg" data-mpl="${c.id}" aria-pressed="${on}" aria-label="${on?'Tirar '+esc(c.n)+' do planejador':'Colocar '+esc(c.n)+' no planejador'}" title="${on?'No planejador (clique pra tirar)':'Colocar no planejador'}">${on?'✓':'+'}</button>${d.psy?`<span class="mp-ps on" title="Psyche ${d.psy|0}">P${d.psy|0}</span>`:''}</div>`};
  const miss=g.chars.filter(c=>!owned(g,c.id));
  const cardNo=c=>`<div class="mp nd na"><div class="mp-art" data-info="${c.id}" role="button" tabindex="0" aria-label="Abrir ficha de ${esc(c.n)}">${CARDIMG(g,c)?`<img src="${CARDIMG(g,c)}" alt="" loading="lazy" decoding="async">`:''}<span class="mp-el">${elIco(g,c.e)}</span><div class="mp-b"><b class="mp-nm">${esc(c.n)}</b><span class="mp-lv">não obtido</span></div></div></div>`;
  const a=own.filter(c=>plan[c.id]),b=own.filter(c=>!plan[c.id]);
  const sec=(t,L,hint)=>L.length?`<section class="mp-sec"><h3>${t} <small>${L.length}</small></h3>${hint?`<p class="mut small">${hint}</p>`:''}<div class="mp-grid">${L.map(card).join('')}</div></section>`:'';
  return `<p class="lead">Tudo que o scanner leu fica guardado aqui. Passe o mouse num personagem pra ver Motive e skills, clique pra abrir a ficha. O <b>＋</b> coloca no planejador, e só quem está lá entra no cálculo de materiais.</p>
  ${own.length?sec('No planejador',a,'')+sec('Fora do planejador',b,''):'<p class="mut">Nenhum personagem ainda. Rode o scanner (F9) e cole aqui com Ctrl+V, ou marque os que você tem na aba Builds.</p>'}${miss.length?`<section class="mp-sec"><h3>Não obtidos <small>${miss.length}</small></h3><div class="mp-grid">${miss.map(cardNo).join('')}</div></section>`:''}`;
}
document.addEventListener('click',e=>{
  const m=e.target.closest('[data-mpl]');if(m){const g=gameById('sp'),c=g.chars.find(x=>x.id===m.dataset.mpl),plan=planOf(g);if(plan[c.id]){delete plan[c.id];if(selPlan===c.id){selPlan=null;planOpen=false}}else addToPlan(g,c);save();render();return}
  if(e.target.closest('[data-pclear]')){const g=gameById(st.game);if(confirm('Tirar todos os personagens do planejador? Seus dados em Meus personagens ficam guardados.')){st.plan[g.id]={};selPlan=null;planOpen=false;save();render()}}
});
/* gastar de verdade: ao subir o nível atual (nível, skill, Motive) o site tira do inventário o custo do passo; ao descer, devolve */
function toast(msg){let d=document.getElementById('pg-toast');if(!d){d=document.createElement('div');d.id='pg-toast';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99;max-width:min(92vw,560px);background:#1b1713;color:#fff;border:1px solid #c9a24a;border-radius:10px;padding:10px 14px;font-size:13px;box-shadow:0 6px 24px rgba(0,0,0,.35)';document.body.appendChild(d)}d.textContent=msg;d.style.display='block';clearTimeout(d._t);d._t=setTimeout(()=>d.style.display='none',5000)}
function spendDelta(g,c,old,now,tgt){
  if(!DB(g)||!c)return;
  const T={lv:Math.max(tgt.lv,old.lv,now.lv),wp:Math.max(tgt.wp,old.wp,now.wp),core:tgt.core||0,s:{}};
  for(const k in Object.assign({},tgt.s,old.s,now.s))T.s[k]=Math.max(tgt.s[k]||1,old.s[k]||1,now.s[k]||1);
  const a=costFor(g,c,{c:old,t:T}),b=costFor(g,c,{c:now,t:T});if(!a||!b||a.miss||b.miss)return;
  st.inv=st.inv||{};const inv=(st.inv[g.id]=st.inv[g.id]||{});const parts=[];
  for(const id of new Set([...Object.keys(a.m),...Object.keys(b.m)])){const d=(a.m[id]||0)-(b.m[id]||0);if(!d)continue;
    inv[id]=Math.max(0,(inv[id]||0)-d);
    if(id==='1'&&g.id==='sp'&&window.spAcc)window.spAcc().oz=inv[id];
    const nm=(DB(g).mat&&DB(g).mat[id]&&DB(g).mat[id][0])||('item '+id);parts.push(`${d>0?'−':'+'}${nf(Math.abs(d))} ${nm}`)}
  if(parts.length)toast((parts[0][0]==='−'?'Descontado do inventário: ':'Devolvido ao inventário: ')+parts.slice(0,5).join(', ')+(parts.length>5?` e mais ${parts.length-5}`:''));
}
function viewPlano(g){
  const plan=planOf(g),ids=planIds(g,plan);
  if(g.id==='sp'&&window.spGetChar)for(const id of ids){const c=g.chars.find(x=>x.id===id),d=c&&window.spGetChar(c.n);if(!d)continue;const e=plan[id].c;if(d.lv)e.lv=d.lv;if(d.wp)e.wp=d.wp;for(const k in d.s||{})if(d.s[k])e.s[k]=d.s[k]}
  if(!selPlan||!plan[selPlan])selPlan=ids[0]||null;
  const cand=g.chars.filter(c=>owned(g,c.id)&&!plan[c.id]);
  const sel=selPlan&&g.chars.find(c=>c.id===selPlan);
  const tk=tasks(g,plan);
  return `<div class="plan">
  ${sel&&planOpen?`<div class="pmodal side" data-pbg>${editor(g,sel,plan[selPlan])}</div>`:''}
  <div class="pmain">
    <div class="tools"><button type="button" class="padd-btn" data-pickplan="1">+ Adicionar personagem</button>
    <button type="button" data-preall="rec">Meta recomendada em todos</button>${ids.length?`<button type="button" data-pclear="1">Esvaziar planejador</button>`:''}<span class="mut">Clique num personagem pra editar nível, skills e ${g.id==='wuwa'?'nós do Forte':'Motive'}.</span></div>
    <div class="pcards">${ids.map(id=>{const c=g.chars.find(x=>x.id===id);if(!c)return '';const e=plan[id],p=pct(g,e);return `<button class="pcard gc pc" data-sel="${id}" aria-pressed="true" style="--ec:${elCol(g,c)}">
      <span class="gc-art">${CARDIMG(g,c)?`<img src="${CARDIMG(g,c)}" alt="" loading="lazy" decoding="async">`:''}</span>
      <span class="pc-x" data-rm="${id}" role="button" tabindex="0" aria-label="Tirar ${esc(c.n)} do planejador" title="Tirar do planejador">×</span><span class="pc-pct ${p>=100?'ok':''}">${p}%</span>${owned(g,c.id)?'':'<span class="pc-no" title="Você ainda não tem este personagem. O planejador mostra o que farmar até conseguir.">Ainda não tenho</span>'}
      <div class="pi"><div class="pt"><span class="gc-meta">${elIco(g,c.e)}${esc(c.s||'')}</span><b class="gc-nm" style="--fs:${Math.max(...c.n.split(' ').map(w=>w.length))>9?16:19}px">${esc(c.n)}</b></div>
      ${dims(g,e).map(([l,a,t])=>`<div class="bar2"><span>${esc(l)}</span><div class="trk"><i style="width:${t?Math.min(100,100*Math.min(a,t)/t):100}%"></i></div><em>${l===g.bl.core?.[0]?g.bl.core[1][a]+'/'+g.bl.core[1][t]:a+'/'+t}</em></div>`).join('')}${farmBadge(g,c,e)}</div></button>`}).join('')}</div>
    ${g.id==='sp'&&DB(g)?viewScan(g):''}
    ${DB(g)?(()=>{const tot={};let miss=[],txp=0;for(const id of ids){const c=g.chars.find(x=>x.id===id);const r=costFor(g,c,plan[id]);if(r&&r.miss)miss.push(c.n);else if(r){addC(tot,Object.entries(r.m));txp+=r.xp||0}}st.inv=st.inv||{};st.inv[g.id]=st.inv[g.id]||{};return `<h2 class="sec">Materiais pra todas as metas</h2><p class="mut">Digite quanto você tem de cada um pra ver o que falta farmar.</p>${txp?(()=>{const h=window.spInsTotal?spInsTotal():0,f=Math.max(0,txp-h);return `<p class="xp-sum ${f?'bad':'ok'}">EXP de personagem: precisa <b>${nf(txp)} INS</b>, você tem ${nf(h)} em livros. ${f?`Faltam ${nf(f)} INS (uns ${nf(Math.ceil(f/20000))} Vol. IV).`:'Os livros já cobrem tudo.'}</p>`})():''}${matList(g,tot,st.inv[g.id],true)}${miss.length?`<p class="note">Sem dados de custo: ${miss.map(esc).join(', ')}.</p>`:''}`})():''}
    <h2 class="sec">Próximos upgrades</h2>
    ${tk.length?(()=>{const li=([c,txt])=>`<li>${pic(g,c,elCol(g,c))}<b>${esc(c.n)}</b><span>${esc(txt)}</span></li>`;return `<ol class="tasks">${tk.slice(0,6).map(li).join('')}</ol>${tk.length>6?`<details class="tmore"><summary>Ver mais ${Math.min(tk.length,30)-6} upgrades</summary><ol class="tasks" start="7">${tk.slice(6,30).map(li).join('')}</ol></details>`:''}`})():'<p>Tudo nas metas.</p>'}
    <p class="note">A ordem segue a prioridade do guia de ascensão.${g.id==='wuwa'?' Os custos incluem EXP e créditos de nível, ascensões, skills, nós do Forte (inatas e bônus de atributo) e a arma (escolha a raridade dela na aba Arma). Ecos não entram. O EXP entre dois marcos de nível é aproximado.':DB(g)?' Os custos incluem quebras de nível (Potential Break), skills e Motive. O EXP pra subir de nível não entra, porque o banco não traz esse dado.':' Este jogo ainda não tem banco de materiais, então o app mostra só o que falta subir.'}</p>
  </div></div>`;
}
/* Meu plano (WuWa, ZZZ, IC): passos personalizados com "Feito", build por personagem, próximo pull e time */
function stepsOf(g,plan){
  const L=g.bl,out=[];
  for(const id of planIds(g,plan)){const c=g.chars.find(x=>x.id===id),e=plan[id];if(!c)continue;
    if(e.c.lv<e.t.lv)out.push({c,id,k:'lv',txt:`Nível ${e.c.lv} → ${e.t.lv}`});
    if(e.c.wp<e.t.wp)out.push({c,id,k:'wp',txt:`${L.wl} ${e.c.wp} → ${e.t.wp}`});
    for(const k of skillOrder(g,c)){const a=e.c.s[k]||1,b=e.t.s[k]||1;if(a<b)out.push({c,id,k:'s:'+k,txt:`${skName(g,k)} ${a} → ${b}`})}
    if(L.core&&e.c.core<e.t.core)out.push({c,id,k:'core',txt:`${L.core[0]} ${L.core[1][e.c.core]} → ${L.core[1][e.t.core]}`});
  }
  return out;
}
function viewMeuPlano(g){
  const plan=planOf(g),ids=planIds(g,plan),steps=stepsOf(g,plan);
  st.bdone=st.bdone||{};const bd=st.bdone[g.id]=st.bdone[g.id]||{};
  const np=nextPull(g),team=g.teams.find(t=>t.now)||g.teams[0],miss=teamStatus(g,team);
  const tot=ids.length?Math.round(ids.reduce((a,id)=>a+pct(g,plan[id]),0)/ids.length):0;
  const li=x=>`<li class="mpst">${pic(g,x.c,elCol(g,x.c))}<b>${esc(x.c.n)}</b><span>${esc(x.txt)}</span><button type="button" class="refresh" data-pgdone="${x.id}|${x.k}">Feito</button></li>`;
  const L=g.bl,cks=[['w',L.w],['set',L.set],['main',L.main]];
  const builds=ids.map(id=>{const c=g.chars.find(x=>x.id===id),b=c&&g.b[c.n];if(!b)return '';const d=bd[id]||{};
    const val={w:(b.w||[]).slice(0,3).join(' › '),set:(b.set||[]).join(' · '),main:b.main||''};
    return `<div class="mpb">${pic(g,c,elCol(g,c))}<div><b>${esc(c.n)}</b>${b.sub?`<p class="mut small">Substats: ${esc(b.sub)}</p>`:''}
    ${cks.map(([k,lab])=>val[k]?`<label class="mpk"><input type="checkbox" data-bchk="${id}|${k}" ${d[k]?'checked':''}> <span><em>${esc(lab)}</em> ${esc(val[k])}</span></label>`:'').join('')}</div></div>`}).join('');
  const pulls=g.pulls.filter(p=>p.dec!=='Pular'&&!pullGone(p)&&!(byName(g,p.c)&&owned(g,byName(g,p.c).id))).slice(0,4);
  return `<p class="lead">O que falta na sua conta, em ordem. Marque "Feito" quando subir no jogo e o planejador atualiza o nível atual.</p>
  ${g.id==='wuwa'?`<div class="tools"><button type="button" class="pri" data-wwcopy><span class="bl">Copiar resumo da conta</span></button><span class="mut">Copia nível, arma, skills, metas e ecos equipados dos seus personagens, em texto pra colar no chat.</span></div>`:''}
  <dl class="facts2"><dt>Progresso das metas</dt><dd>${ids.length?tot+'%':'Adicione personagens no Planejador'}</dd><dt>Próximo pull</dt><dd>${np?esc(np.c)+' <span class="mut">'+esc(np.win)+'</span>':'Nenhum pendente'}</dd><dt>Time principal</dt><dd>${miss.length?'Falta '+miss.map(esc).join(', '):'Completo'}</dd></dl>
  <h2 class="sec">Fazer agora</h2>
  ${steps.length?`<ol class="tasks">${steps.slice(0,8).map(li).join('')}</ol>${steps.length>8?`<details class="tmore"><summary>Ver mais ${Math.min(steps.length,40)-8} passos</summary><ol class="tasks" start="9">${steps.slice(8,40).map(li).join('')}</ol></details>`:''}`:(ids.length?'<p>Tudo nas metas. Aumente a meta no Planejador.</p>':'<p class="mut">Nenhum personagem no planejador ainda. Abra a aba Planejador e adicione os da sua conta.</p>')}
  <h2 class="sec">Build dos seus personagens</h2>${builds?`<div class="mpbs">${builds}</div>`:'<p class="mut">Sem build cadastrada pra quem está no planejador.</p>'}
  <h2 class="sec">Próximos pulls</h2>${pulls.length?`<ol class="tasks">${pulls.map(p=>`<li class="mpst"><b>${esc(p.c)}</b><span>${esc(p.win)}: ${esc(p.why)}</span><span class="pill ok">${esc(p.dec)}</span></li>`).join('')}</ol>`:'<p>Nada pendente.</p>'}
  <p class="note">Veja os times na aba Times${miss.length?`; falta ${miss.map(esc).join(', ')} pro time principal`:''}. Aqui não há inventário de materiais: o app mostra o que falta subir.</p>`;
}
/* Meu plano do WuWa, no mesmo formato do Silver Palace: o que fazer em ordem, o que farmar, estado dos personagens */
function wwStepCost(g,c,e,k){
  const e2={c:JSON.parse(JSON.stringify(e.c)),t:JSON.parse(JSON.stringify(e.c)),wr:e.wr};
  if(k==='lv')e2.t.lv=e.t.lv;else if(k==='wp')e2.t.wp=e.t.wp;else if(k.startsWith('s:')){const s=k.slice(2);e2.t.s[s]=e.t.s[s]}else return null;
  const r=costFor(g,c,e2);return r&&!r.miss?r.m:null;
}
function wwMN(d,id){const n=((d&&d.mat||{})[id]||[id])[0];if(!window.__wwen&&window.__wwpt){const e={};for(const k in window.__wwpt)e[window.__wwpt[k]]=k;window.__wwen=e}return (window.__wwen&&window.__wwen[n])||n}
const WWSRC={Drop:'Inimigos do mundo (núcleos)',Forja:'Domínio de forja, Desafio de Simulação',Local:'Mundo aberto (item regional)',Chefe:'Chefe de Tacet (Desafio de Chefe)',Semanal:'Chefe semanal',Exp:'EXP: poções e Simulação',Currency:'Créditos Shell'};
function wwChips(g,m){
  const d=DB(g),inv=(st.inv||{})[g.id]||{};if(!d||!m)return '';
  const ids=Object.keys(m).sort((x,y)=>(x==='1'?-1:y==='1'?1:(d.mat[y]?.[1]||0)-(d.mat[x]?.[1]||0)));
  if(!ids.length)return '';
  return `<div class="spm-cost">${ids.map(id=>{const i=d.mat[id]||[id,1],n=m[id],h=inv[id]||0,ok=h>=n;
    const nm=wwMN(d,id);return `<span class="spm-mc ${ok?'ok':'bad'}" title="${esc(nm)}: você tem ${nf(h)}, precisa de ${nf(n)}">${d.icons[id]?`<img src="${d.icons[id]}" alt="" width="20" height="20" loading="lazy">`:''}<b>${nf(n)}</b><em>${esc(nm)}</em>${ok?'<i>✓</i>':(h>0?`<i>falta ${nf(n-h)}</i>`:'')}</span>`}).join('')}</div>`;
}
function wwCard(g,c,e,id){
  const L=g.bl,col=elCol(g,c),lvm=L.lvmax||90,wm=L.wmax||90,sm=L.smax||10;
  const marks=(lvm===90?[1,20,40,50,60,70,80,90]:[1,...Array.from({length:Math.floor(lvm/10)},(_,i)=>(i+1)*10)]),img=CARDIMG(g,c);
  const trk=(f,cur,mx,lab)=>`<div class="pk c cr-trk" role="group" aria-label="${esc(c.n+': '+lab)}">${marks.filter(x=>x<=mx).map(x=>`<button type="button" data-wset="${id}|${f}|${x}" class="${x<=cur?'on':''}${x===cur?' cur':''}" aria-pressed="${x===cur}">${x}</button>`).join('')}<input type="number" inputmode="numeric" data-wnum="${id}|${f}" min="1" max="${mx}" value="${cur}" aria-label="${esc(c.n+' '+lab+' exato')}" style="width:52px"></div>`;
  const sk=k=>{const v=e.c.s[k]||1;return `<div class="cr-skr"><span class="cr-skn">${esc(skName(g,k).replace('Ataque ',''))}</span><div class="cr-seg" role="group" aria-label="${esc(c.n+' '+skName(g,k))}">${Array.from({length:sm},(_,i)=>i+1).map(x=>`<button type="button" data-wset="${id}|s:${k}|${x}" class="${x<=v?'on':''}" aria-label="${esc(skName(g,k))} ${x}" aria-pressed="${x===v}" title="${x}"></button>`).join('')}</div><b class="cr-skv">${v}</b></div>`};
  return `<article class="cr ${e.c.lv>=e.t.lv&&e.c.wp>=e.t.wp?'full':''}" style="--ec:${col}">
  <div class="cr-id"><span class="cr-art">${img?`<img src="${img}" alt="" loading="lazy">`:''}</span><div class="cr-nm"><b>${esc(c.n)}</b><span>${esc((g.el[c.e]||[c.e])[0])}${c.w?' · '+esc(c.w):''}</span></div></div>
  <div class="cr-mid"><div class="cr-lvh"><span>Nível</span><b>${e.c.lv}<i>/ ${e.t.lv}</i></b></div>${trk('lv',e.c.lv,lvm,'nível')}
    <div class="cr-lvh" style="margin-top:12px"><span>${esc(L.wl)}</span><b>${e.c.wp}<i>/ ${e.t.wp}</i></b></div>${g.id==='wuwa'?wwWpBlock(g,c,e,id):''}"${trk('wp',e.c.wp,wm,L.wl)}
    ${L.core?`<div class="cr-lvh" style="margin-top:12px"><span>${esc(L.core[0])}</span><b>${esc(L.core[1][e.c.core||0])}<i>/ ${esc(L.core[1][e.t.core||0])}</i></b></div><div class="pk c cr-trk" role="group">${L.core[1].map((n,i)=>`<button type="button" data-wset="${id}|core|${i}" class="${i<=(e.c.core||0)?'on':''}${i===(e.c.core||0)?' cur':''}" aria-pressed="${i===(e.c.core||0)}">${esc(n)}</button>`).join('')}</div>`:''}</div>
  ${L.skills.length?`<div class="cr-sk"><span class="cr-lab">Skills</span>${skillOrder(g,c).map(sk).join('')}</div>`:''}</article>`;
}
function viewMeuWW(g){
  const plan=planOf(g),ids=planIds(g,plan),steps=stepsOf(g,plan);
  st.bdone=st.bdone||{};const bd=st.bdone[g.id]=st.bdone[g.id]||{};
  const np=nextPull(g),team=g.teams.find(t=>t.now)||g.teams[0],miss=teamStatus(g,team);
  const tot=ids.length?Math.round(ids.reduce((a,id)=>a+pct(g,plan[id]),0)/ids.length):0;
  const tagOf=k=>k==='lv'?'Nível':k==='wp'?'Arma':k.startsWith('s:')?'Skill':'Forte';
  const invM=(st.inv||{})[g.id]||{},hasInv=Object.values(invM).some(v=>v>0);
  let all=steps.map(x=>({...x,cost:wwStepCost(g,x.c,plan[x.id],x.k)}));
  // ordem: mais ganho por material gasto. Time principal na frente; passo caro de quem está fora do time vira "Depois".
  {const d0=DB(g),tm=new Set((team&&team.m)||[]);
   const cost1=x=>{if(!x.cost||!d0)return 3;let s=0;for(const [id,n] of Object.entries(x.cost)){const m=d0.mat[id];if(id==='1')s+=n/100000;else if(id==='exp'||id==='wexp')s+=n/600000;else s+=n*((m&&m[1])||3)/6}return s};
   all.forEach((x,i)=>{const idx=ids.indexOf(x.id),inT=tm.has(x.c.n),w=inT?3:.6+1/(1+.12*Math.max(0,idx)),tw=x.k.startsWith('s:')?1.3:x.k==='wp'?.9:1;x.cs=cost1(x);x.sc=w*tw/(.5+x.cs);x.i0=i;x.later=!inT&&x.cs>20});
   all.sort((p,q)=>(p.later-q.later)||(q.sc-p.sc)||(p.i0-q.i0))}
  const ready=x=>!!x.cost&&Object.keys(x.cost).length>0&&Object.entries(x.cost).every(([id,n])=>(invM[id]||0)>=n);
  if(hasInv){const r=all.filter(ready),o=all.filter(x=>!ready(x));all=[...r,...o];r.forEach(x=>x.rdy=1)}
  all.forEach((x,i)=>{x.tag=i===0?'Agora':x.rdy?'Pronto':x.later?'Depois':tagOf(x.k)});
  // gargalo: material que mais trava passos (ignora moeda e EXP)
  const bn={};for(const x of all)if(x.cost&&!x.rdy)for(const [id,n] of Object.entries(x.cost)){if(id==='1'||id==='exp'||id==='wexp')continue;if((invM[id]||0)<n)bn[id]=(bn[id]||0)+1}
  const bt=Object.entries(bn).sort((p,q)=>q[1]-p[1])[0],bd0=DB(g),bnH=bt&&bt[1]>=2&&bd0?`<p class="spm-bn"><b>Gargalo:</b> ${esc(wwMN(bd0,bt[0]))} trava ${bt[1]} passos. Farme esse primeiro${bd0.mat[bt[0]]&&WWSRC[bd0.mat[bt[0]][2]]?' em: '+esc(WWSRC[bd0.mat[bt[0]][2]]):''}.</p>`:'';
  // ecos x build (só com scan importado)
  const ecoIssues=window.wwEchoCheck&&g.id==='wuwa'?ids.map(id=>{const c=g.chars.find(x=>x.id===id);const r=c&&wwEchoCheck(g,c);return r&&r.length?{c,r}:null}).filter(Boolean):[];
  const li=x=>`<li><span class="spm-tag t-${x.tag}">${x.tag}</span><div><b>${esc(x.c.n)}: ${esc(x.txt)}</b>${wwChips(g,x.cost)}</div><button type="button" class="refresh" data-pgdone="${x.id}|${x.k}">Feito</button></li>`;
  const eli=x=>x.r.map(t=>`<li><span class="spm-tag t-Ecos">Ecos</span><div><b>${esc(x.c.n)}: ajuste os ecos</b><p>${esc(t)}</p></div></li>`).join('');
  const need={};for(const x of all)if(x.cost)for(const id in x.cost)need[id]=(need[id]||0)+x.cost[id];
  const d=DB(g),inv=(st.inv||{})[g.id]||{};
  const farm=!d?[]:Object.entries(need).map(([id,n])=>[id,n,Math.max(0,n-(inv[id]||0))]).filter(m=>m[2]>0).sort((a,b)=>(a[0]==='1'?-1:b[0]==='1'?1:(d.mat[b[0]]?.[1]||0)-(d.mat[a[0]]?.[1]||0)));
  const fli=([id,n,f])=>{const m=d.mat[id]||[id,1];return `<li class="r${m[1]}">${d.icons[id]?`<img src="${d.icons[id]}" alt="" width="32" height="32" loading="lazy">`:''}<div><b>${esc(wwMN(d,id))}</b><span>faltam ${nf(f)} de ${nf(n)}</span></div></li>`};
  const fgrp={};for(const m of farm){const t=(d.mat[m[0]]||[])[2]||'Exp';(fgrp[t]=fgrp[t]||[]).push(m)}
  const farmH=farm.length?`<section><h2 class="sec">O que farmar</h2><p class="mut">Soma do que os passos acima pedem, menos o que você tem, separada por onde se farma. Preencha o que tem tocando num material em Planejador.</p>
    ${['Drop','Forja','Chefe','Semanal','Local','Exp','Currency'].filter(t=>fgrp[t]).map(t=>`<h3 class="spm-sub">${esc(WWSRC[t]||t)}</h3><ul class="spm-farm">${fgrp[t].map(fli).join('')}</ul>`).join('')}</section>`:'';
  const cks=[['w',g.bl.w],['set',g.bl.set],['main',g.bl.main]];
  const builds=ids.map(id=>{const c=g.chars.find(x=>x.id===id),b=c&&g.b[c.n];if(!b)return '';const dd=bd[id]||{};
    const val={w:(b.w||[]).slice(0,3).join(' › '),set:(b.set||[]).join(' · '),main:b.main||''};
    return `<div class="mpb">${pic(g,c,elCol(g,c))}<div><b>${esc(c.n)}</b>${b.sub?`<p class="mut small">Substats: ${esc(b.sub)}</p>`:''}${cks.map(([k,lab])=>val[k]?`<label class="mpk"><input type="checkbox" data-bchk="${id}|${k}" ${dd[k]?'checked':''}> <span><em>${esc(lab)}</em> ${esc(val[k])}</span></label>`:'').join('')}</div></div>`}).join('');
  const pulls=g.pulls.filter(p=>p.dec!=='Pular'&&!pullGone(p)&&!(byName(g,p.c)&&owned(g,byName(g,p.c).id))).slice(0,4);
  return `<div class="spm">
  <section class="spm-acc"><h2 class="sec">Sua conta</h2>
    ${g.id==='wuwa'?`<div class="tools"><button type="button" class="pri" data-wwcopy><span class="bl">Copiar resumo da conta</span></button><span class="mut">Copia nível, arma, skills, metas e ecos equipados, em texto pra colar no chat.</span></div>`:''}
    <dl class="facts2"><dt>Progresso das metas</dt><dd>${ids.length?tot+'%':'Adicione personagens no Planejador'}</dd><dt>Próximo pull</dt><dd>${np?esc(np.c)+' <span class="mut">'+esc(np.win)+'</span>':'Nenhum pendente'}</dd><dt>Time principal</dt><dd>${miss.length?'Falta '+miss.map(esc).join(', '):'Completo'}</dd></dl>
    <div class="spm-bar" role="img" aria-label="Progresso das metas ${tot}%"><i style="width:${tot}%"></i></div>
  </section>
  <section><h2 class="sec">O que fazer, em ordem</h2>
    ${bnH}
    ${all.length?`<ol class="spm-todo">${all.slice(0,12).map(li).join('')}</ol>${all.length>12?`<details class="spm-more"><summary>Ver mais ${Math.min(all.length,60)-12} passos</summary><ol class="spm-todo" style="margin-top:10px">${all.slice(12,60).map(li).join('')}</ol></details>`:''}`:(ids.length?'<p>Tudo nas metas. Aumente a meta no Planejador.</p>':'<p class="mut">Nenhum personagem no planejador ainda. Abra a aba Planejador e adicione quem você quer evoluir.</p>')}
    ${ecoIssues.length?`<h3 class="spm-sub">Ecos que não batem com a build</h3><ol class="spm-todo">${ecoIssues.map(eli).join('')}</ol>`:''}
    <p class="note">${hasInv?'Passos com todo o material no seu inventário vêm primeiro ("Pronto"). ':''}A ordem põe o time principal na frente e o que rende mais por material gasto; passos caros de quem está fora do time viram "Depois". Recalcula quando você marca "Feito" ou muda o estado abaixo. ${g.id==='wuwa'?'Ecos não entram no custo.':''}</p>
  </section>
  ${farmH}
  ${ids.length?`<section><h2 class="sec">Estado dos personagens</h2>
    <div class="tools"><button type="button" data-wall="1">Todos nas metas</button><span class="mut">Use depois de subir tudo no jogo. O scanner também preenche isso sozinho.</span></div>
    <div class="spm-list">${ids.map(id=>{const c=g.chars.find(x=>x.id===id);return c?wwCard(g,c,plan[id],id):''}).join('')}</div></section>`:''}
  <section><h2 class="sec">Build dos seus personagens</h2>${builds?`<div class="mpbs">${builds}</div>`:'<p class="mut">Sem build cadastrada pra quem está no planejador.</p>'}</section>
  <section><h2 class="sec">Próximos pulls</h2>${pulls.length?`<ol class="tasks">${pulls.map(p=>`<li class="mpst"><b>${esc(p.c)}</b><span>${esc(p.win)}: ${esc(p.why)}</span><span class="pill ok">${esc(p.dec)}</span></li>`).join('')}</ol>`:'<p>Nada pendente.</p>'}
    <p class="note">Veja os times na aba Times.</p></section></div>`;
}

let wwiq='';
function viewWWInv(g){
  const d=DB(g);if(!d)return '<p class="mut">Carregando…</p>';
  const inv=(st.inv||{})[g.id]||{},need=(window.PG&&PG.needs&&PG.needs(g))||{},last=st.wwinv;
  const ids=Object.keys(d.mat).filter(id=>id!=='1');
  const q=wwiq.trim().toLowerCase(),have=ids.filter(id=>(inv[id]||0)>0).length;
  const row=id=>{const m=d.mat[id],h=inv[id]||0,n=need[id]||0;
    return `<label class="wiv r${m[1]}" data-q="${esc(m[0].toLowerCase())}">${d.icons[id]?`<img src="${d.icons[id]}" alt="" width="36" height="36" loading="lazy">`:'<span class="wiv-i"></span>'}<span class="wiv-n"><b>${esc(m[0])}</b>${n?`<small class="${h>=n?'ok':'bad'}">${h>=n?'✓ ':'falta '+nf(n-h)+' · '}precisa de ${nf(n)}</small>`:''}</span><input type="number" min="0" inputmode="numeric" data-ftinv="${id}" value="${h||''}" placeholder="0" aria-label="Quantos ${esc(m[0])} eu tenho"></label>`};
  const list=ids.filter(id=>!q||d.mat[id][0].toLowerCase().includes(q)||(window.__wwptr&&(window.__wwptr[id]||'').toLowerCase().includes(q)))
    .sort((x,y)=>((inv[y]||0)>0)-((inv[x]||0)>0)||(need[y]||0)-(need[x]||0)||(d.mat[y][1]-d.mat[x][1]));
  return `<p class="lead">O que você tem de material. O "Meu plano" usa isso pra mostrar o que falta farmar e o que já dá pra fazer agora.</p>
  <section class="wiv-imp"><h2 class="sec">Importar do scanner</h2>
    <p class="mut">Rode o scanner em "Materiais (bolsa)" e aperte Ctrl+V aqui (em qualquer aba), ou cole o texto abaixo.</p>
    <textarea id="wwinv-ta" rows="3" placeholder='{"app": "ww-scanner", "inv": {...}}' aria-label="Resultado do scanner de materiais"></textarea>
    <div class="tools"><button type="button" class="pri" data-wwinvimp>Importar</button>${have?`<button type="button" data-wwinvclr>Zerar inventário</button>`:''}</div>
    ${last?`<p class="${last.bad.length?'mut':'ok'}">Último import${last.when?' ('+esc(last.when)+')':''}: ${last.ok} materiais atualizados${last.bad.length?`, ${last.bad.length} sem correspondência`:''}.</p>
    ${last.bad.length?`<details class="spm-more"><summary>Sem correspondência (${last.bad.length})</summary><p class="mut">${last.bad.map(esc).join(' · ')}</p></details>`:''}`:''}
  </section>
  <section><h2 class="sec">Materiais <span class="mut">${have} com quantidade</span></h2>
    <input id="wwinv-q" type="search" class="wpk-q" placeholder="Buscar material…" value="${esc(wwiq)}" aria-label="Buscar material">
    <div class="wiv-g">${list.slice(0,200).map(row).join('')||'<p class="mut">Nada encontrado.</p>'}</div>${list.length>200?`<p class="mut">Mostrando 200 de ${list.length}. Use a busca.</p>`:''}
  </section>`;
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-wwinvimp]')){const t=document.getElementById('wwinv-ta').value.trim();if(!t||!importScan(t))toast('Não reconheci esse texto. Cole o resultado do scanner de materiais.');return}
  if(e.target.closest('[data-wwinvclr]')&&confirm('Zerar o inventário de materiais do Wuthering Waves?')){st.inv=st.inv||{};st.inv.wuwa={};st.wwinv=null;save();render()}
});
document.addEventListener('input',e=>{const q=e.target.closest&&e.target.closest('#wwinv-q');if(!q)return;wwiq=q.value;const pos=q.selectionStart;render();const n=document.getElementById('wwinv-q');if(n){n.focus();n.setSelectionRange(pos,pos)}});
function setWW(g,pe,f,v){
  const L=g.bl;v=Math.round(+v);if(!isFinite(v))return;
  if(f==='wr'){pe.wr=v;return}
  if(f==='core'){pe.c.core=Math.max(0,Math.min((L.core?L.core[1].length:1)-1,v));return}
  if(f==='lv')pe.c.lv=Math.max(1,Math.min(L.lvmax||90,v));
  else if(f==='wp')pe.c.wp=Math.max(1,Math.min(L.wmax||90,v));
  else if(f.startsWith('s:'))pe.c.s[f.slice(2)]=Math.max(1,Math.min(L.smax||10,v));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-wset]');
  if(b){const g=gameById(st.game),[id,f,v]=b.dataset.wset.split('|'),pe=planOf(g)[id];if(!pe)return;setWW(g,pe,f,v);save();render();return}
  if(e.target.closest('[data-wall]')){const g=gameById(st.game),p=planOf(g);for(const id in p){const x=p[id];x.c.lv=Math.max(x.c.lv,x.t.lv);x.c.wp=Math.max(x.c.wp,x.t.wp);x.c.core=Math.max(x.c.core||0,x.t.core||0);for(const k in x.t.s)x.c.s[k]=Math.max(x.c.s[k]||1,x.t.s[k])}save();render()}
});
document.addEventListener('change',e=>{
  const b=e.target.closest&&e.target.closest('[data-wnum]');if(!b)return;
  const g=gameById(st.game),[id,f]=b.dataset.wnum.split('|'),pe=planOf(g)[id];if(!pe)return;setWW(g,pe,f,b.value);save();render();
});
document.addEventListener('click',e=>{
  const d=e.target.closest('[data-pgdone]');if(d){const g=gameById(st.game),[id,k]=d.dataset.pgdone.split('|'),pe=planOf(g)[id];if(!pe)return;
    if(k==='lv')pe.c.lv=pe.t.lv;else if(k==='wp')pe.c.wp=pe.t.wp;else if(k==='core')pe.c.core=pe.t.core;else if(k.startsWith('s:')){const sk=k.slice(2);pe.c.s[sk]=pe.t.s[sk]}
    save();render();return}
});
document.addEventListener('change',e=>{
  const b=e.target.closest&&e.target.closest('[data-bchk]');if(!b)return;const g=gameById(st.game),[id,k]=b.dataset.bchk.split('|');
  st.bdone=st.bdone||{};const o=(st.bdone[g.id]=st.bdone[g.id]||{});(o[id]=o[id]||{})[k]=b.checked;save();
});
function bindItens(g){
  if(!g||(st.tab!=='itens'&&!(st.tab==='banco'&&document.getElementById('iq'))))return;
  const i=document.getElementById('iq');if(i)i.addEventListener('input',e=>{iq=e.target.value.trim().toLowerCase();ilim=120;const p=e.target.selectionStart;render();const n=document.getElementById('iq');n.focus();n.setSelectionRange(p,p)});
  const s=document.getElementById('ity');if(s)s.addEventListener('change',e=>{ity=e.target.value;ilim=120;render()});
}
function bindPlano(g){
  bindItens(g);
  if(!g||st.tab!=='plano')return;
  const sf=document.getElementById('sfile');if(sf)sf.addEventListener('change',ev=>scanFiles([...ev.target.files]));
  const sd=document.getElementById('sdrop');if(sd){sd.addEventListener('dragover',ev=>{ev.preventDefault();sd.classList.add('hov')});sd.addEventListener('dragleave',()=>sd.classList.remove('hov'));sd.addEventListener('drop',ev=>{ev.preventDefault();scanFiles([...ev.dataTransfer.files].filter(f=>f.type.startsWith('image/')))})}
  document.querySelectorAll('[data-son],[data-sid],[data-sq]').forEach(el=>el.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.son!=null)SCAN.res[t.dataset.son].on=t.checked;if(t.dataset.sid!=null){const r=SCAN.res[t.dataset.sid];r.id=t.value||null;r.on=!!r.id}if(t.dataset.sq!=null)SCAN.res[t.dataset.sq].qty=Math.max(0,parseInt(t.value,10)||0);render()}));
  document.querySelectorAll('[data-inv]').forEach(inp=>inp.addEventListener('change',ev=>{st.inv[g.id][ev.target.dataset.inv]=Math.max(0,parseInt(ev.target.value,10)||0);save();const id=ev.target.dataset.inv;render();const n=document.querySelector(`[data-inv="${id}"]`);if(n)n.focus()}));const plan=planOf(g);const e=selPlan&&plan[selPlan];
  
  if(!e)return;
  const setPlan=(id,val,focusSel)=>{
    const el=document.getElementById(id);const max=el&&+el.max||999;const v=Math.max(0,Math.min(max,val));
    const[,side,k,sk]=id.split('-');const o=side==='c'?e.c:e.t;
    const _old=side==='c'?JSON.parse(JSON.stringify(e.c)):null;
    if(k==='s')o.s[sk]=Math.max(1,v);else if(k==='core')o.core=v;else o[k]=Math.max(1,v);
    if(k!=='core'){const gv=x=>k==='s'?(x.s[sk]||1):x[k],sv=(x,val)=>{if(k==='s')x.s[sk]=val;else x[k]=val};
      if(side==='c'&&gv(e.c)>gv(e.t))sv(e.t,gv(e.c));if(side==='t'&&gv(e.t)<gv(e.c)){sv(e.c,gv(e.t));if(g.id==='sp'&&window.spSetChar){const cc=g.chars.find(x=>x.id===selPlan);if(cc)window.spSetChar(cc.n,k==='s'?sk:k,gv(e.c))}}}
    if(side==='c'&&g.id==='sp'&&window.spSetChar){const c=g.chars.find(x=>x.id===selPlan);if(c&&(k==='lv'||k==='s'||k==='wp'))window.spSetChar(c.n,k==='s'?sk:k,k==='s'?o.s[sk]:o[k])}
    if(_old){const _c=g.chars.find(x=>x.id===selPlan);spendDelta(g,_c,_old,e.c,e.t)}
    save();render();const n=focusSel?document.querySelector(focusSel):document.getElementById(id);if(n)n.focus({preventScroll:true});
  };
  document.querySelectorAll('.side input,.side select').forEach(inp=>inp.addEventListener('change',ev=>setPlan(ev.target.id,parseInt(ev.target.value,10)||0)));
  document.querySelectorAll('.side [data-pstep]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.pstep,inp=document.getElementById(id);setPlan(id,(parseInt(inp.value,10)||0)+(+b.dataset.d),`[data-pstep="${id}"][data-d="${b.dataset.d}"]`)}));
  document.querySelectorAll('.side [data-pset]').forEach(b=>b.addEventListener('click',()=>setPlan(b.dataset.pset,+b.dataset.v,`[data-pset="${b.dataset.pset}"][data-v="${b.dataset.v}"]`)));

  document.querySelectorAll('.side [data-pdone]').forEach(b=>b.addEventListener('click',()=>{const[kc,kt]=b.dataset.pdone.split('|');setPlan(kc,parseInt(document.getElementById(kt).value,10)||0)}));
  document.querySelectorAll('.side [data-pfin]').forEach(b=>b.addEventListener('click',()=>{
    const c=g.chars.find(x=>x.id===b.dataset.pfin);const _o=JSON.parse(JSON.stringify(e.c));e.c.lv=e.t.lv;e.c.wp=e.t.wp;e.c.core=e.t.core;g.bl.skills.forEach(([k])=>e.c.s[k]=e.t.s[k]||1);
    if(g.id==='sp'&&window.spSetChar&&c){window.spSetChar(c.n,'lv',e.c.lv);for(const k in e.c.s)window.spSetChar(c.n,k,e.c.s[k])}
    spendDelta(g,c,_o,e.c,e.t);save();render()}));
}

function render(){
  setAcc();const app=document.getElementById('app');const g=gameById(st.game);
  if(g&&g.id==='sp'&&st.tab==='itens'){st.tab='banco';window.spBancoTab&&spBancoTab('all')}document.documentElement.dataset.game=g?g.id:'all';
  if(!g){app.innerHTML=viewAll();return}
  if(!TABS(g).some(t=>t[0]===st.tab)&&!['ecos','inv','meu'].includes(st.tab))st.tab='conta';
  app.innerHTML=shell(g,({conta:g=>g.id==='sp'?viewMeus(g):viewConta(g),plano:viewPlano,builds:g=>g.id==='sp'?viewConta(g):viewBuilds(g),itens:viewItens,ascensao:viewAsc,pulls:viewPulls,times:viewTimes,tier:g=>(g.id==='sp'||g.id==='wuwa')?(window.spTierView?window.spTierView(g):'<p class="mut">Carregando…</p>'):(window.pgTierView?window.pgTierView(g):''),banco:g=>g.id==='wuwa'?(window.wwBancoView?window.wwBancoView(g):''):(window.spBancoView?window.spBancoView(g):''),eventos:g=>g.id==='sp'?(window.spEventsView?`<p class="lead">Tudo o que está rolando e o que vem aí: banners, história, eventos e modos.</p>${window.spEventsView()}`:''):(window.pgResetsView?`<p class="lead">Quando cada reset acontece, pra você nunca perder o prazo.</p>${window.pgResetsView(g)}`:''),meu:g=>g.id==='sp'?(window.spPlanView?window.spPlanView(g):''):viewMeuWW(g),inv:g=>g.id==='wuwa'?viewWWInv(g):g.id==='zzz'?(window.zzInvView?window.zzInvView(g):''):(window.spInvView?window.spInvView(g):''),ecos:g=>window.wwEcosView?window.wwEcosView(g):''}[st.tab]||viewConta)(g));
  bindPlano(g);
  for(const[id,fn] of [['fel',v=>fel=v],['frar',v=>frar=v],['sort',v=>sortBy=v]]){const el=document.getElementById(id);if(el)el.addEventListener('change',e=>{fn(e.target.value);render()})}
  const qi=document.getElementById('q');if(qi){qi.addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();const pos=e.target.selectionStart;render();const n=document.getElementById('q');n.focus();n.setSelectionRange(pos,pos)})}
}

document.addEventListener('click',e=>{
  if(e.target.closest('[data-close]')){closeModal();return}
  const ot=e.target.closest('[data-otog]');if(ot){e.stopPropagation();const a=(st.own[st.game]=st.own[st.game]||[]);const i=a.indexOf(ot.dataset.otog);i<0?a.push(ot.dataset.otog):a.splice(i,1);save();render();return}
  const inf=e.target.closest('[data-info]');if(inf){e.preventDefault();e.stopPropagation();fichaTab=(inf.closest('.gc')||inf.classList.contains('info'))?'kit':'build';openFicha(modalCtx?modalCtx.gid:st.game,inf.dataset.info);return}
  const ft=e.target.closest('[data-ftab]');if(ft&&modalCtx){fichaTab=ft.dataset.ftab;openFicha(modalCtx.gid,modalCtx.id);return}
  const fo=e.target.closest('[data-fown]');if(fo){const[gid,id]=fo.dataset.fown.split(':');const a=st.own[gid];const i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);save();openFicha(gid,id);render();return}
  const tt=e.target.closest('[data-tt]');if(tt){timesTab=tt.dataset.tt;render();return}
  if(e.target.closest('[data-refresh]')){refreshData();return}
  if(e.target.closest('[data-me]')){window.PGAuth&&PGAuth.open();return}
  if(e.target.closest('[data-export]')){exportState();return}
  if(e.target.closest('[data-import]')){importState();return}
  if(e.target.closest('[data-doimport]')){doImport();return}
  if(e.target.closest('[data-copyta]')){const ta=document.querySelector('.mc .ta');ta.select();navigator.clipboard?.writeText(ta.value).catch(()=>document.execCommand('copy'));e.target.textContent='Copiado';return}
  const gb=e.target.closest('[data-g]');if(gb){st.game=gb.dataset.g;if(st.game!=='all'&&!st.tab)st.tab='conta';q='';filt='all';fel='all';frar='all';sortBy='def';frole='all';save();render();window.scrollTo(0,0);return}
  if(e.target.closest('[data-railtog]')){railMin=!railMin;try{localStorage.setItem('pg-rail',railMin?'min':'')}catch(_){}render();document.querySelector('[data-railtog]')?.focus();return}
  const tb=e.target.closest('[data-t]');if(tb){st.tab=tb.dataset.t;save();render();return}
  const fb=e.target.closest('[data-f]');if(fb){filt=fb.dataset.f;render();return}
  if(e.target.closest('[data-sapply]')){const g=gameById(st.game);st.inv=st.inv||{};st.inv[g.id]=st.inv[g.id]||{};const best={};for(const r of SCAN.res)if(r.on&&r.id)best[r.id]=Math.max(best[r.id]||0,r.qty);Object.assign(st.inv[g.id],best);save();SCAN.res=[];SCAN.msg=Object.keys(best).length+' materiais atualizados no inventário.';render();return}
  if(e.target.closest('[data-sclear]')){SCAN.res=[];SCAN.msg='';render();return}
  if(e.target.closest('[data-more]')){ilim+=200;render();return}
  const sp=e.target.closest('[data-sel]');if(sp&&!e.target.closest('[data-rm]')){selPlan=sp.dataset.sel;planOpen=true;render();document.querySelector('.pm-box [data-ptab][aria-selected=true]')?.focus();return}
  const pt=e.target.closest('[data-ptab]');if(pt){ptab=pt.dataset.ptab;document.querySelectorAll('[data-ptab]').forEach(x=>x.setAttribute('aria-selected',x===pt));document.querySelectorAll('[data-pp]').forEach(x=>x.hidden=x.dataset.pp!==ptab);document.querySelectorAll('[data-pcost]').forEach(x=>x.hidden=x.dataset.pcost!==(ptab==='build'?'lv':ptab));return}
  if(e.target.closest('[data-pclose]')||e.target.matches('[data-pbg]')){planOpen=false;render();return}
  const wr=e.target.closest('[data-wr]');if(wr){const g=gameById(st.game),pe=planOf(g)[selPlan];if(pe){pe.wr=+wr.dataset.wr;save();render()}return}
  const pr=e.target.closest('[data-pre]');if(pr){const g=gameById(st.game),c=g.chars.find(x=>x.id===selPlan);planOf(g)[selPlan].t=makePreset(g,c,pr.dataset.pre);save();render();return}
  const pa=e.target.closest('[data-preall]');if(pa){const g=gameById(st.game),plan=planOf(g);for(const id in plan){const c=g.chars.find(x=>x.id===id);plan[id].t=makePreset(g,c,pa.dataset.preall)}save();render();return}
  const rm=e.target.closest('[data-rm]');if(rm){const g=gameById(st.game);delete planOf(g)[rm.dataset.rm];selPlan=null;planOpen=false;save();render();return}
  const fe=e.target.closest('[data-fel]');if(fe){fel=fe.dataset.fel;render();return}
  const fr=e.target.closest('[data-frole]');if(fr){frole=fr.dataset.frole;render();return}
  const ag=e.target.closest('button.gc,button.ag');if(ag){const g=gameById(st.game);const id=ag.dataset.id;const a=st.own[g.id];const i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);save();ag.setAttribute('aria-pressed',i<0);const m=document.querySelector('main .mut:not(.nm)');render();return}
  if(e.target.id==='copy'){const g=gameById(st.game);const txt=`Meus personagens ${g.short} (${st.own[g.id].length}): `+g.chars.filter(c=>owned(g,c.id)).map(c=>c.n).join(', ');const m=document.getElementById('msg');navigator.clipboard.writeText(txt).then(()=>m.textContent='Lista copiada.').catch(()=>m.textContent=txt)}
});
window.pgFresh=function(path,val){const s=(st.scanSeen=st.scanSeen||{});const k=path.join('|');const nv=JSON.stringify(val);const ch=s[k]!==nv;s[k]=nv;return ch};
function wwApplyScan(j){
  const g=gameById('wuwa');if(!g)return 0;
  if(j.inv&&typeof j.inv==='object'&&!Array.isArray(j.inv)&&j.app==='ww-scanner'){const g=gameById('wuwa'),d=DB(g);if(!d)return false;const nk=s=>String(s||'').toLowerCase().replace(/\bmap\b/g,'').replace(/[^a-z0-9à-ú]/g,'');const idx={};for(const id in d.mat)idx[nk(d.mat[id][0])]=id;for(const [pt,en] of Object.entries(window.__wwpt||{})){const id=Object.keys(d.mat).find(i=>nk(d.mat[i][0])===nk(en));if(id)idx[nk(pt)]=id}
    st.inv=st.inv||{};const iv=(st.inv.wuwa=st.inv.wuwa||{});let ok=0;const bad=[];let xp=0,wxp=0;const VX={'basic':1000,'basica':1000,'basico':1000,'medi':3000,'avanc':8000,'exclu':20000,'premi':20000,'super':20000};
    const vx=n=>{const s=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');for(const k in VX)if(s.includes(k))return VX[k];return 0};
    for(const [n,q] of Object.entries(j.inv)){if(/^po[cç][aã]o de resson[aâ]ncia/i.test(n)&&vx(n)){xp+=vx(n)*(+q||0);continue}
      if(/^n[uú]cleo de energia/i.test(n)&&vx(n)){wxp+=vx(n)*(+q||0);continue}
      const id=idx[nk(n)];if(id&&isFinite(+q)){iv[id]=+q;ok++}else bad.push(n)}
    if(xp){iv.exp=xp;ok++}if(wxp){iv.wexp=wxp;ok++}st.wwinv={when:j.when||'',ok,bad};save();st.game='wuwa';st.tab='inv';render();toast(`Materiais do Wuthering Waves: ${ok} atualizados${bad.length?`, ${bad.length} sem correspondência (${bad.slice(0,3).join(', ')}${bad.length>3?'…':''})`:''}.`);return true}
  if(Array.isArray(j.echoes)){st.ecos=st.ecos||{};st.ecos.wuwa={when:j.when||'',list:j.echoes};save();st.game='wuwa';st.tab='ecos';render();toast(`Scanner do Wuthering Waves: ${j.echoes.length} ecos importados.`);if(!j.chars)return j.echoes.length}
  if(!j.chars)return 0;const plan=planOf(g);let n=0,np=0;
  for(const nm in j.chars){const d=j.chars[nm],c=byName(g,nm);if(!c)continue;n++;
    if(!owned(g,c.id))st.own[g.id].push(c.id);
    if(!plan[c.id]&&(g.asc.prio||[]).some(p=>p[0]===nm))addToPlan(g,c);
    const e=plan[c.id];if(!e)continue;np++;
    if(d.lv>=1&&d.lv<=g.bl.lvmax){e.c.lv=d.lv;e.t.lv=Math.max(e.t.lv,d.lv)}
    if(d.wp>=1&&d.wp<=g.bl.wmax){e.c.wp=d.wp;e.t.wp=Math.max(e.t.wp,d.wp)}
    for(const k in d.s||{}){const v=d.s[k];if(v>=1&&v<=g.bl.smax&&e.c.s&&k in e.c.s){e.c.s[k]=v;e.t.s[k]=Math.max(e.t.s[k]||1,v)}}}
  save();st.game='wuwa';if(st.tab==='ascensao')st.tab='conta';render();
  toast(`Scanner do Wuthering Waves: ${n} personagens lidos, ${np} atualizados no planejador.`);return n}
function importScan(txt){let j;try{j=JSON.parse(txt)}catch(e){return false}if(j&&j.app==='ww-scanner'){wwApplyScan(j);return true}if(!j||j.app!=='sp-scanner')return false;if(window.spApplyScan)window.spApplyScan(j);
  const g=GDATA.games.find(x=>x.id==='sp');st.inv=st.inv||{};st.inv.sp=st.inv.sp||{};const plan=planOf(g);let ni=0,nc=0;
  if(j.inv){for(const k in j.inv){st.inv.sp[k]=j.inv[k];ni++}if(j.inv['1']!=null&&window.spAcc)window.spAcc().oz=j.inv['1']}
  if(j.chars){for(const n in j.chars){const c=byName(g,n);if(!c)continue;const v=j.chars[n];if(!owned(g,c.id))st.own.sp.push(c.id);
    const pe=plan[c.id];if(pe){const d=window.spGetChar&&spGetChar(n);if(d){if(d.lv)pe.c.lv=d.lv;if(d.wp)pe.c.wp=d.wp;for(const k in d.s||{})if(d.s[k])pe.c.s[k]=d.s[k]}}nc++}}   /* os dados ficam em Meus personagens; só quem já está no planejador é atualizado */
  save();st.game='sp';if(!['inv','meu','plano','conta'].includes(st.tab))st.tab='conta';SCAN.msg=`Scanner importado: ${ni} materiais${nc?` e ${nc} personagens`:''}.`;render();return true}
document.addEventListener('paste',ev=>{const tx=ev.clipboardData?.getData('text');if(tx&&(tx.includes('sp-scanner')||tx.includes('ww-scanner'))&&importScan(tx)){ev.preventDefault();return}
  const g=gameById(st.game);if(!g||!['plano','inv'].includes(st.tab)||!DB(g)||g.id!=='sp')return;if(st.tab==='inv'&&tx&&window.spPasteList&&spPasteList(tx)){ev.preventDefault();return}const fs=[...(ev.clipboardData?.items||[])].filter(x=>x.type.startsWith('image/')).map(x=>x.getAsFile()).filter(Boolean);if(fs.length){ev.preventDefault();scanFiles(fs)}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-ft]');if(!t)return;ftSel=ftSel===t.dataset.ft?null:t.dataset.ft;render();const i=document.querySelector('[data-ftinv]:not([hidden]),.ft-pop .xpbooks input');if(i)i.focus({preventScroll:true})});
document.addEventListener('change',e=>{const i=e.target.closest('[data-ftinv]');if(!i)return;st.inv=st.inv||{};st.inv[st.game]=st.inv[st.game]||{};st.inv[st.game][i.dataset.ftinv]=Math.max(0,parseInt(i.value,10)||0);if(i.dataset.ftinv==='1'&&window.spAcc)spAcc().oz=st.inv[st.game]['1'];save();setTimeout(render,0)});
// roda do mouse nunca muda valor: campo numérico em foco perde o foco ao rolar
document.addEventListener('wheel',e=>{const a=document.activeElement;if(a&&a.type==='number'&&a.contains(e.target))a.blur()},{passive:true});
render();
// ---------- Melhor time de um personagem ----------
function bestTeam(g,c){
  const pool=teamPool(g).map(t=>({...t,_k:1}));
  const cur=(g.teams||[]).filter(t=>t.m&&t.m.length).map(t=>({name:t.name,tier:'1',tags:t.now===false?'futuro':'',slots:t.m.map(n=>[canon(g,n)]),src:(t.src||[]).join(', ')||'Guia',note:t.note,_k:2}));
  const has=t=>t.slots.some(sl=>sl.includes(c.n));
  const cand=[...pool,...cur].filter(has);
  const score=t=>{const r=resolve(g,t,new Set(),false,c.n);return {t,r,v:r.miss.length*10+TORD(t.tier)+(t.slots.some(sl=>sl[0]===c.n)?0:.2)}};
  if(cand.length){const b=cand.map(score).sort((a,b)=>a.v-b.v)[0];return {r:b.r,kind:'tier'}}
  // sem time publicado: adapta o melhor time cujo carry combina (mesmo elemento) trocando o slot de papel parecido
  const roleOf=n=>{const x=ctier(g,n);const r=x&&x.role?x.role:'';const ch=byName(g,n);return (r+' '+((ch&&ch.s)||'')).toLowerCase()};
  const isSup=r=>/suporte|support|healer|debuffer|sub/.test(r)&&!/dps/.test(r);
  const mine=roleOf(c.n),supp=isSup(mine)||/support|healer/.test(mine);
  const sameEl=pool.filter(t=>{const carry=byName(g,t.slots[0][0]);return carry&&carry.e===c.e});
  const list=[...sameEl,...pool.filter(t=>!sameEl.includes(t))];
  for(const t of list){
    const slots=t.slots.map(x=>x.slice());let idx=-1;
    if(supp){
      for(let i=1;i<slots.length;i++){if(slots[i].some(n=>isSup(roleOf(n)))&&slots[i].length<3){idx=i;break}}
      if(idx<0)for(let i=slots.length-1;i>=1;i--){if(slots[i].length<3){idx=i;break}}
    }else idx=0;
    if(idx<0)continue;
    if(!supp&&sameEl.length&&!sameEl.includes(t))continue;
    slots[idx]=[c.n];
    const r=resolve(g,{...t,name:t.name+' (adaptado)',slots,src:'Adaptado do '+t.name},new Set(),false,c.n);
    return {r,kind:'adapt',from:t.name,replaced:t.slots[idx],supp};
  }
  return null;
}
function bestTeamHTML(g,c){
  const b=bestTeam(g,c);if(!b)return '';
  const note=b.kind==='adapt'?`<p class="note">Sem time publicado com ${esc(c.n)}. Montei a partir do melhor time com o mesmo elemento do carry, trocando ${b.replaced.map(esc).join('/')} por ${esc(c.n)}. É uma estimativa pelo kit, não um ranking oficial.</p>`:(b.r.t.note?`<p class="note">${esc(b.r.t.note)}</p>`:'');
  return `<div class="bestteam"><h3>Melhor time com ${esc(c.n)}</h3>${note}<div class="tlist">${teamRow(g,b.r)}</div></div>`;
}

window.PG={bestTeamHTML,viewScan:g=>DB(g)?viewScan(g):'',openFicha,goItems:(q)=>{iq=String(q||'').toLowerCase();ity='all';if(st.game==='sp'){st.tab='banco';window.spBancoTab&&spBancoTab('all')}else st.tab='itens';save();render()},viewItens:g=>viewItens(g),CARDIMG,DB,nf,needs:g=>{const plan=planOf(g),tot={};for(const id of planIds(g,plan)){const c=g.chars.find(x=>x.id===id);const r=costFor(g,c,plan[id]);if(r&&!r.miss)addC(tot,Object.entries(r.m))}return tot},esc,elCol,elIco,ICON,TORD,ctier,teamPool,teamRow,resolve,owned,save,render,gameById,skName,loadKits:window.loadKits,closeModal,modal,toast,st:()=>st,getState:()=>st,setState:(s,keepView)=>{const v={game:st.game,tab:st.tab};st=s||{game:'all',tab:'conta',own:{}};if(keepView){st.game=v.game;st.tab=v.tab}if(!st.own)st.own={};if(!st.tab)st.tab='conta';if(st.game!=='all'&&!gameById(st.game))st.game='all';for(const g of G.games)if(!st.own[g.id])st.own[g.id]=[];try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}render()}};
}

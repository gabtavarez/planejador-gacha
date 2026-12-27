/* Funções extras:
   1) Banners + calculadora de pulls (Silver Palace)
   2) Banco: catalisadores, Motivos, Implements, Epifanias (Silver Palace)
   3) Rota de farm (Silver Palace, aba Inventário)
   4) Montador de times (todos os jogos, aba Times) */
(function(){
const P=window.PG;const {esc}=P;
const nf=n=>(+n||0).toLocaleString('pt-BR');
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const DB=()=>window.GDB&&GDB.sp;
let BN=null,SBD=null,SPBD=null,IMPD=null,CATD=null;
const loadCAT=()=>CATD?Promise.resolve(CATD):fetch('/data/curated/sp-catalysts.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>CATD=j).catch(()=>({tags:{},users:{},combos:[]}));
window.spLoadCat=loadCAT;
const loadIMP=()=>IMPD?Promise.resolve(IMPD):fetch('/data/curated/sp-implements.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>IMPD=j).catch(()=>({domains:[]}));
const loadBN=()=>BN?Promise.resolve(BN):fetch('/data/curated/sp-banners.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>BN=j).catch(()=>null);
const rerender=()=>P.render();
const IMPCAT=[['all','Todos'],['dps','DPS'],['break','Breakers'],['sup','Supports'],['heal','Healers'],['res','Resonance'],['team','Equipe']];
const IMPMAP={"Queen's Divine Right":['dps'],"Embers and Flame":['dps'],"The Hunter and the Hunted":['dps'],"Illusion of Life":['dps','res'],"To Serve and Protect":['dps','res'],"Séance Whispers":['sup','res','team'],
"Cogs of the City":['break'],"Elitism":['break'],"Centuries of Wisdom":['break'],"Hey, Jack":['break'],
"Retainer's Code":['sup','heal','team'],"The Pre-Argent Light":['sup','team'],"Born With a Silver Spoon":['sup','team'],"Flora and Fate":['sup','team'],"Hippocratic Oath":['heal','team'],"City Grime Alliance":['heal','team']};
const SLOTS=[['Head','Cabeça'],['Neck','Pescoço'],['Secondary Weapon','Arma secundária'],['Accessory','Acessório']];
const LVI={'20':0,'40':1,'60':2,'70':3};
const fmtv=(v,pct)=>{const x=Math.floor(v+1e-6);return pct?(Math.round(v*10)/10)+'%':String(x)};
function impSetView(n,s,eq){
  const E=(eq&&eq[n])||{items:{}};
  const li=LVI[impLv];
  const cards=SLOTS.map(([sl,lab])=>{
    const it=(E.items[sl]||[]).find(x=>String(x.r)===impRar);if(!it)return '';
    const m=(it.m||[])[0],sb=(it.s||[])[0];
    const mv=m&&m.values?(m.values[li]??m.values[m.values.length-1]):null;
    const sv=sb&&sb.values?sb.values[0]:null;
    const up=sv==null?'':[0,1,2,3,4,5].map(k=>`<span><i>+${k}</i><b>${fmtv(sv*(1+.2*k),sb.bShowPercent)}</b></span>`).join('');
    return `<article class="ip-c"><div class="ip-h"><img src="/img/spb/${esc((s.i||{})[sl]||'')}.webp" alt="" loading="lazy"><div><span class="mut small">${lab}</span><h3>${esc(it.n)}</h3></div></div>
    ${m?`<div class="ip-main"><span>${esc(m.name)}</span><b>${mv==null?'–':fmtv(mv,m.bShowPercent)}</b></div>`:''}
    ${sb?`<div class="ip-up"><div class="ip-uh">Upgrade · ${esc(sb.name)}</div><div class="ip-ur">${up}</div></div>`:''}</article>`}).join('');
  const bon=((E.bonuses||[]).find(b=>b.pieceCount===4)||{}).attributes||[];
  return `<p><button class="lnk" data-impback type="button">← Todos os sets</button></p>
  <h2 class="bk-h2">${esc(ptn('set',n))}</h2><p class="ip-eff"><span class="lab">Efeito de 4 peças</span> ${esc(clean((PTN.setd&&PTN.setd[n])||s.d))}</p>
  ${bon.length?`<div class="bk-tags">${bon.map(a=>`<span class="tg">${esc(a.name)} +${a.value}${a.bShowPercent?'%':''}</span>`).join('')}</div>`:''}
  <div class="bk-f"><div class="seg">${['5','4','3','2','1'].map(r=>`<button data-imprar="${r}" aria-pressed="${impRar===r}">${r}★</button>`).join('')}</div>
  <div class="seg">${['70','60','40','20'].map(l=>`<button data-implv="${l}" aria-pressed="${impLv===l}">Nv ${l}</button>`).join('')}</div></div>
  <div class="ip-grid">${cards||'<p class="mut">Sem dados dessa peça ainda.</p>'}</div>
  <p class="note">Stat principal por nível da peça. O upgrade soma +20% do valor base a cada +1, até +5. Esses +20% por passo são uma regra que bate com os valores do 5★ (162 vira 324), mas conferi só nele.</p>`;
}
function impSetsList(s0,where,q){
  const L=Object.entries(s0.suits||{}).filter(([n,s])=>(impCat==='all'||(IMPMAP[n]||[]).includes(impCat))&&(!q||norm(n+' '+ptn('set',n)+' '+s.d+' '+((where[n]||{}).pt||'')).includes(q)));
  return `<div class="bk-f"><div class="seg">${IMPCAT.map(([k,v])=>`<button data-impcat="${k}" aria-pressed="${impCat===k}">${v}</button>`).join('')}</div></div>
  <div class="ip-sets">${L.map(([n,s])=>`<article class="ip-s clk" data-impset="${esc(n)}" role="button" tabindex="0"><div class="ip-ic">${SLOTS.map(([sl])=>s.i&&s.i[sl]?`<img src="/img/spb/${esc(s.i[sl])}.webp" alt="" loading="lazy">`:'').join('')}</div>
  <h3>${esc(ptn('set',n))} <span class="arr">→</span></h3><div class="bk-tags">${(IMPMAP[n]||[]).map(c=>`<span class="tg">${(IMPCAT.find(x=>x[0]===c)||[])[1]}</span>`).join('')}${where[n]?`<span class="tg src">${esc(where[n].pt)}</span>`:''}</div>
  <p><span class="lab">Efeito de 4 peças</span> ${esc(clean((PTN.setd&&PTN.setd[n])||s.d))}</p></article>`).join('')||'<p class="mut">Nenhum set nessa categoria.</p>'}</div>`;
}

function ensure(){let need=false;if(!BN){need=true;loadBN().then(rerender)}if(!SBD&&window.loadSB){need=true;loadSB().then(d=>{SBD=d||{};rerender()})}return !need}
const S=()=>{const st=P.st();st.sp=st.sp||{};st.sp.pc=st.sp.pc||{js:0,ds:0,pity:0,dpity:0,daily:0,weekly:0,tgt:''};st.sp.acc=st.sp.acc||{};const pc=st.sp.pc;Object.defineProperty(pc,'cry',{get:()=>+st.sp.acc.crystal||0,set:v=>{st.sp.acc.crystal=v},enumerable:false,configurable:true});return pc};
const dt=s=>new Date(s+'T04:00:00+08:00');   // reset diário do servidor (UTC+8)
const fmtD=d=>d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const left=d=>{const ms=d-Date.now();if(ms<=0)return 'encerrado';const dd=Math.floor(ms/864e5),hh=Math.floor(ms%864e5/36e5);return dd?`${dd}d ${hh}h`:`${hh}h`};

/* ---------------- 1) Banners + pulls ---------------- */
window.spBannersView=function(g){
  ensure();
  if(!BN){loadBN().then(rerender);return '<p class="mut">Carregando banners…</p>'}
  const now=Date.now(),pc=S();
  const bs=BN.banners.map(b=>({...b,s:dt(b.start),e:dt(b.end)})).filter(b=>b.e>now);
  const cur=bs.filter(b=>b.s<=now),next=bs.filter(b=>b.s>now);
  const chars=bs.filter(b=>b.type==='char');
  if(!pc.tgt||!chars.some(b=>b.name===pc.tgt))pc.tgt=(chars[0]||{}).name||'';
  const nm=x=>String(x||'').toLowerCase().replace(/^the\s+/,'').replace(/\s+mystery$/,'').trim();
  const hasMot=m=>{if(!m)return false;const k=nm(m);return Object.values((P.st().sp||{}).ch||{}).some(c=>c&&c.mot&&nm(c.mot)===k)};
  const card=b=>{const c=b.c?g.chars.find(x=>x.n===b.c):null,has=c?P.owned(g,c.id):hasMot(b.m),img=c?P.CARDIMG(g,c):'';const live=b.s<=now;
    return `<article class="bn ${b.type}" style="--ec:${c?P.elCol(g,c):'var(--acc)'}">
      ${img?`<img src="${img}" alt="" loading="lazy">`:SBD&&SBD.mots&&SBD.mots[b.m]?`<img src="/img/spb/${esc(SBD.mots[b.m].i)}.webp" alt="" loading="lazy">`:`<span class="bn-m">?</span>`}
      <div class="bn-t"><span class="bn-k">${b.type==='char'?'Personagem':'Motive'}${has?' · <b class="okc">já tem</b>':''}</span><b>${esc(b.c||b.m)}</b><em>${esc(b.name)}</em></div>
      <div class="bn-d"><span>${fmtD(b.s)} → ${fmtD(b.e)}</span><b class="${live?'live':''}">${live?'termina em '+left(b.e):'começa em '+left(b.s)}</b></div></article>`};
  // calculadora
  const tgt=chars.find(b=>b.name===pc.tgt);
  const when=pc.when==='start'?'start':'end',ref=tgt?(when==='start'?tgt.s:tgt.e):null;
  const days=ref?Math.max(0,Math.floor((ref-now)/864e5)):0;
  const fromCry=Math.floor((+pc.cry||0)/BN.cost),income=Math.floor(((+pc.daily||0)*days+(+pc.weekly||0)*Math.floor(days/7))/BN.cost);
  const total=(+pc.js||0)+fromCry+income,hard=BN.pity.char.hard,toG=Math.max(0,hard-(+pc.pity||0)),soft=BN.pity.char.soft||0,toS=soft?Math.max(0,soft-(+pc.pity||0)):0;
  const ok=total>=toG;
  const num=(k,v,lab,max,hint)=>`<label class="pcf"><span>${lab}</span><input type="number" min="0" max="${max}" inputmode="numeric" data-pc="${k}" value="${+v||0}">${hint?`<em>${hint}</em>`:''}</label>`;
  return `<section class="bns"><h2 class="sec">Banners</h2>
    <div class="bn-grid">${cur.map(card).join('')}</div>
    ${next.length?`<h3 class="bn-h">Próximos</h3><div class="bn-grid">${next.map(card).join('')}</div>`:''}
    <p class="note">Datas no horário do servidor (UTC+8), conferidas em ${esc(BN.checked.split('-').reverse().join('/'))}. Fonte: ${esc(BN.src)}.</p></section>
  <section class="pcalc"><h2 class="sec">Calculadora de pulls</h2>
    <div class="pc-grid">
      <div class="pc-in">
        <label class="pcf wide"><span>Banner alvo</span><select data-pc="tgt">${chars.map(b=>`<option value="${esc(b.name)}" ${b.name===pc.tgt?'selected':''}>${esc(b.c)} (${fmtD(b.s)} a ${fmtD(b.e)})</option>`).join('')}</select></label>
        <div class="pcf wide"><span>Contar até</span><div class="seg" role="group"><button type="button" data-pcw="start" aria-pressed="${when==='start'}" ${tgt&&tgt.s<=now?'disabled title="O banner já começou"':''}>1º dia do banner${tgt?' ('+fmtD(tgt.s)+')':''}</button><button type="button" data-pcw="end" aria-pressed="${when==='end'}">Último dia${tgt?' ('+fmtD(tgt.e)+')':''}</button></div></div>
        ${num('cry',pc.cry,'Reactor Crystal',9999999,'mesmo valor do Inventário · 1 Shot = 160')}
        ${num('js',pc.js,'Judgement Shots',9999,'tickets do banner limitado')}
        ${num('pity',pc.pity,'Shots desde o último 5★ em destaque',99,'o contador passa entre banners')}
        ${num('daily',pc.daily,'Crystal por dia (diárias)',9999,'confira no jogo')}
        ${num('weekly',pc.weekly,'Crystal por semana (extras)',99999,'eventos, loja, etc.')}
      </div>
      <div class="pc-out ${ok?'ok':'bad'}">
        <div class="pc-big"><b>${nf(total)}</b><span>Shots até ${ref?fmtD(ref):'—'}${ref?(when==='start'?' (1º dia)':' (último dia)'):''}</span></div>
        <ul><li><span>Tickets</span><b>${nf(+pc.js||0)}</b></li><li><span>Do Crystal atual</span><b>${nf(fromCry)}</b></li><li><span>Renda em ${days} dias</span><b>${nf(income)}</b></li>${soft?`<li><span>Falta pro soft pity (${soft})</span><b>${nf(toS)}</b></li>`:''}<li><span>Falta pro garantido (${hard})</span><b>${nf(toG)}</b></li></ul>
        <p class="pc-v">${!tgt?'Escolha um banner.':ok?`✓ Dá pra garantir ${esc(tgt.c)} e sobram ${nf(total-toG)} Shots.`:(soft&&total>=toS?`Você chega no soft pity (${soft}º Shot), onde a chance de 5★ sobe bastante, mas faltam ${nf(toG-total)} Shots (${nf((toG-total)*BN.cost)} Crystal) pro garantido de ${esc(tgt.c)}.`:`Faltam ${nf(toG-total)} Shots (${nf((toG-total)*BN.cost)} Crystal) pro garantido de ${esc(tgt.c)}${soft?` e ${nf(toS-total)} (${nf((toS-total)*BN.cost)} Crystal) pro soft pity no ${soft}º Shot, onde a chance sobe bastante`:''}. Antes disso ainda pode sair, mas não é certo.`)}</p>
      </div>
    </div>
    <p class="note">${esc(BN.pity.char.note)} ${esc(BN.pity.motive.note)}</p></section>`;
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-pcw]');if(!b)return;S().when=b.dataset.pcw;P.save();const y=scrollY;rerender();scrollTo(0,y)});
document.addEventListener('change',e=>{const i=e.target.closest('[data-pc]');if(!i)return;const pc=S();pc[i.dataset.pc]=i.tagName==='SELECT'?i.value:Math.max(0,+i.value||0);P.save();const y=scrollY,k=i.dataset.pc;rerender();scrollTo(0,y);document.querySelector(`[data-pc="${k}"]`)?.focus({preventScroll:true})});

/* ---------------- 2) Banco ---------------- */
let bk='cat',bq='',brar='all',impCat='all',impSet=null,impRar='5',impLv='70';
const clean=s=>String(s||'').replace(/\{\d+\}\|plural\([^)]*\)/g,'').replace(/\{\d+\}/g,'X').replace(/\s+\n/g,'\n').trim();
function catalysts(){
  const d=DB();if(!d)return [];if(!CATD)loadCAT().then(rerender);
  if(!SBD&&window.loadSB)loadSB().then(x=>{SBD=x||{};rerender()});
  // alguns catalisadores foram refeitos no lançamento (Hexogênio, Galena, Wolframita, Asfaltânio): a versão atual é a última da lista
  const cur=n=>{const v=SBD&&SBD.cats&&SBD.cats[n];return v&&v.length>1?v[v.length-1]:null};
  const L=d.items.filter(i=>/^215/.test(i[0])&&i[1]).map(i=>{const v=cur(i[1]);return {id:i[0],n:i[1],d:v?clean(v.d):clean(i[4]),img:v?'/img/spb/'+v.i+'.webp':(d.icons[i[0]]||(SBD&&SBD.cats&&SBD.cats[i[1]]&&'/img/spb/'+SBD.cats[i[1]][0].i+'.webp')||'')}});
  // pares: "Grants (the holder) X ..." <-> "When equipped alongside X"
  const gives={};for(const c of L){const m=/Grants? (?:the holder )?([A-Z][A-Za-z]+)/.exec(c.d);if(m)gives[m[1]]=c.n}
  for(const c of L){const m=/equipped alongside ([A-Z][A-Za-z]+)/.exec(c.d);if(m&&gives[m[1]]){c.pair=gives[m[1]];const o=L.find(x=>x.n===gives[m[1]]);if(o)o.pair2=c.n}}
  const rec=(BN&&BN.catalysts)||{},src=(BN&&BN.catSources)||{};
  for(const [a,b] of ((CATD||{}).pairs||[])){const A=L.find(x=>x.n===a),B=L.find(x=>x.n===b);if(A&&B){B.pair=a;A.pair2=b}}
  for(const c of L){c.who=Object.keys(rec).filter(k=>rec[k].includes(c.n));c.src=src[c.n]||'';c.tag=((CATD||{}).tags||{})[c.n]||''}
  return L;
}
/* ---------------- 2b) Meus catalisadores + distribuição sugerida por time ---------------- */
const REACT=[1,3,7,14,14,14,14];               // Limite de Potência do Reator por Nível de Crise
const SLOTC=[1,2,4];                            // custo do 1º, 2º e 3º catalisador no mesmo personagem
const TEAMBUFF=new Set(['Asphaltnium','Fluorescent Uranium','Heavy Black Lead']);   // ajudam o time todo
const ELTAG={Scorch:'Ignis',Jovian:'Gravitas',Thundercall:'Fulmen'};
function spS(){const st=P.st();st.sp=st.sp||{};return st.sp}
function myCats(){const sp=spS();return new Set(sp.cats||[])}
function catScore(c,ch){                        // valor de um catalisador num personagem
  const r=catRank(c.n,ch.n);const dps=/Striker/.test(ch.s||'');
  let v=r===1?10:r===2?6:0;
  if(!v&&TEAMBUFF.has(c.n))v=4;
  const el=ELTAG[c.tag];if(el&&ch.e!==el)v=Math.min(v,1);   // Scorch/Jovian/Thundercall só no elemento certo
  if(!TEAMBUFF.has(c.n)&&dps)v*=1.5;           // dano pessoal rende mais no DPS
  return v;
}
const DCACHE=new Map();
function distribute(team,owned,budget){
  // só guarda quando os dados de builds/catalisadores já carregaram (antes disso a pontuação sai zerada)
  const ready=!!(BN&&BN.catalysts&&CATD&&CATD.users&&SBD&&SBD.cats);
  const key=team.map(c=>c.n).join('|')+'#'+[...owned].sort().join(',')+'#'+budget;if(ready&&DCACHE.has(key))return DCACHE.get(key);
  const r=distribute0(team,owned,budget);if(ready)DCACHE.set(key,r);if(DCACHE.size>40)DCACHE.delete(DCACHE.keys().next().value);return r}
function distribute0(team,owned,budget){
  // busca exaustiva (com corte por orçamento) entre os melhores candidatos: cada catalisador vai pra um personagem ou fica de fora
  const L=catalysts().filter(c=>owned.has(c.n));const seen=new Set();let uniq=L.filter(c=>!seen.has(c.n)&&seen.add(c.n));
  const full=uniq.slice();
  const needs=c=>/equipped alongside/i.test(c.d);          // só funciona junto do par (ex.: Urânio com Trauma)
  const paired=(a,b)=>a.pair===b.n||a.pair2===b.n||b.pair===a.n||b.pair2===a.n;
  const base=uniq.map(c=>team.map(ch=>catScore(c,ch)));
  uniq=uniq.map((c,k)=>({c,b:base[k]})).filter(x=>Math.max(...x.b)>0||needs(x.c)).sort((a,b)=>Math.max(...b.b)-Math.max(...a.b)).slice(0,8);
  const val=sets=>{let v=0;sets.forEach((L,ci)=>{for(const x of L){const hasP=L.some(y=>y!==x&&paired(x.c,y.c));if(needs(x.c)&&!hasP)continue;v+=x.b[ci]+(hasP?3:0)}});return v};
  const sets=team.map(()=>[]);let best={v:0,sets:team.map(()=>[]),spent:0};
  const cost=()=>sets.reduce((s,L)=>s+L.reduce((a,_,k)=>a+SLOTC[k],0),0);
  (function go(k){
    if(k===uniq.length){const v=val(sets),sp=cost();if(v>best.v||(v===best.v&&sp<best.spent))best={v,spent:sp,sets:sets.map(L=>L.slice())};return}
    go(k+1);
    for(let ci=0;ci<team.length;ci++){const L=sets[ci];if(L.length>=3)continue;if(cost()+SLOTC[L.length]>budget)continue;L.push(uniq[k]);go(k+1);L.pop()}
  })(0);
  // usa o Reator inteiro: testa todas as formas de dividir (0 a 3 catalisadores por personagem) que gastam o máximo da Potência e preenche cada uma pelos de maior valor
  const CUM=[0,1,3,7],n=team.length,sc=(c,ci)=>catScore(c,team[ci]);
  const order=full.slice().sort((a,b)=>Math.max(...team.map((_,i)=>sc(b,i)))-Math.max(...team.map((_,i)=>sc(a,i))));
  const build=caps=>{const S=team.map(()=>[]);
    // 0: os que servem pra alguém; 1: os que dependem do par (Urânio); 2: o resto, só pra completar a Potência
    for(const pass of [0,1,2])for(const c of order){if(S.some(L=>L.includes(c)))continue;const nd=needs(c);if(pass<2&&(pass===0)===nd)continue;
      let bi=-1,bs=-1;for(let ci=0;ci<n;ci++){const L=S[ci];if(L.length>=caps[ci])continue;const hasP=L.some(y=>paired(c,y));if(nd&&!hasP)continue;const s=sc(c,ci)+(hasP?3:0);if(s>bs){bs=s;bi=ci}}
      if(pass===0&&bs<=1)continue;
      if(bi>=0)S[bi].push(c)}
    let cost=0,v=0;S.forEach((L,ci)=>{L.forEach((c,k)=>{cost+=SLOTC[k];v+=sc(c,ci)+(L.some(y=>y!==c&&paired(c,y))?3:0)})});
    return {S,cost,v}};
  let fill=null;const caps=new Array(n).fill(0);
  (function en(k,cs){
    if(k===n){if(cs>budget)return;const r=build(caps);if(!fill||r.cost>fill.cost||(r.cost===fill.cost&&r.v>fill.v))fill=r;return}
    for(let m=0;m<=3;m++){caps[k]=m;if(cs+CUM[m]<=budget)en(k+1,cs+CUM[m])}
  })(0,0);
  if(fill&&(fill.cost>best.spent||(fill.cost===best.spent&&fill.v>best.v)))return {slot:team.map((ch,ci)=>({ch,cats:fill.S[ci]})),spent:fill.cost};
  return {slot:team.map((ch,ci)=>({ch,cats:best.sets[ci].map(x=>x.c)})),spent:best.spent};
}
window.spDistFor=names=>{const g=P.gameById('sp'),sp=spS(),cl=Math.min(7,Math.max(1,(sp.acc&&sp.acc.cl)|0||3));const chs=names.map(n=>g.chars.find(c=>c.n===n)).filter(Boolean);if(!BN||!CATD||!(window.spSBdata&&spSBdata())){Promise.all([loadBN(),loadCAT(),window.loadSB?loadSB():0]).then(()=>P.render());return null}if(!chs.length||!(sp.cats||[]).length)return null;return distribute(chs,myCats(),REACT[cl-1])};
/* Implements (set de 4 peças) e epifania recomendados pra cada personagem, com ícones */
function spGear(g,n,used){
  const D=window.spSBdata&&spSBdata(),B=window.spPickB&&spPickB(g,n);if(!D||!B)return '';
  const sl=(B.set||[]).filter(x=>D.suits[x.n]),s=(used&&sl.find(x=>!used.has(x.n)))||sl[0],alt=s&&sl[0]&&s!==sl[0];if(used&&s)used.add(s.n);const e=B.ep&&B.ep[0],S=s&&D.suits[s.n],E=e&&D.eps[e.n],I=window.spIMG;if(!S&&!E)return '';
  return `<span class="cd-g">${S?`<span class="cd-s" data-tip="set:${esc(s.n)}"><span class="set4">${S.i.Head?`<img src="${I(S.i.Head)}" alt="">`:''}</span><span><em>Implements${alt?' · alternativa':''}</em>${esc(ptn('set',s.n))}</span></span>`:''}${E?`<span class="cd-e" data-tip="ep:${esc(e.n)}"><img class="r${E.r}" src="${I(E.i)}" alt=""><span><em>Epifania</em>${esc(ptn('ep',e.n))}</span></span>`:''}</span>`;
}
/* Setup de catalisadores de um time (nomes): usado no Banco e na aba Times */
function spCatOut(g,names){
  const chs=(names||[]).map(n=>g.chars.find(c=>c.n===n)).filter(Boolean);if(!chs.length)return '<p class="mut">Escolha os personagens do time.</p>';
  if(!BN||!CATD){Promise.all([loadBN(),loadCAT()]).then(()=>BN&&rerender());return '<p class="mut">Carregando catalisadores…</p>'}
  const sp=spS(),own=myCats(),cl=Math.min(7,Math.max(1,(sp.acc&&sp.acc.cl)|0||3)),all=sp.catMode==='all',R=all&&sp.catR?sp.catR:REACT[cl-1];
  if(!all&&!own.size)return '<p class="mut">Marque os catalisadores que você tem em Banco › Catalisadores, ou veja o melhor possível.</p>';
  const {slot,spent}=distribute(chs,all?new Set(catalysts().map(c=>c.n)):own,R);
  const usedSets=new Set();
  return `<ul class="cdist">${slot.map(x=>`<li><img src="${P.CARDIMG(g,x.ch)}" alt="" data-info="${x.ch.id}" role="button" tabindex="0" class="cd-go" title="Ver build de ${esc(x.ch.n)}"><div><b data-info="${x.ch.id}" role="button" tabindex="0" class="cd-go" title="Ver build de ${esc(x.ch.n)}">${esc(x.ch.n)}</b><span>${x.cats.length?x.cats.map(c=>`<span class="cd-c" data-tip="cat:${esc(c.n)}" data-cat="${esc(c.n)}" role="button" tabindex="0">${c.img?`<img src="${esc(c.img)}" alt="">`:''}${esc(ptn('cat',c.n))}${all&&!own.has(c.n)?' <em class="cd-miss">não tem</em>':''}</span>`).join(''):'<em>nenhum</em>'}</span>${spGear(g,x.ch.n,usedSets)}</div><i>${x.cats.reduce((s,_,k)=>s+SLOTC[k],0)}</i></li>`).join('')}</ul><p class="mut small">Potência usada: ${spent} de ${R}.</p>`}


/* stats das epifanias (data/auto/sp-eps-stats.json, lido de silverpalacebuild.com/epiphanies pela rotina diária) */
const STPT={'ATK':'ATQ','CRIT Rate':'Taxa CRIT','CRIT DMG':'Dano CRIT','DMG Bonus':'Bônus de Dano','Ultimate Charge Efficiency':'Carga da Ultimate','Ult. Charge':'Carga da Ultimate','Max HP':'HP Máx.','Break Exploit':'Exploração de Quebra','Non Break DMG':'Dano Não-Quebra','DEF':'DEF','Healing Efficiency':'Eficiência de Cura'};
const stPT=s=>STPT[s]||STPT[String(s||'').replace(/\b\w/g,c=>c.toUpperCase())]||s;
let epSt='all';
fetch('/data/auto/sp-eps-stats.json').then(r=>r.ok?r.json():null).then(j=>{if(j){window.SPEPS=j;try{rerender()}catch(_){}}}).catch(()=>{});
const epStats=(n,tip)=>{const s=window.SPEPS&&SPEPS[n];if(!s)return '';const m=s.main;
  return `<div class="ep-st">${m?`<span class="ep-m"><b>${esc(stPT(m[0]))}</b> ${esc(m[1])}</span>`:''}${s.lv?`<span class="ep-lv">Nv ${s.lv}</span>`:''}${(s.subs||[]).map(([l,v])=>`<span class="ep-s">${esc(stPT(l))} <b>${esc(v)}</b></span>`).join('')}</div>`};
window.spEpStats=epStats;
/* tooltip ao passar o mouse: set, epifania e catalisador */
(function(){let T,cur;
function html(k,n){const D=window.spSBdata&&spSBdata();
 if(k==='set'){const S=D&&D.suits[n];if(!S)return '';const I=window.spIMG;return `<div class="tp-h">${['Head','Neck','Secondary Weapon','Accessory'].map(sl=>S.i[sl]?`<img src="${I(S.i[sl])}" alt="">`:'').join('')}<div><b>${esc(ptn('set',n))}</b><em>Implements · efeito de 4 peças</em></div></div><p>${esc(clean(ptd('set',n,S.d))).replace(/\n/g,'<br>')}</p>`}
 if(k==='ep'){const E=D&&D.eps[n];if(!E)return '';return `<div class="tp-h"><img class="r${E.r}" src="${spIMG(E.i)}" alt=""><div><b>${esc(ptn('ep',n))}</b><em>Epifania · ${'★'.repeat(E.r||0)}</em></div></div>${epStats(n)}<p>${esc(clean(ptd('ep',n,E.d))).replace(/\n/g,'<br>')}</p>`}
 if(k==='mot'){const m=D&&D.mots[n];if(!m)return '';let d=m.d||'';(m.p||[]).forEach((v,i)=>{d=d.split('{'+i+'}').join(v)});return `<div class="tp-h"><img class="r${m.r}" src="${spIMG(m.i)}" alt=""><div><b>${esc(ptn('mot',n))}</b><em>Motive · ${'★'.repeat(m.r||0)}</em></div></div><p>${esc(clean(d)).replace(/\n/g,'<br>')}</p>`}
 if(k==='cat'){const c=catalysts().find(x=>x.n===n);if(!c)return '';return `<div class="tp-h">${c.img?`<img src="${esc(c.img)}" alt="">`:''}<div><b>${esc(ptn('cat',n))}</b><em>Catalisador</em></div></div><p>${esc(clean(ptd('cat',n,c.d))).replace(/\n/g,'<br>')}</p><small>Clique para ver quem usa</small>`}
 return ''}
function hide(){if(T)T.hidden=true;cur=null}
function place(e){if(!T||T.hidden)return;const w=T.offsetWidth,h=T.offsetHeight;let x=e.clientX+16,y=e.clientY+16;if(x+w>innerWidth-8)x=e.clientX-w-12;if(y+h>innerHeight-8)y=innerHeight-h-8;T.style.left=Math.max(8,x)+'px';T.style.top=Math.max(8,y)+'px'}
document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(!el){if(cur)hide();return}if(el===cur)return;
 const [k,...r]=el.dataset.tip.split(':');const h=html(k,r.join(':'));if(!h){hide();return}
 if(!T){T=document.createElement('div');T.id='gtip';T.hidden=true;document.body.appendChild(T)}
 cur=el;T.innerHTML=h;T.hidden=false;place(e)});
document.addEventListener('mousemove',place);
document.addEventListener('scroll',hide,true);document.addEventListener('click',hide,true);
})();
window.spCatOut=spCatOut;
const catModeBtns=all=>`<div class="cmode" role="tablist"><button type="button" role="tab" data-cmode="mine" aria-selected="${!all}">Com os que tenho</button><button type="button" role="tab" data-cmode="all" aria-selected="${all}">Melhor possível (todos)</button></div>`;
window.spCatModeBtns=()=>catModeBtns(spS().catMode==='all');
/* Times › Agora: os 2 times do Meu plano com os catalisadores de cada um */
window.spCatTeamsView=g=>{const sp=spS(),T=[sp.team1||[],sp.team2||[]],roster=g.chars.filter(c=>P.owned(g,c.id));
  return `<section class="cdv"><h2 class="bk-h2">Seus 2 times e catalisadores</h2>${spCatModeBtns()}
  <div class="cdv-t">${[0,1].map(t=>`<div class="cdv-team"><h3>Time ${t+1}</h3><div class="cdv-sel">${[0,1,2,3].map(i=>spCSel(g,roster,T[t][i],t,i)).join('')}</div>${spCatOut(g,T[t])}</div>`).join('')}</div></section>`};
function catDistView(g){
  const sp=spS(),own=myCats(),cl=Math.min(7,Math.max(1,(sp.acc&&sp.acc.cl)|0||3));
  const all=sp.catMode==='all';const R=all&&sp.catR?sp.catR:REACT[cl-1];
  const L=catalysts();const uniq=[];const seen=new Set();for(const c of L)if(!seen.has(c.n)){seen.add(c.n);uniq.push(c)}
  const roster=g.chars.filter(c=>P.owned(g,c.id));
  const teams=[sp.team1||[],sp.team2||[]];
  const sel=(t,i)=>window.spCSel(g,roster,teams[t][i],t,i);
  const chip=c=>`<button type="button" class="cown${own.has(c.n)?' on':''}" data-cown="${esc(c.n)}" aria-pressed="${own.has(c.n)}" title="${esc(ptn('cat',c.n))}">${c.img?`<img src="${esc(c.img)}" alt="">`:''}<span>${esc(ptn('cat',c.n))}</span></button>`;
  const teamOut=t=>spCatOut(g,teams[t]);
  return `<section class="cdv"><h2 class="bk-h2">Meus catalisadores</h2>
  <p class="mut">Clique nos que você tem. A sugestão usa só esses e o Limite de Potência do seu Nível de Crise (${R}). No mesmo personagem, o 1º custa 1, o 2º custa 2 e o 3º custa 4.</p>
  <div class="cown-g">${uniq.map(chip).join('')}</div>
  <div class="cmode" role="tablist"><button type="button" role="tab" data-cmode="mine" aria-selected="${!all}">Com os que tenho</button><button type="button" role="tab" data-cmode="all" aria-selected="${all}">Melhor possível (todos)</button>${all?`<label class="cmode-r">Limite de Potência <select data-catr>${[7,14].map(v=>`<option ${R===v?'selected':''}>${v}</option>`).join('')}</select></label>`:''}</div>
  ${all?'<p class="mut small">Usa todos os catalisadores do jogo. Os que você não marcou aparecem com "não tem": são os que valem a pena caçar.</p>':''}
  <div class="cdv-t">${[0,1].map(t=>`<div class="cdv-team"><h3>Time ${t+1}</h3><div class="cdv-sel">${[0,1,2,3].map(i=>sel(t,i)).join('')}</div>${teamOut(t)}</div>`).join('')}</div>
  <p class="note">Critério: catalisador da build do personagem vale mais, depois os que combinam com o kit; Trauma (Asfaltânio + Urânio) e Chumbo Preto Pesado ajudam o time todo; Scorch, Jovian e Thundercall só no elemento certo; dano pessoal rende mais no DPS; par no mesmo personagem ganha bônus, e o que só funciona junto do par (como o Urânio Fluorescente) nunca fica sozinho. Os times são os mesmos do Meu plano. Cada time tem o próprio Reator, então o mesmo catalisador pode aparecer nos dois.</p></section>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cown]');if(!b)return;const sp=spS();const s=new Set(sp.cats||[]);const n=b.dataset.cown;s.has(n)?s.delete(n):s.add(n);sp.cats=[...s];P.save();const y=scrollY;rerender();scrollTo(0,y)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-cmode]');if(!b)return;const sp=spS();sp.catMode=b.dataset.cmode;P.save();const y=scrollY;rerender();scrollTo(0,y)});
document.addEventListener('change',e=>{const i=e.target.closest('[data-catr]');if(!i)return;spS().catR=+i.value;P.save();const y=scrollY;rerender();scrollTo(0,y)});
/* Seletor de personagem com ícone (o <select> nativo não mostra imagem). Ícones do Prydwen em img/icon/sp; sem ícone, cai no card */
const cicon=(g,c)=>`<img class="csel-i" src="/img/icon/sp/${c.id}.webp" alt="" decoding="async" onerror="this.onerror=null;this.src='${P.CARDIMG(g,c)}'">`;
window.spCSel=(g,roster,cur,t,i)=>{cur=cur||'';const c=g.chars.find(x=>x.n===cur);const opt=(n,ic)=>`<button type="button" role="option" tabindex="-1" class="csel-o" data-v="${esc(n)}" aria-selected="${(cur||'')===n}">${ic}<span>${esc(n)||'—'}</span></button>`;
  return `<div class="csel" data-cteam="${t}-${i}"><button type="button" class="csel-b" aria-haspopup="listbox" aria-expanded="false" aria-label="Time ${t+1}, posição ${i+1}: ${esc(cur)||'vazio'}">${c?cicon(g,c):'<span class="csel-i"></span>'}<span>${esc(cur)||'—'}</span></button><div class="csel-l" role="listbox" aria-label="Time ${t+1}, posição ${i+1}" hidden>${opt('','<span class="csel-i"></span>')}${roster.map(x=>opt(x.n,cicon(g,x))).join('')}</div></div>`};
const cselClose=()=>document.querySelectorAll('.csel-l:not([hidden])').forEach(l=>{l.hidden=true;l.previousElementSibling.setAttribute('aria-expanded','false')});
const cselOpen=b=>{cselClose();const l=b.nextElementSibling;l.hidden=false;b.setAttribute('aria-expanded','true');const o=l.querySelector('[aria-selected=true]')||l.firstElementChild;l.scrollTop=o.offsetTop-l.clientHeight/2;o.focus({preventScroll:true});const r=l.getBoundingClientRect();if(r.bottom>innerHeight)scrollBy(0,Math.min(r.bottom-innerHeight+12,b.getBoundingClientRect().top-70))};
document.addEventListener('click',e=>{const b=e.target.closest('.csel-b');if(b){b.nextElementSibling.hidden?cselOpen(b):cselClose();return}
  const o=e.target.closest('.csel-o');if(!o){cselClose();return}
  const id=o.closest('.csel').dataset.cteam;const [t,k]=id.split('-').map(Number);const sp=spS();const key=t?'team2':'team1';const arr=(sp[key]||[]).slice();while(arr.length<4)arr.push('');arr[k]=o.dataset.v;sp[key]=arr.filter(Boolean);P.save();const y=scrollY;rerender();scrollTo(0,y);const nb=document.querySelector(`.csel[data-cteam="${id}"] .csel-b`);if(nb)nb.focus({preventScroll:true})});
let cq='',cqt=0;
document.addEventListener('keydown',e=>{const o=e.target.closest&&e.target.closest('.csel-o');if(!o){const b=e.target.closest&&e.target.closest('.csel-b');if(b&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();cselOpen(b)}return}
  const all=[...o.parentNode.children],i=all.indexOf(o);let n=null;
  if(e.key==='ArrowDown')n=all[i+1];else if(e.key==='ArrowUp')n=all[i-1];else if(e.key==='Home')n=all[0];else if(e.key==='End')n=all[all.length-1];
  else if(e.key==='Escape'||e.key==='Tab'){const b=o.parentNode.previousElementSibling;cselClose();b.focus();if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}return}
  else if(e.key.length===1&&e.key!==' '&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const now=Date.now();cq=(now-cqt<700?cq:'')+norm(e.key);cqt=now;n=all.find(x=>norm(x.dataset.v).startsWith(cq));e.stopPropagation()}
  else return;
  e.preventDefault();if(n)n.focus()});
let ENED=null,ecat='Boss';
function enemiesView(g,q){
  if(!ENED){ENED={};fetch('/data/curated/sp-enemies.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>{ENED=j;rerender()});return '<p class="mut">Carregando…</p>'}
  if(!ENED.list)return '';
  const sp=spS();const teams=[sp.team1||[],sp.team2||[]].map(t=>t.map(n=>g.chars.find(c=>c.n===n)).filter(Boolean));
  const dpsOf=t=>t.filter(c=>/Striker/.test(c.s||''));
  const L=ENED.list.filter(e=>(ecat==='all'||e.cat===ecat)&&(!q||norm(e.n+' '+(e.res||'')).includes(q)));
  const card=e=>{const warn=[0,1].map(i=>{const d=dpsOf(teams[i]);if(!d.length||!e.res)return '';const hit=d.filter(c=>c.e===e.res);return hit.length?`<span class="tg bad">Time ${i+1}: ${esc(hit.map(c=>c.n).join(', '))} perde dano (${esc(e.res)} resistente)</span>`:`<span class="tg ok">Time ${i+1} sem penalidade</span>`}).join('');
    return `<article class="bk-c ene"><span class="ene-pic"><img src="${esc(e.img||'')}" alt="" loading="lazy" onerror="this.remove()"><span class="ene-el" style="--ec:${e.res?P.elCol(g,{e:e.res}):'var(--line2)'}">${e.res?(P.elIco(g,e.res)||esc(e.res[0])):'—'}</span></span><div><h3>${esc(e.n)} <small>${esc(e.cat)}</small></h3>
      <p>${e.res?`Resistência alta: <b>${esc(e.res)}</b> (40%)`:'Sem resistência elevada'}${e.hp?` · HP ${P.nf(e.hp)} (Nv. 100)`:''}${e.stun?` · barra de atordoamento ${P.nf(e.stun)}`:''}</p><div class="bk-tags">${warn}</div></div></article>`};
  return `<div class="bk-f"><div class="seg">${[['Boss','Chefes'],['Elite','Elites'],['Comum','Comuns'],['all','Todos']].map(([k,l])=>`<button data-ecat="${k}" aria-pressed="${ecat===k}">${l}</button>`).join('')}</div></div>
  <p class="mut">${esc(ENED.note)} Os selos dizem se o DPS dos seus times é do elemento que o inimigo resiste.</p>
  <div class="bk-list">${L.map(card).join('')}</div><p class="note">Fonte: ${esc(ENED.src)}.</p>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-ecat]');if(b){ecat=b.dataset.ecat;rerender()}});
function bancoView(g){
  ensure();
  const tabs=[['cat','Catalisadores'],['mot','Motivos'],['imp','Implements'],['ep','Epifanias'],['ene','Inimigos'],['all','Todos os itens']];
  const q=norm(bq);let body='';
  if(bk==='all'){body=P.viewItens?P.viewItens(g):''}
  else if(bk==='ene'){body=enemiesView(g,q)}
  else if(bk==='cat'){
    const L=catalysts().filter(c=>!q||norm(c.n+' '+ptn('cat',c.n)+' '+c.d+' '+c.who.join(' ')).includes(q));
    body=`<p class="mut">Catalisadores vão no Reator e disparam ao usar o Tactical Assault. Os que formam par aparecem ligados. Cada distrito tem um Poderoso Adversário (ícone de hexágono com lobo no mapa) que dá 1 catalisador uma vez só, junto com 30 Reactor Crystal e 16.000 Ounce. Os números do jogo aparecem como X porque a base não traz os valores.</p>
    ${q?'':catDistView(g)}<h2 class="bk-h2">Todos os catalisadores</h2><div class="bk-list">${L.map(c=>`<article class="bk-c clk" data-cat="${esc(c.n)}" role="button" tabindex="0">${c.img?`<img src="${esc(c.img)}" alt="" loading="lazy">`:'<span class="bk-ph"></span>'}<div><h3>${ptnH('cat',c.n,esc)}</h3><p>${esc(c.d).replace(/\n/g,'<br>')}</p>
      <div class="bk-tags">${c.tag?`<span class="tg">${esc(c.tag)}</span>`:''}${c.pair?`<span class="tg pair">par de ${esc(ptn('cat',c.pair))}</span>`:''}${c.pair2?`<span class="tg pair">combina com ${esc(ptn('cat',c.pair2))}</span>`:''}${c.who.map(w=>`<span class="tg who">recomendado: ${esc(w)}</span>`).join('')}${c.src?`<span class="tg src">${esc(c.src)}</span>`:''}</div></div></article>`).join('')||'<p class="mut">Nada encontrado.</p>'}</div>`;
  }else if(!SBD){body='<p class="mut">Carregando…</p>'}
  else if(bk==='mot'){
    if(!SPBD&&window.loadSPB)loadSPB().then(d=>{SPBD=d||{};rerender()});const users={};for(const [n,c] of Object.entries((SPBD&&SPBD.chars)||{}))for(const m of (c.mot||[]))(users[m.n]=users[m.n]||[]).push(n);
    const L=Object.entries(SBD.mots||{}).filter(([n,m])=>(brar==='all'||String(m.r)===brar)&&(!q||norm(n+' '+ptn('mot',n)+' '+m.d+' '+(m.en||'')+(MOTPASS.has(n)?' passe':'')).includes(q))).sort((a,b)=>b[1].r-a[1].r||a[0].localeCompare(b[0]));
    body=`<div class="bk-f"><div class="seg">${['all','5','4','3'].map(r=>`<button data-brar="${r}" aria-pressed="${brar===r}">${r==='all'?'Todas':r+'★'}</button>`).join('')}</div></div>
    <div class="bk-list">${L.map(([n,m])=>{let d=m.d||'';(m.p||[]).forEach((v,i)=>{d=d.split('{'+i+'}').join(v)});return `<article class="bk-c r${m.r} clk" data-mot="${esc(n)}" role="button" tabindex="0"><img src="/img/spb/${esc(m.i)}.webp" alt="" loading="lazy"><div><h3>${ptnH('mot',n,esc)} <small>${m.r}★${m.id?' · '+esc(String(m.id).replace(/<[^>]+>/g,'').trim()):''}</small> ${passTag(n)}</h3><p>${esc(clean(d))}</p>${users[n]?`<div class="bk-tags">${users[n].map(u=>`<span class="tg who">${esc(u)}</span>`).join('')}</div>`:''}</div></article>`}).join('')}</div>
    <p class="note">Valores no refinamento 1. Quem usa: builds do SilverPalaceBuild.</p>`;
  }else if(bk==='imp'){
    const where={};for(const dm of ((IMPD&&IMPD.domains)||[]))for(const x of dm.sets)where[x]=dm;
    const L=Object.entries(SBD.suits||{}).filter(([n,s])=>!q||norm(n+' '+s.d+' '+((where[n]||{}).pt||'')).includes(q));
    body=impSet&&SBD.suits&&SBD.suits[impSet]?impSetView(impSet,SBD.suits[impSet],SBD.eq):`${q||impCat!=='all'?'':window.spImpFarmView(g)}<h2 class="bk-h2">Todos os sets</h2>${impSetsList(SBD,where,q)}`;
  }else{
    if(!SPBD&&window.loadSPB)loadSPB().then(d=>{SPBD=d||{};rerender()});
    const eu={};for(const [cn,c] of Object.entries((SPBD&&SPBD.chars)||{}))(c.ep||[]).forEach((x,i)=>{(eu[x.n]=eu[x.n]||[]).push([cn,i===0])});
    const who=n=>(eu[n]||[]).sort((a,b)=>b[1]-a[1]).map(([cn,best])=>{const ch=g.chars.find(c=>c.n===cn);return ch?`<span class="ep-u${best?' best':''}${P.owned(g,ch.id)?'':' no'}" data-info="${ch.id}" role="button" tabindex="0" title="${esc(cn)}${best?' (recomendada)':' (alternativa)'}"><img src="${P.CARDIMG(g,ch)}" alt="${esc(cn)}" loading="lazy"></span>`:''}).join('');
    const MS=n=>{const s=window.SPEPS&&SPEPS[n];return s&&s.main?s.main[0]:''};
    const stats=[...new Set(Object.keys(SBD.eps||{}).map(MS).filter(Boolean))];
    const L=Object.entries(SBD.eps||{}).filter(([n,s])=>(!q||norm(n+' '+s.d).includes(q))&&(epSt==='all'||MS(n)===epSt)).sort((a,b)=>b[1].r-a[1].r);
    body=`<div class="ep-how"><b>Como conseguir:</b> nos baús de recompensa do Hilbert's Hotel. Livros azuis e verdes saem até a Dificuldade III e os épicos na Dificuldade IV (Nível de Crise 4). No Epiphany Archive, nas Argent Docks, dá para comprar qualquer uma por 1.000 Fate Clippings.</div>
    ${stats.length?`<div class="bk-f"><div class="seg" role="group" aria-label="Atributo principal">${['all',...stats].map(k=>`<button data-epst="${esc(k)}" aria-pressed="${epSt===k}">${k==='all'?'Todas':esc(stPT(k))}</button>`).join('')}</div></div>`:''}
    <div class="bk-list">${L.map(([n,s])=>`<article class="bk-c r${s.r}" data-tip="ep:${esc(n)}"><img src="/img/spb/${esc(s.i)}.webp" alt="" loading="lazy"><div><h3>${esc(ptn('ep',n))} <small>1★–5★</small></h3>${epStats(n)}<p>${esc(clean(ptd('ep',n,(PTN.epd&&PTN.epd[n])||s.d)))}</p>${eu[n]?`<div class="ep-who"><span>Quem usa</span>${who(n)}</div>`:''}</div></article>`).join('')}</div>
    <p class="note">Stats do cartão no nível máximo; os valores são do SilverPalaceBuild e mudam com as cópias e a rolagem dos Adendos.</p>`;
  }
  return `<p class="lead">Catálogo do jogo pra consulta rápida. Também dá pra achar qualquer coisa com Ctrl+K.</p>
  <div class="bk-top"><div class="seg" role="tablist">${tabs.map(([k,v])=>`<button role="tab" data-bk="${k}" aria-pressed="${bk===k}">${v}</button>`).join('')}</div>
  ${bk==='all'?'':`<input type="search" data-bq placeholder="Filtrar nesta lista" value="${esc(bq)}" aria-label="Filtrar">`}</div>${body}`;
}
window.spBancoView=bancoView;window.spBancoTab=k=>{bk=k};
document.addEventListener('click',e=>{const b=e.target.closest('[data-bk]');if(b){bk=b.dataset.bk;bq='';rerender();return}const r=e.target.closest('[data-brar]');if(r){brar=r.dataset.brar;rerender()}const es=e.target.closest('[data-epst]');if(es){epSt=es.dataset.epst;rerender()}});
document.addEventListener('click',e=>{const t=e.target;let x;
  if(x=t.closest('[data-impset]')){impSet=x.dataset.impset;rerender();window.scrollTo(0,0);return}
  if(t.closest('[data-impback]')){impSet=null;rerender();return}
  if(x=t.closest('[data-impcat]')){impCat=x.dataset.impcat;rerender();return}
  if(x=t.closest('[data-imprar]')){impRar=x.dataset.imprar;rerender();return}
  if(x=t.closest('[data-implv]')){impLv=x.dataset.implv;rerender();return}
});
document.addEventListener('input',e=>{if(e.target.matches('[data-bq]')){bq=e.target.value;const pos=e.target.selectionStart;rerender();const i=document.querySelector('[data-bq]');if(i){i.focus();i.setSelectionRange(pos,pos)}}});

/* ---------------- 3b) Onde farmar Implements ---------------- */
// Pontua cada domínio pelos personagens da conta que usam um dos 2 sets dele.
// Set principal da build vale 2, alternativo 1; quem está nos times vale 1,5x.
const impPics=n=>{const su=(SBD&&SBD.suits||{})[n];return su?`<span class="impf-p">${Object.values(su.i||{}).slice(0,4).map(i=>`<img src="/img/spb/${esc(i)}.webp" alt="" loading="lazy">`).join('')}</span>`:''};
window.spImpFarmView=function(g){
  if(!SBD&&window.loadSB){loadSB().then(d=>{SBD=d||{};rerender()})}
  if(!IMPD){loadIMP().then(rerender);return '<p class="mut">Carregando domínios…</p>'}
  if(!SPBD&&window.loadSPB){loadSPB().then(d=>{SPBD=d||{};rerender()});return ''}
  const st=P.st(),sp=st.sp||{},ownIds=new Set((st.own||{}).sp||[]);
  const gg=g&&g.chars?g:P.gameById('sp');const own=gg.chars.filter(c=>ownIds.has(c.id));
  const team=new Set([...(sp.team1||[]),...(sp.team2||[])]);
  const sets=n=>(((SPBD&&SPBD.chars)||{})[n]||{}).set||[];
  const rows=IMPD.domains.map(dm=>{
    const users=[];let score=0;
    for(const c of own){const L=sets(c.n).map(x=>x.n);let best=null;
      for(const x of dm.sets){const i=L.indexOf(x);if(i>=0&&(best===null||i<best.i))best={i,set:x}}
      if(!best)continue;const w=(best.i===0?2:1)*(team.has(c.n)?1.5:1);score+=w;users.push({c,set:best.set,main:best.i===0,team:team.has(c.n)})}
    users.sort((a,b)=>b.team-a.team||b.main-a.main);return {dm,users,score}
  }).sort((a,b)=>b.score-a.score);
  if(!own.length)return '<p class="mut">Marque seus personagens em Minha conta pra ver onde farmar.</p>';
  const ico=c=>(P.ICON.sp&&P.ICON.sp[c.id])||P.CARDIMG(gg,c);
  return `<section class="impf"><h2 class="bk-h2">Onde farmar</h2>
  <p class="mut">Cada domínio dá 2 sets e custa ${IMPD.cost||30} de Vitalidade. A ordem considera quem você tem, se o set é o principal da build e se o personagem está nos seus times.</p>
  <ol class="impf-l">${rows.map((r,i)=>`<li class="impf-r${i===0&&r.score?' top':''}${r.score?'':' none'}">
    <div class="impf-h"><b>${esc(r.dm.pt)}</b><small>${esc(r.dm.n)}</small><span>${r.users.length?`${r.users.length} ${r.users.length>1?'personagens':'personagem'}`:'ninguém da conta'}</span></div>
    <div class="impf-s">${r.dm.sets.map(x=>{const u=r.users.filter(y=>y.set===x);return `<div class="impf-set${u.length?'':' off'}"><span class="impf-n">${impPics(x)}<span>${esc(x)}</span></span><span class="impf-u">${u.map(y=>`<span class="impf-a${y.main?' main':''}" title="${esc(y.c.n)}: ${y.main?'melhor set':'set alternativo'}${y.team?', no time':''}"><img src="${esc(ico(y.c))}" alt="" loading="lazy">${esc(y.c.n)}${y.main?'':' <i>alt.</i>'}</span>`).join('')||'<em>ninguém</em>'}</span></div>`}).join('')}</div></li>`).join('')}</ol>
  <p class="note">Domínios: ${esc(IMPD.src)}. Sets recomendados: builds do SilverPalaceBuild.</p></section>`;
};

/* ---------------- 3) Rota de farm ---------------- */
window.spFarmView=function(g){
  const d=DB();if(!d||!P.needs)return '';
  const need=P.needs(g),inv=(P.st().inv||{}).sp||{};
  const src={};for(const i of d.items)src[i[0]]=i[5]||'';
  const groups={};
  for(const [id,n] of Object.entries(need)){if(id==='1')continue;const miss=n-(inv[id]||0);if(miss<=0)continue;
    const where=(src[id]||'Outras fontes').split(',')[0].trim();(groups[where]=groups[where]||[]).push([id,miss,n])}
  const ozMiss=Math.max(0,(need['1']||0)-(inv['1']!=null?inv['1']:(((window.spAcc&&spAcc())||{}).oz||0)));
  const G=Object.entries(groups).map(([w,l])=>[w,l,l.reduce((s,[id,m])=>s+m*((d.mat[id]||[0,1])[1]),0)]).sort((a,b)=>b[2]-a[2]);
  if(!G.length&&!ozMiss)return `<section class="farm"><p class="pm-none">Nada faltando pras metas do Planejador.</p></section>`;
  const vit=((window.spAcc&&spAcc())||{}).vit;
  return `<section class="farm">
  <p class="mut">O que falta pras metas do Planejador, agrupado por onde farmar. Comece pelo topo: é o grupo que mais destrava.${vit?` Vitalidade atual: <b>${nf(vit)}</b>/240.`:''}</p>
  ${ozMiss?`<p class="farm-oz">${d.icons['1']?`<img src="${d.icons['1']}" alt="">`:''}<b>Ounce</b><span>faltam ${nf(ozMiss)}</span></p>`:''}<ol class="farm-l">${G.map(([w,l],i)=>`<li${i===0?' class="top"':''}><div class="farm-h"><b>${esc(w)}</b><span>${l.length} ${l.length>1?'materiais':'material'}</span></div>
    <div class="farm-m">${l.sort((a,b)=>(d.mat[b[0]]||[0,0])[1]-(d.mat[a[0]]||[0,0])[1]).map(([id,m,n])=>{const mm=d.mat[id]||[id,1];return `<div class="fm r${mm[1]}" title="${esc(mm[0])}: faltam ${nf(m)} de ${nf(n)}"><span class="fm-i">${d.icons[id]?`<img src="${d.icons[id]}" alt="" loading="lazy">`:''}<b>${nf(m)}</b></span><span class="fm-n">${esc(mm[0])}</span></div>`}).join('')}</div></li>`).join('')}</ol></section>`;
};

/* ---------------- 4) Montador de times ---------------- */
const TB={};
const ROLE_PT={dps:'DPS',stunner:'Stunner',amplifier:'Amplificador',sustain:'Sustain',support:'Suporte',sub:'Sub-DPS'};
function roleOf(g,n){const t=P.ctier(g,n);const r=t&&t.role?String(t.role).toLowerCase():'';return r.includes('dps')?'dps':r.includes('stun')?'stunner':r.includes('ampl')||r.includes('buff')||r.includes('support')?'amplifier':r.includes('sus')||r.includes('heal')?'sustain':r||''}
const elI=(g,c)=>{const u=window.GEL&&GEL[g.id]&&GEL[g.id][c.e];return u?`<img class="tb-el" src="${u}" alt="" title="${esc(c.e||'')}">`:''};
const tierTag=(g,n)=>{const t=P.ctier(g,n);return t&&t.tier?`<span class="tb-t">${esc(t.tier)}</span>`:''};
window.teamBuilderView=function(g){
  const sel=TB[g.id]=TB[g.id]||[null,null,null,null];
  const mine=g.chars.filter(c=>P.owned(g,c.id)),pool=mine.length>=4?mine:g.chars;
  const chosen=sel.filter(Boolean);
  const slot=(i)=>{const c=sel[i]?g.chars.find(x=>x.n===sel[i]):null;
    return `<div class="tb-s${c?' on':''}" style="--ec:${c?P.elCol(g,c):'var(--line2)'}"><button type="button" class="tb-open" data-tbopen="${i}" aria-label="${c?'Trocar '+esc(c.n):'Escolher personagem da vaga '+(i+1)}">${c?`<img src="${P.CARDIMG(g,c)}" alt="" loading="lazy"><span class="tb-r">${elI(g,c)}${esc(ROLE_PT[roleOf(g,c.n)]||c.s||'')}</span>${tierTag(g,c.n)}<span class="tb-n"><b>${esc(c.n)}</b><small>Trocar</small></span>`:`<span class="tb-e"><i>+</i><b>Vaga ${i+1}</b><small>Escolher personagem</small></span>`}</button>${c?`<button type="button" class="tb-x" data-tbrm="${i}" title="Tirar da vaga" aria-label="Tirar ${esc(c.n)}">✕</button>`:''}</div>`};
  let an='';
  if(chosen.length){
    const roles=chosen.map(n=>roleOf(g,n));
    const has=r=>roles.includes(r);
    const teams=P.teamPool(g).map(t=>{const hit=t.slots.filter(s=>s.some(n=>chosen.includes(n))).length;return [hit,t]}).filter(a=>a[0]>=Math.min(2,chosen.length)).sort((a,b)=>b[0]-a[0]||P.TORD(a[1].tier)-P.TORD(b[1].tier)).slice(0,3);
    const cnt={};for(const [,t] of teams)for(const s of t.slots)for(const n of s)if(!chosen.includes(n)&&pool.some(c=>c.n===n))cnt[n]=(cnt[n]||0)+1;
    const sug=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,4).map(a=>a[0]);
    let syn=[];const K=window.GKIT&&GKIT[g.id];
    if(K){for(const n of chosen){const c=g.chars.find(x=>x.n===n);if(!c||roleOf(g,n)!=='dps')continue;const el=c.e;for(const m of chosen){if(m===n)continue;const k=K[m];if(!k)continue;const txt=[...(k.sk||[]).map(s=>s[3]||s[2]),...(k.ps||[]).map(p=>p[1])].join(' ');if(el&&new RegExp('\\b'+el+'\\b','i').test(txt))syn.push([m,n,el])}}}
    else if(window.loadKits&&g.id==='sp')loadKits('sp').then(rerender);
    const face=n=>{const c=g.chars.find(x=>x.n===n);return c?`<img class="tb-f" src="${P.CARDIMG(g,c)}" alt="">`:''};
    an=`<div class="tb-an">
      <section class="tb-c"><h3>Funções cobertas</h3><div class="tb-roles">${['dps','stunner','amplifier','sustain'].map(r=>`<span class="tb-role ${has(r)?'ok':'no'}"><i>${has(r)?'✓':'✗'}</i>${ROLE_PT[r]}</span>`).join('')}</div></section>
      ${syn.length?`<section class="tb-c"><h3>Quem reforça quem</h3><ul class="tb-syn">${syn.map(([m,n,el])=>`<li>${face(m)}<span><b>${esc(m)}</b> reforça o dano ${elI(g,{e:el})}<b>${esc(el)}</b> de <b>${esc(n)}</b></span></li>`).join('')}</ul></section>`:''}
      ${sug.length&&chosen.length<4?`<section class="tb-c"><h3>Sugestão pra completar</h3><div class="tb-sug">${sug.map(n=>{const c=g.chars.find(x=>x.n===n);return `<button type="button" class="tb-sg" data-tbadd="${esc(n)}" style="--ec:${c?P.elCol(g,c):'var(--line2)'}">${face(n)}<span><b>${esc(n)}</b><small>${c?esc(ROLE_PT[roleOf(g,n)]||c.s||''):''}</small></span><i>+</i></button>`}).join('')}</div></section>`:''}
      <section class="tb-c"><h3>Times conhecidos mais parecidos</h3>${teams.length?`<div class="tlist">${teams.map(([h,t])=>P.teamRow(g,P.resolve(g,t))).join('')}</div>`:'<p class="mut">Nenhum time conhecido com esses personagens juntos.</p>'}</section>
    </div>`;
  }
  return `<section class="tb"><div class="tb-top"><p class="mut">Escolha até 4 personagens${mine.length>=4?' da sua conta':''}. Mostro as funções cobertas, quem reforça quem e os times conhecidos mais parecidos.</p>${chosen.length?'<button type="button" class="pill tb-clr" data-tbclr>Limpar time</button>':''}</div>
    <div class="tb-slots">${[0,1,2,3].map(slot).join('')}</div>${an}</section>`;
};
function openTbPicker(i){window.__tbSlot=i;
  const g=P.gameById(P.st().game),sel=TB[g.id]=TB[g.id]||[null,null,null,null];
  const mine=g.chars.filter(c=>P.owned(g,c.id)),pool=(mine.length>=4?mine:g.chars).slice().sort((a,b)=>{const ta=P.ctier(g,a.n),tb=P.ctier(g,b.n);return (ta?P.TORD(ta.tier):99)-(tb?P.TORD(tb.tier):99)||a.n.localeCompare(b.n)});
  document.getElementById('tbk')?.remove();const d=document.createElement('div');d.id='tbk';d.className='wpk';
  const row=c=>{const taken=sel.includes(c.n)&&sel[i]!==c.n;return `<button type="button" class="tbk-i${sel[i]===c.n?' on':''}${taken?' taken':''}" ${taken?'disabled':''} data-tbpick="${esc(c.n)}" data-q="${esc((c.n+' '+(c.e||'')+' '+(ROLE_PT[roleOf(g,c.n)]||c.s||'')).toLowerCase())}" style="--ec:${P.elCol(g,c)}"><img src="${P.CARDIMG(g,c)}" alt="" loading="lazy"><span><b>${esc(c.n)}</b><small>${elI(g,c)}${esc(ROLE_PT[roleOf(g,c.n)]||c.s||'')}${taken?' · já no time':''}</small></span>${tierTag(g,c.n)}</button>`};
  d.innerHTML=`<div class="wpk-bg" data-tbclose></div><div class="wpk-box tbk-box" role="dialog" aria-label="Escolher personagem"><div class="wpk-h"><b>Vaga ${i+1}</b><button type="button" class="pill" data-tbclose>Fechar</button></div>
    <input type="search" placeholder="Buscar nome, elemento ou função…" class="wpk-q tbk-q" aria-label="Buscar personagem"><div class="tbk-l">${pool.map(row).join('')}</div></div>`;
  document.body.appendChild(d);d.querySelector('.tbk-q').focus();
}
document.addEventListener('input',e=>{const q=e.target.closest&&e.target.closest('.tbk-q');if(!q)return;const v=q.value.toLowerCase();document.querySelectorAll('.tbk-i').forEach(b=>b.hidden=!!v&&!b.dataset.q.includes(v));document.querySelectorAll('.tbk-g').forEach(h=>{let n=h.nextElementSibling,any=false;while(n&&!n.classList.contains('tbk-g')){if(!n.hidden)any=true;n=n.nextElementSibling}h.hidden=!any})});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.getElementById('tbk')?.remove()});
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-tbopen]');if(o){openTbPicker(+o.dataset.tbopen);return}
  if(e.target.closest('[data-tbclose]')){document.getElementById('tbk')?.remove();return}
  const p=e.target.closest('[data-tbpick]');if(p){const g=P.gameById(P.st().game),t=TB[g.id],o=document.querySelector('#tbk .tbk-i.on'),i=[...document.querySelectorAll('#tbk')].length?window.__tbSlot:0;t[window.__tbSlot]=p.dataset.tbpick;document.getElementById('tbk')?.remove();rerender();return}
  const r=e.target.closest('[data-tbrm]');if(r){const g=P.gameById(P.st().game);TB[g.id][+r.dataset.tbrm]=null;rerender();return}
  const a=e.target.closest('[data-tbadd]');if(a){const g=P.gameById(P.st().game);const t=TB[g.id];const i=t.indexOf(null);if(i>=0)t[i]=a.dataset.tbadd;rerender();return}
  if(e.target.closest('[data-tbclr]')){const g=P.gameById(P.st().game);TB[g.id]=[null,null,null,null];rerender()}});
/* ---------------- Página do Catalisador ---------------- */
// rank por personagem: 1 = recomendação da build (Prydwen), 2 = combina com o kit (lista Gaming Deputy)
function catRank(n,ch){const rec=((BN&&BN.catalysts||{})[ch]||[]).concat(((CATD||{}).best||{})[ch]||[]);if(rec.includes(n))return 1;return (((CATD||{}).users||{})[n]||[]).includes(ch)?2:0}
window.spCatFor=async function(ch){
  await Promise.all([loadBN(),loadCAT()]);const L=catalysts();
  return L.map(c=>({c,r:catRank(c.n,ch)})).filter(x=>x.r).sort((a,b)=>a.r-b.r||a.c.n.localeCompare(b.c.n));
};
async function openCatalyst(name){
  await Promise.all([loadBN(),loadCAT()]);const L=catalysts();const c=L.find(x=>x.n===name);if(!c)return;
  const g=P.gameById('sp');const rec=(BN&&BN.catalysts)||{};
  const rows=g.chars.map(ch=>({ch,r:catRank(name,ch.n),own:P.owned(g,ch.id),best:rec[ch.n]||[]})).filter(x=>x.r).sort((a,b)=>a.r-b.r||b.own-a.own);
  const combo=((CATD||{}).combos||[]).find(k=>k.c.includes(name));
  const note=((CATD||{}).notes||{})[name];
  const card=x=>`<li class="${x.own?'':'no'}" style="--ec:${P.elCol(g,x.ch)}"><img src="${P.CARDIMG(g,x.ch)}" alt="" data-info="${x.ch.id}" role="button" tabindex="0"><div><b>${esc(x.ch.n)}</b>${x.own?' <span class="okc">✓ sua</span>':''}<div class="mvs">${x.r===1?'<span class="mv best">Recomendado na build</span>':'<span class="mv alt">Combina com o kit</span>'}${x.r===2&&x.best.length?`<span class="mb">Build usa: ${x.best.map(b=>`<b data-cat="${esc(b)}" class="lnk2">${esc(ptn('cat',b))}</b>`).join(', ')}</span>`:''}</div></div></li>`;
  let el=document.getElementById('motp');if(!el){el=document.createElement('div');el.id='motp';el.className='pmodal';document.body.appendChild(el)}
  el.innerHTML=`<div class="pm-box mo" role="dialog" aria-modal="true" aria-label="${esc(ptn('cat',name))}">
    <header class="mo-top">${c.img?`<img src="${esc(c.img)}" alt="">`:''}<div><span class="mo-k">Catalisador${c.tag?' · '+esc(c.tag):''}</span><h3>${ptnH('cat',name,esc)}</h3>${c.src?`<span class="mo-st">${esc(c.src)}</span>`:''}</div><button class="pm-ic" data-moclose title="Fechar (Esc)">✕</button></header>
    <div class="mo-body">
      <section><h4>Efeito</h4><p>${esc(clean(ptd('cat',name,c.d))).replace(/\n/g,'<br>')}</p>
      ${c.pair||c.pair2?`<p class="mut small">${c.pair?`Par de <b data-cat="${esc(c.pair)}" class="lnk2">${esc(ptn('cat',c.pair))}</b>. `:''}${c.pair2?`Combina com <b data-cat="${esc(c.pair2)}" class="lnk2">${esc(ptn('cat',c.pair2))}</b>.`:''}</p>`:''}
      ${combo?`<p class="note">Combo ${esc(combo.n)}: ${combo.c.map(x=>x===name?`<b>${esc(ptn('cat',x))}</b>`:`<b data-cat="${esc(x)}" class="lnk2">${esc(ptn('cat',x))}</b>`).join(' + ')}, ${esc(combo.who)}.</p>`:''}</section>
      <section><h4>Em quem usar</h4>${rows.length?`<ul class="mo-u">${rows.map(card).join('')}</ul>`:`<p class="mut">${esc(note||'Nenhuma fonte recomenda pra um personagem específico.')}</p>`}</section>
      <p class="note">"Recomendado na build": escolhido nas builds da Prydwen. "Combina com o kit": lista de personagens do Gaming Deputy. Cada personagem tem 3 espaços (custo 1, 2 e 4) e o Reator é dividido pelo time.</p>
    </div></div>`;
  el.hidden=false;el.querySelector('[data-moclose]').focus();
}
window.openCatalyst=openCatalyst;
// seção "Catalisadores que combinam" na página do personagem
function fillCatFit(){document.querySelectorAll('[data-catfit]:not([data-done])').forEach(async el=>{el.dataset.done=1;const n=el.dataset.catfit;const L=await window.spCatFor(n);if(!L.length)return;
  el.innerHTML=`<div style="grid-column:1/-1"><span class="lab">Catalisadores que funcionam</span><ul class="catfit-l">${L.map(x=>`<li class="clk${x.r===1?' best':''}" data-cat="${esc(x.c.n)}" role="button" tabindex="0">${x.c.img?`<img src="${esc(x.c.img)}" alt="" loading="lazy">`:''}<div><b>${esc(ptn('cat',x.c.n))}</b> <span class="tag">${x.r===1?'na build':'combina'}</span>${x.c.tag?`<em>${esc(x.c.tag)}</em>`:''}</div></li>`).join('')}</ul><p class="note">Clique pra ver o efeito e em quem mais funciona.</p></div>`;el.hidden=false})}
new MutationObserver(fillCatFit).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const k=e.target.closest('[data-cat]');if(k){e.preventDefault();e.stopPropagation();openCatalyst(k.dataset.cat)}},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-cat]')){e.preventDefault();openCatalyst(e.target.dataset.cat)}});

/* ---------------- Página do Motive ---------------- */
const IDN=s=>String(s||'').replace(/<[^>]+>/g,'').trim();
async function openMotive(name){
  const [sb,spb]=await Promise.all([window.loadSB?loadSB():null,window.loadSPB?loadSPB():null]);SBD=sb||SBD;SPBD=spb||SPBD;
  const m=sb&&sb.mots[name];if(!m)return;
  const g=P.gameById('sp'),idn=IDN(m.id),fillv=(d,v)=>{d=clean(d||'');return v?d.replace(/X/g,()=>'X'):d};
  const eff=(vals)=>{let d=m.d||'';(vals||[]).forEach((v,i)=>{d=d.split('{'+i+'}').join(`<b>${+(+v).toFixed(2)}</b>`)});return esc(clean(d)).replace(/&lt;b&gt;/g,'<b>').replace(/&lt;\/b&gt;/g,'</b>')};
  // quem usa: builds das duas fontes
  const rows=[];const pr=(g.b||{});
  for(const c of g.chars){
    const ch=sb.chars[c.n];if(!ch||IDN(ch.idn)!==idn)continue;
    const sl=((spb&&spb.chars&&spb.chars[c.n]&&spb.chars[c.n].mot)||[]).map(x=>x.n),pl=(pr[c.n]&&pr[c.n].w)||[];
    const iS=sl.indexOf(name),iP=pl.indexOf(name);
    let rank=null,best=null,src=[];
    if(iS>=0){rank=iS+1;best=sl[0];src.push('SilverPalaceBuild')}
    if(iP>=0){rank=rank==null?iP+1:Math.min(rank,iP+1);best=best||pl[0];src.push('Prydwen')}
    let m3=null;if(m.r===3&&window.spMot3){const L=spMot3(sb,c.n);const k=L.findIndex(x=>x.n===name);if(k>=0)m3={k:k+1,why:L[k].why}}
    rows.push({c,rank,best:best||sl[0]||pl[0],src,m3,own:P.owned(g,c.id)});
  }
  const used=rows.filter(r=>r.rank||r.m3).sort((a,b)=>(a.rank||9)-(b.rank||9)||(a.m3?a.m3.k:9)-(b.m3?b.m3.k:9));
  const other=rows.filter(r=>!r.rank&&!r.m3);
  const card=r=>{const img=P.CARDIMG(g,r.c);let verdict;
    if(r.rank===1)verdict='<span class="mv best">Melhor opção</span>';
    else if(r.rank)verdict=`<span class="mv alt">${r.rank}ª opção</span><span class="mb">Melhor: <b data-mot="${esc(r.best)}" class="lnk2">${esc(r.best)}</b></span>`;
    else verdict=`<span class="mv m3">${r.m3.k===1?'Melhor 3★':r.m3.k+'ª opção 3★'}</span><span class="mb">${esc(r.m3.why)}${r.best?` · melhor geral: <b data-mot="${esc(r.best)}" class="lnk2">${esc(r.best)}</b>`:''}</span>`;
    return `<li class="${r.own?'':'no'}" style="--ec:${P.elCol(g,r.c)}"><img src="${img}" alt="" data-info="${r.c.id}" role="button" tabindex="0"><div><b>${esc(r.c.n)}</b>${r.own?' <span class="okc">✓ sua</span>':''}<div class="mvs">${verdict}</div>${r.src.length?`<em>fonte: ${r.src.join(' e ')}</em>`:''}</div></li>`};
  let el=document.getElementById('motp');if(!el){el=document.createElement('div');el.id='motp';el.className='pmodal';document.body.appendChild(el)}
  el.innerHTML=`<div class="pm-box mo" role="dialog" aria-modal="true" aria-label="${esc(name)}">
    <header class="mo-top"><img class="r${m.r}" src="/img/spb/${esc(m.i)}.webp" alt=""><div><span class="mo-k">${m.r}★ Motive · Identidade ${esc(idn)}</span><h3>${ptnH('mot',name,esc)} ${passTag(name)}</h3>${m.st&&m.st.length?`<span class="mo-st">${m.st.map(s=>`${esc(s[0])} ${nf(s[1])}`).join(' · ')}</span>`:''}</div><button class="pm-ic" data-moclose title="Fechar (Esc)">✕</button></header>
    <div class="mo-body">
      <section><h4>${esc(m.en||'Efeito')}</h4><p>${eff(m.p)}</p>${m.p5&&JSON.stringify(m.p5)!==JSON.stringify(m.p)?`<p class="mut small">No Attunement 5: ${eff(m.p5)}</p>`:''}
      <p class="note">A passiva só ativa em personagens ${esc(idn)}. Em outras Identidades, ele dá só HP e ATK.</p></section>
      <section><h4>Quem usa</h4>${used.length?`<ul class="mo-u">${used.map(card).join('')}</ul>`:'<p class="mut">Nenhuma build recomenda esse Motive.</p>'}</section>
      ${other.length?`<section><h4>Também ativa em (${esc(idn)}), mas não é recomendado</h4><div class="mo-o">${other.map(r=>`<span class="tg ${r.own?'who':''}" data-info="${r.c.id}" role="button" tabindex="0">${esc(r.c.n)}${r.best?` · usa ${esc(r.best)}`:''}</span>`).join('')}</div></section>`:''}
    </div></div>`;
  el.hidden=false;el.querySelector('[data-moclose]').focus();
}
window.openMotive=openMotive;
const closeMot=()=>{const el=document.getElementById('motp');if(el)el.hidden=true};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-moclose]')||e.target.id==='motp'){closeMot();return}
  const mo=e.target.closest('[data-mot]');if(mo){e.preventDefault();e.stopPropagation();openMotive(mo.dataset.mot);return}
  if(e.target.closest('#motp [data-info]'))closeMot();
},true);
document.addEventListener('keydown',e=>{const el=document.getElementById('motp');if(!el||el.hidden)return;if(e.key==='Escape'){e.stopPropagation();closeMot()}else if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-mot]')){e.preventDefault();openMotive(e.target.dataset.mot)}},true);
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[data-mot]')){e.preventDefault();openMotive(e.target.dataset.mot)}});

})();

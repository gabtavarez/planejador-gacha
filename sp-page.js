/* Página de personagem do Silver Palace: build, kit, Psyche e times, com imagens. */
(function(){
const {esc,elCol,elIco,ICON,TORD,ctier,teamPool,teamRow,resolve,owned,save,render,gameById,skName}=window.PG;
const SB={data:null,p:null};
const IMG=k=>k?`/img/spb/${k}.webp`:'';
async function loadSB(){if(SB.data)return SB.data;if(!SB.p)SB.p=fetch('/data/auto/sp-build.json'+(window.PGBUST||'')).then(r=>r.ok?r.json():null).catch(()=>null);SB.data=await SB.p;try{const d=SB.data;if(d&&d.chars&&!d.chars.Cinderella&&d.chars.Ashley&&d.chars.Ashley.title==='Cinderella'){d.chars.Cinderella={...d.chars.Ashley,portrait:(d.extra&&d.extra.Cinderella&&d.extra.Cinderella.portrait)||d.chars.Ashley.portrait}}}catch(e){}try{const P=SB.data&&SB.data.pt;if(P&&P.loc&&window.LANG!=='en'){const N=window.PTN=window.PTN||{};N.ep={};N.epd={};N.set={};N.setd={};for(const k in P.eps){N.ep[k]=P.eps[k].n;N.epd[k]=P.eps[k].d}for(const k in P.suits){N.set[k]=P.suits[k].n;N.setd[k]=P.suits[k].d}N.mot=Object.assign({},P.mots,N.mot||{})}}catch(e){}return SB.data}
window.loadSB=loadSB;

const clean=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/\{\d+\}\|plural\(one=([^,]*),other=([^)]*)\)/g,'$2').replace(/(\d+(?:\.\d+)?)\s*\|plural\(one=([^,]*),other=([^)]*)\)/g,(m,n,a,b)=>n+' '+(+n===1?a:b));
const trimCut=s=>{s=String(s||'');if(s.length<500)return s;const i=s.lastIndexOf('\n');return i>200?s.slice(0,i):s};
function fill(d,vals){d=clean(d);return d.replace(/\{(\d+)\}/g,(m,i)=>vals&&vals[i]!=null?`<b>${+(+vals[i]).toFixed(2)}</b>`:'<b>X</b>')}
const TYPE={melee:'Ataque básico',skill:'Skill',ultimate:'Ultimate',qte:'Tactical Assault',passive:'Passiva',dodge:'Esquiva'};
const BKEY={bas:'melee',ski:'skill',ult:'ultimate',tac:'qte'};
const statIco=(D,name)=>{const n=name.trim().replace(/\s*%$/,'');const S=D.stats||{};const k=S[name.trim()]||S[n]||S[n+'%']||Object.entries(S).find(([a])=>a.toLowerCase()===n.toLowerCase())?.[1];return k?`<img src="${IMG(k)}" alt="">`:''};

function parseX(x){const o={ep:[],cat:[]};String(x||'').split('·').forEach(p=>{const m=p.split(':');if(m.length<2)return;const v=m.slice(1).join(':').split('+').map(s=>s.trim()).filter(Boolean);if(/epiph/i.test(m[0]))o.ep=v;else if(/catal/i.test(m[0]))o.cat=v});return o}
function chain(s){return String(s||'').split(/\s*(>|=)\s*/).filter(Boolean)}

function hero(g,c,k,E,ct){
  const col=elCol(g,c);const X=SB.data&&SB.data.extra&&SB.data.extra[c.n];const por=E&&E.portrait?IMG(E.portrait):X&&X.portrait?IMG(X.portrait):`/img/card/sp/${c.id}.webp?v=2`||(ICON.sp&&ICON.sp[c.id])||'';
  return `<header class="sph" style="--ec:${col}">
  <div class="sph-art">${por?`<img src="${por}" alt="">`:''}</div>
  <div class="sph-txt">
    ${E&&E.title?`<p class="sph-t">${esc(E.title)}</p>`:''}
    <h1>${esc(c.n)}</h1>
    <div class="sph-chips">
      <span class="chip">${elIco(g,c.e,'')}${esc((g.el[c.e]||[c.e])[0])}</span>
      ${c.s?`<span class="chip">${esc(c.s)}</span>`:''}
      ${E&&E.idn?`<span class="chip" title="Identidade: só Motives desta Identidade ativam a passiva">${esc(IDN(E.idn))}</span>`:''}
      <span class="chip">${esc(g.rlabel[c.r]||c.r)}</span>
      ${ct?`<span class="chip tierc"><span class="tier t${String(TORD(ct.tier)).replace('.','_')}">${esc(ct.tier)}</span>${esc(ct.role)}</span>`:''}
    </div>
  </div></header>`;
}

/* ---------- Fontes de build: Prydwen e SilverPalaceBuild ---------- */
const SPB={data:null,p:null};
async function loadSPB(){if(SPB.data)return SPB.data;if(!SPB.p)SPB.p=fetch('/data/auto/spb.json'+(window.PGBUST||'')).then(r=>r.ok?r.json():null).catch(()=>null);SPB.data=await SPB.p;return SPB.data}
const SRC={prydwen:'Prydwen',spb:'SP Build'};
let bsrc=(()=>{try{return localStorage.getItem('pg-spsrc')||'prydwen'}catch(e){return 'prydwen'}})();
const setSrc=v=>{bsrc=v;try{localStorage.setItem('pg-spsrc',v)}catch(e){}};
const LBL={'Signature':'Assinatura','Best in slot':'Melhor','Alternative':'Alternativa','Budget':'Econômica','Free':'Grátis','Our pick':'Recomendada'};
const lbl=l=>!l?'':LBL[l]||l.replace(/^(\w+) teams$/,'Times de $1');
const SKT={'Basic Attack':'melee','Skill':'skill','Ultimate':'ultimate','Tactical Assault':'qte','Passive':'passive'};
function nb(g,n,src){
  if(src==='spb'){const r=SPB.data&&SPB.data.chars[n];if(!r)return null;
    return {src:'spb',mot:r.mot,set:r.set,ep:r.ep,cat:[],main:r.main,sub:r.add,sk:r.sk.map(x=>({t:SKT[x],n:TYPE[SKT[x]]||x})),psy:r.psy,link:`https://www.silverpalacebuild.com/characters/${r.slug}/build`}}
  const b=g.b[n];if(!b)return null;const x=parseX(b.x);
  return {src:'prydwen',mot:b.w.map((w,i)=>({n:w,l:i?'Alternative':''})),set:b.set.map((s,i)=>({n:s.replace(/\s*\(.*\)\s*$/,'').trim(),note:(s.match(/\((.*)\)/)||[])[1],l:i?'Alternative':''})),
    ep:x.ep.map(e=>({n:e,l:''})),cat:x.cat,main:chain(b.main).filter(t=>t!=='>'&&t!=='='),mainRaw:chain(b.main),sub:b.sub&&b.sub!=='—'?chain(b.sub).filter(t=>t!=='>'&&t!=='='):[],subRaw:b.sub&&b.sub!=='—'?chain(b.sub):[],
    sk:b.sk.map(k=>({t:BKEY[k],n:skName(g,k)})),link:b.src}
}
function pickB(g,n){const a=nb(g,n,bsrc);if(a)return a;const o=nb(g,n,bsrc==='spb'?'prydwen':'spb');if(o)o.fallback=true;return o}
const chainH=(D,raw,list)=>(raw||list.flatMap((t,i)=>i?['>',t]:[t])).map(t=>t==='>'?'<span class="gt">›</span>':t==='='?'<span class="gt">=</span>':`<span class="stat">${D?statIco(D,t):''}${esc(t)}</span>`).join('');
const srcSeg=()=>`<div class="seg srcseg" role="group" aria-label="Fonte da build">${Object.entries(SRC).map(([k,v])=>`<button data-bsrc="${k}" aria-pressed="${bsrc===k}">${v}</button>`).join('')}</div>`;

function prio(B,E){
  if(!B||!B.sk.length)return '';const ab=E?E.ab:[];
  return `<div class="spprio"><span class="lab">Upar skills nessa ordem</span><ol>${B.sk.map(s=>{const a=ab.find(x=>x.t===s.t);return `<li>${a?`<img src="${IMG(a.i)}" alt="">`:'<span class="noimg"></span>'}<span>${esc(s.n)}</span></li>`}).join('')}</ol></div>`;
}
function rankList(items,get,first,clk,kind){
  return items.map((it,i)=>{const o=get(it.n);const lab=lbl(it.l);
    if(i===0)return first(it,o,lab);
    return `<div class="rk2${clk?' clk':''}"${kind?` data-tip="${kind}:${esc(it.n)}"`:''}${clk?` data-mot="${esc(it.n)}" role="button" tabindex="0"`:''}>${o&&o.img?o.img:'<span class="noimg"></span>'}<span class="rkn">${i+1}</span><b>${esc(ptn(kind||'mot',it.n))}</b>${clk?passTag(it.n):''}${lab?`<span class="tag">${esc(lab)}</span>`:''}</div>`}).join('');
}

/* Motives 3★: só a mesma Identidade (senão a passiva não ativa) e só o elemento do personagem */
const IDN=s=>String(s||'').replace(/<[^>]+>/g,'').trim();
const ELS=['Ignis','Glacies','Fulmen','Gravitas','Radiatio','Alba','Ferrugo'];
function mot3(D,n){
  const ch=D&&D.chars[n];if(!ch||!ch.idn)return [];
  const idn=IDN(ch.idn),tag=ch.tag||'',el=ch.el||'';
  const kind=/Striker/.test(tag)?'dps':/Breaker/.test(tag)?'brk':'sup';
  const out=[];
  for(const [mn,m] of Object.entries(D.mots||{})){
    if(m.r!==3||IDN(m.id)!==idn)continue;
    const d=m.d||'';const mel=ELS.find(e=>new RegExp('\\b'+e+'\\b').test(d));
    if(mel&&mel!==el)continue;
    const uce=/Ultimate Charge Efficiency/.test(d),cond=/Dodge|Parry|full HP|taking damage|defeating an enemy|Charged Attack/i.test(d);
    let sc,why;
    if(mel){sc=kind==='sup'?2:3;why=`ATK + dano ${mel}, o mesmo elemento do personagem`}
    else if(uce){sc=kind==='sup'?3:1;why=kind==='sup'?'Ultimate carrega mais rápido; bom pra suporte':'Só se faltar energia pra Ultimate'}
    else if(cond){sc=kind==='sup'?0:1;why='Situacional: depende de uma condição em combate'}
    else{sc=kind==='sup'?1:2;why='ATK + dano após o Tactical Assault'}
    if(sc>0)out.push({n:mn,m,sc,why,cond});
  }
  return out.sort((a,b)=>b.sc-a.sc||a.n.localeCompare(b.n)).slice(0,3);
}
function mot3Sec(D,n){
  const L=mot3(D,n);if(!L.length)return '';const ch=D.chars[n];
  return `<article class="spi m3"><div style="grid-column:1/-1"><span class="lab">Motives 3★ que funcionam · Identidade ${esc(IDN(ch.idn))}</span>
  <ul class="m3l">${L.map((x,i)=>`<li class="clk${i===0?' best':''}" data-mot="${esc(x.n)}" role="button" tabindex="0"><img class="r3" src="${IMG(x.m.i)}" alt=""><div><b>${esc(ptn('mot',x.n))}</b>${i===0?' <span class="tag">melhor 3★</span>':''}${x.cond?' <span class="tag">situacional</span>':''}<p>${fill(x.m.d,x.m.p5||x.m.p)}</p><em class="${x.cond?'c':''}">${esc(x.why)}</em></div></li>`).join('')}</ul>
  <p class="note">Valores no Attunement 5 (3★ é fácil de duplicar). Só aparecem Motives da mesma Identidade, porque nos outros a passiva não ativa.</p></div></article>`;
}
/* Stats por fase do jogo (early ~50, mid ~70, late 80). Metas numéricas só onde há fonte; o resto é prioridade. */
function phaseSec(D,n,B){
  const ch=D&&D.chars[n];const tag=(ch&&ch.tag)||'';
  const kind=/Skill Striker/.test(tag)?'skill':/Resonance Striker/.test(tag)?'reso':/Breaker/.test(tag)?'brk':/Healer/.test(tag)?'heal':'sup';
  const main=(B&&B.main&&B.main.length?B.main:[]).slice(0,3),sub=(B&&B.sub&&B.sub.length?B.sub:[]).slice(0,4);
  const k1=main[0]||{skill:'CRIT Rate',reso:'Resonance CRIT',brk:'Break DMG',heal:'Ultimate Charge Efficiency',sup:'Ultimate Charge Efficiency'}[kind];
  const sp=x=>`<b>${esc(x)}</b>`;
  const T={
    skill:[`Feche o set de 4 peças da build, mesmo com peças azuis, com ${sp(k1)} onde o slot permitir. Taxa CRIT de uns 35–45% já sustenta a campanha.`,
           `Epiphany nível 60–70 com Adendos em ${sp('CRIT Rate')} e ${sp('CRIT DMG')}. Meta de uns 55–65% de Taxa CRIT.`,
           `Taxa CRIT em torno de ${sp('70–77%')} na ficha (contando o bônus do set). Depois disso, tudo o que sobrar em ${sp('CRIT DMG')}, e ATK% como complemento.`],
    reso:[`Set de 4 peças da build com ${sp(k1)}. Nesta fase, o nível das skills rende mais que stat.`,
          `Adendos em ${sp('Resonance CRIT')} e ${sp('Resonance CRIT Multiplier')}.`,
          `${sp('Resonance CRIT')} e ${sp('Resonance CRIT Multiplier')} no máximo, ATK no resto.`],
    brk:[`Set de 4 peças da build com ${sp(k1)}. Ele precisa atordoar, não matar.`,
         `Adendos em stats de Quebra (${sp('Break DMG')} / ${sp('Break Exploit')}).`,
         `Stats de Quebra no máximo; ${sp('Ultimate Charge Efficiency')} se a Ultimate dele faz parte do atordoamento.`],
    sup:[`Set de 4 peças da build com ${sp('Ultimate Charge Efficiency')}. O valor dele é soltar o buff da Ultimate mais vezes.`,
         `Adendos em ${sp('Ultimate Charge Efficiency')} e no stat que escala o buff (ver build).`,
         `${sp('Ultimate Charge Efficiency')} até a Ultimate estar pronta a cada rotação do DPS; o resto no stat do buff.`],
    heal:[`Set de 4 peças da build com ${sp(k1)}. HP% deixa a cura/escudo mais forte.`,
          `Adendos em ${sp('Ultimate Charge Efficiency')}, ${sp('HP %')} e bônus de cura/escudo.`,
          `${sp('Ultimate Charge Efficiency')} pra repetir o buff do time, e HP% no resto.`]
  }[kind];
  const extra=(n==='Gratia'?`<p class="note">Gratia não cura: ela protege o time com escudo (Skill) e aumenta o dano de todos com a Ultimate. Por isso ${sp('Ultimate Charge Efficiency')} vem antes de tudo.</p>`:'')+(n==='Morgane'?`<p class="note">Morgane: o bônus de 4 peças dela só liga com ${sp('125%')} de Ultimate Charge Efficiency.</p>`:'');
  return `<div class="phase"><span class="lab">Stats por fase do jogo</span>
  <ol class="phase-l">${['Early · nível ~50','Mid · nível ~70','Late · nível 80'].map((h,i)=>`<li><b>${h}</b><p>${T[i]}</p></li>`).join('')}</ol>
  ${main.length||sub.length?`<p class="mut small">Da build: atributo principal ${main.map(esc).join(' › ')||'—'}${sub.length?`; Adendos ${sub.map(esc).join(' › ')}`:''}.</p>`:''}${extra}
  <p class="note">Implements têm stats fixos (não há rolagem): o que muda por fase é o nível da peça, o set certo e os Adendos da Epiphany. Faixas de early e mid são estimativas rumo à meta de late; a meta de 70–77% de Taxa CRIT é do guia GameTrek.</p></div>`;
}
function buildSec(g,c,D){
  const B=pickB(g,c.n);
  const head=`<div class="bsh"><h2>Build</h2>${srcSeg()}</div>`;
  if(!B)return `<section id="sp-build">${head}<p class="mut">Nenhuma das fontes publicou build pra ${esc(c.n)} ainda.</p>${phaseSec(D,c.n,null)}${mot3Sec(D,c.n)}</section>`;
  const motO=n=>{const m=D&&D.mots[n];return m&&{m,img:`<img class="r${m.r}" src="${IMG(m.i)}" alt="">`}};
  const setO=n=>{const S=D&&D.suits[n];return S&&{S,img:`<span class="set4">${['Head','Neck','Secondary Weapon','Accessory'].map(sl=>S.i[sl]?`<img src="${IMG(S.i[sl])}" alt="">`:'').join('')}</span>`}};
  const epO=n=>{const e=D&&D.eps[n];return e&&{e,img:`<img class="r${e.r}" src="${IMG(e.i)}" alt="">`}};
  const mot=rankList(B.mot,motO,(it,o,lab)=>`<article class="spi clk" data-tip="mot:${esc(it.n)}" data-mot="${esc(it.n)}" role="button" tabindex="0">${o?`<img class="ico r${o.m.r}" src="${IMG(o.m.i)}" alt="">`:'<span class="ico"></span>'}<div><span class="lab">Motive${lab?' · '+esc(lab):''}</span><h3>${esc(ptn('mot',it.n))} ${passTag(it.n)}</h3>${o&&o.m.d?`<p>${fill(o.m.d,o.m.p)}</p>`:''}</div></article>`,true,'mot');
  const sets=rankList(B.set,setO,(it,o,lab)=>`<article class="spi set" data-tip="set:${esc(it.n)}">${o?`<div class="slots">${o.img.replace(/^<span class="set4">|<\/span>$/g,'')}</div>`:'<span class="ico"></span>'}<div><span class="lab">Implements · 4 peças${lab?' · '+esc(lab):''}</span><h3>${esc(ptn('set',it.n))}</h3>${it.note?`<span class="tag">${esc(it.note)}</span>`:''}${o?`<p>${esc(clean(window.ptd?ptd('set',it.n,o.S.d):o.S.d))}</p>`:''}</div></article>`,false,'set');
  const eps=B.ep.length?rankList(B.ep,epO,(it,o,lab)=>`<article class="spi" data-tip="ep:${esc(it.n)}">${o?`<img class="ico r${o.e.r}" src="${IMG(o.e.i)}" alt="">`:'<span class="ico"></span>'}<div><span class="lab">Epiphany${lab?' · '+esc(lab):''}</span><h3>${esc(ptn('ep',it.n))}</h3>${window.spEpStats?spEpStats(it.n):''}${o?`<p>${fill(window.ptd?ptd("ep",it.n,o.e.d):o.e.d)}</p>`:''}</div></article>`,false,'ep'):'';
  const cat=B.cat.length?`<article class="spi cats"><div class="catl">${B.cat.map(n=>{const cs=D&&D.cats[n];return `<figure class="clk" data-tip="cat:${esc(n)}" data-cat="${esc(n)}" role="button" tabindex="0">${cs?`<img src="${IMG(cs[0].i)}" alt="">`:'<span class="noimg"></span>'}<figcaption>${esc(ptn('cat',n))}</figcaption></figure>`}).join('')}</div><div><span class="lab">Catalisadores</span>${B.cat.map(n=>{const cs=D&&D.cats[n];return cs?`<p><b>${esc(ptn('cat',n))}</b> ${fill(cs[0].d)}</p>`:''}).join('')}</div></article>`:'';
  return `<section id="sp-build">${head}
  ${B.fallback?`<p class="fb">${esc(SRC[bsrc])} não tem build pra ${esc(c.n)}. Mostrando a do ${esc(SRC[B.src])}.</p>`:''}
  <div class="spgrid">
    <div class="col">${mot}${mot3Sec(D,c.n)}${eps}</div>
    <div class="col">${sets}${cat}<article class="spi catfit" data-catfit="${esc(c.n)}" hidden></article>
      ${B.psy?`<article class="spi psyb"><span class="pbig">${esc(B.psy[0])}</span><div><span class="lab">Psyche com melhor custo-benefício</span><h3>${esc(B.psy[1])}</h3></div></article>`:''}</div>
  </div>
  <div class="spstats"><div><span class="lab">Atributo principal</span><div class="chain">${chainH(D,B.mainRaw,B.main)}</div></div>
  ${B.sub.length?`<div><span class="lab">${B.src==='spb'?'Addendums (substats)':'Substats'}</span><div class="chain">${chainH(D,B.subRaw,B.sub)}</div></div>`:''}</div>
  ${phaseSec(D,c.n,B)}
  <a class="srclink" href="${esc(B.link)}" target="_blank" rel="noopener">Build completa no ${esc(SRC[B.src])}</a></section>`;
}

function kitSec(k,E){
  const ab=E?E.ab:[];
  if(!ab.length&&!(k&&k.sk))return `<section id="sp-kit"><h2>Habilidades</h2><p class="mut">Kit ainda não está no banco de dados.</p></section>`;
  const list=ab.length?ab:(k.sk||[]).map(s=>({tn:s[0],n:s[1],b:s[2]}));
  return `<section id="sp-kit"><h2>Habilidades</h2><div class="spkit">${list.map((a,i)=>{const full=k&&k.sk&&k.sk.find(s=>s[1]===a.n);return `<details class="skt"><summary>
    ${a.i?`<img src="${IMG(a.i)}" alt="">`:'<span class="noimg"></span>'}
    <span><span class="lab">${esc(TYPE[a.t]||a.tn)}</span><b>${esc(a.n)}</b><span class="brief">${esc(clean(a.b||(full?full[2]:'')).split('\n').filter(l=>l.length>24).slice(0,1).join(' '))}</span></span></summary>
    <div class="skfull">${esc(trimCut(clean(full?full[3]||full[2]:a.b))).replace(/\n/g,'<br>')}
    ${a.nodes&&a.nodes.length?`<div class="nodes">${a.nodes.map(n=>`<span class="stat"><img src="${IMG(n.i)}" alt="">${esc(n.n)}</span>`).join('')}</div>`:''}</div></details>`}).join('')}</div></section>`;
}

function psySec(k,E,B,n){
  const ps=k&&k.ps||[];if(!ps.length)return '';const best=B&&B.psy?B.psy[1]:null;
  return `<section id="sp-psy"><h2>Psyche</h2><p class="mut small">Guia geral. Pra marcar a sua Psyche e o seu equipamento, use o card do personagem em Meu plano.</p><ol class="sppsy">${ps.map(([nm,d],i)=>`<li><details><summary>${E&&E.psi?`<img src="${IMG(E.psi)}" alt="">`:''}<span class="pn">P${i+1}</span><b>${esc(nm)}</b>${best&&best.toLowerCase()===nm.toLowerCase()?'<span class="tag best">Melhor custo-benefício</span>':''}</summary><p>${esc(clean(d))}</p></details></li>`).join('')}</ol></section>`;
}

/* ---------- Aba Builds (Silver Palace) ---------- */
let bfilt='mine';
window.spBuildsView=function(g){
  const D=SB.data;if(!D||!SPB.data){Promise.all([loadSB(),loadSPB()]).then(()=>render());return '<p class="mut">Carregando builds…</p>'}
  const own=n=>{const c=g.chars.find(x=>x.n===n);return c&&owned(g,c.id)};
  const all=g.chars.map(c=>c.n).filter(n=>pickB(g,n));
  let names=all.slice().sort((a,b)=>(own(b)?1:0)-(own(a)?1:0)||(TORD((ctier(g,a)||{}).tier)-TORD((ctier(g,b)||{}).tier)));
  const nMine=names.filter(own).length;
  if(bfilt==='mine'&&nMine)names=names.filter(own);
  const ic=(k,cls='')=>k?`<img class="${cls}" src="${IMG(k)}" alt="" loading="lazy">`:'<span class="noimg '+cls+'"></span>';
  const none=g.chars.filter(c=>!all.includes(c.n));
  return `<div class="bhead"><p class="lead">Toque num personagem pra ver a build completa.</p>
  <div class="bctl">${srcSeg()}<div class="seg" role="group"><button data-bf="mine" aria-pressed="${bfilt==='mine'}">Os meus (${nMine})</button><button data-bf="all" aria-pressed="${bfilt==='all'}">Todos (${all.length})</button></div></div></div>
  <div class="bgrid">${names.map(n=>{const c=g.chars.find(x=>x.n===n);const B=pickB(g,n),E=D.chars[n],ct=ctier(g,n);
    const m=D.mots[B.mot[0].n];const S=D.suits[B.set[0].n];const ep=B.ep[0]&&D.eps[B.ep[0].n];const ab=E?E.ab:[];
    return `<article class="bc" data-info="${c.id}" role="button" tabindex="0" style="--ec:${elCol(g,c)}" aria-label="Build de ${esc(n)}">
    <header>${ICON.sp&&ICON.sp[c.id]?`<img class="bust" src="${ICON.sp[c.id]}" alt="">`:''}<div><h3>${esc(n)}</h3><span class="bmeta">${elIco(g,c.e,'')}${esc(c.s||'')}</span></div>
      ${ct?`<span class="tier t${String(TORD(ct.tier)).replace('.','_')}">${esc(ct.tier)}</span>`:''}${own(n)?'':'<span class="pill">Não tem</span>'}</header>
    ${B.fallback?`<span class="fbt">Build do ${esc(SRC[B.src])}</span>`:''}
    <div class="brow"><div class="bitem big">${ic(m&&m.i,'mot r'+(m?m.r:''))}<div><span class="lab">Motive${B.mot[0].l?' · '+esc(lbl(B.mot[0].l)):''}</span><b>${esc(B.mot[0].n)}</b>${B.mot[1]?`<span class="sm">ou ${esc(B.mot.slice(1,3).map(x=>x.n).join(', '))}</span>`:''}</div></div></div>
    <div class="brow"><div class="bitem">${S?`<span class="set4">${['Head','Neck','Secondary Weapon','Accessory'].map(sl=>ic(S.i[sl])).join('')}</span>`:'<span class="noimg set4"></span>'}<div><span class="lab">Implements</span><b>${esc(B.set[0].n)}</b>${B.set[1]?`<span class="sm">ou ${esc(B.set.slice(1).map(x=>x.n).join(', '))}</span>`:''}</div></div></div>
    <div class="brow two">
      ${B.ep[0]?`<div class="bitem">${ic(ep&&ep.i,'sq')}<div><span class="lab">Epiphany</span><b>${esc(B.ep[0].n)}</b></div></div>`:''}
      ${B.cat.length?`<div class="bitem">${B.cat.map(cn=>ic(D.cats[cn]&&D.cats[cn][0].i,'gem')).join('')}<div><span class="lab">Catalisadores</span><b>${B.cat.map(esc).join(' + ')}</b></div></div>`:B.psy?`<div class="bitem"><span class="pbig sm">${esc(B.psy[0])}</span><div><span class="lab">Melhor Psyche</span><b>${esc(B.psy[1])}</b></div></div>`:''}
    </div>
    <div class="bfoot"><div><span class="lab">Atributo principal</span><div class="chain">${chainH(D,B.mainRaw,B.main.slice(0,4))}</div></div>
      <div><span class="lab">Skills</span><div class="sko">${B.sk.filter(s=>s.t!=='passive').map((s,i)=>{const a=ab.find(y=>y.t===s.t);return `${i?'<span class="gt">›</span>':''}<span class="skc" title="${esc(s.n)}">${ic(a&&a.i)}</span>`}).join('')}</div></div></div>
    </article>`}).join('')}</div>
  ${none.length?`<p class="note">Sem build publicada ainda: ${none.map(c=>esc(c.n)).join(', ')}.</p>`:''}`;
};
document.addEventListener('click',e=>{const f=e.target.closest('[data-bf]');if(f){bfilt=f.dataset.bf;render();return}
  const sbt=e.target.closest('[data-bsrc]');if(sbt){setSrc(sbt.dataset.bsrc);render();const el=document.getElementById('spp');if(el&&!el.hidden&&el._cur){const y=el.scrollTop;openSPPage(el._cur[0],el._cur[1]).then(()=>{el.scrollTop=y})}}});
loadSB();loadSPB();window.loadSPB=loadSPB;window.spMot3=(D,n)=>mot3(D,n);window.spPickB=pickB;window.spSBdata=()=>SB.data;window.spIMG=IMG;

/* ---------- Tier list (Silver Palace) ---------- */
let trole='all',tmine=false;
const ROLES_G={sp:[['dps','DPS','dano principal'],['stunner','Stunner','quebra a barreira'],['amplifier','Amplificador','buffa o time'],['sustain','Sustain','cura e protege']],
 wuwa:[['dps','DPS','dano principal'],['debuffer','Debuffer','amplifica e enfraquece'],['support','Suporte','cura e buffs']]};
let ROLES=ROLES_G.sp,tlg='';
window.spTierView=function(g){
  if(tlg!==g.id){tlg=g.id;trole='all';ROLES=ROLES_G[g.id]||ROLES_G.sp}
  const T=window.GTIER&&GTIER[g.id]||{};const L=(T.list||[]).filter(x=>g.chars.some(c=>c.n===x.n));
  if(!L.length)return '<p class="mut">Tier list ainda não carregada.</p>';
  const tiers=[...new Set(L.map(x=>x.tier))].sort((a,b)=>TORD(a)-TORD(b));
  const cols=trole==='all'?ROLES:ROLES.filter(r=>r[0]===trole);
  const ok=x=>{const c=g.chars.find(y=>y.n===x.n);return c&&(!tmine||owned(g,c.id))};
  const tile=x=>{const c=g.chars.find(y=>y.n===x.n);const has=owned(g,c.id);return `<span class="tlt ${has?'':'no'}" data-info="${c.id}" role="button" tabindex="0" style="--ec:${elCol(g,c)}" title="${esc(c.n)}${c.s?' · '+esc(c.s):''}">
    <span class="tti">${PG.CARDIMG(g,c)?`<img src="${PG.CARDIMG(g,c)}" alt="" loading="lazy">`:''}<span class="tte">${elIco(g,c.e,'')}</span>${has?'<span class="ttk">✓</span>':''}</span>
    <span class="ttn">${esc(c.n)}</span>${trole!=='all'&&c.s?`<span class="tts">${esc(c.s)}</span>`:''}</span>`};
  const none=g.chars.filter(c=>!L.some(x=>x.n===c.n)&&(!tmine||owned(g,c.id)));
  return `<div class="tlhead"><p class="lead">Ranking do Prydwen pro conteúdo difícil${g.id==='sp'?' (Experimento Mental)':''}. Personagem que serve em duas funções aparece nas duas.</p>
  <div class="tlctl"><div class="elrow rolerow" role="group" aria-label="Filtrar por função"><button data-trole="all" aria-pressed="${trole==='all'}">Todas</button>${ROLES.map(([k,v])=>`<button data-trole="${k}" aria-pressed="${trole===k}">${v} <em>${L.filter(x=>x.role===k).length}</em></button>`).join('')}</div>
  <div class="seg" role="group"><button data-tmine="0" aria-pressed="${!tmine}">Todos</button><button data-tmine="1" aria-pressed="${tmine}">Só os meus</button></div></div></div>
  <div class="tlm ${trole==='all'?'all':'one'}" style="--n:${cols.length}">
    <div class="tlr hd"><span></span>${cols.map(([k,v,d])=>`<span class="tlc"><b>${v}</b><em>${d}</em></span>`).join('')}</div>
    ${tiers.filter(t=>trole==='all'&&!tmine||L.some(x=>x.tier===t&&cols.some(c=>c[0]===x.role)&&ok(x))).map(t=>`<div class="tlr"><span class="tier t${String(TORD(t)).replace('.','_')}">${esc(t)}</span>${cols.map(([k,v])=>{const xs=L.filter(x=>x.tier===t&&x.role===k&&ok(x));return `<div class="tlc" data-role="${v}">${xs.map(tile).join('')}</div>`}).join('')}</div>`).join('')}
  </div>
  ${none.length?`<p class="note">Sem nota no Prydwen ainda: ${none.map(c=>esc(c.n)).join(', ')}.</p>`:''}
  <p class="note">Fonte: <a href="${esc(T.charsSrc||'https://www.prydwen.gg/'+(g.id==='sp'?'silver-palace':'wuthering-waves')+'/tier-list')}" target="_blank" rel="noopener">Prydwen</a>${T.charsUpdated?` · atualizada em ${fmtDateSP(T.charsUpdated)}`:''}.</p>`;
};
const fmtDateSP=d=>{const x=new Date(String(d).length<=10?d+'T12:00':d);return isNaN(x)?d:x.toLocaleDateString('pt-BR')};
document.addEventListener('click',e=>{const r=e.target.closest('[data-trole]');if(r){trole=r.dataset.trole;render();return}const m=e.target.closest('[data-tmine]');if(m){tmine=m.dataset.tmine==='1';render()}});

window.openSPPage=async function(g,c){
  const [kits,D]=await Promise.all([loadKits('sp'),loadSB(),loadSPB()]);
  const k=kits[c.n];const E=D&&D.chars[c.n];const B=pickB(g,c.n);const ct=ctier(g,c.n);
  const pool=teamPool(g),gen=t=>t.slots.some(s=>s.length>=3&&s.includes(c.n)),spec=t=>t.slots.some(s=>s.length<3&&s.includes(c.n)),generic=pool.filter(t=>gen(t)&&!spec(t)),teams=pool.filter(spec).sort((a,b)=>{const f=t=>t.slots.some(s=>s[0]===c.n)?0:1;return f(a)-f(b)||TORD(a.tier)-TORD(b.tier)});
  const has=owned(g,c.id);
  let el=document.getElementById('spp');
  if(!el){el=document.createElement('div');el.id='spp';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
  el.innerHTML=`<div class="spp-bar"><button class="back" data-spclose>‹ Voltar</button>
    <nav><a href="#sp-build">Build</a><a href="#sp-kit">Habilidades</a>${k&&k.ps&&k.ps.length?'<a href="#sp-psy">Psyche</a>':''}<a href="#sp-times">Times</a></nav>
    <button class="own ${has?'on':''}" data-spown="${c.id}">${has?'Na sua conta':'Marcar como meu'}</button></div>
  <div class="spp-in">${hero(g,c,k,E,ct)}${prio(B,E)}${buildSec(g,c,D)}${kitSec(k,E)}${psySec(k,E,B,c.n)}
  <section id="sp-times"><h2>Times</h2>${window.PG.bestTeamHTML(g,c)}${generic.length?`<p class="note">Entra como suporte intercambiável (Gratia, Firtho ou Feys) nos times de ${generic.map(t=>esc(t.name.replace(/ DPS.*/,''))).join(', ')}.</p>`:''}<div class="tlist">${teams.map(t=>teamRow(g,resolve(g,t,new Set(),false,c.n))).join('')}</div></section>
  <p class="note">Textos do jogo em inglês · dados do SP Everness e Prydwen.</p></div>`;
  el._cur=[g,c];el.hidden=false;el.scrollTop=0;document.body.style.overflow='hidden';el.querySelector('.back').focus();
};
window.closeSPPage=function(){const el=document.getElementById('spp');if(el&&!el.hidden){el.hidden=true;document.body.style.overflow='';return true}return false};
document.addEventListener('click',e=>{
  if(e.target.closest('[data-spclose]')){closeSPPage();return}
  const a=e.target.closest('#spp nav a');if(a){e.preventDefault();const t=document.querySelector(a.getAttribute('href'));if(t)document.getElementById('spp').scrollTo({top:t.offsetTop-64,behavior:'smooth'});return}
  const o=e.target.closest('[data-spown]');if(o){const g=gameById('sp');const id=o.dataset.spown;const arr=PG.st().own.sp;const i=arr.indexOf(id);i<0?arr.push(id):arr.splice(i,1);save();render();openSPPage(g,g.chars.find(x=>x.id===id));return}
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&closeSPPage())e.stopImmediatePropagation()},true);
})();

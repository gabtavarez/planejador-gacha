/* Ferramentas do Silver Palace: rotação e checagem por time, calculadora de dano, linha do tempo de versões.
   Carregado depois de extra.js. */
(function(){
const P=window.PG;if(!P)return;
const esc=P.esc;
const rerender=()=>{const y=scrollY;P.render();scrollTo(0,y)};
let KITS=null,SB=null;
function ensure(){
  if(!KITS&&window.loadKits){KITS={};loadKits('sp').then(k=>{KITS=k||{};rerender()}).catch(()=>{})}
  if(!SB&&window.loadSB){SB={};loadSB().then(d=>{SB=d||{};rerender()}).catch(()=>{})}
}
const clean=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/\{\d+\}/g,'X').replace(/\s+/g,' ').trim();
const spS=()=>{const st=P.st();st.sp=st.sp||{};return st.sp};
const G=()=>P.gameById('sp');
const charOf=n=>G().chars.find(c=>c.n===n);
const isDps=c=>/Striker/.test(c.s||''),isBrk=c=>/Breaker/.test(c.s||'');

/* ---------- leitura do kit: buffs de time e quando disparam ---------- */
function kitInfo(n){
  const k=KITS&&KITS[n];const out={buffs:[],dmgEl:null};if(!k||!k.sk)return out;
  for(const s of k.sk){
    const kind=/^Ultimate/.test(s[0])?'ult':/^Tactical/.test(s[0])?'ta':/^Skill/.test(s[0])?'ski':/Passive/.test(s[0])?'pas':'bas';
    const t=clean(s[3]);
    const durs=[...t.matchAll(/for (\d+)s/g)].map(m=>+m[1]);
    for(const sent of t.split(/(?<=\.)\s+/)){
      if(!/all characters|the team/i.test(sent))continue;
      if(!/(increase|amplif|ATK|DMG|Ultimate Charge|shield|heal|grant)/i.test(sent))continue;
      const el=(sent.match(/(Ignis|Glacies|Fulmen|Gravitas|Radiatio|Alba) DMG dealt by all/)||[])[1];
      if(el)out.dmgEl=el;
      const hold=kind==='ski'&&/Hold Skill/.test(t)&&/grant all characters|to all characters/.test(sent)&&!/shield/i.test(sent);
      const d=(sent.match(/for (\d+)s/)||[])[1];
      const what=/shield/i.test(sent)?'escudo':/heal/i.test(sent)&&!/ATK|DMG/.test(sent)?'cura':'buff';
      out.buffs.push({kind:hold?'hold':kind,dur:hold?Math.max(0,...durs)||null:(d?+d:null),el,what});
    }
  }
  return out;
}
/* ---------- rotação ---------- */
const SKN={bas:'Ataque Básico',ski:'Skill',hold:'Skill segurada',ult:'Ultimate',ta:'Ataque Tático',pas:'Passiva'};
function rotation(team,catHolder){
  const chs=team.map(charOf).filter(Boolean);if(!chs.length)return [];
  const inf=Object.fromEntries(chs.map(c=>[c.n,kitInfo(c.n)]));
  const setup=chs.filter(c=>!isDps(c)&&inf[c.n].buffs.some(b=>b.kind==='hold'||b.kind==='ski'));
  const buffer=chs.filter(c=>!isDps(c)&&!setup.includes(c)&&inf[c.n].buffs.some(b=>b.kind==='ta'||b.kind==='ult'));
  const brk=chs.filter(c=>isBrk(c)&&!setup.includes(c)&&!buffer.includes(c));
  const dps=chs.filter(isDps);
  const rest=chs.filter(c=>![...setup,...buffer,...brk,...dps].includes(c));
  const steps=[];
  const bl=(c,kinds)=>inf[c.n].buffs.filter(b=>kinds.includes(b.kind));
  const first=setup[0]||buffer[0]||brk[0]||rest[0]||dps[0];
  const order=[...setup,...buffer.filter(c=>c!==first),...brk.filter(c=>c!==first),...rest.filter(c=>c!==first)].filter((c,i,a)=>a.indexOf(c)===i&&c!==first);
  const say=(c,entry)=>{
    const b=inf[c.n].buffs;const parts=[];
    if(b.some(x=>x.kind==='ta'))parts.push(`o Ataque Tático já ajuda o time${durTxt(b,'ta')}`);
    if(b.some(x=>x.kind==='hold'))parts.push(`segure a Skill quando estiver carregada (buff pro time${durTxt(b,'hold')}); faça longe do inimigo, tomar dano cancela`);
    else if(b.some(x=>x.kind==='ski'))parts.push(`use a Skill (ajuda o time${durTxt(b,'ski')})`);
    if(b.some(x=>x.kind==='ult'))parts.push(`solte a Ultimate (ajuda o time${durTxt(b,'ult')})`);
    if(isBrk(c))parts.push('básicos e contra-ataques de parry pra encher o atordoamento; Ultimate no meio do combo');
    if(!parts.length)parts.push('um combo de básicos e a Skill, depois troque');
    return {who:c,entry,txt:parts.join('; ')};
  };
  steps.push(say(first,'começa em campo'));
  for(const c of order)steps.push(say(c,'entra com Ataque Tático'));
  if(catHolder&&!dps.find(d=>d.n===catHolder)){const c=charOf(catHolder);if(c&&team.includes(c.n))steps.push({who:c,entry:'entra com Ataque Tático',txt:'entra de novo só pra aplicar o debuff do catalisador (Trauma) logo antes do DPS; 1 combo e troca'})}
  for(const d of dps)steps.push({who:d,entry:'entra com Ataque Tático',txt:`janela de dano: ativa os catalisadores dela${d.n==='The Detective'?'; 5 básicos, Skill encadeada, Skill segurada com Gravity Overdrive em 100, Ultimate no atordoamento':d.n==='Cinderella'?'; Skill até encher o Overheat, Ataque Carregado potencializado, Ultimate no atordoamento':'; use Skill e Ultimate dentro dos buffs'}. Fique em campo até os buffs de 20 s acabarem`});
  return steps;
}
function durTxt(b,k){const x=b.find(y=>y.kind===k&&y.dur)||b.find(y=>y.kind===k);return x?`${x.what&&x.what!=='buff'?' ('+x.what+')':''}${x.dur?' por '+x.dur+' s':''}`:''}

/* ---------- checagem do time ---------- */
function checks(team){
  const out=[];const chs=team.map(charOf).filter(Boolean);if(!chs.length)return out;
  const sp=spS();
  if(chs.length<4)out.push(['warn',`Time com ${chs.length} personagens: complete os 4.`]);
  const d=chs.filter(isDps),b=chs.filter(isBrk);
  if(!d.length)out.push(['bad','Nenhum DPS (Striker): o time vai demorar pra matar.']);
  if(d.length>1)out.push(['warn',`${d.length} DPS no mesmo time (${d.map(c=>c.n).join(', ')}): eles disputam o tempo em campo; normalmente 1 DPS rende mais.`]);
  if(!b.length)out.push(['warn','Sem Breaker: o atordoamento demora mais, e é nele que o dano explode.']);
  for(const c of chs){const k=kitInfo(c.n);if(k.dmgEl){const off=chs.filter(x=>x.e!==k.dmgEl&&x!==c);if(off.length)out.push(['info',`O buff de ${c.n} só aumenta dano ${k.dmgEl}: não ajuda ${off.map(x=>x.n).join(', ')}.`])}}
  const mots=SB&&SB.mots,cs=SB&&SB.chars;
  if(mots&&cs)for(const c of chs){const ch=(sp.ch||{})[c.n];if(!ch||!ch.mot||!mots[ch.mot])continue;const mi=clean(mots[ch.mot].id),ci=clean((cs[c.n]||{}).idn);
    if(mi&&ci&&!mi.includes(ci)&&!ci.includes(mi))out.push(['bad',`Motive de ${c.n} é da identidade ${mi}, e ela é ${ci}: a habilidade do Motive não ativa.`])}
  for(const c of chs){const ch=(sp.ch||{})[c.n];if(ch&&ch.lv&&ch.cap&&ch.lv<Math.min(ch.cap,[30,40,50,60,70,80,80][((sp.acc&&sp.acc.cl)||3)-1]))out.push(['info',`${c.n} está no nível ${ch.lv}, abaixo do teto.`])}
  if(!out.length)out.push(['ok','Nada a corrigir: funções cobertas e Motives na identidade certa.']);
  return out;
}


/* Melhor comp pro andar do Abismo: o jogador escolhe os 2 inimigos (lista com fotos) e o site monta os 2 times */
let ENE=null,pick=-1;
function ene(){if(!ENE){ENE={};fetch('/data/curated/sp-enemies.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>{ENE=j;rerender()}).catch(()=>{})}return ENE.list||[]}
const fxOf=(f,t)=>(f?f.fx.filter(x=>x.team===t||x.team===0).map(x=>x.t).join(' '):'');
function buffInfo(txt){
  const cut=[...txt.matchAll(/(Ignis|Glacies|Fulmen|Gravitas|Alba|Ferrugo|Radiatio) RES is reduced by (\d+)%/g)].map(m=>m[1]);
  const up=[...txt.matchAll(/(?:Increase|increases?) (Ignis|Glacies|Fulmen|Gravitas|Alba|Ferrugo|Radiatio) DMG by (\d+)%/g)].map(m=>m[1]);
  return {cut,up};
}
function bestComp(g,A,B,fa,fb){
  const own0=g.chars.filter(c=>P.owned(g,c.id));if(own0.length<8)return null;
  const rdy0=c=>{const d=(window.spGetChar&&spGetChar(c.n))||{};if(!d.lv)return .7;return .6*Math.min(1,d.lv/60)+.4*Math.min(1,(d.wp||1)/60)};
  const ok=own0.filter(c=>rdy0(c)>=.45);const own=ok.length>=8?ok:own0;
  const pts=c=>{const t=P.ctier(g,c);return t?Math.max(0,11-P.TORD(t.tier)):2};
  const strk=c=>/Striker/.test(c.s||''),supp=c=>/Support|Healer/.test(c.s||'');
  const pair=new Set();for(const t of (g.teams||[]))for(const x of t.m)for(const y of t.m)if(x!==y)pair.add(x+'|'+y);
  const bi=[buffInfo(fa||''),buffInfo(fb||'')];
  const rdy=c=>{const d=(window.spGetChar&&spGetChar(c.n))||{};if(!d.lv)return .7;return .6*Math.min(1,d.lv/60)+.4*Math.min(1,(d.wp||1)/60)};
  const v=(c,e,bf)=>{const rd=rdy(c);let r=pts(c)*(.25+.75*rd);if(strk(c)){if(e&&e.res&&c.e===e.res&&!bf.cut.includes(c.e))r-=8;else if(e&&e.res&&c.e!==e.res)r+=1;if(bf.cut.includes(c.e))r+=3*rd}if(bf.up.includes(c.e))r+=3*rd;return r};
  const teams=(e,bf)=>{const out=[],n=own.length;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++){const t=[own[a],own[b],own[c],own[d]];const k=t.filter(strk).length;if(!k||k>2)continue;let sc=t.reduce((s,x)=>s+v(x,e,bf),0);if(k===2)sc-=3;if(!t.some(supp))sc-=4;let pr=0;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(pair.has(t[i].n+'|'+t[j].n))pr+=Math.min(rdy(t[i]),rdy(t[j]));sc+=Math.min(pr,4)*1.5;out.push([sc,t])}return out.sort((x,y)=>y[0]-x[0]).slice(0,2500)};
  const ta=teams(A,bi[0]),tb=teams(B,bi[1]);let best=null;
  for(const [sa,x] of ta)for(const [sb,y] of tb){if(x.some(c=>y.includes(c)))continue;if(!best||sa+sb>best[0])best=[sa+sb,x,y];break}
  return best;
}
const normN=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const SEAS={'1000':'Abismo normal','2000':'Brainstorm atual','3000':'Brainstorm próximo reset'};
function abyData(){if(!ABY){ABY={};fetch('/data/auto/abyss.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>{ABY=j;rerender()}).catch(()=>{ABY={list:[]}})}return ABY.list||null}
function abyState(){const sp=spS();sp.abyS=sp.abyS||{id:'2000',floor:1,manual:false};return sp.abyS}
function eneFor(name,L){const k=normN(name);return L.find(e=>normN(e.n)===k)||{n:name,img:'',res:null}}
function bestView(g){
  const sp=spS();const L=ene();const AL=abyData()||[];const st=abyState();
  const A=AL.find(a=>a.id===st.id)||AL[0];const fl=A&&(A.floors.find(f=>f.n===st.floor)||A.floors[0]);
  const ab=sp.abyss||['',''];
  const E=(!st.manual&&fl&&fl.en.length>=2)?[eneFor(fl.en[0].n,L),eneFor(fl.en[1].n,L)]:ab.map(n=>L.find(e=>e.n===n));
  const slot=i=>{const e=E[i];return `<button type="button" class="bc-s" data-bcpick="${i}">${e?`<span class="ene-pic"><img src="${esc(e.img||'')}" alt="" onerror="this.remove()"></span><b>${esc(e.n)}</b><small>${e.res?'Resiste '+esc(e.res):'Sem resistência'}</small>`:'<b>+ Escolher inimigo</b>'}</button>`};
  const f1=(!st.manual&&fl)?fxOf(fl,1):'',f2=(!st.manual&&fl)?fxOf(fl,2):'';
  let out='';
  if(E[0]&&E[1]){const r=bestComp(g,E[0],E[1],f1,f2);out=r?[1,2].map(k=>`<section class="rot-t"><h3>Time ${k} · ${esc(E[k-1].n)}</h3><div class="bc-t">${r[k].map(c=>`<span class="bc-c" data-info="${c.id}" role="button" tabindex="0" aria-label="Abrir ficha e build de ${esc(c.n)}" title="Ver build"><img src="${P.CARDIMG(g,c)}" alt=""><b>${esc(c.n)}</b><small>${esc(c.e)}</small>${(()=>{const d=(window.spGetChar&&spGetChar(c.n))||{};return d.lv&&d.lv<(d.cap||60)*.7?`<small class="bc-w">Nv ${d.lv}/${d.cap||60}</small>`:''})()}</span>`).join('')}</div>${catBox(g,r[k].map(c=>c.n))}</section>`).join('')+`<div class="bc-b"><button type="button" class="btn" data-bcuse>Usar como Time 1 e Time 2</button></div>`:'<p class="mut">Você precisa de pelo menos 8 personagens marcados como jogáveis.</p>'}
  const picker=pick>=0?`<div class="bc-p"><div class="bc-ph"><b>Escolha o inimigo ${pick+1}</b><button type="button" data-bcpick="-1">Fechar</button></div><div class="bc-pg">${L.map(e=>`<button type="button" data-bcsel="${esc(e.n)}"><span class="ene-pic"><img src="${esc(e.img||'')}" alt="" loading="lazy" onerror="this.remove()"></span><b>${esc(e.n)}</b><small>${esc(e.cat)}${e.res?' · '+esc(e.res):''}</small></button>`).join('')}</div></div>`:'';
  const same=A&&A.floors.every(f=>JSON.stringify(f.fx)===JSON.stringify(A.floors[0].fx));
  const bt=fl?(same?A.floors[0]:fl).fx.map(x=>`<p><span class="tg">${x.team?'Time '+x.team:'Todos'}</span> ${esc(x.t)}</p>`).join(''):'';
  const sel=AL.length?`<div class="seg">${AL.map(a=>`<button data-abyid="${a.id}" aria-pressed="${!st.manual&&a.id===A.id}">${SEAS[a.id]||a.name+' '+a.id}</button>`).join('')}</div>
   <div class="seg aby-fl">${A.floors.map(f=>`<button data-abyfl="${f.n}" aria-pressed="${!st.manual&&f.n===fl.n}">Andar ${f.n}</button>`).join('')}</div>
   <div class="aby-bf"><b>Buffs ${same?'(iguais em todos os andares)':'do andar '+fl.n}</b>${bt}${A.id==='3000'?'<p class="mut small">Ainda não está no jogo: deve vir no próximo reset, com a Red Rose. Os buffs mudam a cada personagem novo.</p>':''}</div>`:'';
  return `<section class="bcv"><h2 class="bk-h2">Melhor comp pro andar do Abismo</h2><p class="mut">Escolha a temporada e o andar. O site monta o Time 1 e o Time 2 com o buff de cada um, sem repetir personagem. Se o buff do time tira a resistência de um elemento, esse elemento deixa de ser penalizado.</p>${sel}<div class="bc-sl">${slot(0)}${slot(1)}</div>${picker}${out}</section>`;
}
document.addEventListener('click',e=>{
  let b=e.target.closest('[data-bcpick]');if(b){pick=+b.dataset.bcpick;rerender();return}
  b=e.target.closest('[data-bcsel]');if(b&&pick>=0){const sp=spS();sp.abyss=(sp.abyss||['','']).slice();sp.abyss[pick]=b.dataset.bcsel;abyState().manual=true;pick=-1;P.save();rerender();return}
  b=e.target.closest('[data-bcuse]');if(b){const sp=spS(),g=P.gameById('sp'),L=ene(),E=(sp.abyss||[]).map(n=>L.find(x=>x.n===n));const ST=abyState(),AL=abyData()||[],AA=AL.find(a=>a.id===ST.id)||AL[0],FF=AA&&(AA.floors.find(f=>f.n===ST.floor)||AA.floors[0]);const E2=(!ST.manual&&FF&&FF.en.length>=2)?[eneFor(FF.en[0].n,L),eneFor(FF.en[1].n,L)]:E;const r=bestComp(g,E2[0],E2[1],ST.manual?'':fxOf(FF,1),ST.manual?'':fxOf(FF,2));if(r){sp.team1=r[1].map(c=>c.n);sp.team2=r[2].map(c=>c.n);P.save();rerender()}}
});

/* Andares do Abismo e do Brainstorm (dados do sp.encore.moe): buffs por andar, inimigos e quem da sua conta aproveita */
let ABY=null;
const ELS=['Ignis','Glacies','Fulmen','Gravitas','Alba','Ferrugo','Radiatio'];
function abyView(g){
  const AL=abyData();if(!AL||!AL.length)return '';
  const st=abyState();const A=AL.find(a=>a.id===st.id)||AL[0];const L=ene();
  const same=A.floors.every(f=>JSON.stringify(f.fx)===JSON.stringify(A.floors[0].fx));
  const own=n=>g.chars.filter(c=>P.owned(g,c.id)&&c.e===n).map(c=>c.n);
  const els=[...new Set(A.floors[0].fx.flatMap(x=>ELS.filter(e=>x.t.includes(e)).map(e=>[x.team,e].join(':'))))];
  const hint=els.length?`<ul class="aby-h">${els.map(k=>{const [t,e]=k.split(':');const w=own(e);return `<li>${+t?`Time ${t}`:'Os dois times'}: o buff gira em torno de <b>${e}</b>. ${w.length?`Na sua conta: ${w.map(esc).join(', ')}.`:'Você não tem ninguém desse elemento.'}</li>`}).join('')}</ul>`:'';
  const rows=A.floors.map(f=>`<article class="aby-f"><div class="aby-fh"><b>Andar ${f.n}</b><span class="mut">${f.dur?f.dur+'s':''}</span></div>
    ${same?'':`<div class="aby-fx">${f.fx.map(x=>`<p><span class="tg">${x.team?'Time '+x.team:'Todos'}</span> ${esc(x.t)}</p>`).join('')}</div>`}
    <div class="aby-en">${f.en.map(e=>{const o=eneFor(e.n,L);return `<span class="aby-e"><span class="ene-pic">${o.img?`<img src="${esc(o.img)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span><span><b>${esc(e.n)}</b><small>Nv ${e.lv} · HP ×${e.hp} · ATK ×${e.atk}${o.res?' · resiste '+esc(o.res):''}</small></span></span>`}).join('')}</div></article>`).join('');
  return `<h2 class="bk-h2">Inimigos de cada andar</h2>${hint}<div class="aby-list">${rows}</div>`;
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-abyid]');if(b){const st=abyState();st.id=b.dataset.abyid;st.floor=1;st.manual=false;P.save();rerender();return}b=e.target.closest('[data-abyfl]');if(b){const st=abyState();st.floor=+b.dataset.abyfl;st.manual=false;P.save();rerender()}});
const catBox=(g,names)=>window.spCatOut?`<h4 class="cat-h">Catalisadores</h4>${spCatOut(g,names)}`:'';
window.spRotView=function(g){
  return bestView(g)+abyView(g)+spRotView0(g)};
function spRotView0(g){
  ensure();const sp=spS();
  const roster=g.chars.filter(c=>P.owned(g,c.id));
  const teams=[sp.team1||[],sp.team2||[]];
  const sel=(t,i)=>window.spCSel(g,roster,teams[t][i],t,i);
  const holder=t=>{if(!window.spDistFor)return null;const r=spDistFor(teams[t]);if(!r)return null;const x=r.slot.find(s=>s.cats.some(c=>c.n==='Asphaltnium'));return x?x.ch.n:null};
  const ico={ok:'✓',info:'i',warn:'!',bad:'✕'};
  return `<p class="mut">A rotação sai do kit de cada personagem: quem dá buff longo entra primeiro, o Breaker prepara o atordoamento e o DPS entra por último pra gastar o dano com tudo ativo. Os times são os mesmos do Meu plano.</p>
  ${!KITS||!Object.keys(KITS).length?'<p class="mut">Carregando kits…</p>':''}
  <div class="rot-g">${[0,1].map(t=>{const steps=rotation(teams[t],holder(t));const ck=checks(teams[t]);return `<section class="rot-t"><h3>Time ${t+1}</h3><div class="cdv-sel">${[0,1,2,3].map(i=>sel(t,i)).join('')}</div>
    <ul class="tchk">${ck.map(([k,m])=>`<li class="${k}"><i>${ico[k]}</i>${esc(m)}</li>`).join('')}</ul>
    ${steps.length?`<ol class="rot-l">${steps.map(s=>`<li><img src="${P.CARDIMG(g,s.who)}" alt=""><div><b>${esc(s.who.n)}</b> <small class="mut">${esc(s.entry)}</small><p>${esc(s.txt)}</p></div></li>`).join('')}</ol>`:''}${catBox(g,teams[t])}</section>`}).join('')}</div>
  <p class="note">Ordem gerada por regra; ajuste ao andar. Buffs de 50 s duram a rotação inteira, os de 20 s (catalisadores, Trauma) precisam cair logo antes do DPS. Repita a sequência quando os buffs de 50 s acabarem.</p>`;
}

/* ---------- calculadora de dano ---------- */
const DF={atk:1500,mult:100,cr:30,cd:100,dmg:0,amp:0,vuln:0,res:10,atkp:0};
const FIELDS=[['atk','ATQ (ficha)',1],['atkp','ATQ % extra (buffs)',1],['mult','Multiplicador da skill %',1],['cr','Taxa CRIT %',1],['cd','Dano CRIT %',1],['dmg','Bônus de Dano % (elemento, skill)',1],['amp','Amplificação de Dano %',1],['vuln','Inimigo recebe +% (Trauma etc.)',1],['res','Resistência do inimigo %',1]];
const PRESETS=[
 ['Ultimate da Susan',{dmg:15}],['Ataque Tático da Susan',{amp:8}],['Ultimate da Gratia',{amp:8}],['Skill segurada do Firtho (8 acúmulos)',{atkp:12}],
 ['Calcário (Compressão)',{atkp:-10,dmg:17.2}],['Hexogênio',{cr:7.2}],['Trauma (Asfaltânio)',{vuln:3}],['Passiva da Detective (2 acúmulos)',{atkp:12}],
 ['Chefe com 40% de resistência',{res:30}]
];
function calc(v){const cr=Math.min(100,Math.max(0,v.cr))/100;return v.atk*(1+v.atkp/100)*(v.mult/100)*(1+v.dmg/100)*(1+v.amp/100)*(1+v.vuln/100)*(1-v.res/100)*(1+cr*v.cd/100)}
window.spDmgView=function(){
  const sp=spS();sp.dmg=sp.dmg||{A:{...DF},B:{...DF}};const D=sp.dmg;
  const a=calc(D.A),b=calc(D.B),diff=a?((b-a)/a*100):0;
  const col=k=>`<div class="dmg-c"><h3>Montagem ${k}</h3>${FIELDS.map(([f,l])=>`<label><span>${l}</span><input type="number" step="any" data-dmg="${k}.${f}" value="${D[k][f]}"></label>`).join('')}
    <div class="dmg-p"><span class="mut small">Somar buff:</span>${PRESETS.map(([n,o],i)=>`<button type="button" data-dmgp="${k}.${i}">${esc(n)}</button>`).join('')}</div>
    <button type="button" class="dmg-r" data-dmgreset="${k}">Zerar buffs</button><output>${P.nf(Math.round(calc(D[k])))}</output><span class="mut small">dano médio por acerto</span></div>`;
  return `<p class="mut">Compare duas montagens (catalisador, Motive, buffs do time). O número é o dano médio esperado, contando a chance de crítico. Copie ATQ, Taxa CRIT e Dano CRIT da ficha do personagem; o multiplicador está em Detalhes dos Métodos.</p>
  <div class="dmg-g">${col('A')}${col('B')}</div>
  <p class="dmg-v ${diff>0?'up':diff<0?'down':''}">${a&&b?(Math.abs(diff)<0.05?'As duas dão o mesmo dano.':`A montagem B dá ${diff>0?'+':''}${diff.toFixed(1)}% de dano em relação à A.`):''}</p>
  <p class="note">Fórmula usada: ATQ × (1 + ATQ%) × multiplicador × (1 + Bônus de Dano) × (1 + Amplificação) × (1 + vulnerabilidade) × (1 − resistência) × (1 + Taxa CRIT × Dano CRIT). A defesa do inimigo fica de fora porque o jogo não publica a fórmula; ela afeta as duas montagens igual, então a comparação continua valendo. Todo chefe tem 10% de resistência base e 40% num elemento.</p>`;
};
document.addEventListener('input',e=>{const i=e.target.closest('[data-dmg]');if(!i)return;const [k,f]=i.dataset.dmg.split('.');const sp=spS();sp.dmg[k][f]=parseFloat(i.value)||0;P.save();
  const box=i.closest('.dmg-c');box.querySelector('output').textContent=P.nf(Math.round(calc(sp.dmg[k])));
  const a=calc(sp.dmg.A),b=calc(sp.dmg.B),d=a?(b-a)/a*100:0,v=document.querySelector('.dmg-v');if(v){v.className='dmg-v '+(d>0?'up':d<0?'down':'');v.textContent=Math.abs(d)<0.05?'As duas dão o mesmo dano.':`A montagem B dá ${d>0?'+':''}${d.toFixed(1)}% de dano em relação à A.`}});
document.addEventListener('click',e=>{
  const p=e.target.closest('[data-dmgp]');if(p){const [k,i]=p.dataset.dmgp.split('.');const o=PRESETS[+i][1];const D=spS().dmg[k];for(const f in o)D[f]=+(D[f]+o[f]).toFixed(2);P.save();rerender();return}
  const r=e.target.closest('[data-dmgreset]');if(r){const D=spS().dmg[r.dataset.dmgreset];Object.assign(D,{atkp:0,dmg:0,amp:0,vuln:0,res:10});P.save();rerender()}
});

/* ---------- linha do tempo de versões ---------- */
window.spTimelineView=function(BN){
  if(!BN||!BN.banners)return '';
  const g=G(),now=Date.now(),day=864e5;
  const ev=[];
  for(const v of (BN.versions||[]))ev.push({t:Date.parse(v.d+'T10:00:00+08:00'),ds:v.d,k:'ver',n:v.n,sub:v.what||'',img:v.img||''});
  for(const b of BN.banners){if(b.type!=='char')continue;const c=g.chars.find(x=>x.n===b.c);ev.push({t:Date.parse(b.start+'T10:00:00+08:00'),ds:b.start,k:'ban',n:b.c,sub:b.name||'',img:c?P.CARDIMG(g,c):'',own:c&&P.owned(g,c.id)})}
  ev.sort((a,b)=>a.t-b.t);
  const t0=Math.min(now,ev[0]?ev[0].t:now),t1=Math.max(...ev.map(e=>e.t))+10*day;const pos=t=>(8+(t-t0)/(t1-t0)*84).toFixed(2);
  const fmt=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const rel=t=>{const d=Math.ceil((t-now)/day);return d>0?`em ${d} dia${d>1?'s':''}`:d===0?'hoje':`há ${-d} dia${d<-1?'s':''}`};
  return `<section class="vtl"><h2 class="sec">Linha do tempo</h2>
  <div class="vtl-track"><div class="vtl-line"></div><div class="vtl-now" style="left:${pos(now)}%"><span>hoje</span></div>
  ${ev.map((e,i)=>`<div class="vtl-ev ${e.k} ${e.t<now?'past':''} ${i%2?'dn':'up'}" style="left:${pos(e.t)}%">${e.img?`<img src="${esc(e.img)}" alt="">`:`<span class="vtl-dot"></span>`}<b>${esc(e.n)}</b><small>${fmt(e.t)} · ${rel(e.t)}</small>${e.sub?`<em>${esc(e.sub)}</em>`:''}</div>`).join('')}</div>
  <p class="note">Datas no seu horário (o servidor vira o dia às 10h de Pequim, 23h de Brasília). Versões: calendário oficial divulgado pela Elementa Games.</p></section>`;
};

/* ---------- Eventos: destaques ao vivo, próximos e calendário ---------- */
let EVD=null,evOpen=null;
const DAY=864e5,T=d=>Date.parse(d+'T10:00:00+08:00');
function evImg(it){
  const g=G();if(it.c){const c=g.chars.find(x=>x.n===it.c);if(c&&!/bunsen/i.test(it.c))return P.CARDIMG(g,c)}
  const k=it.img||'';
  if(k.startsWith('ev:'))return '/img/ev/'+k.slice(3)+'.webp';
  if(k.startsWith('mot:')){const m=SB&&SB.mots&&SB.mots[k.slice(4)];if(m)return '/img/spb/'+m.i+'.webp'}
  return '/img/game/sp.webp';
}
const evTitle=it=>it.c||(it.m?ptn('mot',it.m):it.n);
const evSub=it=>it.c||it.m?it.n:(it.d||'');
function cdText(ms){if(ms<=0)return 'agora';const d=Math.floor(ms/DAY),h=Math.floor(ms%DAY/36e5),m=Math.floor(ms%36e5/6e4),s=Math.floor(ms%6e4/1e3);return d?`${d}d ${h}h ${String(m).padStart(2,'0')}m`:`${h}h ${String(m).padStart(2,'0')}m ${String(s).padStart(2,'0')}s`}
setInterval(()=>{const now=Date.now();document.querySelectorAll('[data-cd]').forEach(el=>{el.textContent=cdText(+el.dataset.cd-now)})},1000);

/* Resets por jogo. SP: servidor UTC+8, diário 04:00 (20:00 UTC), semanal segunda 04:00. ZZZ e WuWa: servidor Américas (UTC-5), 04:00 = 09:00 UTC. */
const RCFG={
  sp:{dh:9,wd:1,src:'allthings.how e o seu jogo',srv:'O reset é às 06:00 de Brasília (confirmado por você no jogo) e o semanal na segunda às 06:00. Os horários dos eventos seguem a hora do servidor (UTC+8).',daily:'Tarefas diárias, check-in e City Roaming. Faça antes do horário.',weekly:'Méritos semanais do Hotel de Hilbert (teto 3.000) e recompensas semanais.',cyc:[{n:'Experimento Mental: nova rotação',a:Date.UTC(2026,11,13,20),p:28,x:'Brainstorm muda e o progresso dessa rotação zera. Gaste as tentativas antes.',note:'ciclo de 4 semanas contado a partir de 13/12/2026 20:00 UTC; o ciclo é inferido, confira no jogo'}]},
  zzz:{dh:9,wd:1,src:'gfinityesports.com, icy-veins.com, game8.co',srv:'Considera o servidor Américas (04:00 UTC-5): o reset é às 06:00 de Brasília, e o semanal na segunda às 06:00. Em outro servidor o horário muda.',daily:'Errands (missões diárias) renovam. Gaste a energia e faça as Errands antes.',weekly:'Novas missões semanais do passe e recompensas semanais renovam.',cyc:[{n:'Shiyu Defense: Nós Críticos',a:Date.UTC(2026,11,11,9),p:14,x:'Reseta o progresso dos Nós Críticos, e as recompensas podem ser pegas de novo.',note:'a cada 2 semanas, sexta, contado a partir de 11/12/2026; ciclo inferido, confira no jogo'}]},
  ic:{dh:9,wd:1,src:'confirmado por você (diário)',srv:'O reset diário é às 06:00 de Brasília (confirmado por você). O semanal na segunda é uma suposição; confira no jogo.',daily:'Missões diárias e recursos renovam.',weekly:'Missões e limites semanais renovam (suposição: segunda).',cyc:[]},
  wuwa:{dh:9,wd:1,src:'game8.co, dexerto.com, pcinvasion.com',srv:'Considera o servidor Américas: o reset é às 06:00 de Brasília, e o semanal na segunda às 06:00. Em outro servidor o horário muda.',daily:'Missões diárias renovam e o respawn de recursos conta a partir daqui.',weekly:'Missões semanais, chefes semanais e desafios do passe renovam.',cyc:[{n:'Whimpering Wastes: nova rotação',a:Date.UTC(2026,11,21,9),p:28,x:'Muda a rotação e as recompensas resetam. Faça os estágios de Respawning Waters antes.',note:'ciclo de 4 semanas contado a partir de 19/01/2026; inferido, confira no jogo'}]}
};
function resetsView(now,gid){
  const C=RCFG[gid||'sp'];if(!C)return '';
  const d=new Date(now);let nd=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),C.dh);if(nd<=now)nd+=864e5;
  let nw=nd;while(new Date(nw).getUTCDay()!==C.wd)nw+=864e5;
  const nx=C.cyc.map(c=>{const P=c.p*864e5;return c.a+Math.max(1,Math.floor((now-c.a)/P)+1)*P});
  const when=t=>new Date(t).toLocaleString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const cards=[['Reset diário',nd,C.daily],['Reset semanal',nw,C.weekly],...C.cyc.map((c,i)=>[c.n,nx[i],c.x])].map(([n,t,x])=>`<div class="rs-c"><b>${n}</b><span class="rs-cd"><strong data-cd="${t}">${cdText(t-now)}</strong></span><small>${when(t)}</small><p>${x}</p></div>`).join('');
  const t0=new Date(now);t0.setHours(0,0,0,0);
  const strip=Array.from({length:28},(_,i)=>{const a=t0.getTime()+i*864e5,b=a+864e5;const w=(()=>{for(let t=nw;t<now+30*864e5;t+=7*864e5)if(t>=a&&t<b)return 1;return 0})();const cy=C.cyc.map((c,k)=>{const P=c.p*864e5;for(let t=nx[k];t<now+30*864e5;t+=P)if(t>=a&&t<b)return 1;return 0});
    return `<li class="rs-d${w||cy.some(Boolean)?' on':''}${i===0?' today':''}"><small>${new Date(a).toLocaleDateString('pt-BR',{weekday:'short'})}</small><b>${new Date(a).getDate()}</b>${w?'<i class="rs-w" title="Reset semanal">S</i>':''}${cy.some(Boolean)?'<i class="rs-b" title="'+esc(C.cyc.filter((_,k)=>cy[k]).map(c=>c.n).join(', '))+'">E</i>':''}</li>`}).join('');
  return `<section class="rsv"><h2 class="bk-h2">Resets</h2><div class="rs-g">${cards}</div><ul class="rs-st" aria-label="Próximos 28 dias">${strip}</ul><p class="note">S = reset semanal, E = ${esc(C.cyc.map(c=>c.n).join(' / '))} (${esc(C.cyc.map(c=>c.note).join('; '))}). ${esc(C.srv)} Fontes: ${esc(C.src)}.</p></section>`;
}
window.pgResetsView=g=>resetsView(Date.now(),g.id);

/* Resets de todos os jogos juntos (Visão geral) */
const GNAME={sp:'Silver Palace',ic:'Illusion Connect: Re',zzz:'Zenless Zone Zero',wuwa:'Wuthering Waves'},GCOL={sp:'#c9a56a',ic:'#b58cf0',zzz:'#f0b43c',wuwa:'#5cc7b8'};
function rsNext(C,now){
  const d=new Date(now);let nd=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),C.dh);if(nd<=now)nd+=864e5;
  let nw=nd;while(new Date(nw).getUTCDay()!==C.wd)nw+=864e5;
  return {nd,nw,cy:C.cyc.map(c=>({n:c.n,p:c.p*864e5,t:c.a+Math.max(1,Math.floor((now-c.a)/(c.p*864e5))+1)*c.p*864e5}))};
}
window.pgAllResets=function(){
  const now=Date.now(),ids=Object.keys(RCFG),rows=[];
  const when=t=>new Date(t).toLocaleString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  ids.forEach(id=>{const r=rsNext(RCFG[id],now);rows.push(...r.cy.map(c=>[id,c.n,c.t]))});
  rows.sort((a,b)=>a[2]-b[2]);
  const list=rows.map(([id,n,t])=>`<li style="--c:${GCOL[id]}"><span class="ra-g">${esc(GNAME[id])}</span><b>${esc(n)}</b><small>${when(t)}</small><strong data-cd="${t}">${cdText(t-now)}</strong></li>`).join('');
  const t0=new Date(now);t0.setHours(0,0,0,0);
  const grid=ids.map(id=>{const C=RCFG[id],r=rsNext(C,now);const cells=Array.from({length:28},(_,i)=>{const a=t0.getTime()+i*864e5,b=a+864e5;const hit=t0=>{for(let t=t0;t<now+30*864e5;t+=7*864e5)if(t>=a&&t<b)return 1;return 0};const w=0;const c=r.cy.some(x=>{for(let t=x.t;t<now+30*864e5;t+=x.p)if(t>=a&&t<b)return 1;return 0});return `<i class="${c?'c':w?'w':''}" title="${new Date(a).toLocaleDateString('pt-BR')}${c?' · virada do endgame':w?' · reset semanal':''}"></i>`}).join('');return `<div class="ra-r" style="--c:${GCOL[id]}"><span>${esc(GNAME[id])}</span><div class="ra-cells">${cells}</div></div>`}).join('');
  const h=Array.from({length:28},(_,i)=>{const a=new Date(t0.getTime()+i*864e5);return `<i>${a.getDate()}</i>`}).join('');
  return `<section class="rsv ra"><h2 class="bk-h2">Próximos resets, todos os jogos</h2><ul class="ra-l">${list}</ul><div class="ra-t"><div class="ra-r ra-h"><span></span><div class="ra-cells">${h}</div></div>${grid}</div><p class="note">Cada marca é a virada de um conteúdo endgame. Os detalhes de cada jogo ficam na aba Resets (Eventos no Silver Palace). ZZZ e WuWa consideram o servidor Américas. Ciclos de endgame são inferidos, confira no jogo.</p></section>`;
};
window.spEventsView=function(){
  ensure();
  if(!EVD){EVD={};fetch('/data/curated/sp-events.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>{EVD=j;rerender()}).catch(()=>{});return '<p class="mut">Carregando…</p>'}
  if(!EVD.groups)return '';
  const now=Date.now(),sp=spS(),ver=sp.evVer||'all',grp=sp.evGrp||'all';
  const all=[];EVD.groups.forEach((gr,gi)=>gr.items.forEach((it,ii)=>all.push({...it,g:gr.g,id:gi+'-'+ii,ts:T(it.s),te:it.e?T(it.e):null})));
  const live=all.filter(e=>e.ts<=now&&(!e.te||e.te>now)&&e.te).sort((a,b)=>a.te-b.te);
  const perm=all.filter(e=>e.ts<=now&&!e.te);
  const soon=all.filter(e=>e.ts>now).sort((a,b)=>a.ts-b.ts).slice(0,6);
  const fmt=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const hero=e=>{const pct=e.te?Math.min(100,(now-e.ts)/(e.te-e.ts)*100):0;return `<button type="button" class="evh" data-evopen="${e.id}" style="--img:url('${esc(evImg(e))}')"><span class="evh-g">${esc(e.g)}</span><b>${esc(evTitle(e))}</b><small>${esc(evSub(e))}</small>
    <span class="evh-cd">termina em <strong data-cd="${e.te}">${cdText(e.te-now)}</strong></span><span class="evh-p"><i style="width:${pct.toFixed(1)}%"></i></span></button>`};
  const next=e=>`<button type="button" class="evn" data-evopen="${e.id}"><img src="${esc(evImg(e))}" alt="" loading="lazy"><span><b>${esc(evTitle(e))}</b><small>${fmt(e.ts)} · começa em <strong data-cd="${e.ts}">${cdText(e.ts-now)}</strong></small></span></button>`;
  // calendário
  const vr=ver==='all'?EVD.range:(v=>[v.s,v.e])(EVD.versions.find(v=>v.v===ver));
  const t0=T(vr[0]),t1=T(vr[1]),X=t=>Math.max(0,Math.min(100,(t-t0)/(t1-t0)*100));
  const ticks=[];for(let t=t0;t<=t1;t+=7*DAY)ticks.push(t);
  const groups=EVD.groups.filter(gr=>grp==='all'||gr.g===grp);
  const row=(e,k)=>{if((e.te||t1)<t0||e.ts>t1)return '';const st=e.te&&e.te<now?'end':e.ts>now?'soon':'live';const L=X(e.ts),R=e.te?X(e.te):100;
    return `<li class="ev ${st}" style="--d:${k*35}ms"><button type="button" class="ev-n" data-evopen="${e.id}"><img src="${esc(evImg(e))}" alt="" loading="lazy"><span><b>${esc(evTitle(e))}</b><small>${esc(evSub(e))}</small></span></button>
      <div class="ev-bar"><span class="${e.te?'':'open'}" style="left:${L}%;width:${Math.max(1.5,R-L)}%" data-evopen="${e.id}" title="${fmt(e.ts)}${e.te?' → '+fmt(e.te):''}"><em>${fmt(e.ts)}${e.te?' → '+fmt(e.te):' →'}</em></span></div>
      <span class="ev-st">${st==='end'?'Encerrado':st==='soon'?'em '+Math.ceil((e.ts-now)/DAY)+' d':e.te?'termina em '+Math.ceil((e.te-now)/DAY)+' d':'ativo'}</span></li>`};
  let k=0;
  const cal=groups.map(gr=>{const items=all.filter(e=>e.g===gr.g);const rows=items.map(e=>row(e,k++)).join('');return rows?`<h3 class="ev-g">${esc(gr.g)}</h3><ul class="ev-l">${rows}</ul>`:''}).join('');
  const det=evOpen&&all.find(e=>e.id===evOpen);
  const anim=!window.__evAnim;window.__evAnim=1;
  return resetsView(now,'sp')+`<section class="evx${anim?' anim':''}">
    <h2 class="sec">Rolando agora</h2>
    <div class="evh-row">${live.map(hero).join('')||'<p class="mut">Nada com data de fim agora.</p>'}</div>
    ${perm.length?`<p class="evp">Sempre disponíveis: ${perm.map(e=>`<button type="button" data-evopen="${e.id}">${esc(evTitle(e))}</button>`).join('')}</p>`:''}
    <h2 class="sec">Em breve</h2>
    <div class="evn-row">${soon.map(next).join('')}</div>
    <h2 class="sec">Calendário</h2>
    <div class="evc-f"><div class="cmode" role="tablist">${[['all','Tudo'],...EVD.versions.map(v=>[v.v,'Versão '+v.v])].map(([k,l])=>`<button type="button" role="tab" data-evver="${k}" aria-selected="${ver===k}">${esc(l)}</button>`).join('')}</div>
      <div class="cmode">${[['all','Todos'],...EVD.groups.map(g=>[g.g,g.g])].map(([k,l])=>`<button type="button" data-evgrp="${esc(k)}" aria-selected="${grp===k}">${esc(l)}</button>`).join('')}</div></div>
    <div class="evc-wrap"><div class="ev-head"><div></div><div class="ev-ticks">${ticks.map(t=>`<span style="left:${X(t)}%">${fmt(t)}</span>`).join('')}${EVD.versions.map(v=>T(v.s)>t0&&T(v.s)<t1?`<i class="ev-ver" style="left:${X(T(v.s))}%" title="${esc(v.n)}">${esc(v.v)}</i>`:'').join('')}${now>t0&&now<t1?`<b class="ev-now" style="left:${X(now)}%">hoje</b>`:''}</div><div></div></div>
      <div class="ev-body" style="--now:${X(now)}%">${cal}</div></div>
    ${(EVD.codes||[]).length?`<p class="evc-code">Código de resgate: ${EVD.codes.map(c=>`<button type="button" data-copy="${esc(c.c)}" title="Copiar">${esc(c.c)}</button> (${esc(c.r)})`).join(', ')}</p>`:''}
    <p class="note">${esc(EVD.src.replace(' Datas em UTC+8.',''))} Datas no seu horário (o servidor vira o dia às 23h de Brasília). Clique em qualquer evento pra ver os detalhes.</p>
    ${det?`<div class="pmodal evd" data-evclose><div class="pm-box evd-b" role="dialog" aria-modal="true" aria-label="${esc(evTitle(det))}"><div class="evd-img" style="--img:url('${esc(evImg(det))}')"><button type="button" class="pm-ic" data-evclose title="Fechar (Esc)">✕</button></div>
      <div class="evd-t"><span class="evh-g">${esc(det.g)}</span><h3>${esc(evTitle(det))}</h3>${evSub(det)?`<p class="mut">${esc(evSub(det))}</p>`:''}
      <p>${fmt(det.ts)}${det.te?' → '+fmt(det.te):' em diante'} · ${det.te&&det.te<now?'encerrado':det.ts>now?`começa em <strong data-cd="${det.ts}">${cdText(det.ts-now)}</strong>`:det.te?`termina em <strong data-cd="${det.te}">${cdText(det.te-now)}</strong>`:'ativo'}</p>
      ${det.d&&(det.c||det.m)?`<p>${esc(det.d)}</p>`:''}${det.c?`<button type="button" class="pm-swap" data-evchar="${esc(det.c)}">Ver ${esc(det.c)}</button>`:''}${det.m?`<button type="button" class="pm-swap" data-mot="${esc(det.m)}">Ver Motive</button>`:''}</div></div></div>`:''}
  </section>`;
};
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-evopen]');if(o){evOpen=o.dataset.evopen;rerender();return}
  const c=e.target.closest('[data-evclose]');if(c&&(e.target===c||e.target.closest('button[data-evclose]'))){evOpen=null;rerender();return}
  const ch=e.target.closest('[data-evchar]');if(ch){const g=G(),x=g.chars.find(y=>y.n===ch.dataset.evchar);evOpen=null;rerender();if(x)P.openFicha('sp',x.id);return}
  const b=e.target.closest('[data-evver]');if(b){spS().evVer=b.dataset.evver;P.save();rerender();return}
  const gg=e.target.closest('[data-evgrp]');if(gg){spS().evGrp=gg.dataset.evgrp;P.save();rerender();return}
  const cp=e.target.closest('[data-copy]');if(cp){navigator.clipboard&&navigator.clipboard.writeText(cp.dataset.copy);cp.textContent='Copiado';setTimeout(()=>cp.textContent=cp.dataset.copy,1200)}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&evOpen){evOpen=null;rerender()}});
if(!P.gameById(P.st().game))setTimeout(()=>P.render(),0);
})();

// Tier list genérica (IC:Re)
let tlMine=false;
window.pgTierView=function(g){const P=window.PG;
  const T=(window.GTIER&&GTIER[g.id]&&GTIER[g.id].chars)||{},E=P.esc;
  const by={};g.chars.forEach(c=>{const t=(T[c.n]||{}).tier;if(!t)return;if(tlMine&&!P.owned(g,c.id))return;(by[t]=by[t]||[]).push(c)});
  const tiers=Object.keys(by).sort((a,b)=>P.TORD(a)-P.TORD(b));
  const nm={T0:'S',T1:'A',T2:'B',T3:'C',T4:'D'};
  const tile=c=>{const has=P.owned(g,c.id),im=P.CARDIMG&&P.CARDIMG(g,c),ic=window.GICONS&&GICONS[g.id]&&GICONS[g.id][c.id];const u=im||ic;
    return `<span class="tlt ${has?'':'no'}" data-info="${c.id}" role="button" tabindex="0" title="${E(c.n)}${c.s?' · '+E(c.s):''}"><span class="tti">${u?`<img src="${u}" alt="" loading="lazy" onerror="this.outerHTML='<b>${E(c.n.slice(0,2))}</b>'">`:`<b>${E(c.n.slice(0,2))}</b>`}${has?'<span class="ttk">✓</span>':''}</span><span class="ttn">${E(c.n)}</span></span>`};
  const src=(GTIER[g.id]||{}).charsSrc||'';
  return `<div class="tlhead"><p class="lead">Ranking geral dos parceiros, conforme o gacha.gg. A função vem de allthings.how e progameguides.com e só existe para parte da lista.</p>
  <div class="seg" role="group"><button data-tlmine="0" aria-pressed="${!tlMine}">Todos</button><button data-tlmine="1" aria-pressed="${tlMine}">Só os meus</button></div></div>
  ${tiers.map(t=>`<div class="tlg"><span class="tier t${String(P.TORD(t)).replace('.','_')}">${E(nm[t]||t)}</span><div class="tlgs">${by[t].map(tile).join('')}</div></div>`).join('')||'<p class="mut">Marque os parceiros que você tem para ver aqui.</p>'}
  <p class="note">Fonte: <a href="https://www.gacha.gg/illusion-connect-re/tier-list" target="_blank" rel="noopener">gacha.gg</a>. Parceiro com foto marcada ✓ é o que você tem.</p>`;
};
document.addEventListener('click',e=>{const m=e.target.closest('[data-tlmine]');if(m){tlMine=m.dataset.tlmine==='1';window.PG.render()}});

/* alinhamento das artes dos cards: cada arte tem o rosto numa altura; ajusta o enquadramento pra todos os olhos ficarem na mesma linha */
(function(){
  const EYE={'01':.13,'02':.19,'03':.24,'04':.22,'05':.27,'06':.46,'07':.24,'08':.42,'09':.31,'10':.42,'11':.36,'12':.40,'13':.13,'14':.22,'15':.27,'16':.15,'17':.40,'18':.32,'19':.22,'20':.27,'1002':.42};
  const T=.28;
  function fix(img){
    if(!img||img.tagName!=='IMG'||img.classList.contains('bust'))return;
    const m=/\/img\/card\/sp\/(\w+)\.webp/.exec(img.currentSrc||img.src||'');if(!m||EYE[m[1]]==null)return;
    const bw=img.clientWidth,bh=img.clientHeight,nw=img.naturalWidth,nh=img.naturalHeight;if(!bw||!bh||!nw||!nh)return;
    const dispH=nh*Math.max(bw/nw,bh/nh),over=dispH-bh;if(over<=1){img.style.objectPosition='50% 0%';return}
    const p=Math.max(0,Math.min(1,(EYE[m[1]]*dispH-T*bh)/over));img.style.objectPosition='50% '+(p*100).toFixed(1)+'%';
  }
  const all=()=>document.querySelectorAll('.gc-art img,.pic img').forEach(fix);
  document.addEventListener('load',e=>{if(e.target&&e.target.tagName==='IMG')fix(e.target)},true);
  let t=0;const sched=()=>{clearTimeout(t);t=setTimeout(all,60)};
  new MutationObserver(sched).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('resize',sched);sched();
})();

;(function(){const s=document.createElement('script');s.src='/gear.js'+(window.PGBUST||'');document.body.appendChild(s)})();
;(function(){const s=document.createElement('script');s.src='/wwdb.js'+(window.PGBUST||'');document.body.appendChild(s)})();
;(function(){const s=document.createElement('script');s.src='/zzz-builds.js'+(window.PGBUST||'');document.body.appendChild(s)})();
;(function(){const s=document.createElement('script');s.src='/zzz-inv.js'+(window.PGBUST||'');document.body.appendChild(s)})();

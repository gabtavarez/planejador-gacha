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

window.spRotView=function(g){
  ensure();const sp=spS();
  const roster=g.chars.filter(c=>P.owned(g,c.id));
  const teams=[sp.team1||[],sp.team2||[]];
  const sel=(t,i)=>`<select data-cteam="${t}-${i}" aria-label="Time ${t+1}, posição ${i+1}"><option value="">—</option>${roster.map(c=>`<option ${teams[t][i]===c.n?'selected':''}>${esc(c.n)}</option>`).join('')}</select>`;
  const holder=t=>{if(!window.spDistFor)return null;const r=spDistFor(teams[t]);if(!r)return null;const x=r.slot.find(s=>s.cats.some(c=>c.n==='Asphaltnium'));return x?x.ch.n:null};
  const ico={ok:'✓',info:'i',warn:'!',bad:'✕'};
  return `<p class="mut">A rotação sai do kit de cada personagem: quem dá buff longo entra primeiro, o Breaker prepara o atordoamento e o DPS entra por último pra gastar o dano com tudo ativo. Os times são os mesmos do Meu plano.</p>
  ${!KITS||!Object.keys(KITS).length?'<p class="mut">Carregando kits…</p>':''}
  <div class="rot-g">${[0,1].map(t=>{const steps=rotation(teams[t],holder(t));const ck=checks(teams[t]);return `<section class="rot-t"><h3>Time ${t+1}</h3><div class="cdv-sel">${[0,1,2,3].map(i=>sel(t,i)).join('')}</div>
    <ul class="tchk">${ck.map(([k,m])=>`<li class="${k}"><i>${ico[k]}</i>${esc(m)}</li>`).join('')}</ul>
    ${steps.length?`<ol class="rot-l">${steps.map(s=>`<li><img src="${P.CARDIMG(g,s.who)}" alt=""><div><b>${esc(s.who.n)}</b> <small class="mut">${esc(s.entry)}</small><p>${esc(s.txt)}</p></div></li>`).join('')}</ol>`:''}</section>`}).join('')}</div>
  <p class="note">Ordem gerada por regra; ajuste ao andar. Buffs de 50 s duram a rotação inteira, os de 20 s (catalisadores, Trauma) precisam cair logo antes do DPS. Repita a sequência quando os buffs de 50 s acabarem.</p>`;
};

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

/* ---------- calendário de eventos (estilo Gantt) ---------- */
let EVD=null;
window.spEventsView=function(){
  if(!EVD){EVD={};fetch('/data/curated/sp-events.json'+(window.PGBUST||'')).then(r=>r.json()).then(j=>{EVD=j;rerender()}).catch(()=>{});return ''}
  if(!EVD.groups)return '';
  const g=G(),day=864e5,now=Date.now(),T=d=>Date.parse(d+'T10:00:00+08:00');
  const sp=spS(),ver=sp.evVer||'all';
  const vr=ver==='all'?EVD.range:[EVD.versions.find(v=>v.v===ver).s,EVD.versions.find(v=>v.v===ver).e];
  const t0=T(vr[0]),t1=T(vr[1]);const P2=t=>Math.max(0,Math.min(100,(t-t0)/(t1-t0)*100));
  const fmt=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const ticks=[];for(let t=t0;t<=t1;t+=7*day)ticks.push(t);
  const stat=(s,e)=>e&&e<now?['end','Encerrado']:s>now?['soon',`em ${Math.ceil((s-now)/day)} d`]:['live',e?`termina em ${Math.ceil((e-now)/day)} d`:'ativo'];
  const row=it=>{const s=T(it.s),e=it.e?T(it.e):null;if((e||t1)<t0||s>t1)return '';const [k,lab]=stat(s,e);
    const c=it.c&&g.chars.find(x=>x.n===it.c);const img=c?P.CARDIMG(g,c):'';
    const L=P2(s),R=e?P2(e):100;
    return `<li class="ev ${k}"><div class="ev-n">${img?`<img src="${esc(img)}" alt="">`:''}<div><b>${esc(it.c||(it.m?ptn('mot',it.m):it.n))}</b>${it.c||it.m?`<small>${esc(it.n)}</small>`:it.d?`<small>${esc(it.d)}</small>`:''}</div></div>
      <div class="ev-bar"><span class="${e?'':'open'}" style="left:${L}%;width:${Math.max(1.5,R-L)}%"><em>${fmt(s)}${e?' → '+fmt(e):' →'}</em></span></div><span class="ev-st">${lab}</span></li>`};
  return `<section class="evc"><h2 class="sec">Calendário de eventos</h2>
  <div class="cmode" role="tablist">${[['all','Tudo'],...EVD.versions.map(v=>[v.v,'Versão '+v.v])].map(([k,l])=>`<button type="button" role="tab" data-evver="${k}" aria-selected="${ver===k}">${esc(l)}</button>`).join('')}</div>
  <div class="evc-wrap"><div class="ev-head"><div></div><div class="ev-ticks">${ticks.map(t=>`<span style="left:${P2(t)}%">${fmt(t)}</span>`).join('')}${EVD.versions.map(v=>T(v.s)>t0&&T(v.s)<t1?`<i class="ev-ver" style="left:${P2(T(v.s))}%" title="${esc(v.n)}">${esc(v.v)}</i>`:'').join('')}${now>t0&&now<t1?`<b class="ev-now" style="left:${P2(now)}%">hoje</b>`:''}</div><div></div></div>
  ${EVD.groups.map(gr=>{const rows=gr.items.map(row).join('');return rows?`<h3 class="ev-g">${esc(gr.g)}</h3><ul class="ev-l" style="--now:${P2(now)}%">${rows}</ul>`:''}).join('')}</div>
  ${(EVD.codes||[]).length?`<p class="evc-code">Código de resgate: ${EVD.codes.map(c=>`<button type="button" data-copy="${esc(c.c)}" title="Copiar">${esc(c.c)}</button> (${esc(c.r)})`).join(', ')}</p>`:''}
  <p class="note">${esc(EVD.src.replace(' Datas em UTC+8.',''))} Datas no seu horário. Barras sem fim marcado continuam além do calendário. O servidor vira o dia às 23h de Brasília.</p></section>`;
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-evver]');if(b){spS().evVer=b.dataset.evver;P.save();rerender();return}
  const c=e.target.closest('[data-copy]');if(c){navigator.clipboard&&navigator.clipboard.writeText(c.dataset.copy);c.textContent='Copiado';setTimeout(()=>c.textContent=c.dataset.copy,1200)}});
})();

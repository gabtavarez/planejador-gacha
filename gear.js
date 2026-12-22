/* Silver Palace: Psyche (como a constelação) e Equipamento (peças + epifania) por personagem; entra no Planejador */
(function(){
const P=window.PG,esc=P.esc;
const SL=[['Head','Cabeça'],['Neck','Pescoço'],['Secondary Weapon','Arma secundária'],['Accessory','Acessório']];
let D=null;(window.loadSB?loadSB():Promise.resolve(null)).then(d=>{D=d;});
const IMG=k=>k?`/img/spb/${k}.webp`:'';
const gearOf=n=>{const c=spChar(n);c.gear=c.gear||{slots:{},ep:{n:'',r:0}};c.gear.slots=c.gear.slots||{};c.gear.ep=c.gear.ep||{n:'',r:0};return c.gear};
const rec=n=>{try{return spPickB(P.gameById('sp'),n)}catch(e){return null}};
const pt=(k,n)=>(window.ptn?ptn(k,n):n);
const cnt=(G,set)=>SL.filter(([k])=>{const s=G.slots[k];return s&&s.r>0&&s.s===set}).length;
const stars=r=>r?r+'★':'—';

/* ---- ficha: bloco Equipamento ---- */
window.spGearSec=function(g,c,Dd,B){
  const n=c.n,G=gearOf(n),sets=Object.keys((Dd||D||{}).suits||{});if(!sets.length)return '';
  const suits=(Dd||D).suits,eps=Object.keys((Dd||D).eps||{});
  const recs=(B&&B.set||[]).map(x=>x.n).filter(x=>suits[x]),r0=recs[0];
  const opt=(sel)=>`<option value="">Sem set</option>`+(recs.length?`<optgroup label="Recomendados">${recs.map(x=>`<option value="${esc(x)}"${x===sel?' selected':''}>${esc(pt('set',x))}</option>`).join('')}</optgroup>`:'')+`<optgroup label="Todos os sets">${sets.filter(x=>!recs.includes(x)).map(x=>`<option value="${esc(x)}"${x===sel?' selected':''}>${esc(pt('set',x))}</option>`).join('')}</optgroup>`;
  const slot=([k,lab])=>{const s=G.slots[k]||{s:'',r:0};const ico=s.s&&suits[s.s]?IMG(suits[s.s].i[k]):(r0&&suits[r0]?IMG(suits[r0].i[k]):'');
    return `<div class="gr-s ${s.r?'on':''}"><div class="gr-h"><img src="${ico}" alt="" class="${s.r?'':'dim'}"><b>${lab}</b></div>
    <select data-gset="${esc(n)}" data-k="${esc(k)}" aria-label="Set da peça ${lab}">${opt(s.s)}</select>
    <div class="gr-r" role="group" aria-label="Raridade ${lab}">${[0,1,2,3,4,5].map(r=>`<button type="button" data-grar="${esc(n)}" data-k="${esc(k)}" data-v="${r}" class="${r===s.r?'on':''}" aria-pressed="${r===s.r}">${r?r+'★':'—'}</button>`).join('')}</div></div>`};
  const ep=G.ep,rep=(B&&B.ep||[]).map(x=>x.n);
  const act=sets.map(x=>[x,cnt(G,x)]).filter(([,v])=>v>=2).sort((a,b)=>b[1]-a[1]);
  const status=act.length?act.map(([x,v])=>`<span class="tag got">${esc(pt('set',x))}: ${v>=4?'2 e 4 peças':'2 peças'}</span>`).join(' '):'<span class="mut small">Nenhum bônus de set ativo ainda (precisa de 2 peças do mesmo set).</span>';
  return `<section id="sp-gear"><h2>Equipamento</h2>
  <p class="mut small">Marque o que ${esc(n)} está usando. O Planejador passa a mostrar o que falta fechar. O bônus do set vale com qualquer raridade.</p>
  ${r0?`<div class="gr-rec"><span class="lab">Recomendado</span><b>${esc(pt('set',r0))}</b><button type="button" class="gr-fill" data-gfill="${esc(n)}" data-set="${esc(r0)}">Usar nas 4 peças</button></div>`:''}
  <div class="gr-grid">${SL.map(slot).join('')}</div><div class="gr-st">${status}</div>
  <div class="gr-ep"><div class="gr-h"><span class="lab">Epifania</span>${rep.length?`<span class="mut small">recomendada: ${esc(rep.map(x=>pt('ep',x)).join(', '))}</span>`:''}</div>
    <select data-gep="${esc(n)}" aria-label="Epifania de ${esc(n)}"><option value="">Sem epifania</option>${rep.filter(x=>eps.includes(x)).length?`<optgroup label="Recomendadas">${rep.filter(x=>eps.includes(x)).map(x=>`<option value="${esc(x)}"${x===ep.n?' selected':''}>${esc(pt('ep',x))}</option>`).join('')}</optgroup>`:''}<optgroup label="Todas">${eps.filter(x=>!rep.includes(x)).map(x=>`<option value="${esc(x)}"${x===ep.n?' selected':''}>${esc(pt('ep',x))}</option>`).join('')}</optgroup></select>
    <div class="gr-r" role="group" aria-label="Raridade da epifania">${[1,2,3,4,5].map(r=>`<button type="button" data-geprar="${esc(n)}" data-v="${r}" class="${r===ep.r?'on':''}" aria-pressed="${r===ep.r}">${r}★</button>`).join('')}</div></div></section>`;
};

/* ---- passos do Planejador ---- */
window.spGearSteps=function(g,sp,team,push,ROLE){
  if(!D)return;
  for(const n of team){
    const B=rec(n);if(!B)continue;const c=sp.ch[n]||{},G=c.gear,w=(ROLE[n]||{w:3}).w;
    const recs=(B.set||[]).map(x=>x.n).filter(x=>D.suits[x]);if(!recs.length)continue;
    if(!G||(!Object.values(G.slots||{}).some(s=>s&&s.r>0)&&!(G.ep&&G.ep.n))){
      push(30,'Equipamento',`Registre o equipamento de ${n}`,`Abra a ficha dela em Equipamento e marque set e raridade das 4 peças e a epifania. Recomendado: ${pt('set',recs[0])}.`,'gear-reg-'+n);continue}
    let best=recs[0],bc=-1;for(const x of recs){const v=cnt(G,x);if(v>bc){bc=v;best=x}}
    if(bc<4){const miss=SL.filter(([k])=>{const s=G.slots[k];return !(s&&s.r>0&&s.s===best)}).map(([,l])=>l);
      push(70+w,'Equipamento',`${n}: feche o set ${pt('set',best)} (${bc}/4 peças)`,`Faltam: ${miss.join(', ')}. ${bc>=2?'O bônus de 2 peças já está ativo.':'Sem 2 peças do set o bônus não ativa.'} Veja onde farmar em Banco → Implements.`,'gear-set-'+n)}
    else{const low=SL.filter(([k])=>G.slots[k].r<4).map(([,l])=>l);
      if(low.length)push(52+w,'Equipamento',`${n}: troque as peças fracas (${low.join(', ')})`,`Set completo, mas com peça de raridade abaixo de 4★. A raridade maior muda o atributo principal.`,'gear-rar-'+n)}
    const re=(B.ep||[]).map(x=>x.n);
    if(re.length){const e=G.ep||{};
      if(!e.n||!re.includes(e.n))push(66+w,'Equipamento',`${n}: pegue a epifania ${pt('ep',re[0])}`,e.n?`Você marcou ${pt('ep',e.n)}; a build pede ${re.map(x=>pt('ep',x)).join(' ou ')}.`:'Sem epifania marcada.','gear-ep-'+n);
      else if((e.r||0)<4)push(50+w,'Equipamento',`${n}: suba a raridade da epifania (${e.r||0}★)`,'Epifania abaixo de 4★ rende bem menos nos adendos.','gear-epr-'+n)}
  }
};

/* ---- cliques ---- */
const refreshFicha=(n)=>{const el=document.getElementById('spp');if(el&&!el.hidden){const y=el.scrollTop,g=P.gameById('sp'),c=g.chars.find(x=>x.n===n);if(c)openSPPage(g,c).then(()=>{const e2=document.getElementById('spp');if(e2)e2.scrollTop=y})}};
const done=(n)=>{P.save();if(document.getElementById('spp')&&!document.getElementById('spp').hidden)refreshFicha(n);else P.render()};
document.addEventListener('click',e=>{
  let b=e.target.closest('[data-psyset]');if(b){spChar(b.dataset.psyset).psy=+b.dataset.v;done(b.dataset.psyset);e.stopImmediatePropagation();return}
  b=e.target.closest('[data-mpps]');if(b){const c=spChar(b.dataset.mpps),m=6,v=c.psy|0;c.psy=e.shiftKey?(v+m)%(m+1):(v+1)%(m+1);P.save();P.render();e.stopImmediatePropagation();e.preventDefault();return}
  b=e.target.closest('[data-grar]');if(b){const G=gearOf(b.dataset.grar),s=G.slots[b.dataset.k]=G.slots[b.dataset.k]||{s:'',r:0};s.r=+b.dataset.v;if(s.r&&!s.s){const r0=(rec(b.dataset.grar)||{set:[]}).set[0];const other=Object.values(G.slots).find(x=>x&&x.s);s.s=(other&&other.s)||(r0&&D&&D.suits[r0.n]?r0.n:'')}done(b.dataset.grar);return}
  b=e.target.closest('[data-geprar]');if(b){gearOf(b.dataset.geprar).ep.r=+b.dataset.v;done(b.dataset.geprar);return}
  b=e.target.closest('[data-gfill]');if(b){const G=gearOf(b.dataset.gfill);for(const [k] of SL){const s=G.slots[k]=G.slots[k]||{s:'',r:0};s.s=b.dataset.set;if(!s.r)s.r=5}done(b.dataset.gfill)}
},true);
document.addEventListener('change',e=>{
  let b=e.target.closest('[data-gset]');if(b){const G=gearOf(b.dataset.gset),s=G.slots[b.dataset.k]=G.slots[b.dataset.k]||{s:'',r:0};s.s=b.value;if(!b.value)s.r=0;else if(!s.r)s.r=5;done(b.dataset.gset);return}
  b=e.target.closest('[data-gep]');if(b){const G=gearOf(b.dataset.gep);G.ep.n=b.value;if(b.value&&!G.ep.r)G.ep.r=5;if(!b.value)G.ep.r=0;done(b.dataset.gep)}
});
})();

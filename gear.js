/* Silver Palace: Psyche (como a constelação) e Equipamento (peças + epifania) por personagem; entra no Planejador */
(function(){
const P=window.PG,esc=P.esc;
const SL=[['Head','Cabeça'],['Neck','Pescoço'],['Secondary Weapon','Arma secundária'],['Accessory','Acessório']];
let D=null;(window.loadSB?loadSB():Promise.resolve(null)).then(d=>{D=d;if(document.querySelector('[data-pp=gear]'))P.render()});
const IMG=k=>k?`/img/spb/${k}.webp`:'';
const gearOf=n=>{const c=spChar(n);c.gear=c.gear||{slots:{},ep:{n:'',r:0}};c.gear.slots=c.gear.slots||{};c.gear.ep=c.gear.ep||{n:'',r:0};return c.gear};
const rec=n=>{try{return spPickB(P.gameById('sp'),n)}catch(e){return null}};
const pt=(k,n)=>(window.ptn?ptn(k,n):n);
const cnt=(G,set)=>SL.filter(([k])=>{const s=G.slots[k];return s&&s.r>0&&s.s===set}).length;
const stars=r=>r?r+'★':'—';

/* ---- blocos do modal do Planejador (abas Psyche e Equipamento) ---- */
window.spPsyBlock=function(n){
  const cur=Math.min(6,(spChar(n).psy|0));
  return `<div class="psy-pick" role="group" aria-label="Psyche de ${esc(n)}"><span class="lab">Sua Psyche</span>${Array.from({length:7},(_,i)=>`<button type="button" data-psyset="${esc(n)}" data-v="${i}" class="${i===cur?'on':''}" aria-pressed="${i===cur}">P${i}</button>`).join('')}</div>
  <p class="mut small">${cur?`P1 a P${cur} ativas.`:'Nenhuma ativa.'} Os textos de cada Psyche estão na ficha do personagem (aba Psyche do guia).</p>`;
};
window.spGearBlock=function(n){
  if(!D)return '<p class="mut">Carregando sets…</p>';
  const G=gearOf(n),B=rec(n),sets=Object.keys(D.suits||{}),suits=D.suits,eps=Object.keys(D.eps||{});
  const recs=(B&&B.set||[]).map(x=>x.n).filter(x=>suits[x]),r0=recs[0],rep=(B&&B.ep||[]).map(x=>x.n);
  const opt=sel=>`<option value="">Sem set</option>`+(recs.length?`<optgroup label="Recomendados">${recs.map(x=>`<option value="${esc(x)}"${x===sel?' selected':''}>${esc(pt('set',x))}</option>`).join('')}</optgroup>`:'')+`<optgroup label="Todos os sets">${sets.filter(x=>!recs.includes(x)).map(x=>`<option value="${esc(x)}"${x===sel?' selected':''}>${esc(pt('set',x))}</option>`).join('')}</optgroup>`;
  const rar=(attrs,v,none)=>`<select ${attrs} aria-label="Raridade">${none?`<option value="0"${v?'':' selected'}>—</option>`:''}${[1,2,3,4,5].map(r=>`<option value="${r}"${r===v?' selected':''}>${r}★</option>`).join('')}</select>`;
  const slot=([k,lab])=>{const s=G.slots[k]||{s:'',r:0};const ico=s.s&&suits[s.s]?IMG(suits[s.s].i[k]):(r0&&suits[r0]?IMG(suits[r0].i[k]):'');
    return `<div class="gb-s ${s.r?'on':''}"><img src="${ico}" alt="" class="${s.r?'':'dim'}"><div><b>${lab}</b>
    <select data-gset="${esc(n)}" data-k="${esc(k)}" aria-label="Set da peça ${lab}">${opt(s.s)}</select></div>
    ${rar(`data-grarsel="${esc(n)}" data-k="${esc(k)}"`,s.r,true)}</div>`};
  const ep=G.ep;
  const act=sets.map(x=>[x,cnt(G,x)]).filter(([,v])=>v>=2).sort((a,b)=>b[1]-a[1]);
  const status=act.length?act.map(([x,v])=>`<span class="tag got">${esc(pt('set',x))}: ${v>=4?'2 e 4 peças':'2 peças'}</span>`).join(' '):'<span class="mut small">Nenhum bônus de set ativo (precisa de 2 peças do mesmo set).</span>';
  return `${r0?`<div class="gr-rec"><span class="lab">Recomendado</span><b>${esc(pt('set',r0))}</b><button type="button" class="gr-fill" data-gfill="${esc(n)}" data-set="${esc(r0)}">Usar nas 4 peças</button></div>`:''}
  <div class="gb-grid">${SL.map(slot).join('')}</div><div class="gr-st">${status}</div>
  <div class="gb-ep"><span class="lab">Epifania</span>${rep.length?`<span class="mut small">recomendada: ${esc(rep.map(x=>pt('ep',x)).join(', '))}</span>`:''}
    <div class="gb-epr"><select data-gep="${esc(n)}" aria-label="Epifania de ${esc(n)}"><option value="">Sem epifania</option>${rep.filter(x=>eps.includes(x)).length?`<optgroup label="Recomendadas">${rep.filter(x=>eps.includes(x)).map(x=>`<option value="${esc(x)}"${x===ep.n?' selected':''}>${esc(pt('ep',x))}</option>`).join('')}</optgroup>`:''}<optgroup label="Todas">${eps.filter(x=>!rep.includes(x)).map(x=>`<option value="${esc(x)}"${x===ep.n?' selected':''}>${esc(pt('ep',x))}</option>`).join('')}</optgroup></select>
    ${rar(`data-geprarsel="${esc(n)}"`,ep.r||5,false)}</div></div>`;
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
const done=(n)=>{P.save();P.render()};
document.addEventListener('click',e=>{
  let b=e.target.closest('[data-psyset]');if(b){spChar(b.dataset.psyset).psy=+b.dataset.v;done(b.dataset.psyset);e.stopImmediatePropagation();return}
  b=e.target.closest('[data-mpps]');if(b){const c=spChar(b.dataset.mpps),m=6,v=c.psy|0;c.psy=e.shiftKey?(v+m)%(m+1):(v+1)%(m+1);P.save();P.render();e.stopImmediatePropagation();e.preventDefault();return}
  b=e.target.closest('[data-gfill]');if(b){const G=gearOf(b.dataset.gfill);for(const [k] of SL){const s=G.slots[k]=G.slots[k]||{s:'',r:0};s.s=b.dataset.set;if(!s.r)s.r=5}done(b.dataset.gfill)}
},true);
document.addEventListener('change',e=>{
  let q=e.target.closest('[data-grarsel]');if(q){const n=q.dataset.grarsel,G=gearOf(n),s=G.slots[q.dataset.k]=G.slots[q.dataset.k]||{s:'',r:0};s.r=+q.value;if(s.r&&!s.s){const r0=(rec(n)||{set:[]}).set[0];const other=Object.values(G.slots).find(x=>x&&x.s);s.s=(other&&other.s)||(r0&&D&&D.suits[r0.n]?r0.n:'')}if(!s.r)s.s=s.s;done(n);return}
  q=e.target.closest('[data-geprarsel]');if(q){gearOf(q.dataset.geprarsel).ep.r=+q.value;done(q.dataset.geprarsel);return}
  let b=e.target.closest('[data-gset]');if(b){const G=gearOf(b.dataset.gset),s=G.slots[b.dataset.k]=G.slots[b.dataset.k]||{s:'',r:0};s.s=b.value;if(!b.value)s.r=0;else if(!s.r)s.r=5;done(b.dataset.gset);return}
  b=e.target.closest('[data-gep]');if(b){const G=gearOf(b.dataset.gep);G.ep.n=b.value;if(b.value&&!G.ep.r)G.ep.r=5;if(!b.value)G.ep.r=0;done(b.dataset.gep)}
});
})();

/* ---- importação do scanner (F5): nomes em PT -> inglês, com confirmação ---- */
(function(){
const SETPT={'brasas e chama':'Embers and Flame'},EPPT={'cinderela':'Cinderella'};
const LK='pg-gearpt';
const learned=()=>{try{return JSON.parse(localStorage.getItem(LK))||{set:{},ep:{}}}catch(e){return{set:{},ep:{}}}};
const learn=(k,raw,en)=>{try{const L=learned();L[k]=L[k]||{};L[k][nrm(raw)]=en;localStorage.setItem(LK,JSON.stringify(L))}catch(e){}};
function nrm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim()}
function lev(a,b){const m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i]);for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
function resolve(kind,raw,names){
  const q=nrm(raw);if(!q)return '';
  const map=Object.assign({},kind==='set'?SETPT:EPPT,learned()[kind]||{});
  for(const nm of names){map[nrm(nm)]=map[nrm(nm)]||nm;try{const p=window.ptn?ptn(kind==='set'?'set':'ep',nm):'';if(p&&p!==nm)map[nrm(p)]=map[nrm(p)]||nm}catch(e){}}   // nome em português do próprio site
  if(map[q])return map[q];
  if(q.length>=6){const ks=Object.keys(map).filter(k=>k.startsWith(q));if(ks.length===1)return map[ks[0]]}   // nome cortado pelo OCR
  let best='',bd=9;for(const k in map){const d=lev(q,k);if(d<bd){bd=d;best=map[k]}}
  return bd<=Math.max(2,Math.round(q.length*.2))?best:'';
}
window.spGearImport=function(items){
  const P=window.PG,esc=P.esc;
  (window.loadSB?loadSB():Promise.resolve(null)).then(D=>{
    if(!D||!items.length)return;
    const sets=Object.keys(D.suits||{}),eps=Object.keys(D.eps||{});
    const pt=(k,n)=>(window.ptn?ptn(k,n):n);
    const SL=['Head','Neck','Secondary Weapon','Accessory'],SLN=['Cabeça','Pescoço','Arma sec.','Acessório'];
    const rows=items.map((it,i)=>{
      const g=it.g,s0=resolve('set',g.set,sets),e0=resolve('ep',g.ep,eps),empty=!g.n&&!g.ep&&g.rar.every(r=>r<=1);
      const so=sets.map(x=>`<option value="${esc(x)}"${x===s0?' selected':''}>${esc(pt('set',x))}</option>`).join('');
      const eo=eps.map(x=>`<option value="${esc(x)}"${x===e0?' selected':''}>${esc(pt('ep',x))}</option>`).join('');
      return `<div class="gimp-r" data-i="${i}"><label class="gimp-h"><input type="checkbox"${empty?'':' checked'} data-gon> <b>${esc(it.n)}</b>${empty?' <span class="mut small">(parece sem equipamento: desmarcado)</span>':''}</label>
      <div class="gimp-f"><span>Set lido: <i>${esc(g.set||'—')}</i> (${g.n||0}/4)</span><select data-gs><option value="">Sem set</option>${so}</select></div>
      <div class="gimp-f"><span>Epifania lida: <i>${esc(g.ep||'—')}</i></span><select data-ge><option value="">Nenhuma</option>${eo}</select></div>
      <div class="gimp-rr">${SL.map((k,j)=>`<span class="gimp-c r${g.rar[j]}">${SLN[j]}: ${g.rar[j]?g.rar[j]+'★':'vazio'}</span>`).join('')}</div>
      ${g.n&&g.n<4?'<p class="mut small">Set com menos de 4 peças: as raridades entram, mas escolha o set de cada peça no card do personagem.</p>':''}</div>`}).join('');
    const ov=document.createElement('div');ov.className='gimp-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Confirmar equipamento lido');
    ov.innerHTML=`<div class="gimp"><h3>Equipamento lido pelo scanner</h3><p class="mut small">Confira antes de gravar. Se um nome não foi reconhecido, escolha o certo na lista: o site lembra da próxima vez.</p>${rows}
      <div class="gimp-b"><button type="button" data-gok class="btn pri">Aplicar</button><button type="button" data-gno class="btn">Cancelar</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector('[data-gno]').onclick=()=>ov.remove();
    ov.addEventListener('keydown',e=>{if(e.key==='Escape')ov.remove()});
    ov.querySelector('[data-gok]').onclick=()=>{
      ov.querySelectorAll('.gimp-r').forEach(r=>{
        if(!r.querySelector('[data-gon]').checked)return;
        const it=items[+r.dataset.i],g=it.g,set=r.querySelector('[data-gs]').value,ep=r.querySelector('[data-ge]').value;
        const c=spChar(it.n);c.gear=c.gear||{slots:{},ep:{n:'',r:0}};c.gear.slots=c.gear.slots||{};c.gear.ep=c.gear.ep||{n:'',r:0};
        SL.forEach((k,j)=>{const old=c.gear.slots[k]||{s:'',r:0};c.gear.slots[k]={s:(g.n===4&&set)?set:old.s,r:g.rar[j]||0}});
        if(ep)c.gear.ep={n:ep,r:c.gear.ep.r||0};
        if(g.set&&set)learn('set',g.set,set);if(g.ep&&ep)learn('ep',g.ep,ep);
      });
      ov.remove();P.save();P.render();if(window.spPlanRefresh)spPlanRefresh();
    };
    ov.querySelector('[data-gok]').focus();
  });
};
})();

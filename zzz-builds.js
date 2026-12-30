/* ZZZ: aba Builds em cards (mesmo estilo do SP/WuWa) + banco de W-Engines/discos do nanoka.cc */
(function(){
const P=window.PG;const {esc}=P;
let Z=null,loading=false,zbf='mine';
const norm=s=>String(s||'').toLowerCase().replace(/\[[^\]]*\]/g,'').replace(/[^a-z0-9]+/g,'');
const loadZ=()=>{if(Z||loading)return;loading=true;fetch('/data/auto/zzz-db.json'+(window.PGBUST||'')).then(r=>r.json()).then(d=>{
  const wm={},em={};
  for(const [id,w] of Object.entries(d.wp||{}))wm[norm(w[0])]={id,n:w[0],r:w[1],t:w[2],atk:w[3],sub:w[4],i:w[5],d:w[6]};
  for(const [id,e] of Object.entries(d.eq||{}))em[norm(e[0])]={id,n:e[0],d2:e[1],d4:e[2],i:e[3]};
  Z={d,wm,em};window.ZZDB=Z;P.render()}).catch(()=>{Z={d:{},wm:{},em:{}};window.ZZDB=Z})};
window.zzLoad=loadZ;
const img=(k,cls)=>k?`<img class="${cls||''}" src="/img/zzz/${k}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:`<span class="noimg ${cls||''}"></span>`;
const RK={5:'r5',4:'r4',3:'r3',2:'r2'};
const wImg=w=>w?img(w.i,'mot '+(RK[w.r]||'')):img('', 'mot');
const dImg=e=>e?img(e.i,'sq'):img('', 'sq');
function setsIn(arr){ // "4pc Monument of the Star + 2pc Woodpecker Electro" → [{n,pc}]
  const out=[];for(const line of arr||[]){if(/^alt:/i.test(line))continue;
    for(const part of line.split('+')){const m=part.trim().match(/^(\d)pc\s+(.+)$/i);if(m)out.push({pc:m[1],n:m[2].trim(),e:Z.em[norm(m[2])]})}
    if(out.length)break}
  return out}
function alts(arr){return (arr||[]).filter(l=>/^alt:/i.test(l)).map(l=>l.replace(/^alt:\s*/i,''))}
function stats(s){return String(s||'').split(/\s*[\/>]\s*/).filter(Boolean)}

let KZ=null;const loadKZ=()=>KZ||(KZ=fetch('/data/auto/kits-zzz.json').then(r=>r.ok?r.json():{}).catch(()=>({})));
const SKL={bas:'Ataque básico',dod:'Esquiva',ast:'Assistência',spe:'Ataque especial',cha:'Cadeia e Ultimate'};
const tidy=t=>esc(String(t||'').replace(/<[^>]+>/g,'')).replace(/\n/g,'<br>');
window.openZZPage=async function(g,c){
  if(!Z){loadZ();await new Promise(r=>{const t=setInterval(()=>{if(Z){clearInterval(t);r()}},60);setTimeout(()=>{clearInterval(t);r()},4000)})}
  Z=Z||{d:{},wm:{},em:{}};
  const kits=await loadKZ(),k=kits[c.id]||null,b=g.b[c.n],ct=P.ctier(g,c.n),has=P.owned(g,c.id),col=P.elCol(g,c);
  const teams=P.teamPool(g).filter(t=>t.slots.some(s=>s.includes(c.n))).sort((a,b)=>P.TORD(a.tier)-P.TORD(b.tier));
  let build='';
  if(b){
    const ws=b.w.map(w=>({sig:/assinatura/i.test(w),n:w.replace(/\s*\(.*?\)/g,'').trim()})).map(w=>({...w,d:Z.wm[norm(w.n)]}));
    const st=setsIn(b.set),al=alts(b.set);
    const sk=(b.sk||[]).map(x=>P.skName(g,x));
    build=`<section id="zz-build"><h2>Build</h2>
    <div class="wpb"><div class="wpc"><span class="lab">W-Engines</span>${ws.map((w,i)=>`<div class="bitem${i?'':' big'}">${wImg(w.d)}<div><b>${esc(w.n)}</b><span class="sm">${i?'Alternativa':(w.sig?'Assinatura · melhor':'Melhor')}${w.d?` · ATK ${w.d.atk}${w.d.sub?' · '+esc(w.d.sub):''}`:''}</span>${w.d&&w.d.d&&!i?`<span class="sm">${esc(w.d.d.slice(0,170))}${w.d.d.length>170?'…':''}</span>`:''}</div></div>`).join('')}</div>
    <div class="wpc"><span class="lab">Drive Discs</span>${st.length?st.map(s=>`<div class="bitem">${dImg(s.e)}<div><b>${s.pc}pc ${esc(s.n)}</b>${s.e?`<span class="sm">${esc(s.pc==='4'?s.e.d4:s.e.d2).slice(0,150)}</span>`:''}</div></div>`).join(''):`<b>${esc((b.set||[]).join(' / '))}</b>`}
      ${al.length?`<span class="lab">Alternativa</span><b>${esc(al.join(' · '))}</b>`:''}</div>
    <div class="wpc"><span class="lab">Main stats (discos 4/5/6)</span><div class="zst">${stats(b.main).map(x=>`<span class="stat">${esc(x)}</span>`).join('')}</div><span class="lab">Substats</span><b class="wsub">${esc(b.sub)}</b>${b.note?`<span class="lab">Nota</span><b>${esc(b.note)}</b>`:''}</div></div>
    ${sk.length?`<div class="spprio"><span class="lab">Upar skills nessa ordem</span><ol>${(b.sk||[]).map((x,i)=>`<li><img src="/img/zzz-sk/${x}.webp" alt="" onerror="this.outerHTML='<span class=&quot;noimg n&quot;>${i+1}</span>'"><span>${esc(P.skName(g,x))}</span></li>`).join('')}</ol></div>`:''}
    ${b.src?`<p class="note">Fonte: <a href="${esc(b.src)}" target="_blank" rel="noopener">Prydwen</a></p>`:''}</section>`;
  }else build=`<section id="zz-build"><h2>Build</h2><p class="mut">Sem build publicada ainda no Prydwen. Veja o kit abaixo e os times que usam ${esc(c.n)}.</p></section>`;
  const kit=k?`<section id="zz-kit"><h2>Habilidades</h2>${k.bio&&!/_ProfileDesc/.test(k.bio)?`<p class="note">${tidy(k.bio.split('\n')[0])}</p>`:''}
    ${k.core&&k.core.length?`<h3>Passiva principal</h3>${k.core.map(([n,d])=>`<details class="wdd"><summary>${esc(n)}</summary><p>${tidy(d)}</p></details>`).join('')}`:''}
    ${Object.entries(SKL).map(([key,lab])=>(k.sk&&k.sk[key]||[]).length?`<h3>${lab}</h3>${k.sk[key].map(([n,d])=>`<details class="wdd"><summary>${esc(n)}</summary><p>${tidy(d)}</p></details>`).join('')}`:'').join('')}
    ${k.tal&&k.tal.length?`<h3>Mindscapes</h3>${k.tal.map(([n,d],i)=>`<details class="wdd"><summary>M${i+1} · ${esc(n)}</summary><p>${tidy(d)}</p></details>`).join('')}`:''}</section>`:'';
  const tm=`<section id="zz-times"><h2>Times</h2>${P.bestTeamHTML(g,c)}<div class="tlist">${teams.map(t=>P.teamRow(g,P.resolve(g,t,new Set(),false,c.n))).join('')}</div></section>`;
  let el=document.getElementById('spp');if(!el){el=document.createElement('div');el.id='spp';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');document.body.appendChild(el)}
  const art=`/img/zzz-full/${c.id}.webp`,fb=P.CARDIMG(g,c)||'';
  el.innerHTML=`<div class="spp-bar"><button class="back" data-spclose>‹ Voltar</button><nav><a href="#zz-build">Build</a>${kit?'<a href="#zz-kit">Habilidades</a>':''}${tm?'<a href="#zz-times">Times</a>':''}</nav><button class="own ${has?'on':''}" data-zzown="${c.id}">${has?'Na sua conta':'Marcar como meu'}</button></div>
  <div class="spp-in"><header class="sph" style="--ec:${col}"><div class="sph-art"><img src="${art}" alt="" onerror="this.onerror=null;this.src='${fb}'"></div>
  <div class="sph-txt">${k&&k.f&&!/^Camp[A-Z]|_/.test(k.f)?`<p class="sph-t">${esc(k.f)}</p>`:''}<h1>${esc(c.n)}</h1><div class="sph-chips"><span class="chip">${P.elIco(g,c.e,'')}${esc((g.el[c.e]||[c.e])[0])}</span>${c.s?`<span class="chip">${esc(c.s)}</span>`:''}<span class="chip">${esc(g.rlabel[c.r]||c.r)}</span>${ct?`<span class="chip tierc"><span class="tier t${String(P.TORD(ct.tier)).replace('.','_')}">${esc(ct.tier)}</span>${esc(ct.role)}</span>`:''}</div></div></header>
  ${build}${kit}${tm}<p class="note">Textos do jogo em inglês · dados do Prydwen e nanoka.cc.</p></div>`;
  el._cur=[g,c];el.hidden=false;el.scrollTop=0;document.body.style.overflow='hidden';el.querySelector('.back').focus();
};
document.addEventListener('click',e=>{const o=e.target.closest('[data-zzown]');if(!o)return;const g=P.gameById('zzz'),id=o.dataset.zzown,arr=(P.st().own.zzz=P.st().own.zzz||[]),i=arr.indexOf(id);i<0?arr.push(id):arr.splice(i,1);P.save();P.render();window.openZZPage(g,g.chars.find(x=>x.id===id))});
})();

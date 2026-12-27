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
window.zzBuildsView=function(g){
  if(!Z){loadZ();return '<p class="mut">Carregando builds…</p>'}
  const own=n=>{const c=g.chars.find(x=>x.n===n);return c&&P.owned(g,c.id)};
  let names=Object.keys(g.b).sort((a,b)=>(own(b)?1:0)-(own(a)?1:0));
  const nMine=names.filter(own).length;
  if(zbf==='mine'&&nMine)names=names.filter(own);
  const none=g.bmiss||[];
  const card=n=>{
    const c=g.chars.find(x=>x.n===n),b=g.b[n];if(!c)return '';
    const ws=b.w.map(w=>({sig:/assinatura/i.test(w),n:w.replace(/\s*\(.*?\)/g,'').trim()})).map(w=>({...w,d:Z.wm[norm(w.n)]}));
    const w0=ws[0],rest=ws.slice(1);
    const st=setsIn(b.set),al=alts(b.set);
    const sk=(b.sk||[]).map(k=>P.skName(g,k));
    const ct=P.ctier(g,n);
    return `<article class="bc" data-info="${c.id}" role="button" tabindex="0" style="--ec:${P.elCol(g,c)}" aria-label="Build de ${esc(n)}">
    <header>${P.CARDIMG(g,c)?`<img class="bust" src="${P.CARDIMG(g,c)}" alt="">`:''}<div><h3>${esc(n)}</h3><span class="bmeta">${P.elIco(g,c.e,'')}${esc(c.s||'')}</span></div>${ct?`<span class="tier t${String(P.TORD(ct.tier)).replace('.','_')}">${esc(ct.tier)}</span>`:''}${own(n)?'':'<span class="pill">Não tem</span>'}</header>
    <div class="brow"><div class="bitem big">${wImg(w0&&w0.d)}<div><span class="lab">W-Engine${w0&&w0.sig?' · assinatura':''}${w0&&w0.d?` · ATK ${w0.d.atk}`:''}</span><b>${esc(w0?w0.n:'—')}</b>${rest.length?`<span class="sm">ou ${esc(rest.map(x=>x.n).join(', '))}</span>`:''}</div></div></div>
    <div class="brow"><div class="bitem"><span class="zset">${st.map(s=>dImg(s.e)).join('')||dImg(null)}</span><div><span class="lab">Drive Discs</span><b>${st.length?st.map(s=>`${s.pc}pc ${esc(s.n)}`).join(' + '):esc((b.set||[]).join(' / '))}</b>${al.length?`<span class="sm">ou ${esc(al.join(' · '))}</span>`:''}</div></div></div>
    <div class="brow"><div class="bitem"><div><span class="lab">Main stats (discos 4/5/6)</span><div class="zst">${stats(b.main).map(x=>`<span class="stat">${esc(x)}</span>`).join('')}</div></div></div></div>
    <div class="bfoot"><div><span class="lab">Substats</span><b class="wsub">${esc(b.sub)}</b></div><div><span class="lab">Skills (prioridade)</span><span class="wsk">${sk.map(esc).join(' › ')}</span></div></div>
    ${b.note?`<p class="zn">${esc(b.note)}</p>`:''}
    </article>`};
  return `<div class="bhead"><p class="lead">Toque num agente pra ver a ficha completa. Builds do Prydwen, com W-Engines e discos do nanoka.cc.</p>
  <div class="bctl"><div class="seg" role="group"><button data-zbf="mine" aria-pressed="${zbf==='mine'}">Os meus (${nMine})</button><button data-zbf="all" aria-pressed="${zbf==='all'}">Todos (${Object.keys(g.b).length})</button></div></div></div>
  <div class="bgrid">${names.map(card).join('')}</div>
  ${none.length?`<p class="note">Sem build publicada ainda: ${none.map(esc).join(', ')}.</p>`:''}`;
};
document.addEventListener('click',e=>{const f=e.target.closest('[data-zbf]');if(f){zbf=f.dataset.zbf;P.render()}});
})();

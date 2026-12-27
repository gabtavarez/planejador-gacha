/* ZZZ: aba Inventário — itens (quantidade), W-Engines (tenho + refino) e Drive Discs (tenho). Dados do nanoka.cc. */
(function(){
const P=window.PG;const {esc,save}=P;
const nf=n=>(+n||0).toLocaleString('pt-BR');
const V={sub:'itens',q:'',cat:'all',rar:'all',have:false,wt:'all'};
const CAT={1:'Moedas e recursos',2:'Progressão',4:'Foco de agente',6:'Silhueta de potencial',10:'Chips de habilidade',12:'EXP de agente',13:'EXP de W-Engine',14:'Placagem de W-Engine',17:'Bangboo',29:'Foco de agente',37:'Suprimentos',71:'Componentes',73:'Peças'};
const WT={1:'Ataque',2:'Atordoamento',3:'Anomalia',4:'Suporte',5:'Defesa',6:'Ruptura',7:'Armorer'};
const inv=()=>{const st=P.st();st.inv=st.inv||{};st.inv.zzz=st.inv.zzz||{i:{},w:{},d:{}};const z=st.inv.zzz;z.i=z.i||{};z.w=z.w||{};z.d=z.d||{};return z};
const img=(k,c)=>k?`<img ${c?`class="${c}"`:''} src="/img/zzz/${k}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:'';
const match=(q,...t)=>!q||t.join(' ').toLowerCase().includes(q.toLowerCase());
function itemsGrid(d){
  const z=inv().i,q=V.q.trim();
  let ids=Object.keys(d.items).filter(id=>{const m=d.items[id];
    if(!match(q,m[0]))return false;if(V.cat!=='all'&&String(m[2])!==V.cat)return false;if(V.rar!=='all'&&String(m[1])!==V.rar)return false;if(V.have&&!(z[id]>0))return false;return true});
  ids.sort((a,b)=>d.items[b][1]-d.items[a][1]||d.items[a][0].localeCompare(d.items[b][0]));
  const tot=ids.length;ids=ids.slice(0,400);
  return `<p class="mut small">${nf(tot)} itens${tot>400?' (mostrando 400, use a busca)':''}. Shift + clique nos botões soma 10.</p>
  <div class="sinv-grid">${ids.map(id=>{const m=d.items[id],have=z[id]|0;return `<div class="sit r${m[1]} ${have?'':'zero'}" data-zit="${id}"><span class="sit-i">${img(m[3])}</span><span class="sit-n" title="${esc(m[0])}">${esc(m[0])}</span>
    <span class="sit-q"><button type="button" data-zstep="${id}" data-d="-1" aria-label="diminuir">−</button><input type="number" min="0" inputmode="numeric" data-zq="${id}" value="${have}" aria-label="Quantidade de ${esc(m[0])}"><button type="button" data-zstep="${id}" data-d="1" aria-label="aumentar">+</button></span></div>`}).join('')}</div>`}
function wpGrid(d){
  const z=inv().w,q=V.q.trim();
  let ids=Object.keys(d.wp).filter(id=>{const w=d.wp[id];return match(q,w[0])&&(V.rar==='all'||String(w[1])===V.rar)&&(V.wt==='all'||String(w[2])===V.wt)&&(!V.have||z[id])});
  ids.sort((a,b)=>d.wp[b][1]-d.wp[a][1]||(+b)-(+a));
  return `<p class="mut small">${nf(ids.length)} W-Engines. Toque pra marcar que você tem; o número é o refino (R1 a R5).</p>
  <div class="sinv-grid zw">${ids.map(id=>{const w=d.wp[id],r=z[id]|0;return `<div class="sit zwi r${w[1]} ${r?'':'zero'}" data-zwi="${id}"><button type="button" class="zwb" data-zw="${id}" aria-pressed="${!!r}" title="${esc(w[6]||'')}"><span class="sit-i">${img(w[5])}</span><span class="sit-n">${esc(w[0])}</span><span class="sit-d mut">${esc(WT[w[2]]||'')} · ATK ${w[3]}${w[4]?' · '+esc(w[4]):''}</span></button>
    <span class="zref" ${r?'':'hidden'}>${[1,2,3,4,5].map(k=>`<button type="button" data-zref="${id}:${k}" aria-pressed="${r===k}">R${k}</button>`).join('')}</span></div>`}).join('')}</div>`}
function dGrid(d){
  const z=inv().d,q=V.q.trim();
  let ids=Object.keys(d.eq).filter(id=>{const e=d.eq[id];return match(q,e[0],e[1],e[2])&&(!V.have||z[id])});
  ids.sort((a,b)=>(+b)-(+a));
  return `<p class="mut small">${nf(ids.length)} conjuntos de Drive Disc. Toque pra marcar os que você já tem.</p>
  <div class="zdl">${ids.map(id=>{const e=d.eq[id];return `<article class="zdi ${z[id]?'on':''}" data-zdi="${id}"><button type="button" class="zdh" data-zd="${id}" aria-pressed="${!!z[id]}">${img(e[3])}<b>${esc(e[0])}</b><span class="zck">${z[id]?'✓ tenho':'marcar'}</span></button>
    <p><span class="lab">2 peças</span> ${esc(e[1])}</p><p><span class="lab">4 peças</span> ${esc(e[2])}</p></article>`}).join('')}</div>`}
const body=d=>V.sub==='itens'?itemsGrid(d):V.sub==='wp'?wpGrid(d):dGrid(d);
window.zzInvView=function(g){
  if(!window.ZZDB){window.zzLoad&&window.zzLoad();return '<p class="mut">Carregando inventário…</p>'}
  const d=window.ZZDB.d;if(!d.items)return '<p class="mut">Banco de itens do ZZZ ainda não foi gerado. Tente de novo em alguns minutos.</p>';
  const cats=[...new Set(Object.values(d.items).map(m=>m[2]))].sort((a,b)=>a-b);
  const rs=[...new Set(Object.values(V.sub==='wp'?d.wp:d.items).map(m=>m[1]))].sort((a,b)=>b-a);
  return `<div class="sinv zinv"><p class="lead">Seus itens, W-Engines e Drive Discs do Zenless Zone Zero. Fica salvo na conta.</p>
  <div class="seg" role="tablist">${[['itens','Itens'],['wp','W-Engines'],['dd','Drive Discs']].map(([k,l])=>`<button data-zsub="${k}" aria-pressed="${V.sub===k}">${l}</button>`).join('')}</div>
  <div class="tools sinv-tools"><input id="zinv-q" type="search" placeholder="Buscar" value="${esc(V.q)}" aria-label="Buscar">
  ${V.sub==='itens'?`<select id="zinv-cat" aria-label="Categoria"><option value="all">Todas as categorias</option>${cats.map(c=>`<option value="${c}" ${V.cat===String(c)?'selected':''}>${esc(CAT[c]||'Outros '+c)}</option>`).join('')}</select>`:''}
  ${V.sub==='wp'?`<select id="zinv-wt" aria-label="Especialidade"><option value="all">Todas as especialidades</option>${Object.entries(WT).map(([k,v])=>`<option value="${k}" ${V.wt===k?'selected':''}>${v}</option>`).join('')}</select>`:''}
  ${V.sub!=='dd'?`<select id="zinv-rar" aria-label="Raridade"><option value="all">Todas as raridades</option>${rs.map(r=>`<option value="${r}" ${V.rar===String(r)?'selected':''}>${r<=4?['','','B','A','S'][r]||r:r}${r<=4?'-Rank':' estrelas'}</option>`).join('')}</select>`:''}
  <label class="sinv-ck"><input type="checkbox" id="zinv-have" ${V.have?'checked':''}> Só o que tenho</label></div>
  <div id="zinv-body">${body(d)}</div></div>`};
const upd=()=>{const el=document.getElementById('zinv-body');if(el&&window.ZZDB)el.innerHTML=body(window.ZZDB.d)};
const rerender=()=>P.render();
document.addEventListener('change',e=>{const t=e.target;if(!t.closest||!t.closest('.zinv'))return;
  if(t.dataset.zq){inv().i[t.dataset.zq]=Math.max(0,parseInt(t.value,10)||0);save();const c=t.closest('.sit');if(c)c.classList.toggle('zero',!inv().i[t.dataset.zq]);return}
  if(t.id==='zinv-cat')V.cat=t.value;else if(t.id==='zinv-rar')V.rar=t.value;else if(t.id==='zinv-wt')V.wt=t.value;else if(t.id==='zinv-have')V.have=t.checked;else return;setTimeout(upd,0)});
document.addEventListener('input',e=>{if(e.target.id==='zinv-q'){V.q=e.target.value;setTimeout(upd,0)}});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.zinv');if(!t)return;
  const s=e.target.closest('[data-zsub]');if(s){V.sub=s.dataset.zsub;V.q='';V.rar='all';V.cat='all';V.wt='all';rerender();return}
  const st=e.target.closest('[data-zstep]');if(st){const id=st.dataset.zstep,v=Math.max(0,(inv().i[id]|0)+(+st.dataset.d)*(e.shiftKey?10:1));inv().i[id]=v;save();const i=document.querySelector(`[data-zq="${id}"]`);if(i)i.value=v;const c=st.closest('.sit');if(c)c.classList.toggle('zero',!v);return}
  const w=e.target.closest('[data-zw]');if(w){const id=w.dataset.zw,z=inv().w;z[id]=z[id]?0:1;if(!z[id])delete z[id];save();upd();return}
  const rf=e.target.closest('[data-zref]');if(rf){const [id,k]=rf.dataset.zref.split(':');inv().w[id]=+k;save();upd();return}
  const d=e.target.closest('[data-zd]');if(d){const id=d.dataset.zd,z=inv().d;z[id]?delete z[id]:z[id]=1;save();upd();return}
},true);
})();

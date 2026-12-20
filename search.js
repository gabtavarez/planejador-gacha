/* Busca global (Ctrl+K ou /): personagens dos 3 jogos e, no Silver Palace, materiais, Motivos, Implements e itens. */
(function(){
const P=window.PG;const {esc}=P;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let idx=null,el=null,sel=0,res=[];
function build(){
  const out=[];
  for(const g of GDATA.games){
    for(const c of g.chars)out.push({k:'char',g,c,t:c.n,s:`${g.short||g.name} · ${c.s||''}`,img:(GICONS[g.id]||{})[c.id]||P.CARDIMG(g,c),q:norm(c.n+' '+(c.s||'')+' '+g.name)});
  }
  const d=window.GDB&&GDB.sp;
  if(d){const KT={'Enhancement Materials':'Material','Other Materials':'Material','Motives':'Motive','Epiphanies':'Epifania','Sets de Implements':'Implement','Consumables':'Consumível','Valuables':'Valioso','Currency':'Moeda'};
    for(const i of d.items){if(i[2]==='Outros'||i[2]==='Commissions')continue;out.push({k:i[2]==='Motives'?'mot':/^215/.test(i[0])?'cat':'item',t:i[1],s:`Silver Palace · ${KT[i[2]]||i[2]}${i[5]?' · '+i[5].split(',')[0]:''}`,img:d.icons[i[0]]||'',id:i[0],mat:!!d.mat[i[0]],r:i[3],q:norm(i[1]+' '+(/^215/.test(i[0])&&window.ptn?ptn('cat',i[1]):'')+' '+(KT[i[2]]||i[2])),pt:/^215/.test(i[0])&&window.ptn?ptn('cat',i[1]):''})}}
  return out;
}
function score(x,q){const i=x.q.indexOf(q);if(i<0)return -1;return (i===0?100:x.q.includes(' '+q)?60:20)-x.t.length*.1+(x.k==='char'?15:0)}
function search(q){q=norm(q).trim();if(!idx)idx=build();
  if(!q){const g=P.gameById(P.st().game);return idx.filter(x=>x.k==='char'&&g&&x.g.id===g.id).slice(0,8)}
  return idx.map(x=>[score(x,q),x]).filter(a=>a[0]>=0).sort((a,b)=>b[0]-a[0]).slice(0,24).map(a=>a[1])}
function row(x,i){return `<li role="option" id="sr-${i}" aria-selected="${i===sel}" data-sri="${i}">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:'<span class="sr-ph"></span>'}<span class="sr-t"><b>${esc(x.pt&&x.pt!==x.t?x.pt+' ('+x.t+')':x.t)}</b><em>${esc(x.s)}</em></span><span class="sr-k">${x.k==='char'?'Personagem':x.k==='mot'?'Motive':x.k==='cat'?'Catalisador':x.mat?'Inventário':'Itens'}</span></li>`}
function draw(){const ul=el.querySelector('ul');res=search(el.querySelector('input').value);sel=Math.min(sel,Math.max(0,res.length-1));
  ul.innerHTML=res.length?res.map(row).join(''):'<li class="sr-none">Nada encontrado. Tente o nome em inglês, como no jogo.</li>';
  el.querySelector('input').setAttribute('aria-activedescendant',res.length?'sr-'+sel:'');
  ul.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})}
function open(){if(!el){el=document.createElement('div');el.className='srch';el.innerHTML=`<div class="srch-box" role="dialog" aria-modal="true" aria-label="Buscar"><input type="search" placeholder="Buscar personagem, material, Motive…" role="combobox" aria-expanded="true" aria-controls="sr-list" autocomplete="off"><ul id="sr-list" role="listbox"></ul><p class="srch-ft"><kbd>↑</kbd><kbd>↓</kbd> navegar · <kbd>Enter</kbd> abrir · <kbd>Esc</kbd> fechar</p></div>`;document.body.appendChild(el);
    const inp=el.querySelector('input');inp.addEventListener('input',()=>{sel=0;draw()});
    inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(res.length-1,sel+1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);draw();e.preventDefault()}else if(e.key==='Enter'){go(res[sel])}else if(e.key==='Escape'){close();e.stopPropagation()}});
    el.addEventListener('click',e=>{const li=e.target.closest('[data-sri]');if(li)go(res[+li.dataset.sri]);else if(e.target===el)close()})}
  el.hidden=false;const inp=el.querySelector('input');inp.value='';sel=0;draw();setTimeout(()=>inp.focus(),0)}
function close(){if(el)el.hidden=true}
function go(x){if(!x)return;close();document.querySelector('#spp [data-spclose]')?.click();P.closeModal&&P.closeModal();const st=P.st();
  if(x.k==='char'){if(st.game!==x.g.id){st.game=x.g.id;P.save();P.render()}P.openFicha(x.g.id,x.c.id);return}
  if(x.k==='mot'&&window.openMotive){openMotive(x.t);return}
  if(x.k==='cat'&&window.openCatalyst){openCatalyst(x.t);return}
  st.game='sp';
  if(x.mat&&window.spInvSearch){window.spInvSearch(x.t);st.tab='inv';P.save();P.render()}else P.goItems(x.t)}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'||e.key==='/'&&!e.target.matches('input,textarea,select,[contenteditable]')){e.preventDefault();open()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-search]'))open()});
window.PGSearch={open,reset:()=>{idx=null}};
})();

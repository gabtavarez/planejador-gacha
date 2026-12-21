/* Silver Palace: aba Inventário (grade de materiais, editável, estilo Seelie). */
(function(){
const P=window.PG;const {esc,save,gameById}=P;
const nf=n=>(+n||0).toLocaleString('pt-BR');
const CATS={'Enhancement Materials':'Aprimoramento','Other Materials':'Outros'};
const V={q:'',cat:'all',rar:'all',need:false,have:false,sort:'rar'};
const DB=()=>window.GDB&&GDB.sp;
const inv=()=>{const st=P.st();st.inv=st.inv||{};st.inv.sp=st.inv.sp||{};return st.inv.sp};
const acc=()=>{const a=window.spAcc&&window.spAcc();return a||{}};
function qtyOf(id){const i=inv(),a=acc();if(id==='1')return i['1']!=null?i['1']:(a.oz||0);return i[id]||0}
function setQty(id,v){v=Math.max(0,Math.min(99999999,v|0));inv()[id]=v;if(id==='1'&&window.spAcc)window.spAcc().oz=v;save()}
window.spInvSearch=q=>{V.q=String(q||'');V.need=false;V.have=false;V.cat='all';V.rar='all'};
function need(g){return P.needs?P.needs(g):{}}

function tile(id,d,nd){
  const m=d.mat[id],have=qtyOf(id),n=nd[id]||0,miss=Math.max(0,n-have);
  return `<div class="sit r${m[1]} ${n&&miss?'low':''} ${have?'':'zero'}" data-sit="${id}">
    <span class="sit-i">${d.icons[id]?`<img src="${d.icons[id]}" alt="" loading="lazy">`:''}</span>
    <span class="sit-n" title="${esc(m[0])}">${esc(m[0])}</span>
    <span class="sit-q"><button type="button" data-isstep="${id}" data-d="-1" aria-label="${esc(m[0])}: diminuir">−</button><input type="number" min="0" inputmode="numeric" data-isq="${id}" value="${have}" aria-label="Quantidade de ${esc(m[0])}"><button type="button" data-isstep="${id}" data-d="1" aria-label="${esc(m[0])}: aumentar">+</button></span>
    <span class="sit-d ${n?(miss?'bad':'ok'):'mut'}">${n?(miss?`faltam ${nf(miss)} de ${nf(n)}`:`✓ plano: ${nf(n)}`):'fora do plano'}</span></div>`;
}
function grid(g){
  const d=DB(),nd=need(g);
  let ids=Object.keys(d.mat).filter(id=>id!=='1'&&d.icons[id]);
  const q=V.q.trim().toLowerCase();
  ids=ids.filter(id=>{const m=d.mat[id];
    if(q&&!m[0].toLowerCase().includes(q))return false;
    if(V.cat!=='all'&&m[2]!==V.cat)return false;
    if(V.rar!=='all'&&String(m[1])!==V.rar)return false;
    if(V.need&&!((nd[id]||0)>qtyOf(id)))return false;
    if(V.have&&!qtyOf(id))return false;return true});
  const miss=id=>Math.max(0,(nd[id]||0)-qtyOf(id));
  ids.sort((a,b)=>V.sort==='nome'?d.mat[a][0].localeCompare(d.mat[b][0]):V.sort==='falta'?miss(b)-miss(a)||d.mat[b][1]-d.mat[a][1]:d.mat[b][1]-d.mat[a][1]||d.mat[a][0].localeCompare(d.mat[b][0]));
  const all=Object.keys(d.mat).filter(id=>id!=='1'&&d.icons[id]);
  const withQ=all.filter(id=>qtyOf(id)>0).length,short=all.filter(id=>miss(id)>0).length;
  return `<p class="mut sinv-sum">${nf(ids.length)} de ${all.length} materiais · ${withQ} com estoque · <b class="${short?'bad':'ok'}">${short} faltando pro plano</b></p>
  ${ids.length?`<div class="sinv-grid">${ids.map(id=>tile(id,d,nd)).join('')}</div>`:'<p class="mut">Nenhum material com esses filtros.</p>'}`;
}
function res(g){
  const d=DB(),nd=need(g),a=acc(),oz=qtyOf('1'),n=nd['1']||0;
  const r=(key,label,val,note)=>`<label class="sres2"><span>${label}</span><input type="number" min="0" inputmode="numeric" data-isr="${key}" value="${val}" aria-label="${label}">${note?`<em class="${note[0]}">${note[1]}</em>`:''}</label>`;
  return `<div class="sinv-res">
    <label class="sres2"><span class="sres-i">${d.icons['1']?`<img src="${d.icons['1']}" alt="">`:''}Ounce</span><input type="number" min="0" inputmode="numeric" data-isq="1" value="${oz}" aria-label="Ounce"><em class="${n?(oz>=n?'ok':'bad'):'mut'}">${n?(oz>=n?`✓ plano: ${nf(n)}`:`faltam ${nf(n-oz)} de ${nf(n)}`):'fora do plano'}</em></label>
    ${r('stab','Estabilizadores',a.stab||0,['mut','60 Vitalidade cada'])}
    ${r('crystal','Cristal de Reator',a.crystal==null?0:a.crystal,['mut','moeda de pull'])}
  </div>`;
}
/* Livros de EXP (INS por cópia: I 2.000, II 5.000, III 10.000, IV 20.000) */
const BOOKS=[['11201001','Volume I',2000],['11201002','Volume II',5000],['11201003','Volume III',10000],['11201004','Volume IV',20000]];
const insTotal=()=>BOOKS.reduce((s,[id,,v])=>s+qtyOf(id)*v,0);
/* Marcadores (EXP de Motive): Papel 1.600, Aço 4.000, Ouro 8.000, Cristal 16.000 */
const MARKS=[['12220001','Papel',1600],['12230001','Aço',4000],['12240001','Ouro',8000],['12250001','Cristal',16000]];
const motExpTotal=()=>MARKS.reduce((s,[id,,v])=>s+qtyOf(id)*v,0);
window.spMotExpTotal=motExpTotal;
window.spInsTotal=insTotal;
function books(){
  const d=DB();
  return `<div class="sbooks"><h3>Livros de EXP <small class="mut">A Ciência de Todas as Coisas</small></h3><div class="sbooks-g">${BOOKS.map(([id,n,v])=>`<label class="sres2"><span class="sres-i">${d.icons[id]?`<img src="${d.icons[id]}" alt="">`:''}${n} <small class="mut">${nf(v)} INS</small></span><input type="number" min="0" inputmode="numeric" data-isq="${id}" value="${qtyOf(id)}" aria-label="Livros ${n}"></label>`).join('')}</div>
  <p class="mut small" id="sbooks-t">Total: <b>${nf(insTotal())} INS</b>. O Meu plano usa isso pra saber se ainda vale farmar Combat Training.</p>
  <h3 style="margin-top:12px">Marcadores (EXP de Motive)</h3><div class="sbooks-g">${MARKS.map(([id,n,v])=>`<label class="sres2"><span class="sres-i">${d.icons[id]?`<img src="${d.icons[id]}" alt="">`:''}${n} <small class="mut">${nf(v)} EXP</small></span><input type="number" min="0" inputmode="numeric" data-isq="${id}" value="${qtyOf(id)}" aria-label="Marcadores ${n}"></label>`).join('')}</div>
  <p class="mut small" id="smarks-t">Total: <b>${nf(motExpTotal())} EXP de Motive</b>.</p></div>`;
}
/* Colar lista de texto ("Nome 30; Outro 12" ou uma por linha) no Inventário */
window.spPasteList=function(tx){
  const d=DB();if(!d)return false;
  const byName={};for(const i of d.items){if(i[1])byName[i[1].toLowerCase()]=i[0]}
  for(const [en,pt] of Object.entries((window.PTN&&PTN.cat)||{})){const id=byName[en.toLowerCase()];if(id)byName[pt.toLowerCase()]=id}
  byName['ounce']='1';
  const parts=tx.replace(/^.*?:\s*(?=[^:]*\d)/s,m=>/invent/i.test(m)?'':m).split(/[;\n]+/).map(x=>x.trim()).filter(Boolean);
  let ok=0,miss=[];
  for(const p of parts){const m=p.match(/^(.+?)[\s:x×]*([\d.,]+)\s*$/i);if(!m)continue;
    const name=m[1].replace(/[:\-–]+$/,'').trim().toLowerCase(),q=parseInt(m[2].replace(/[.,]/g,''),10);
    const id=byName[name];if(id&&!isNaN(q)){setQty(id,q);ok++}else miss.push(m[1].trim())}
  if(!ok)return false;
  P.render();const el=document.getElementById('sinv-msg');
  setTimeout(()=>{const box=document.querySelector('.sinv-paste');if(box)box.textContent=`${ok} itens atualizados${miss.length?`; não reconheci: ${miss.slice(0,6).join(', ')}${miss.length>6?'…':''}`:''}.`},50);
  return true;
};
window.spInvView=function(g){
  const d=DB();if(!d)return '<p class="mut">Banco de itens indisponível.</p>';
  const rs=[...new Set(Object.values(d.mat).map(m=>m[1]))].sort((a,b)=>b-a);
  return `<div class="sinv">
  <p class="lead">Seus materiais do Silver Palace. Edite a quantidade direto no card; a linha embaixo mostra o que o seu Planejador ainda pede.</p>
  ${P.viewScan?P.viewScan(g):''}
  <p class="sinv-paste mut small">Ctrl+V aqui também aceita uma lista de texto, como "Embryo in a Bottle 4; Can Conch 59" (um por linha ou separado por ponto e vírgula).</p>
  <div id="sinv-res">${res(g)}</div>
  ${books()}
  ${window.spFarmView?`<details class="farm-d" open><summary>Rota de farm</summary>${window.spFarmView(g)}</details>`:''}
  ${window.spImpFarmView?`<details class="farm-d"><summary>Onde farmar Implements</summary>${window.spImpFarmView(g)}</details>`:''}
  <div class="tools sinv-tools"><input id="sinv-q" type="search" placeholder="Buscar material" value="${esc(V.q)}" aria-label="Buscar material">
   <select id="sinv-cat" aria-label="Categoria"><option value="all">Todas as categorias</option>${Object.entries(CATS).map(([k,v])=>`<option value="${k}" ${V.cat===k?'selected':''}>${v}</option>`).join('')}</select>
   <select id="sinv-rar" aria-label="Raridade"><option value="all">Todas as raridades</option>${rs.map(r=>`<option value="${r}" ${V.rar===String(r)?'selected':''}>${r} estrelas</option>`).join('')}</select>
   <select id="sinv-sort" aria-label="Ordenar"><option value="rar" ${V.sort==='rar'?'selected':''}>Por raridade</option><option value="nome" ${V.sort==='nome'?'selected':''}>Por nome</option><option value="falta" ${V.sort==='falta'?'selected':''}>Mais faltando primeiro</option></select>
   <label class="sinv-ck"><input type="checkbox" id="sinv-need" ${V.need?'checked':''}> Só o que falta</label>
   <label class="sinv-ck"><input type="checkbox" id="sinv-have" ${V.have?'checked':''}> Só o que tenho</label></div>
  <div id="sinv-grid">${grid(g)}</div></div>`;
};

function upd(){const g=gameById('sp');const el=document.getElementById('sinv-grid');if(el)el.innerHTML=grid(g)}
function ozUpd(){const g=gameById('sp'),n=need(g)['1']||0,oz=qtyOf('1'),em=document.querySelector('[data-isq="1"]');if(!em)return;const e=em.parentNode.querySelector('em');if(e){e.className=n?(oz>=n?'ok':'bad'):'mut';e.textContent=n?(oz>=n?'✓ plano: '+nf(n):'faltam '+nf(n-oz)+' de '+nf(n)):'fora do plano'}}
function tileUpd(id){ // atualiza só o card editado (mantém o foco)
  const g=gameById('sp'),d=DB(),t=document.querySelector(`[data-sit="${id}"]`);if(!t)return setTimeout(upd,0);
  const tmp=document.createElement('div');tmp.innerHTML=tile(id,d,need(g));const nt=tmp.firstElementChild;
  t.className=nt.className;t.querySelector('.sit-d').outerHTML=nt.querySelector('.sit-d').outerHTML;
  const inp=t.querySelector('input');if(inp&&document.activeElement!==inp)inp.value=qtyOf(id);
  const s=document.querySelector('.sinv-sum');if(s){const d2=document.createElement('div');d2.innerHTML=grid(g);const ns=d2.querySelector('.sinv-sum');if(ns)s.innerHTML=ns.innerHTML}
}
document.addEventListener('change',e=>{
  const t=e.target;if(!t.closest||!t.closest('.sinv'))return;
  if(t.dataset.isq){setQty(t.dataset.isq,parseInt(t.value,10)||0);if(t.dataset.isq==='1')ozUpd();else if(/^112010/.test(t.dataset.isq)){const e=document.getElementById('sbooks-t');if(e)e.querySelector('b').textContent=nf(insTotal())+' INS'}else if(/^122[2-5]0001$/.test(t.dataset.isq)){const e=document.getElementById('smarks-t');if(e)e.querySelector('b').textContent=nf(motExpTotal())+' EXP de Motive'}else tileUpd(t.dataset.isq);return}
  if(t.dataset.isr){const a=window.spAcc();a[t.dataset.isr]=Math.max(0,parseInt(t.value,10)||0);save();return}
  if(t.id==='sinv-cat')V.cat=t.value;else if(t.id==='sinv-rar')V.rar=t.value;else if(t.id==='sinv-sort')V.sort=t.value;else if(t.id==='sinv-need')V.need=t.checked;else if(t.id==='sinv-have')V.have=t.checked;else return;
  setTimeout(upd,0);
});
document.addEventListener('input',e=>{if(e.target.id==='sinv-q'){V.q=e.target.value;setTimeout(upd,0)}});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-isstep]');if(!b)return;
  const id=b.dataset.isstep,mult=e.shiftKey?10:1;setQty(id,qtyOf(id)+(+b.dataset.d)*mult);
  const inp=document.querySelector(`[data-isq="${id}"]`);if(inp)inp.value=qtyOf(id);tileUpd(id);
},true);
})();

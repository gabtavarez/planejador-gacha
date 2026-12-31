// Movimento: entrada de telas (só quando jogo/aba muda), ondinha nos botões, pulo ao marcar personagem.
(()=>{
const app=document.getElementById('app');if(!app)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let last='',t=0;
const view=()=>{try{const s=PG.getState();return s.game+'|'+s.tab}catch(e){return ''}};
function stagger(sel,cls,cap){let i=0;app.querySelectorAll(sel).forEach(el=>{if(cls)el.classList.add(cls);el.style.setProperty('--i',Math.min(i++,cap))})}
function go(){
  const k=view();if(!k||k===last)return;last=k;if(calm)return;
  stagger('.rail .pgme, .rail .srch-btn, .rail .gbtn, .rail .gcur, .rail .nav button','',14);
  stagger('.page>*','',7);
  stagger('.page .gc, .page .team, .page .acct, .page .bc, .page .rc, .page .evc','fx-it',22);
  app.classList.add('fx-go');clearTimeout(t);t=setTimeout(()=>app.classList.remove('fx-go'),1500);
}
new MutationObserver(go).observe(app,{childList:true});
go();
// ondinha
document.addEventListener('pointerdown',e=>{
  if(calm)return;const b=e.target.closest('.btn,.seg button,.pgme,.srch-btn,.gbtn,.nav button,[data-ch]');if(!b)return;
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,s=document.createElement('span');
  s.className='fx-rip';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  b.appendChild(s);setTimeout(()=>s.remove(),650);
},true);
// pulo no card marcado
document.addEventListener('click',e=>{
  if(calm)return;const c=e.target.closest('.gc[data-id]');if(!c)return;const id=c.dataset.id;
  setTimeout(()=>{const n=app.querySelector(`.gc[data-id="${CSS.escape(id)}"]`);if(n){n.classList.add('fx-pop');setTimeout(()=>n.classList.remove('fx-pop'),450)}},0);
},true);
})();
// teclado no celular: sem zoom do iOS e o campo focado sempre visível
(function(){
  const vv=window.visualViewport;if(!vv)return;
  let box=null;
  const fixedAnc=el=>{for(let e=el.parentElement;e&&e!==document.body;e=e.parentElement){if(getComputedStyle(e).position==='fixed')return e}return null};
  const fit=()=>{if(!box)return;box.style.top=vv.offsetTop+'px';box.style.height=vv.height+'px';box.style.bottom='auto'};
  const reset=()=>{if(!box)return;box.style.top=box.style.height=box.style.bottom='';box=null};
  document.addEventListener('focusin',e=>{
    const t=e.target;if(!t.matches||!t.matches('input[type=number],input[type=text],input[type=search],textarea'))return;
    box=fixedAnc(t);fit();
    setTimeout(()=>{fit();try{t.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}},320);
  });
  document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement||!document.activeElement.matches('input,textarea'))reset()},120));
  vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);
})();

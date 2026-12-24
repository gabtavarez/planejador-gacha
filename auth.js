// Conta opcional: login com Google (Firebase) + sincronização dos dados no Firestore.
// Sem login, tudo continua salvo só neste navegador.
(()=>{
const C=window.PG_AUTH||{};
const ON=!!(C.firebase&&C.firebase.apiKey);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let sb=null,user=null,timer=0,lastHash='',pulling=false,status='',ready=false;
const hashOf=st=>{try{const{tab,game,upd,...r}=st;return JSON.stringify(r)}catch(e){return ''}};
const isEmpty=st=>!st||!Object.values(st.own||{}).some(a=>a&&a.length)&&!['inv','bdone','plan','ecos'].some(k=>st[k]&&Object.keys(st[k]).length);
const PG=()=>window.PG;

const dprof=()=>{try{return JSON.parse(localStorage.getItem('pg-dprof')||'{}')}catch(e){return{}}};
const mapUser=u=>{const d=String(u.uid).startsWith('discord:');const p=d?dprof():{};return{id:u.uid,email:u.email,user_metadata:{full_name:d?p.name:u.displayName,avatar_url:d?p.av:u.photoURL},app_metadata:{provider:d?'discord':'google'}}};
let pending=false;
async function client(){
  if(sb)return sb;
  const base='https://www.gstatic.com/firebasejs/10.12.2/';
  const load=src=>new Promise((ok,err)=>{const e=document.createElement('script');e.src=base+src;e.onload=ok;e.onerror=()=>err(new Error('Não consegui carregar o serviço de login. Verifique a conexão.'));document.head.appendChild(e)});
  if(!window.firebase){await load('firebase-app-compat.js');await Promise.all([load('firebase-auth-compat.js'),load('firebase-firestore-compat.js')])}
  if(!firebase.apps.length)firebase.initializeApp(C.firebase);
  sb={auth:firebase.auth(),db:firebase.firestore()};
  sb.auth.onAuthStateChanged(u=>{
    const was=!!user;user=u?mapUser(u):null;refreshChips();
    if(user&&!was&&pending){pending=false;setTimeout(pull,0)}
    if(!user&&was){status='';refreshChips()}
  });
  return sb;
}
const meta=u=>{const m=(u&&u.user_metadata)||{};return{name:m.full_name||m.name||m.user_name||m.custom_claims?.global_name||(u&&u.email||'').split('@')[0]||'Conta',avatar:m.avatar_url||m.picture||'',prov:(u&&u.app_metadata&&u.app_metadata.provider)||''}};

function chip(){
  if(user){const m=meta(user);return `<button class="pgme on" data-me type="button" title="Minha conta"><span class="mav">${m.avatar?`<img src="${esc(m.avatar)}" alt="" referrerpolicy="no-referrer">`:esc(m.name[0]||'?').toUpperCase()}</span><span class="rl mn"><b>${esc(m.name)}</b><small>${esc(status||'Sincronizado')}</small></span></button>`}
  return `<button class="pgme" data-me type="button" title="Entrar ou criar conta"><span class="mav"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg></span><span class="rl mn"><b>Entrar</b><small>Salvar na nuvem</small></span></button>`;
}
function refreshChips(){
  document.querySelectorAll(".pgme").forEach(b=>{const t=document.createElement('div');t.innerHTML=chip();b.replaceWith(t.firstChild)});
  const d=document.getElementById('pg-acct');if(d&&!d.hidden)draw();
}

// ---------- janela da conta ----------
const GI='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8a6 6 0 0 1 0-12c1.9 0 3.1.8 3.8 1.5l2.6-2.5A9.6 9.6 0 0 0 12 2.3a9.7 9.7 0 1 0 0 19.4c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-2z"/></svg>';
const DI='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#fff" d="M19.3 5.4A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.4C2 9.3 1.3 13.1 1.6 16.8a16.7 16.7 0 0 0 5 2.5l1.1-1.7c-.6-.2-1.2-.5-1.700-.9l.4-.3a11.900 11.900 0 0 0 10.200 0l.4.3c-.5.4-1.100.7-1.700.9l1.100 1.700a16.600 16.600 0 0 0 5-2.500c.4-4.300-.7-8.100-3.100-11.400zM8.700 14.500c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2zm6.600 0c-1 0-1.800-.9-1.800-2s.8-2 1.800-2 1.800.9 1.800 2-.8 2-1.800 2z"/></svg>';
function shell(){
  let d=document.getElementById('pg-acct');
  if(!d){d=document.createElement('div');d.id='pg-acct';d.hidden=true;d.innerHTML='<div class="mbg" data-acx></div><div class="mbox acbox" role="dialog" aria-modal="true" aria-label="Minha conta"><button class="mx" data-acx aria-label="Fechar">×</button><div class="mc"></div></div>';document.body.appendChild(d);
    d.addEventListener('click',e=>{
      if(e.target.closest('[data-acx]')){close();return}
      const p=e.target.closest('[data-prov]');if(p){login(p.dataset.prov);return}
      if(e.target.closest('[data-out]')){logout();return}
      if(e.target.closest('[data-sync]')){push(true);return}
      if(e.target.closest('[data-pull]')){pull(true);return}
      if(e.target.closest('[data-wipe]')){wipe();return}
      if(e.target.closest('[data-wipecloud]')){wipeCloud();return}
      if(e.target.closest('[data-exp]')){close();document.querySelector('[data-export]')&&document.querySelector('[data-export]').click();return}
      if(e.target.closest('[data-imp]')){close();document.querySelector('[data-import]')&&document.querySelector('[data-import]').click();return}
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!d.hidden)close()});
  }
  return d;
}
function draw(msg){
  const d=shell(),mc=d.querySelector('.mc');
  const st=PG()&&PG().getState?PG().getState():{};
  const n=Object.values(st.own||{}).reduce((a,b)=>a+(b?b.length:0),0);
  let h;
  if(user){
    const m=meta(user);
    h=`<div class="acp"><span class="mav lg">${m.avatar?`<img src="${esc(m.avatar)}" alt="" referrerpolicy="no-referrer">`:esc(m.name[0]||'?').toUpperCase()}</span><div><h2>${esc(m.name)}</h2><p class="mut">${esc(user.email||'')}${m.prov?` · via ${esc(m.prov[0].toUpperCase()+m.prov.slice(1))}`:''}</p></div></div>
    <p class="acs ${status.startsWith('Erro')?'err':''}"><i></i><span>${esc(status||'Sincronizado')}</span></p>
    <div class="acl">
      <button class="btn" data-sync type="button">Salvar agora na nuvem</button>
      <button class="btn ghost" data-pull type="button">Baixar da nuvem</button>
      <button class="btn ghost" data-exp type="button">Exportar dados</button>
      <button class="btn ghost" data-imp type="button">Importar dados</button>
    </div>
    <h3>Zona de risco</h3>
    <div class="acl">
      <button class="btn ghost warn" data-wipe type="button">Zerar este navegador</button>
      <button class="btn ghost warn" data-wipecloud type="button">Apagar da nuvem</button>
    </div>
    <p class="mut sm">Seus dados ficam neste navegador e uma cópia fica na sua conta. Você pode entrar de outro aparelho e continuar de onde parou.</p>
    <div class="acl end"><button class="btn ghost" data-out type="button">Sair da conta</button></div>`;
  }else{
    h=`<h2>Minha conta</h2>
    <p class="mut">Sem conta, tudo fica salvo só neste navegador. Entre pra guardar uma cópia e abrir o planejador em outro aparelho.</p>
    ${ON?`<div class="acl col"><button class="btn prov g" data-prov="google" type="button">${GI}<span>Continuar com Google</span></button>${C.discordClientId?`<button class="btn prov d" data-prov="discord" type="button">${DI}<span>Continuar com Discord</span></button>`:''}</div>`:
    `<div class="acl col"><button class="btn prov g" type="button" disabled>${GI}<span>Continuar com Google</span></button></div><p class="acs"><i style="background:var(--mut)"></i><span>Login em breve. Por enquanto seus dados ficam só neste navegador.</span></p>`}
    <p class="mut sm">${n?`Hoje há ${n} personagens marcados neste navegador. Eles vão pra sua conta quando você entrar.`:'Este navegador está zerado.'}</p>
    <div class="acl"><button class="btn ghost" data-exp type="button">Exportar dados</button><button class="btn ghost" data-imp type="button">Importar dados</button><button class="btn ghost warn" data-wipe type="button">Zerar este navegador</button></div>`;
  }
  mc.innerHTML=(msg?`<p class="acs err"><i></i><span>${esc(msg)}</span></p>`:'')+h;
}
function open(){const d=shell();draw();d.hidden=false;document.body.style.overflow='hidden';requestAnimationFrame(()=>d.classList.add('in'));const x=d.querySelector('.mx');x&&x.focus()}
function close(){const d=document.getElementById('pg-acct');if(d){d.classList.remove('in');d.hidden=true;document.body.style.overflow=''}}

// ---------- login ----------
async function login(provider){
  try{
    if(provider==='discord'){
      const cid=C.discordClientId;if(!cid){draw('Login com Discord ainda não configurado.');return}
      const st=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
      document.cookie='pg_ds='+st+'; Path=/; Max-Age=600; SameSite=Lax; Secure';
      try{localStorage.setItem('pg-auth-on','1')}catch(e){}
      location.href='https://discord.com/oauth2/authorize?client_id='+cid+'&response_type=code&scope=identify&redirect_uri='+encodeURIComponent(location.origin+'/api/discord')+'&state='+st;
      return;
    }
    const c=await client();pending=true;try{localStorage.setItem('pg-auth-on','1')}catch(e){}
    const p=new firebase.auth.GoogleAuthProvider();
    try{await c.auth.signInWithPopup(p)}catch(e){
      if(e&&(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment')){await c.auth.signInWithRedirect(p);return}
      if(e&&(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')){pending=false;return}
      throw e;
    }
  }catch(e){pending=false;draw(String(e.message||e))}
}
async function logout(){
  try{const c=await client();await c.auth.signOut()}catch(e){}
  try{localStorage.removeItem('pg-auth-on')}catch(e){}
  user=null;status='';refreshChips();draw();PG()&&PG().toast('Você saiu. Os dados continuam neste navegador.');
}
async function wipe(){
  if(!confirm('Zerar tudo neste navegador? Marcações, planos e inventário serão apagados daqui.'+(user?' A cópia na nuvem não muda.':'')))return;
  PG().setState(null);lastHash=hashOf(PG().getState());close();PG().toast('Navegador zerado.');
}
async function wipeCloud(){
  if(!confirm('Apagar sua cópia na nuvem? Os dados deste navegador continuam aqui.'))return;
  try{const c=await client();await c.db.collection('pg_saves').doc(user.id).delete();status='Nuvem apagada';refreshChips();draw();PG().toast('Cópia da nuvem apagada.')}catch(e){status='Erro: '+(e.message||e);draw()}
}

// ---------- sincronização ----------
function changed(st){
  if(!user||pulling||!ready)return;
  const h=hashOf(st);if(h===lastHash)return;
  st.upd=Date.now();lastHash=h;status='Salvando…';refreshChips();
  clearTimeout(timer);timer=setTimeout(()=>push(false),1800);
}
async function push(manual){
  timer=0;if(!user)return;
  try{
    const c=await client(),st=PG().getState();
    await c.db.collection('pg_saves').doc(user.id).set({json:JSON.stringify(st),updated:firebase.firestore.FieldValue.serverTimestamp()});
    lastHash=hashOf(st);status='Salvo '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
    if(manual)PG().toast('Salvo na nuvem.');
  }catch(e){status='Erro: '+(e.message||e)}
  refreshChips();
}
async function pull(manual){
  if(!user||pulling)return;
  pulling=true;
  try{
    const c=await client(),st=PG().getState();
    const snap=await c.db.collection('pg_saves').doc(user.id).get();
    const raw=snap.exists?snap.data():null;
    let data=null;if(raw&&raw.json){try{data={data:JSON.parse(raw.json),updated_at:raw.updated&&raw.updated.toDate?raw.updated.toDate().toISOString():''}}catch(e){}}
    if(!data||!data.data){ready=true;lastHash='';pulling=false;if(!isEmpty(st))await push(false);else{status='Sincronizado';refreshChips()}return}
    const cloud=data.data;
    if(hashOf(cloud)===hashOf(st)){ready=true;lastHash=hashOf(st);status='Sincronizado';refreshChips();pulling=false;return}
    if(manual==='bg'){if(hashOf(st)===lastHash)apply(cloud,true);pulling=false;return}
    if(isEmpty(st)||manual===true){apply(cloud);pulling=false;return}
    pulling=false;ask(cloud,data.updated_at);return;
  }catch(e){status='Erro: '+(e.message||e)}
  pulling=false;ready=true;refreshChips();
}
function apply(cloud,quiet){
  pulling=true;PG().setState(cloud,true);lastHash=hashOf(PG().getState());pulling=false;ready=true;status='Sincronizado';refreshChips();if(!quiet)PG().toast('Dados da conta carregados.');
}
function ask(cloud,when){
  const at=when?new Date(when).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  PG().modal(`<h2>Sua conta já tem dados</h2><p class="mut">A cópia na nuvem foi salva em ${esc(at)}. Este navegador também tem marcações. Qual você quer manter?</p>
  <div class="acl col"><button class="btn" data-ch="cloud" type="button">Usar os da nuvem</button><button class="btn ghost" data-ch="local" type="button">Manter os deste navegador</button></div>
  <p class="mut sm">A escolha substitui a outra cópia.</p>`);
  const m=document.getElementById('modal');
  m.onclick=e=>{const b=e.target.closest('[data-ch]');if(!b)return;m.onclick=null;PG().closeModal();ready=true;if(b.dataset.ch==='cloud')apply(cloud);else{lastHash='';push(true)}};
}

// ---------- início ----------
async function init(){
  if(!ON){window.addEventListener('pg-ready',()=>refreshChips());return}
  const h=new URLSearchParams(location.hash.slice(1)),q=new URLSearchParams(location.search);
  if(h.get('dtoken')){
    const tok=h.get('dtoken');try{localStorage.setItem('pg-dprof',JSON.stringify({name:h.get('dname')||'Discord',av:h.get('dav')||''}))}catch(e){}
    history.replaceState(null,'',location.pathname);
    try{const c=await client();await c.auth.signInWithCustomToken(tok)}catch(e){pending=false;status='Erro: '+(e.message||e)}
  }else if(q.get('derr')){
    const m=q.get('derr');history.replaceState(null,'',location.pathname);
    setTimeout(()=>{try{PG().toast(m)}catch(e){}},1500);
  }
  let flag=false;try{flag=localStorage.getItem('pg-auth-on')==='1'}catch(e){}
  if(flag){
    try{
      const c=await client();
      const u=await new Promise(r=>{const un=c.auth.onAuthStateChanged(x=>{un();r(x)})});
      if(u){user=mapUser(u);status='Conectando…';refreshChips();await pull()}
      else{try{localStorage.removeItem('pg-auth-on')}catch(e){}ready=true}
    }catch(e){status='Erro: '+(e.message||e);refreshChips()}
  }else ready=true;
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&user&&ready&&!timer)pull('bg')});
}
window.PGAuth={chip,open,close,changed,on:ON,user:()=>user};
window.addEventListener('load',()=>setTimeout(()=>{const t=setInterval(()=>{if(window.PG&&PG().getState){clearInterval(t);init()}},100)},0));
})();

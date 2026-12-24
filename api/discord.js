// Login com Discord: troca o código do OAuth por um token customizado do Firebase.
// Variáveis na Vercel: DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, FIREBASE_SERVICE_ACCOUNT (JSON da conta de serviço).
import crypto from 'node:crypto';
const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
function mint(sa,uid,claims){
  const now=Math.floor(Date.now()/1000);
  const head=b64({alg:'RS256',typ:'JWT'});
  const body=b64({iss:sa.client_email,sub:sa.client_email,aud:'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',iat:now,exp:now+3000,uid,claims});
  const sig=crypto.createSign('RSA-SHA256').update(head+'.'+body).sign(sa.private_key).toString('base64url');
  return head+'.'+body+'.'+sig;
}
export default async function handler(req,res){
  const fail=m=>{res.statusCode=302;res.setHeader('Location','/?derr='+encodeURIComponent(m));res.end()};
  try{
    const{code,state}=req.query||{};
    const ck=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith('pg_ds='));
    if(!code||!state||!ck||ck.slice(6)!==state)return fail('Login cancelado ou expirado. Tente de novo.');
    const id=process.env.DISCORD_CLIENT_ID,sec=process.env.DISCORD_CLIENT_SECRET;
    if(!id||!sec||!process.env.FIREBASE_SERVICE_ACCOUNT)return fail('Login com Discord ainda não configurado.');
    const redirect='https://'+req.headers.host+'/api/discord';
    const tr=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:id,client_secret:sec,grant_type:'authorization_code',code,redirect_uri:redirect})});
    const tk=await tr.json();if(!tk.access_token)return fail('O Discord recusou o login.');
    const u=await (await fetch('https://discord.com/api/users/@me',{headers:{Authorization:'Bearer '+tk.access_token}})).json();
    if(!u.id)return fail('Não consegui ler seu perfil do Discord.');
    const sa=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    const token=mint(sa,'discord:'+u.id,{});
    const name=u.global_name||u.username||'Discord';
    const av=u.avatar?`https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`:'';
    res.statusCode=302;
    res.setHeader('Set-Cookie','pg_ds=; Path=/; Max-Age=0');
    res.setHeader('Location','/#dtoken='+token+'&dname='+encodeURIComponent(name)+'&dav='+encodeURIComponent(av));
    res.end();
  }catch(e){fail('Erro no login com Discord.')}
}

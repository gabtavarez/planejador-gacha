/* Alternar PT-BR / EN. PT é o padrão (textos do site). Em EN: nomes do jogo voltam ao inglês e os textos fixos da interface são traduzidos
   por dicionário (frase exata ou regra). Frases longas/dinâmicas que não estão aqui continuam em português. */
(function(){
let L='pt';try{L=localStorage.getItem('pg-lang')==='en'?'en':'pt'}catch(e){}
window.LANG=L;
document.documentElement.lang=L==='en'?'en':'pt-BR';
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b)return;try{localStorage.setItem('pg-lang',L==='en'?'pt':'en')}catch(_){}location.reload()});
if(L!=='en')return;
window.ptn=(k,n)=>n;window.ptnH=(k,n,esc)=>(esc||(s=>String(s)))(n);
const D={
"Abrir":"Open","Ascensão":"Ascension","Guia de ascensão":"Ascension guide","Buscar":"Search","Buscar nome, elemento ou função":"Search name, element or role",
"Buscar os dados mais recentes":"Fetch the latest data","Atualizar":"Refresh","Conta":"Account","Planejar":"Plan","Consultar":"Browse","Jogo":"Game",
"Meus personagens":"My characters","Meu plano":"My plan","Inventário":"Inventory","Planejador":"Planner","Pulls":"Pulls","Eventos":"Events","Builds":"Builds","Times":"Teams","Banco":"Database",
"Minha conta":"My account","Sua conta":"Your account","Na conta":"In account","Na sua conta":"In your account","Todos os jogos":"All games","Voltar à tela inicial":"Back to start screen",
"Planejador gacha":"Gacha planner","Escolha um jogo pra marcar o elenco, planejar upgrades e decidir os próximos pulls.":"Pick a game to mark your roster, plan upgrades and decide your next pulls.",
"As marcações ficam salvas só neste navegador.":"Your marks are saved only in this browser.","Exportar":"Export","Importar":"Import","Importar do jogo":"Import from game",
"Próximo pull":"Next pull","Próximo pull:":"Next pull:","Nenhum pendente":"None pending","Time principal":"Main team","Completo":"Complete","completo":"complete","Próximos":"Upcoming",
"Próximos resets, todos os jogos":"Upcoming resets, all games","Próximos upgrades":"Next upgrades","Em breve":"Coming soon","em breve":"coming soon","Login de lançamento":"Launch login",
"Todos":"All","Todas as raridades":"All rarities","Todas as categorias":"All categories","Todos os itens":"All items","Todos os catalisadores":"All catalysts","Função":"Role","Filtrar por função":"Filter by role","Filtrar por elemento":"Filter by element",
"Por nome":"By name","Por raridade":"By rarity","Ordem padrão":"Default order","Mais antigos":"Oldest","Mais recentes":"Newest","Mais faltando primeiro":"Most missing first","Só o que falta":"Only what's missing","Só o que tenho":"Only what I have","Só os meus":"Only mine",
"Marcar como meu":"Mark as mine","Tirar da conta":"Remove from account","Tirar do planejador":"Remove from planner","+ Planejador":"+ Planner","✓ No planejador (tirar)":"✓ In planner (remove)","+ Adicionar personagem da conta":"+ Add character from account",
"Copiar resumo da conta":"Copy account summary","Esvaziar planejador":"Clear planner","Nível":"Level","Método":"Method","Padrão":"Basic","Motive":"Motive","Decisão":"Decision","Por quê":"Why","Na sua conta":"In your account",
"Pendências do evento":"Event to-dos","Rota de farm":"Farm route","O que farmar":"What to farm","O que fazer, em ordem":"What to do, in order","Ordem de upgrade":"Upgrade order","Metas de nível":"Level goals","Meta recomendada em todos":"Recommended goal for all",
"Melhor possível (todos)":"Best possible (all)","Materiais pra todas as metas":"Materials for all goals","Estado dos personagens":"Character status","Regras que o plano usa":"Rules the plan uses","Rotação e checagem":"Rotation and checks",
"Calculadora de dano":"Damage calculator","Calculadora de pulls":"Pull calculator","Banners de personagem":"Character banners","Banners de Motive":"Motive banners","Sem banners cadastrados ainda.":"No banners listed yet.",
"O banner já começou":"The banner has already started","tickets do banner limitado":"limited banner tickets","moeda de pull":"pull currency","Contar até":"Count until","Do Crystal atual":"From current Crystal",
"Crystal por dia (diárias)":"Crystal per day (dailies)","Crystal por semana (extras)":"Crystal per week (extras)","Código de resgate:":"Redeem code:","Missões diárias e recursos renovam.":"Daily missions and resources refresh.",
"Ver no Prydwen ↗":"See on Prydwen ↗","ver os recomendados":"see recommended","confira no jogo":"check in game","nenhum":"none","ninguém":"nobody","ninguém da conta":"nobody in your account","Nenhum.":"None.","Não tem":"Doesn't have","não tem":"doesn't have","Não tenho":"I don't have","Não gastar":"Don't spend",
"Com o app":"With the app","Com o que sobrar":"With what's left","Com os que tenho":"With what I have","Você não quer":"You don't want","Equipe o que couber, sem reroll":"Equip what fits, no reroll","Equipamento fica pra depois.":"Gear comes later.",
"Meus catalisadores":"My catalysts","Reputação":"Reputation","Reputação até":"Reputation until","Nível de Crise":"Crisis Level","Livros de EXP":"EXP books","Marcadores (EXP de Motive)":"Markers (Motive EXP)","Cristal de Reator":"Reactor Crystal",
"Sequências (constelações)":"Constellations","Time inteiro no teto":"Whole team at cap","Todos os times que você já monta":"Every team you can already build","Nenhum time completo ainda. Veja a aba Futuro.":"No complete team yet. See the Future tab.",
"Ao marcar, os times se reorganizam sozinhos.":"When you mark, the teams rearrange themselves.","Experimento Mental: nova rotação":"Thought Experiment: new rotation","Sempre disponíveis:":"Always available:","termina em":"ends in",
"Elétrico":"Electric","Físico":"Physical","Éter":"Ether","História":"Story","História principal":"Main story","Dados de":"Data from","Superintendência":"Superintendence",
"Libere a passiva":"Unlock passive","Feito":"Done","Travada: não recomendar subir":"Locked: don't recommend leveling","sem dados do scanner":"no scanner data","fora do plano":"not in plan",
"Arma no nível do personagem":"Weapon at character level","Motive (arma) no nível do personagem":"Motive (weapon) at character level","W-Engine (arma) no nível do personagem":"W-Engine (weapon) at character level","Nível + ascensão":"Level + ascension","Nível + Potential Break (ascensão)":"Level + Potential Break (ascension)",
"EXP de personagem: precisa":"Character EXP: needed","EXP no nível":"EXP at level","EXP atual do nível de Reputação":"Current EXP of Reputation level","Psyche (constelação), Trust (amizade), presentes":"Psyche (constellation), Trust (friendship), gifts",
"Nível de parceiro e Motive até":"Partner level and Motive up to","Skills de dano do DPS e Outro/Intro dos suportes":"DPS damage skills and supports' Outro/Intro","Main stat certo antes de substat":"Right main stat before substats","Só os de missão; set > substat":"Quest ones only; set > substat",
"Tanque em lutas longas":"Tank for long fights","Suporte e linha de frente":"Support and front line","Escudo e buff de time":"Shield and team buff","Burst em área":"AoE burst","Stun de Gelo":"Ice stun","Suporte de Gelo":"Ice support","Suporte de Ruptura":"Rupture support","Suporte de timing":"Timing support","DPS de Ruptura":"Rupture DPS","DPS em área (PvE)":"AoE DPS (PvE)","Times de invocação":"Summon teams",
"Clique num personagem pra editar nível, skills e Motive.":"Click a character to edit level, skills and Motive.","Quantidade de":"Amount of","que tenho":"I have"
};
const R=[[/^Ficha de (.+)$/,'$1 profile'],[/^Abrir (.+)$/,'Open $1'],[/^Tirar (.+) do planejador$/,'Remove $1 from planner'],[/^Quantidade de (.+) que tenho$/,'Amount of $1 I have'],[/^Quantidade de (.+)$/,'Amount of $1'],[/^(.+): nível$/,'$1: level'],[/^(.+) nível exato$/,'$1 exact level'],
[/^(.+): melhor set, no time$/,'$1: best set, in team'],[/^(.+): set alternativo, no time$/,'$1: alternative set, in team'],[/^de (\d+) personagens$/,"of $1 characters"],[/^Time principal:$/,"Main team:"],[/^falta farmar (\d+) de (\d+)$/,"$1 of $2 left to farm"],[/^falta (\d+)$/,"missing $1"],[/^Falta (.+)$/,'Missing $1'],[/^ou (.+)$/,'or $1'],[/^(\d+) de (\d+) personagens na conta$/,'$1 of $2 characters in account'],[/^Sem build publicada ainda: (.+)$/,'No build published yet: $1'],[/^Melhor combinação pra (.+)$/,'Best combination for $1'],[/^combina com (.+)$/,'pairs with $1'],[/^par de (.+)$/,'pair of $1']];
function tr(s){const t=s.trim();if(!t)return s;let o=D[t];if(!o)for(const[r,v]of R){if(r.test(t)){o=t.replace(r,v);break}}return o?s.replace(t,o):s}
const A=['title','aria-label','placeholder'];
function walk(root){
  if(root.nodeType===3){const v=tr(root.nodeValue);if(v!==root.nodeValue)root.nodeValue=v;return}
  if(root.nodeType!==1||/^(SCRIPT|STYLE)$/.test(root.tagName))return;
  A.forEach(a=>{const v=root.getAttribute&&root.getAttribute(a);if(v){const n=tr(v);if(n!==v)root.setAttribute(a,n)}});
  for(const c of root.childNodes)walk(c);
}
let busy=false;
const mo=new MutationObserver(ms=>{if(busy)return;busy=true;try{for(const m of ms){m.addedNodes.forEach(walk);if(m.type==='characterData')walk(m.target)}}finally{busy=false}});
function start(){walk(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true})}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();

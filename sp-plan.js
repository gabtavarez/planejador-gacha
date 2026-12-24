/* Silver Palace: "Meu plano". Estado editável da conta e dos personagens + recomendações de upgrade. */
(function(){
const P=window.PG;
const {esc,elCol,ICON,save,render,gameById}=P;

/* ---------- regras do jogo (apurado no jogo e em guias) ---------- */
const REP_CAP=[20,30,40,50,60,70,80];      // teto de Reputação por Nível de Crise (1..7)
const PARTNER_CAP=[30,40,50,60,70,80,80];  // teto de nível de personagem e Motive por NC
const TEST_NAME=['','Glutton','Rex','Heavy-Clam Class','','','']; // teste de Avanço Mental que abre o NC seguinte
const CT3_XP=150, CT3_VIT=30, STAB_VIT=60, DAILY_XP=1500, DAY_VIT=240;
const repCost=L=>3250+200*(L-35);          // EXP pra sair do nível L de Reputação (aproximação: +200 por nível)
const BREAK_NOTE={30:'18.000 Ounce, 2 Concentrados Retificados do elemento, 5 materiais de coleta e 3 do tier seguinte'};

/* papel de cada personagem no plano: peso de prioridade, tipo e passiva */
const ROLE={
  'Cinderella':{w:6,k:'dps',pas:'Fúria Térmica',pw:10,sk:['bas','ski','ult','tac']},
  'The Detective':{w:6,k:'dps',pas:'Occam\'s Razor',pw:9,sk:['ult','bas','ski','tac']},
  'Tinsley':{w:5,k:'sup',pas:'Collected Findings',pw:6},
  'Captain Kaboom':{w:4,k:'sup',pas:'Repair Toolbox',pw:5},
  'Cynthia II':{w:4,k:'sup',pas:'Toast\'s Lament',pw:2},
  'Susan':{w:3.5,k:'sup',pas:'Map Marker',pw:5},
  'Firtho':{w:3,k:'sup',pas:'Pain Management',pw:7},
  'Feys':{w:2,k:'sup',pas:'Tempo Ocioso',pw:8},
  'Red Rose':{w:5,k:'sup',pas:'',pw:0}
};
const SKN={bas:'Ataque Básico',ski:'Skill',ult:'Ultimate',tac:'Tactical Assault'};
const ELM={'The Detective':'Gravitas','Susan':'Gravitas','Feys':'Gravitas','Captain Kaboom':'Radiatio','Firtho':'Radiatio','Cinderella':'Ignis','Cordelia':'Ignis','Alf':'Ignis','Tinsley':'Alba','Cynthia II':'Alba'};

/* ---------- estado ---------- */
const SEED_CH={
  'Cinderella':{lv:50,cap:50,s:{bas:4,ski:1,ult:1,tac:1},pas:false},
  'The Detective':{lv:50,cap:50,s:{bas:2,ski:5,ult:1,tac:1},pas:true,lock:{ski:true}},
  'Tinsley':{lv:50,cap:50},'Cynthia II':{lv:50,cap:50},'Firtho':{lv:40,cap:40},
  'Captain Kaboom':{lv:30,cap:30},'Susan':{lv:30,cap:30},'Feys':{lv:20,cap:20},
  'Cordelia':{lv:40,cap:40},'Alf':{lv:40,cap:50},'Argos':{lv:20,cap:20},
  'Gucia':{lv:1,cap:20},'Skink':{lv:1,cap:20},'Bentham':{lv:1,cap:20},'Grimm':{lv:1,cap:20},'Lorin':{lv:1,cap:20}
};
function S(){
  const st=P.st();
  if(!st.sp){
    st.sp={acc:{cl:3,rep:36,xp:1745,vit:0,stab:11,oz:1100000},ch:JSON.parse(JSON.stringify(SEED_CH)),team1:['Cinderella','Tinsley','Cynthia II','Firtho'],team2:['The Detective','Captain Kaboom','Susan','Feys'],done:{}};
    save();
  }
  st.sp.done=st.sp.done||{};
  if(!st.sp.seeded){const g=gameById('sp');for(const n in SEED_CH){const c=g&&g.chars.find(x=>x.n===n);if(c&&!st.own.sp.includes(c.id))st.own.sp.push(c.id)}st.sp.seeded=1;save()}
  return st.sp;
}
const rosterOf=g=>g.chars.filter(c=>P.owned(g,c.id));
const chOf=(sp,n)=>sp.ch[n]||(sp.ch[n]={lv:1,cap:20});

/* ---------- motor de recomendações ---------- */
const fmt=n=>Math.round(n).toLocaleString('pt-BR');
function repLeft(acc){
  const cap=REP_CAP[acc.cl-1];let need=0;
  if(acc.rep>=cap)return 0;
  need=repCost(acc.rep)-acc.xp;
  for(let L=acc.rep+1;L<cap;L++)need+=repCost(L);
  return Math.max(0,need);
}
/* ---------- custos reais (banco do jogo) x inventário ---------- */
const DBS=()=>window.GDB&&GDB.sp;
const invS=()=>{const st=P.st();st.inv=st.inv||{};st.inv.sp=st.inv.sp||{};return st.inv.sp};
const have=id=>id==='1'?(invS()['1']!=null?invS()['1']:(S().acc.oz||0)):(invS()[id]||0);
function costOf(act){
  const d=DBS(),cd=d&&d.chars[act.n];if(!cd)return null;const c=chOf(S(),act.n);
  if(act.t==='br'){const e=(cd.bt||[]).find(x=>x[0]===c.cap);return e?e[1]:null}
  if(act.t==='sk'){const nx=((c.s&&c.s[act.k])||1)+1;const e=((cd.sk||{})[act.k]||[]).find(x=>x[0]===nx);return e?e[1]:null}
  return null}
const missingOf=cost=>cost?cost.filter(([id,n])=>have(id)<n):[];
function costHtml(cost){
  const d=DBS();if(!cost||!d)return '';
  return `<div class="spm-cost">${cost.map(([id,n])=>{const m=d.mat[id]||[id,1],h=have(id),ok=h>=n;
    return `<span class="spm-mc ${ok?'ok':'bad'}" title="${esc(m[0])}: você tem ${fmt(h)}, precisa de ${fmt(n)}">${d.icons[id]?`<img src="${d.icons[id]}" alt="" width="20" height="20" loading="lazy">`:''}<b>${fmt(n)}</b><em>${esc(m[0])}</em>${ok?'<i>✓</i>':`<i>falta ${fmt(n-h)}</i>`}</span>`}).join('')}</div>`}
function farmList(pl){
  const d=DBS();if(!d)return '';const need={};
  for(const x of pl)if(x.cost&&x.act&&(x.act.t==='br'||x.act.t==='sk'))for(const [id,n] of x.cost)need[id]=(need[id]||0)+n;
  const miss=Object.entries(need).map(([id,n])=>[id,n,Math.max(0,n-have(id))]).filter(m=>m[2]>0)
    .sort((a,b)=>(a[0]==='1'?-1:b[0]==='1'?1:(d.mat[b[0]]?.[1]||0)-(d.mat[a[0]]?.[1]||0)));
  if(!miss.length)return '';
  const where={};for(const i of d.items)where[i[0]]=i[5]||'';
  return `<section><h2 class="sec">O que farmar</h2><p class="mut">Soma do que as recomendações acima pedem, menos o que você tem no Inventário.</p>
  <ul class="spm-farm">${miss.map(([id,n,f])=>{const m=d.mat[id]||[id,1];return `<li class="r${m[1]}">${d.icons[id]?`<img src="${d.icons[id]}" alt="" width="32" height="32" loading="lazy">`:''}<div><b>${esc(m[0])}</b><span>faltam ${fmt(f)} de ${fmt(n)}</span>${where[id]?`<small>${esc(where[id])}</small>`:''}</div></li>`}).join('')}</ul></section>`}


/* ---------- resumo em texto pra colar no chat ---------- */
const GSL=[['Head','Cabeça'],['Neck','Pescoço'],['Secondary Weapon','Arma sec.'],['Accessory','Acessório']];
function gearText(c,inTeam){               // Implements (por set, com raridade de cada peça) e epifania
  const G=c.gear||{},sl=G.slots||{},by={},miss=[],out=[];
  for(const [k,l] of GSL){const s=sl[k];if(s&&s.r>0)(by[s.s||'sem set']=by[s.s||'sem set']||[]).push(`${l} ${s.r}★`);else miss.push(l)}
  const sets=Object.entries(by).sort((x,y)=>y[1].length-x[1].length);
  if(sets.length)out.push('Implements '+sets.map(([n,p])=>`${n} ${p.length}/4 (${p.join(', ')})`).join(' + ')+(miss.length?`, vazio: ${miss.join(', ')}`:''));
  else if(inTeam)out.push('Implements não registrados');
  if(G.ep&&G.ep.n)out.push(`Epifania ${G.ep.n}${G.ep.r?` ${G.ep.r}★`:''}`);
  return out;
}
window.spSummaryText=g=>summaryText(g);
function summaryText(g){
  const sp=S(),a=sp.acc||{},own=new Set(rosterOf(g).map(c=>c.n)),inv=(P.st().inv||{}).sp||{},d=window.GDB&&GDB.sp;
  const L=[];const date=new Date().toLocaleDateString('pt-BR');
  L.push(`Silver Palace — minha conta (${date})`);
  L.push(`Reputação ${a.rep||'?'} · Nível de Crise ${a.cl||'?'} · Ounce ${fmt(inv['1']!=null?inv['1']:(a.oz||0))} · Reactor Crystal ${fmt(a.crystal||0)} · Vitalidade ${a.vit!=null?a.vit:'?'} · Estabilizadores ${a.stab!=null?a.stab:'?'}`);
  L.push(`Time 1: ${sp.team1.join(', ')}`);L.push(`Time 2: ${sp.team2.join(', ')}`);
  L.push('','Personagens (nível/teto · Motive · skills Básico/Skill/Ultimate/Tactical · passiva · Implements · Epifania):');
  const names=[...new Set([...sp.team1,...sp.team2,...g.chars.map(c=>c.n)])].filter(n=>own.has(n));
  for(const n of names){const c=chOf(sp,n),sk=c.s||{};const gc=g.chars.find(x=>x.n===n);const e=gc?((g.el[gc.e]||[gc.e])[0]+(gc.s?', '+gc.s:'')):'';
    const parts=[`Nv ${c.lv||1}/${c.cap||20}`];
    if(c.mot)parts.push(`Motive ${c.mot} Nv ${c.wp||1}${c.ref?' S'+c.ref:''}`);else if(c.wp)parts.push(`Motive Nv ${c.wp}`);
    parts.push(`skills ${sk.bas||1}/${sk.ski||1}/${sk.ult||1}/${sk.tac||1}`);
    if(c.pas!=null)parts.push(`passiva ${c.pas?'sim':'não'}`);
    parts.push(...gearText(c,sp.team1.includes(n)||sp.team2.includes(n)));
    L.push(`- ${n}${e?' ['+e+']':''}: ${parts.join(' · ')}`)}
  const notOwn=g.chars.filter(c=>!own.has(c.n)&&!c.new).map(c=>c.n);if(notOwn.length)L.push('','Não tenho: '+notOwn.join(', '));
  if(d){const it=Object.entries(inv).filter(([id,v])=>id!=='1'&&v>0&&d.mat[id]).sort((x,y)=>(d.mat[y[0]][1]-d.mat[x[0]][1])||y[1]-x[1]).slice(0,40);
    if(it.length)L.push('','Inventário (materiais):',it.map(([id,v])=>`${d.mat[id][0]} ${fmt(v)}`).join('; '))}
  return L.join('\n');
}
async function copySummary(t,btn){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
  if(ok){const l=btn.querySelector('.bl')||btn,o=l.textContent;l.textContent='Copiado. Cole no chat';btn.classList.add('done');setTimeout(()=>{l.textContent=o;btn.classList.remove('done')},2500)}
  else{const w=document.createElement('textarea');w.value=t;w.style.cssText='position:fixed;inset:10%;z-index:99;width:80%;height:70%';document.body.appendChild(w);w.select();w.addEventListener('blur',()=>w.remove())}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-spcopy]');if(b)copySummary(summaryText(P.gameById('sp')),b);
  const w=e.target.closest('[data-wwcopy]');if(w&&window.wwSummaryText)copySummary(wwSummaryText(P.gameById('wuwa')),w)});

function plan(g){
  const sp=S(),a=sp.acc,cl=Math.min(7,Math.max(1,a.cl|0)),pcap=PARTNER_CAP[cl-1],rcap=REP_CAP[cl-1];
  const out=[];const own=new Set(rosterOf(g).map(c=>c.n));
  const team=[...sp.team1,...sp.team2].filter(n=>own.has(n));
  const push=(pr,tag,title,why,id,act,cost)=>out.push({pr,tag,title,why,id,act,cost});

  // 1) gargalo: Reputação -> Nível de Crise
  const left=repLeft(a);
  // onde gastar Vitalidade: EXP só se alguém do time está abaixo do teto; senão material de skill/Motive/Implements
  const capOf=c=>Math.min(c.cap||1,pcap);   // teto nunca passa do Nível de Crise
  const lowLv=[...sp.team1,...sp.team2].filter(n=>own.has(n)).some(n=>{const c=chOf(sp,n);return (c.lv||1)<capOf(c)});
  const INS=window.spInsTotal?spInsTotal():0;
  const farmExp=lowLv&&INS<200000;          // só manda farmar EXP se falta livro (menos de 200 mil INS em estoque)
  const WHERE=farmExp?'Combat Training III':'material de Método, Motive ou Implements';
  const WHY=farmExp?` Tem gente abaixo do teto e só ${fmt(INS)} INS em livros no Inventário.`:lowLv?` Tem gente abaixo do teto, mas você já tem ${fmt(INS)} INS em livros: use os que tem e gaste a Vitalidade no resto.`:' Todo o time está no teto: livro de EXP sobra até o próximo Nível de Crise, então farme o que destrava skills, Motives e o set de Implements. A Reputação vem do mesmo jeito, por Vitalidade gasta.';
  if(cl<7){
    if(left>0){
      const have=Math.floor((a.vit||0)/CT3_VIT)*CT3_XP+(a.stab||0)*(STAB_VIT/CT3_VIT)*CT3_XP;
      const rest=Math.max(0,left-have),days=Math.ceil(rest/(DAILY_XP+(DAY_VIT/CT3_VIT)*CT3_XP));
      const vit=Math.ceil(left/CT3_XP)*CT3_VIT;
      push(100,'Agora',`Gaste Vitalidade em ${WHERE} até a Reputação ${rcap}`,
        `Faltam ${fmt(left)} EXP pra Reputação ${rcap} (${a.rep}, ${fmt(a.xp)}/${fmt(repCost(a.rep))}). Cada ${CT3_VIT} de Vitalidade gasta dá ${CT3_XP} EXP, ou seja cerca de ${fmt(vit)} Vitalidade. Com a Vitalidade natural e as missões diárias, uns ${Math.max(1,days)} dias.${WHY}`,'rep');
    }else{
      push(110,'Agora',`Faça o teste de Avanço Mental da Reputação ${rcap}`,
        `Reputação no teto. O teste (${TEST_NAME[cl]||'próximo'}) abre o Nível de Crise ${cl+1}: libera nível ${PARTNER_CAP[cl]} nos personagens, Hilbert Glória IV e Skills travadas.`,'test',{t:'cl'});
    }
  }
  // 2) Estabilizadores
  if((a.stab||0)>0&&left>0)push(95,'Agora',`Use os ${a.stab} Estabilizadores em ${WHERE}`,
    `Cada um repõe ${STAB_VIT} Vitalidade (=${fmt(STAB_VIT/CT3_VIT*CT3_XP)} EXP) e expira no reset mensal virando só 1.000 Ounce. Escolha o roxo, nunca o Cristal de Reator dourado (é moeda de pull). Juntos rendem cerca de ${fmt(a.stab*STAB_VIT/CT3_VIT*CT3_XP)} EXP.`,'stab',{t:'stab'});

  // 3) passivas (baratas, buff fixo no time)
  const pas=Object.entries(ROLE).filter(([n,r])=>r.pas&&own.has(n)&&!(sp.ch[n]||{}).pas&&team.includes(n)).sort((x,y)=>y[1].pw-x[1].pw);
  const late=[];
  for(const [i,[n,r]] of pas.entries()){
    if(i>=4){late.push(n+' ('+r.pas+')');continue}
    const why={
      'Fúria Térmica':'Dá ATK em Quenched; é a primeira coisa da Cinderella antes de Métodos.',
      'Tempo Ocioso':'Custa 3.750 Ounce + 3 materiais: +8% ATK do time por 50s e +30% de eficiência de carga da Ultimate.',
      'Pain Management':'Buff de eficiência de carga da Ultimate pro time.',
      'Map Marker':'Passiva fixa do time, barata. A Ultimate dela não escala com Método, então a passiva é o ganho real.',
      'Repair Toolbox':'Passiva fixa de suporte, barata.',
      'Collected Findings':'Buff fixo do Tinsley, barato.',
      "Toast's Lament":'É defensiva, deixe por último.'
    }[r.pas]||'Passiva barata e fixa.';
    push(60+r.pw,'Passiva',`Libere a passiva de ${n}: ${r.pas}`,why,'pas-'+n,{t:'pas',n});
  }
  if(late.length)push(41,'Passiva',`Depois, libere as passivas de ${late.join(', ')}`,'Todas baratas e com buff fixo. Se alguma já está liberada no jogo, marque na lista de personagens e ela sai daqui.','pas-late',{t:'paslate',names:pas.slice(4).map(x=>x[0])});

  if(window.spGearSteps)try{window.spGearSteps(g,sp,team,push,ROLE)}catch(e){}
  // 4) níveis e quebras de potencial
  const cands=team.map(n=>({n,c:chOf(sp,n),w:(ROLE[n]||{w:1}).w}));
  for(const {n,c,w} of cands){
    const lvcap=Math.min(c.cap,pcap);
    if(c.lv<Math.min(c.cap,pcap))push(50+w,'Nível',`Suba ${n} de ${c.lv} para ${Math.min(c.cap,pcap)}`,'Nível abaixo do teto atual: use os livros de EXP do Inventário'+(window.spInsTotal&&spInsTotal()?` (você tem ${fmt(spInsTotal())} INS)`:'')+'. Se já subiu no jogo, atualize o nível aqui.','lv-'+n,{t:'lv',n});
    else if(c.cap<pcap){
      const el=ELM[n];
      push(40+w*3,'Quebra',`Avanço de Potencial de ${n}: ${c.cap} → ${c.cap+10}`,
        `${costOf({t:'br',n})?'Custo real do jogo abaixo, comparado com o seu Inventário. ':'Custa Ounce, Concentrados Retificados'+(el?' de '+el:'')+' e materiais. '}${el?'Farme '+el+' em Exploração de Potencial.':''}`,'br-'+n,{t:'br',n},costOf({t:'br',n}));
    }else if(c.cap>=pcap&&cl<7&&w>=3&&c.lv>=c.cap)push(5,'Travado',`${n} está no teto do Nível de Crise ${cl} (${c.cap})`,'Só avança depois do teste da Reputação '+rcap+'. Guarde Ounce pra quebra seguinte.','cap-'+n);
  }

  // 5) Métodos: ordem de prioridade da build (Prydwen; senão a do ROLE) pra TODO o time.
  //    DPS: metas 10/8/6/4 na ordem da build. Suporte/Breaker: só a skill do buff (10) e a 2ª (6).
  for(const n of team){
    const r=ROLE[n]||{w:3,k:'sup'};const c=chOf(sp,n);c.s=c.s||{};c.lock=c.lock||{};
    const gb=(g.b&&g.b[n])||null;const ord=(gb&&gb.sk&&gb.sk.length?gb.sk:r.sk)||null;if(!ord)continue;
    const dps=r.k==='dps'||/Striker/.test(((g.chars.find(x=>x.n===n))||{}).s||'');
    const goals=dps?[10,8,6,4]:[10,6,0,0];
    let best=null;
    ord.forEach((k,i)=>{if(c.lock[k])return;const cur=c.s[k]||1,goal=goals[i]||0;if(cur>=goal)return;
      const score=(goal-cur)*(4-i);if(!best||score>best.score)best={k,cur,goal,score,i}});
    if(!best)continue;
    const pr=dps?48:8;   // suporte: o nível da skill quase sempre só aumenta o dano dela; o buff costuma ser fixo
    push(pr,'Método',`${n}: ${SKN[best.k]} ${best.cur} → ${best.cur+1}`,
      `Ordem da build: ${ord.map((k,i)=>SKN[k]+(goals[i]?' (meta '+goals[i]+')':'')+(c.lock[k]?' (travada)':'')).join(' > ')}.`+
      (dps?'':' Suporte: subir o nível costuma aumentar só o dano dela (confira na tela de Detalhes se o buff muda). Deixe pra depois das skills dos DPS e dos Motives.')+
      (Object.keys(c.lock).some(k=>c.lock[k])?' Skill travada espera o Avanço de Potencial Nv. 4 (Nível de Crise 4).':''),
      'sk-'+n,{t:'sk',n,k:best.k},costOf({t:'sk',n,k:best.k}));
  }
  out.sort((x,y)=>y.pr-x.pr);
  return out;
}

/* ---------- concluir ("Feito") ---------- */
let UNDO=null;
function addRep(a,xp){a.xp=(a.xp||0)+xp;const cap=REP_CAP[Math.min(7,Math.max(1,a.cl|0))-1];
  while(a.rep<cap&&a.xp>=repCost(a.rep)){a.xp-=repCost(a.rep);a.rep++}
  if(a.rep>=cap)a.xp=Math.min(a.xp,repCost(a.rep)-1)}
function applyAct(sp,act){
  const pcap=pcapNow(sp);
  if(act.t==='pas')chOf(sp,act.n).pas=true;
  else if(act.t==='paslate')act.names.forEach(n=>chOf(sp,n).pas=true);
  else if(act.t==='lv'){const d=chOf(sp,act.n);d.lv=d.cap}
  else if(act.t==='br'){const d=chOf(sp,act.n);d.cap=Math.min(pcap,d.cap+10)}
  else if(act.t==='sk'){const d=chOf(sp,act.n);d.s=d.s||{};d.s[act.k]=Math.min(10,(d.s[act.k]||1)+1)}
  else if(act.t==='cl'){sp.acc.cl=Math.min(7,sp.acc.cl+1)}
  else if(act.t==='stab'){addRep(sp.acc,sp.acc.stab*STAB_VIT/CT3_VIT*CT3_XP);sp.acc.stab=0}
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-spdone],[data-spundo]');if(!b)return;
  const g=gameById('sp'),sp=S();
  if(b.dataset.spundo!=null){if(UNDO){const st=P.st();st.sp=JSON.parse(UNDO.snap);const own=UNDO.own;st.own.sp=own;if(UNDO.inv){st.inv=st.inv||{};st.inv.sp=JSON.parse(UNDO.inv)}UNDO=null;save();refresh()}return}
  const it=plan(g).find(x=>x.id===b.dataset.spdone);if(!it||!it.act)return;
  UNDO={snap:JSON.stringify(sp),own:P.st().own.sp.slice(),inv:JSON.stringify(invS())};
  const spent=(it.act.t==='br'||it.act.t==='sk')?it.cost:null;
  applyAct(sp,it.act);
  if(spent)for(const [id,n] of spent){const v=Math.max(0,have(id)-n);invS()[id]=v;if(id==='1')sp.acc.oz=v}
  sp.log=sp.log||[];sp.log.unshift({d:new Date().toISOString().slice(0,10),t:it.title});sp.log=sp.log.slice(0,40);
  save();refresh();
  e.stopImmediatePropagation();
},true);

/* ---------- visão ---------- */
const pic=(c,col)=>{const u=ICON.sp&&ICON.sp[c.id];return `<span class="pic" style="background:${col}22">${u?`<img src="${u}" alt="">`:''}</span>`};
const num=(path,v,min,max,lab,w)=>`<input type="number" inputmode="numeric" data-spf="${esc(path)}" min="${min}" max="${max}" value="${v==null?'':v}" aria-label="${esc(lab)}" ${w?`style="width:${w}px"`:''}>`;
const chk=(path,v,lab)=>`<input type="checkbox" data-spf="${esc(path)}" ${v?'checked':''} aria-label="${esc(lab)}">`;

function step(n,path,v,min,max,lab,act,w){
  return `<span class="spm-st"><button type="button" class="spm-b" data-spa="${act}" data-n="${esc(n)}" data-v="-1" aria-label="${esc(lab)}: diminuir">−</button>${num(path,v,min,max,lab,w||52)}<button type="button" class="spm-b" data-spa="${act}" data-n="${esc(n)}" data-v="1" aria-label="${esc(lab)}: aumentar">+</button></span>`;
}

/* ---------- Motive equipado ---------- */
let MOTD=null,SPBR=null;
function motData(){if(!MOTD&&window.loadSB){MOTD='loading';loadSB().then(d=>{MOTD=d||{};refresh()})}if(!SPBR&&window.loadSPB){SPBR='loading';loadSPB().then(d=>{SPBR=d||{};refresh()})}return MOTD&&MOTD!=='loading'?MOTD:null}
const IDN0=s=>String(s||'').replace(/<[^>]+>/g,'').trim();
function motInfo(D,n,mn){
  const ch=D.chars&&D.chars[n],idn=ch?IDN0(ch.idn):'',m=D.mots[mn];if(!m)return null;
  const rec=((SPBR&&SPBR!=='loading'&&SPBR.chars&&SPBR.chars[n]&&SPBR.chars[n].mot)||[]).map(x=>x.n);
  const same=IDN0(m.id)===idn,i=rec.indexOf(mn),m3=m.r===3&&window.spMot3?spMot3(D,n).findIndex(x=>x.n===mn):-1;
  let tag='',cls='';
  if(!same){tag='passiva não ativa';cls='bad'}else if(i===0){tag='melhor opção';cls='ok'}else if(i>0){tag=(i+1)+'ª opção';cls='alt'}else if(m3===0){tag='melhor 3★';cls='ok'}else if(m3>0){tag='bom 3★';cls='alt'}
  return {m,same,rank:i,m3,tag,cls,best:rec[0],idn};
}
const STARS=r=>'★'.repeat(r);
function motRow(n,p,d){
  const D=motData();if(!D)return '';
  const cur=d.mot&&D.mots[d.mot],inf=cur&&motInfo(D,n,d.mot);
  if(!cur)return `<div class="spm-mot"><button type="button" class="mslot empty" data-spmotpick="${esc(n)}"><span class="mslot-i">+</span><span><b>Escolher Motive</b><em>ver os recomendados</em></span></button></div>`;
  return `<div class="spm-mot"><button type="button" class="mslot r${cur.r}" data-spmotpick="${esc(n)}" title="Trocar Motive"><img src="/img/spb/${esc(cur.i)}.webp" alt=""><span><i class="mst">${STARS(cur.r)}</i><b>${esc(d.mot.replace(/^The /,''))}</b>${inf.tag?`<em class="mtag ${inf.cls}">${inf.tag}</em>`:''}</span></button>
    <div class="mlv"><div class="mlvl"><span>Nv do Motive</span><div class="pk c mpk" role="group" aria-label="Nível do Motive de ${esc(n)}">${[1,10,20,30,40,50,60,70,80].map(x=>{const v=d.wp||1;return `<button type="button" data-spset="ch.${p}.wp" data-v="${x}" class="${x<=v?'on':''}${x===v?' cur':''}" aria-pressed="${x===v}">${x}</button>`}).join('')}${num(`ch.${p}.wp`,d.wp||1,1,80,'Nível exato do Motive de '+n,52)}</div></div><label>Sintonia <span class="msint">${[1,2,3,4,5].map(x=>`<button type="button" data-spset="ch.${p}.ref" data-v="${x}" class="${x<=(d.ref||1)?'on':''}" aria-label="Sintonia ${x}" aria-pressed="${x===(d.ref||1)}">${x}</button>`).join('')}</span></label>
    ${inf.rank!==0&&inf.best&&inf.best!==d.mot?`<span class="mbest">Melhor pra ${esc(n)}: <b data-mot="${esc(inf.best)}" class="lnk2">${esc(inf.best.replace(/^The /,''))}</b></span>`:''}</div></div>`;
}
/* galeria pra escolher */
let MPF='rec',MPQ='';
function openMotPicker(n){
  const D=motData();if(!D)return;const sp=S(),d=chOf(sp,n);
  const ch=D.chars[n],idn=ch?IDN0(ch.idn):'';
  const list=Object.keys(D.mots).map(mn=>({mn,...motInfo(D,n,mn)}));
  const recs=list.filter(x=>x.rank>=0||x.m3>=0).sort((a,b)=>(a.rank<0?50+a.m3:a.rank)-(b.rank<0?50+b.m3:b.rank));
  const draw=()=>{const q=MPQ.toLowerCase();
    let L=MPF==='rec'?recs:MPF==='idn'?list.filter(x=>x.same):list;
    if(MPF!=='rec')L=L.slice().sort((a,b)=>b.m.r-a.m.r||(b.same-a.same)||a.mn.localeCompare(b.mn));
    if(q)L=L.filter(x=>x.mn.toLowerCase().includes(q)||(x.m.d||'').toLowerCase().includes(q));
    box.querySelector('.mp-g').innerHTML=L.map(x=>`<button type="button" class="mp-c r${x.m.r} ${d.mot===x.mn?'sel':''} ${x.same?'':'off'}" data-mpick="${esc(x.mn)}"><span class="mp-art"><img src="/img/spb/${esc(x.m.i)}.webp" alt="" loading="lazy"></span><i class="mst">${STARS(x.m.r)}</i><b>${esc(window.PTN.mot[x.mn]?ptn('mot',x.mn).replace(/^O Mistério d[aoe]s? /,''):x.mn.replace(/^The /,'').replace(/ Mystery$/,''))}</b>${MOTPASS.has(x.mn)?'<em class="mpass">Passe</em>':''}${x.tag?`<em class="mtag ${x.cls}">${x.tag}</em>`:`<em class="mid">${esc(IDN0(x.m.id))}</em>`}</button>`).join('')||'<p class="mut">Nada encontrado.</p>';
    box.querySelectorAll('[data-mpf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mpf===MPF))};
  let el=document.getElementById('mpick');if(!el){el=document.createElement('div');el.id='mpick';el.className='pmodal';document.body.appendChild(el)}
  el.innerHTML=`<div class="pm-box mp" role="dialog" aria-modal="true" aria-label="Escolher Motive de ${esc(n)}">
    <header class="mp-top"><div><span class="mo-k">Motive de</span><h3>${esc(n)}</h3><span class="mo-k">Identidade ${esc(idn)}: só Motives ${esc(idn)} ativam a passiva</span></div><button class="pm-ic" data-mpclose title="Fechar (Esc)">✕</button></header>
    <div class="mp-bar"><div class="seg"><button data-mpf="rec">Recomendados</button><button data-mpf="idn">${esc(idn)}</button><button data-mpf="all">Todos</button></div><input type="search" placeholder="Buscar Motive" data-mpq value="${esc(MPQ)}">${d.mot?'<button class="ghost" data-mpick="">Tirar Motive</button>':''}</div>
    <div class="mp-g"></div></div>`;
  const box=el.querySelector('.mp');el.hidden=false;draw();
  el.onclick=ev=>{if(ev.target===el||ev.target.closest('[data-mpclose]')){el.hidden=true;return}
    const f=ev.target.closest('[data-mpf]');if(f){MPF=f.dataset.mpf;draw();return}
    const pk=ev.target.closest('[data-mpick]');if(pk){d.mot=pk.dataset.mpick||undefined;if(d.mot&&!d.wp)d.wp=1;save();el.hidden=true;refresh()}};
  el.querySelector('[data-mpq]').oninput=ev=>{MPQ=ev.target.value;draw()};
  el.onkeydown=ev=>{if(ev.key==='Escape'){ev.stopPropagation();el.hidden=true}};
  (box.querySelector('.mp-c.sel')||box.querySelector('.mp-c'))?.focus();
}
// usado pelo Planejador: dados atuais do personagem como foram informados no Meu plano
window.spCharNow=n=>{const sp=P.st().sp;if(!sp||!sp.ch||!sp.ch[n])return null;const c=sp.ch[n];const D=motData();const m=D&&c.mot&&D.mots&&D.mots[c.mot];
  return {lv:c.lv,s:c.s||{},mot:c.mot||null,wp:c.wp||null,ref:c.ref||null,img:m?'/img/spb/'+m.i+'.webp':null,r:m?m.r:null}};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-spmotpick]');if(b)openMotPicker(b.dataset.spmotpick)});

function charRow(g,c,sp,pcap){
  const n=c.n,d=chOf(sp,n),r=ROLE[n]||{};
  const p=n.replace(/"/g,''),full=d.lv>=d.cap,canBreak=full&&d.cap<pcap,blockedBreak=full&&d.cap>=pcap;
  const img=(P.CARDIMG&&P.CARDIMG(g,c))||(ICON.sp&&ICON.sp[c.id])||'';
  const el=(g.el[c.e]||[c.e])[0];
  const marks=[...new Set([1,...Array.from({length:Math.floor(d.cap/10)},(_,i)=>(i+1)*10),d.cap])];
  const sk=k=>{const v=(d.s||{})[k]||1,lk=(d.lock||{})[k];return `<div class="cr-skr"><span class="cr-skn">${SKN[k].replace('Ataque ','').replace(' Assault','')}</span>
    <div class="cr-seg" role="group" aria-label="${esc(n+' '+SKN[k])}">${Array.from({length:10},(_,i)=>i+1).map(x=>`<button type="button" data-spset="ch.${p}.s.${k}" data-v="${x}" class="${x<=v?'on':''}" aria-label="${esc(SKN[k])} ${x}" aria-pressed="${x===v}" title="${x}"></button>`).join('')}</div>
    <b class="cr-skv">${v}</b><label class="cr-lk" title="${lk?'Travada: não recomendar subir':'Travar esta skill'}"><input type="checkbox" data-spf="ch.${p}.lock.${k}" ${lk?'checked':''} aria-label="Travar ${esc(SKN[k])}">${lk?'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>':'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.8"/></svg>'}</label></div>`};
  return `<article class="cr ${full?'full':''}" style="--ec:${elCol(g,c)}">
  <div class="cr-id"><span class="cr-art">${img?`<img src="${img}" alt="" loading="lazy">`:''}</span>
    <div class="cr-nm"><b>${esc(n)}</b><span>${P.elIco(g,c.e,'')}${esc(el)} · ${esc(c.s||'')}</span>
    ${r.pas?`<label class="cr-pas ${d.pas?'on':''}"><input type="checkbox" data-spf="ch.${p}.pas" ${d.pas?'checked':''}><span>${d.pas?'✓':'＋'} ${esc(r.pas)}</span></label>`:''}</div></div>
  <div class="cr-mid">
    <div class="cr-lvh"><span>Nível</span><b>${d.lv}<i>/ ${d.cap}</i></b>
      ${canBreak?`<button type="button" class="cr-brk" data-spa="brk" data-n="${esc(n)}">Avancei → teto ${d.cap+10}</button>`:blockedBreak?`<span class="cr-capn">teto do Nível de Crise ${sp.acc.cl}</span>`:''}</div>
    <div class="pk c cr-trk" role="group" aria-label="${esc(n)}: nível">${marks.map(x=>`<button type="button" data-spset="ch.${p}.lv" data-v="${x}" class="${x<=d.lv?'on':''}${x===d.lv?' cur':''}" aria-pressed="${x===d.lv}">${x}</button>`).join('')}${num(`ch.${p}.lv`,d.lv,1,80,n+' nível exato',52)}</div>
    ${motRow(n,p,d)}
  </div>
  <div class="cr-sk"><span class="cr-lab">Skills</span>${['bas','ski','ult','tac'].map(sk).join('')}</div>
  </article>`;
}

/* Linha do tempo até o próximo Nível de Crise: data estimada, o que libera e quanto custa o time */
function nextNC(g,sp,a,cl,left,own){
  const perDay=DAILY_XP+DAY_VIT/CT3_VIT*CT3_XP;          // Agenda + Vitalidade natural do dia
  const stabXp=(a.stab||0)*STAB_VIT/CT3_VIT*CT3_XP;
  const days=left<=0?0:Math.max(1,Math.ceil((left-stabXp)/perDay));
  const when=new Date(Date.now()+days*864e5).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
  const pc=PARTNER_CAP[cl-1],nc=PARTNER_CAP[cl];
  const team=[...new Set([...(sp.team1||[]),...(sp.team2||[])])].filter(n=>own.has(n));
  const tot={};let n=0;for(const x of team){const c=chOf(sp,x);if(Math.min(c.cap||1,pc)<pc)continue;const cost=costOf({t:'br',n:x});if(cost){n++;for(const [id,q] of cost)tot[id]=(tot[id]||0)+q}}
  const cost=Object.entries(tot);
  const lib=[`Teto de nível dos personagens e Motives: ${pc} → ${nc}`,cl===3?'Limite de Potência do Reator: 7 → 14':'',cl===3?'Skills travadas destravam (Avanço de Potencial 4)':'',cl===3?'Hotel Hilbert Glória IV (evento do Plano de Fases)':''].filter(Boolean);
  return `<div class="ncl"><ol class="ncl-s">
    <li class="${left<=0?'done':'cur'}"><b>Reputação ${REP_CAP[cl-1]}</b><span>${left<=0?'atingida':`faltam ${fmt(left)} EXP · ~${days} dia${days>1?'s':''} (${when})`}</span></li>
    <li><b>Teste de Avanço ${['','I','II','III','IV','V','VI'][cl]||''}${TEST_NAME[cl]?` (${esc(TEST_NAME[cl])})`:''}</b><span>espelho no sótão do escritório</span></li>
    <li><b>Nível de Crise ${cl+1}</b><span>${lib.map(esc).join(' · ')}</span></li></ol>
    ${cost.length?`<p class="mut small">Avanço de Potencial ${pc}→${nc} dos ${n} personagens dos seus times:</p>${costHtml(cost)}`:''}
    <p class="note">Estimativa: ${fmt(perDay)} EXP por dia (Agenda + 240 de Vitalidade)${a.stab?`, mais ${fmt(stabXp)} dos ${a.stab} Estabilizadores`:''}. Os livros de EXP pra subir do ${pc} ao ${nc} saem do seu estoque.</p></div>`;
}
window.spPlanView=function(g){
  const sp=S(),a=sp.acc,cl=Math.min(7,Math.max(1,a.cl|0)),rcap=REP_CAP[cl-1];
  const own=new Set(rosterOf(g).map(c=>c.n));
  const byN=n=>g.chars.find(c=>c.n===n);
  const pl=plan(g),left=repLeft(a);
  const pctRep=Math.min(100,Math.round(100*(a.rep>=rcap?1:(a.rep-1+a.xp/repCost(a.rep))/(rcap-1))));
  const red=own.has('Red Rose');
  const t1=sp.team1.slice(),t2=sp.team2.slice();
  const tcard=(nm,list,hint)=>`<div class="spm-team"><h3>${nm}</h3><div class="spm-tm">${list.map(n=>{const c=byN(n);return c?`<span class="spm-m ${own.has(n)?'':'off'}">${pic(c,elCol(g,c))}<em>${esc(n)}</em><small>${chOf(sp,n).lv}</small></span>`:''}).join('')}</div><p class="mut small">${hint}</p></div>`;
  const rest=rosterOf(g).filter(c=>!sp.team1.includes(c.n)&&!sp.team2.includes(c.n)&&c.n!=='Red Rose');
  const doneKey=(k,l)=>`<label class="spm-chk">${chk('done.'+k,sp.done[k],l)} ${esc(l)}</label>`;
  return `<div class="spm">
  <section class="spm-acc"><h2 class="sec">Sua conta</h2>
    <div class="tools"><button type="button" class="pri" data-spcopy><span class="bi"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3.5" width="8" height="4" rx="1.2"/><path d="M8 5.5H6.5A1.5 1.5 0 0 0 5 7v12.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V7a1.5 1.5 0 0 0-1.5-1.5H16M9 12h6M9 16h4"/></svg></span><span class="bl">Copiar resumo da conta</span></button><span class="mut">Copia nível, Motive e skills de todos os seus personagens, times e inventário, em texto pra colar no chat.</span></div>
    <div class="spm-grid">
      <label>Nível de Crise ${num('acc.cl',a.cl,1,7,'Nível de Crise',56)}</label>
      <label>Reputação ${num('acc.rep',a.rep,1,80,'Reputação',56)}</label>
      <label>EXP no nível ${num('acc.xp',a.xp,0,99999,'EXP atual do nível de Reputação',84)}<span class="mut">/ ${fmt(repCost(a.rep))}</span></label>
      <label>Vitalidade ${num('acc.vit',a.vit,0,240,'Vitalidade',60)}<span class="mut">/ 240</span></label>
      <label>Estabilizadores ${num('acc.stab',a.stab,0,999,'Estabilizadores',60)}</label>
      <label>Ounce ${num('acc.oz',a.oz,0,99999999,'Ounce',130)}</label>
    </div>
    <div class="spm-bar" role="img" aria-label="Progresso até a Reputação ${rcap}"><i style="width:${pctRep}%"></i></div>
    <p class="mut">${cl>=7?'Nível de Crise máximo.':left>0?`Faltam ${fmt(left)} EXP pra Reputação ${rcap}; depois vem o teste que abre o Nível de Crise ${cl+1}.`:`Reputação ${rcap} atingida: faça o teste e suba o Nível de Crise aqui.`}</p>
    ${cl<7?nextNC(g,sp,a,cl,left,own):''}
  </section>

  <section><h2 class="sec">O que fazer, em ordem</h2>
    ${UNDO?`<div class="spm-undo">Registrado na sua conta; os materiais gastos saíram do Inventário. <button type="button" data-spundo>Desfazer</button></div>`:''}
    ${pl.length?`<ol class="spm-todo">${pl.slice(0,12).map(x=>`<li class="${x.tag==='Travado'?'lock':''}"><span class="spm-tag t-${esc(x.tag)}">${esc(x.tag)}</span><div><b>${esc(x.title)}</b><p>${esc(x.why)}</p>${costHtml(x.cost)}</div>${x.act?`<button type="button" class="spm-ok" data-spdone="${esc(x.id)}" aria-label="Feito: ${esc(x.title)}">✓ Feito</button>`:''}</li>`).join('')}</ol>${pl.length>12?`<p class="mut">+${pl.length-12} itens depois desses.</p>`:''}`:'<p>Nada pendente com os dados atuais.</p>'}
    <p class="note">A lista se recalcula quando você muda os números abaixo. O app não sabe o teto exato de cada Método: se o jogo travar uma skill, marque "trav." e ela sai do plano.</p>
  </section>

  ${farmList(pl)}
  ${(sp.log&&sp.log.length)?`<section><details class="spm-more"><summary>Concluídos (${sp.log.length})</summary><ul class="spm-log">${sp.log.map(l=>`<li><span class="mut">${esc(l.d.split('-').reverse().slice(0,2).join('/'))}</span> ${esc(l.t)}</li>`).join('')}</ul></details></section>`:''}
  <section><h2 class="sec">Times</h2>
    <div class="spm-teams">${tcard('Parceiros 1',t1,red?'Red Rose entra no lugar do Firtho (buff de CRIT DMG pro time todo).':'Quando a Red Rose chegar, ela substitui o Firtho aqui.')}${tcard('Parceiros 2',t2,red?'Firtho vai pra cá no lugar do Feys.':'Até lá, fique com o Feys. O Time 2 é o elo fraco do Experimento Mental (andar 7, chefe Nv. 65): priorize Kaboom e Susan.')}</div>
    <div class="tools"><button data-spred="${red?'off':'on'}">${red?'Tirar a Red Rose da conta':'Marcar Red Rose como obtida'}</button><span class="mut">Ao marcar, os times se reorganizam sozinhos.</span></div>
  </section>

  <section><h2 class="sec">Estado dos personagens</h2>
    <div class="tools"><button type="button" data-spa="allmax">Time inteiro no teto</button><span class="mut">Use depois de gastar livros de EXP. O scanner (F9) também preenche isso sozinho.</span></div>
    <div class="spm-list">${[...sp.team1,...sp.team2].filter(n=>own.has(n)).map(n=>byN(n)).filter(Boolean).map(c=>charRow(g,c,sp,PARTNER_CAP[cl-1])).join('')}</div>
    <details class="spm-more"><summary>Outros ${rest.length} personagens</summary><div class="spm-list">${rest.map(c=>charRow(g,c,sp,PARTNER_CAP[cl-1])).join('')}</div></details>
  </section>

  <section><h2 class="sec">Pendências do evento</h2>
    <div class="spm-checks">${doneKey('ph7a','Phase Plan 7: Hilbert Glória Dificuldade IV (trava até o Nível de Crise 4)')}${doneKey('ph7b','Phase Plan 7: 5 Adendos na mesma Epifania (dá 1 Estabilizador)')}${doneKey('hil4','Hilbert IV: primeira vitória, 40.000 Ounce')}${doneKey('city','City Roaming de hoje (80 Steps = 300 de Reputação)')}</div>
  </section>

  <section><details class="spm-rules"><summary>Regras que o plano usa</summary>
    <table><thead><tr><th>Nível de Crise</th><th>Reputação até</th><th>Nível de parceiro e Motive até</th></tr></thead><tbody>${REP_CAP.map((r,i)=>`<tr ${i+1===cl?'class="now"':''}><td>${i+1}</td><td>${r}</td><td>${PARTNER_CAP[i]}</td></tr>`).join('')}</tbody></table>
    <ul><li>Reputação 40 abre o Nível de Crise 4 (Small Vault "Heavy-Clam Class"), 50 o 5, 60 o 6 e 70 o 7.</li><li>Combat Training III: ${CT3_VIT} Vitalidade por ${CT3_XP} EXP de Reputação, mais livros de EXP.</li><li>Métodos só valem a pena nos DPS. Nos suportes, subir Método aumenta só o dano da própria skill; o buff de time da Ultimate não muda.</li><li>Passivas (nós 1/1) são baratas e dão buff fixo: libere antes de Métodos.</li><li>Equipamento fica pra depois.</li></ul></details></section>
  </div>`;
};

/* ---------- edição ---------- */
function refresh(focusKey){
  const el=document.querySelector('.spm');if(!el)return render();
  const y=window.scrollY,open=[...document.querySelectorAll('.spm details[open]')].length;
  const tmp=document.createElement('div');tmp.innerHTML=window.spPlanView(gameById('sp'));
  el.replaceWith(tmp.firstElementChild);
  if(open)document.querySelectorAll('.spm-more').forEach(d=>d.open=true);
  window.scrollTo(0,y);
  if(focusKey){const f=document.querySelector(focusKey);if(f)f.focus({preventScroll:true})}
}
const pcapNow=sp=>PARTNER_CAP[Math.min(7,Math.max(1,sp.acc.cl|0))-1];
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-spa]');if(!b||b.disabled)return;
  UNDO=null;const sp=S(),act=b.dataset.spa,n=b.dataset.n,v=+b.dataset.v||0;
  if(act==='allmax'){for(const t of [...sp.team1,...sp.team2]){const d=chOf(sp,t);d.lv=d.cap}}
  else{
    const d=chOf(sp,n);d.s=d.s||{};
    if(act==='lv')d.lv=Math.max(1,Math.min(d.cap,d.lv+v));
    else if(act==='lvadd')d.lv=Math.min(d.cap,d.lv+v);
    else if(act==='lvmax')d.lv=d.cap;
    else if(act==='brk')d.cap=Math.min(pcapNow(sp),d.cap+10);
    else if(act.startsWith('sk:')){const k=act.slice(3);d.s[k]=Math.max(1,Math.min(10,(d.s[k]||1)+v))}
  }
  save();
  const key=b.dataset.spa+'|'+(n||'');
  refresh(`[data-spa="${b.dataset.spa}"][data-n="${(n||'').replace(/"/g,'')}"][data-v="${b.dataset.v||''}"]`);
  e.stopImmediatePropagation();
},true);
function setPath(sp,path,val){
  const k=path.split('.');
  if(k[0]==='acc'){sp.acc[k[1]]=val;if(k[1]==='oz'){const st=P.st();st.inv=st.inv||{};st.inv.sp=st.inv.sp||{};st.inv.sp['1']=val}return}
  if(k[0]==='done'){sp.done[k[1]]=!!val;return}
  if(k[0]==='ch'){
    const name=k[1],d=chOf(sp,name);
    if(k[2]==='s'){d.s=d.s||{};d.s[k[3]]=val;return}
    if(k[2]==='lock'){d.lock=d.lock||{};d.lock[k[3]]=!!val;return}
    if(k[2]==='pas'){d.pas=!!val;return}
    d[k[2]]=val;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-spset]');if(!b)return;
  UNDO=null;const sp=S(),path=b.dataset.spset,v=+b.dataset.v;setPath(sp,path,v);
  const c=path.match(/^ch\.(.+)\.lv$/);if(c){const d=chOf(sp,c[1]);if(d.lv>d.cap)d.cap=Math.min(80,Math.ceil(d.lv/10)*10)}
  save();const y=scrollY;setTimeout(()=>{refresh();scrollTo(0,y);document.querySelector(`[data-spset="${CSS.escape(path)}"][data-v="${v}"]`)?.focus({preventScroll:true})},0);
});
document.addEventListener('change',e=>{
  const el=e.target.closest&&e.target.closest('[data-spf]');if(!el)return;
  UNDO=null;const sp=S(),path=el.dataset.spf;
  let v=el.type==='checkbox'?el.checked:Math.max(+el.min||0,Math.min(+el.max||1e12,parseInt(el.value,10)||(+el.min||0)));
  setPath(sp,path,v);
  const c=path.match(/^ch\.(.+)\.(lv|cap)$/);
  if(c){const d=chOf(sp,c[1]);if(c[2]==='cap'&&d.lv>d.cap)d.lv=d.cap;if(c[2]==='lv'&&d.lv>d.cap)d.cap=Math.min(80,Math.ceil(d.lv/10)*10)}
  save();setTimeout(()=>refresh(),0);
});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-spred]');if(!b)return;
  const g=gameById('sp'),st=P.st(),sp=S(),rr=g.chars.find(c=>c.n==='Red Rose');if(!rr)return;
  const on=b.dataset.spred==='on',arr=st.own.sp,i=arr.indexOf(rr.id);
  if(on){if(i<0)arr.push(rr.id);sp.team1=['Cinderella','Tinsley','Cynthia II','Red Rose'];sp.team2=['The Detective','Captain Kaboom','Susan','Firtho'];}
  else{if(i>=0)arr.splice(i,1);sp.team1=['Cinderella','Tinsley','Cynthia II','Firtho'];sp.team2=['The Detective','Captain Kaboom','Susan','Feys'];}
  save();setTimeout(render,0);
});

/* importação do scanner */
window.spApplyScan=function(j){
  const sp=S();
  if(j.acc){for(const k of ['cl','rep','xp','vit','stab','oz'])if(Number.isFinite(+j.acc[k])&&j.acc[k]!==null&&pgFresh(['acc',k],+j.acc[k]))sp.acc[k]=+j.acc[k]}
  const g=gameById('sp'),gi=[];
  for(const n in (j.chars||{})){
    const v=j.chars[n],d=chOf(sp,n),c=g.chars.find(x=>x.n===n);
    if(c&&!P.owned(g,c.id))P.st().own.sp.push(c.id);
    if(v.wp&&pgFresh(['ch',n,'wp'],v.wp))d.wp=v.wp;
    if(v.lv&&pgFresh(['ch',n,'lv'],v.lv)){d.lv=v.lv;if(v.cap)d.cap=v.cap;else if(d.cap<v.lv)d.cap=Math.ceil(v.lv/10)*10}
    d.s=d.s||{};for(const k of ['bas','ski','ult','tac'])if(v.s&&v.s[k]&&pgFresh(['ch',n,'s',k],v.s[k]))d.s[k]=v.s[k];
    if(v.s&&v.s.pas!=null&&pgFresh(['ch',n,'s','pas'],v.s.pas))d.pas=!!v.s.pas;
    if(v.gear&&Array.isArray(v.gear.rar))gi.push({n,g:v.gear});
  }
  save();
  if(gi.length&&window.spGearImport)window.spGearImport(gi);
};
window.spAcc=()=>S().acc;
window.spChar=n=>chOf(S(),n);
window.spPlanRefresh=()=>refresh();
window.spGetChar=n=>{const d=S().ch[n];return d||null};
window.spSetChar=(n,field,val)=>{const d=chOf(S(),n);if(field==='wp'){d.wp=val}else if(field==='lv'){d.lv=val;if(val>d.cap)d.cap=Math.min(80,Math.ceil(val/10)*10)}else{d.s=d.s||{};d.s[field]=val}save()};
window.spPlanCalc={plan,repLeft,repCost,REP_CAP,PARTNER_CAP};
})();

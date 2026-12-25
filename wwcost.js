// Custos de upgrade do Wuthering Waves (iguais pra todo Ressonador; só os NOMES dos itens mudam por personagem).
// Fontes: tabelas de Ascensão, Forte e EXP conferidas em wuthering.th.gl e nos guias de Augusta/Chisa/Calcharo.
(()=>{
const CR='1';
// EXP por faixa de nível (1→20, 20→40, ...). Dentro da faixa, interpolação linear.
const LV=[[1,20,33300],[20,40,175500],[40,50,188300],[50,60,286600],[60,70,413000],[70,80,572400],[80,90,768900]];
const expAt=L=>{L=Math.max(1,Math.min(90,L));let x=0;for(const[a,b,e]of LV){if(L>=b)x+=e;else{if(L>a)x+=e*(L-a)/(b-a);break}}return x};
window.wwLvCost=(a,b)=>{const x=Math.round(expAt(b)-expAt(a));return [x,Math.ceil(x*0.35)]};

// Armas (totais conferidos em wuthering.th.gl, nível 1→90): EXP, créditos de ascensão e itens por raridade.
// A = drop comum de arma (4 tiers), B = forja de arma (4 tiers). Créditos de nível = 0,4 por EXP.
const WR={5:{exp:2692400,asc:330000,A:[6,6,10,12],B:[6,8,6,20]},4:{exp:2289200,asc:264000,A:[5,5,9,11],B:[5,7,5,17]},3:{exp:1373520,asc:198000,A:[4,4,7,8],B:[4,5,4,13]}};
const WFR=[5,10,15,20,40,80],WLV=[20,40,50,60,70,80];
const WN={wexp:'EXP de arma',A:['Arma · drop comum LF','Arma · drop comum MF','Arma · drop comum HF','Arma · drop comum FF'],B:['Arma · forja T1','Arma · forja T2','Arma · forja T3','Arma · forja T4']};
// Distribuição real por ascensão (conferida em th.gl, 5★): [tier, fração do total daquele tier]. Créditos: 10k,20k,40k,60k,80k,120k de 330k.
const WSA=[[0,1],[1,1],[2,.4],[2,.6],[3,1/3],[3,2/3]],WSB=[null,[0,1],[1,1],[2,1],[3,.4],[3,.6]],WCR=[10,20,40,60,80,120];
window.wwWpCost=(a,b,r)=>{const R=WR[r]||WR[r<3?3:5];const x=Math.round(window.wwLvCost(a,b)[0]*R.exp/2438000);return [x,Math.ceil(x*0.4)]};
window.wwWpItems=(a,b,r,wid)=>{const R=WR[r]||WR[r<3?3:5],out=[],P=window.__wwwp&&window.__wwwp[wid];const left={A:R.A.slice(),B:R.B.slice()};let credLeft=R.asc;
  const nm=(k,t)=>'w:'+(P?P[k.toLowerCase()][t]:WN[k][t]);
  WLV.forEach((L,i)=>{const cr=i===5?credLeft:Math.round(R.asc*WCR[i]/330);credLeft-=cr;const it=[[CR,cr]];
    for(const k of ['A','B']){const S=k==='A'?WSA:WSB,s=S[i];if(!s)continue;const [t,f]=s;const lastUse=!S.slice(i+1).some(x=>x&&x[0]===t);
      const q=lastUse?left[k][t]:Math.round(R[k][t]*f);left[k][t]-=q;it.push([nm(k,t),q])}
    if(a<=L&&L<b)out.push(...it)});
  const [x,cr]=window.wwWpCost(a,b,r);if(x)out.push(['wexp',x],[CR,cr]);return out};
// Ascensão: [nível, créditos, item local, drop comum (tier 0-3), qtd comum, chefe]
const ASC=[[20,5000,0,0,4,0],[40,10000,4,1,4,3],[50,15000,8,1,8,6],[60,20000,12,2,4,9],[70,40000,16,2,8,12],[80,80000,20,3,4,16]];
// Skill principal (1 das 5): nível → créditos, tier da forja, qtd forja, tier comum, qtd comum, semanal
const SK={2:[1500,0,2,0,2,0],3:[2000,0,3,0,3,0],4:[4500,1,2,1,2,0],5:[6000,1,3,1,3,0],6:[16000,2,3,2,2,0],7:[30000,2,5,2,3,1],8:[50000,3,2,3,2,1],9:[70000,3,3,3,3,1],10:[100000,3,6,3,4,1]};
// Nós do Forte, 9 degraus: 1 = as 2 inatas; 2-5 = bônus de atributo I (4 nós); 6-9 = bônus II (4 nós). Cada: [créditos, forja tier, qtd forja, forja2 tier, qtd, comum tier, qtd, comum2 tier, qtd, semanal]
const ND={2:[30000,[[1,3],[2,3]],[[1,3],[2,3]],2],3:[50000,[[2,3]],[[2,3]],0],4:[50000,[[2,3]],[[2,3]],0],5:[50000,[[2,3]],[[2,3]],0],6:[50000,[[2,3]],[[2,3]],0],
  7:[100000,[[3,3]],[[3,3]],1],8:[100000,[[3,3]],[[3,3]],1],9:[100000,[[3,3]],[[3,3]],1],10:[100000,[[3,3]],[[3,3]],1]};
const GEN={e:['Drop comum LF','Drop comum MF','Drop comum HF','Drop comum FF'],s:'Item local',b:'Drop de chefe',f:['Forja 210','Forja 226','Forja 235','Forja 239'],w:'Chefe semanal'};
const RAR={e:[2,3,4,5],s:2,b:4,f:[2,3,4,5],w:5};

window.buildWWDB=(mats,g)=>{
  const mat={[CR]:['Shell Credits',3,'Currency'],exp:['EXP de Ressonador',5,'Exp'],wexp:[WN.wexp,5,'Exp']};
  ['A','B'].forEach(k=>WN[k].forEach((n,i)=>{mat['w:'+n]=[n,[2,3,4,5][i],k==='A'?'Drop':'Forja']}));
  const reg=(name,r,t)=>{const id='w:'+name;if(!mat[id])mat[id]=[name,r,t];return id};
  for(const P of Object.values(window.__wwwp||{})){P.a.forEach((n,i)=>reg(n,[2,3,4,5][i],'Drop'));P.b.forEach((n,i)=>reg(n,[2,3,4,5][i],'Forja'))}
  const chars={};
  for(const c of g.chars){
    const m=Object.assign({},(mats&&mats[c.id])||{});
    const E=[0,1,2,3].map(i=>reg((m.e&&m.e[i])||GEN.e[i],RAR.e[i],'Drop'));
    const F=[0,1,2,3].map(i=>reg((m.f&&m.f[i])||GEN.f[i],RAR.f[i],'Forja'));
    const S=reg(m.s||GEN.s,RAR.s,'Local'),B=reg(m.b||GEN.b,RAR.b,'Chefe'),W=reg(m.w||GEN.w,RAR.w,'Semanal');
    const bt=ASC.map(([L,cr,sp,et,eq,bo])=>[L,[[CR,cr],...(sp?[[S,sp]]:[]),[E[et],eq],...(bo?[[B,bo]]:[])]]);
    const one=()=>Object.entries(SK).map(([L,[cr,ft,fq,et,eq,w]])=>[+L,[[CR,cr],[F[ft],fq],[E[et],eq],...(w?[[W,w]]:[])]]);
    const sk={};for(const k of ['bas','ski','for','lib','int'])sk[k]=one();
    sk.nod=Object.entries(ND).map(([L,[cr,fs,es,w]])=>[+L,[[CR,cr],...fs.map(([t,q])=>[F[t],q]),...es.map(([t,q])=>[E[t],q]),...(w?[[W,w]]:[])]]);
    chars[c.n]={bt,sk};
  }
  return {mat,chars,mots:{},items:[],icons:{}};
};
})();

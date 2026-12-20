/* Nomes oficiais em português (fonte: interactivemap.app/silver-palace/pt). Chave = nome em inglês usado nos dados. */
window.PTN={
 cat:{
  "Asphaltnium":"Asfaltânio","Galena":"Galena","Alumalloy":"Alumaliga","Stone":"Pedra","Wolframite":"Wolframita",
  "Ferroxene":"Ferroxeno","Cryoflux":"Criofluxo","Acetic Acid":"Ácido Acético","Vulkanash":"Vulcanita","Hexogen":"Hexogênio",
  "Sulfonate":"Sulfato","Lead":"Chumbo","Nitric Acid":"Ácido Nítrico","Antimony":"Antimônio","Alkali":"Álcali",
  "Dry Ice":"Gelo Seco","Tin":"Estanho","Tiger's Eye":"Olho de Tigre","Nightshine Pearl":"Pérola de Brilho Noturno",
  "Limestone":"Calcário","Heavy Black Lead":"Chumbo Preto Pesado","Concentrated Nitric Acid":"Ácido Nítrico Concentrado",
  "Green Vitriol":"Vitríolo Verde","Lotus Agate":"Ágata de Lótus","Golden Topaz":"Topázio Dourado","Titanite":"Titanita",
  "Starbrite":"Brilho Estelar","Tourmaline":"Turmalina","Refined Tourmaline":"Turmalina Refinada","Aurum Sand":"Areia de Ouro",
  "Blaze Salts":"Sais Flamejantes","Galmei":"Calamina","Rhodonite":"Rodonita","Fluorescent Uranium":"Urânio Fluorescente"
 }
};
window.ptn=(k,n)=>(window.PTN[k]&&window.PTN[k][n])||n;
/* nome PT com o original em inglês menor (pra bater com guias em inglês) */
window.ptnH=(k,n,esc)=>{const p=window.ptn(k,n);const e=esc||(s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));return p===n?e(n):`${e(p)} <small class="en">${e(n)}</small>`};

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
 },
 mot:{
  "The Undying Flesh Mystery":"O Mistério da Carne Imortal","The Hunted Hunter Mystery":"O Mistério do Caçador Caçado",
  "The Soulless Mystery":"O Mistério do Sem-Alma","The Entwined Fates Mystery":"O Mistério dos Destinos Entrelaçados",
  "The Empty Armour Mystery":"O Mistério da Armadura Vazia","The Bygone Saint Mystery":"O Mistério do Santo de Outrora",
  "The Cannon Fire Mystery":"O Mistério do Disparo de Canhão"
 }
};
/* Motives do passe de batalha "Mandado do Desvendador da Verdade" */
window.MOTPASS=new Set(["The Undying Flesh Mystery","The Hunted Hunter Mystery","The Soulless Mystery","The Entwined Fates Mystery","The Empty Armour Mystery","The Bygone Saint Mystery"]);
window.passTag=n=>window.MOTPASS.has(n)?'<span class="tg pass" title="Mandado do Desvendador da Verdade">Passe</span>':'';
window.ptn=(k,n)=>(window.PTN[k]&&window.PTN[k][n])||n;
/* nome PT com o original em inglês menor (pra bater com guias em inglês) */
window.ptnH=(k,n,esc)=>{const p=window.ptn(k,n);const e=esc||(s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])));return p===n?e(n):`${e(p)} <small class="en">${e(n)}</small>`};

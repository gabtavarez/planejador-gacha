(function(){var K='pg-skin',S=['','gelo','ameixa','planta'],N={'':'Atual',gelo:'Gelo',ameixa:'Ameixa',planta:'Planta'};
var q=(location.search.match(/[?&]skin=(\w*)/)||[])[1];if(q!=null&&S.indexOf(q)>=0)try{localStorage.setItem(K,q)}catch(e){}
function cur(){try{return localStorage.getItem(K)||''}catch(e){return ''}}
function apply(s){var d=document.documentElement;if(s)d.setAttribute('data-skin',s);else d.removeAttribute('data-skin');

 var b=document.querySelector('.skp');if(b)b.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x.dataset.s===s?'true':'false')})}
apply(cur());
document.addEventListener('DOMContentLoaded',function(){var b=document.createElement('div');b.className='skp';b.innerHTML=S.map(function(s){return '<button type="button" data-s="'+s+'">'+N[s]+'</button>'}).join('');
 b.addEventListener('click',function(e){var x=e.target.closest('button');if(!x)return;try{localStorage.setItem(K,x.dataset.s)}catch(_){}apply(x.dataset.s)});document.body.appendChild(b);apply(cur())})})();

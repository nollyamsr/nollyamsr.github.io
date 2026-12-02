/* Busca da Wiki: roda no aparelho, sem enviar nada a ninguém. */
(function(){
var raiz=document.documentElement.getAttribute('data-raiz')||'';
var entrada=document.getElementById('q'),caixa=document.getElementById('res');
if(!entrada)return;
var indice=null,carregando=false;
function sa(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function carregar(cb){
  if(indice)return cb();
  if(carregando)return;carregando=true;
  fetch(raiz+'busca.json').then(function(r){return r.json();}).then(function(j){
    j.forEach(function(e){e._t=sa(e.t);e._x=sa(e.x);e._p=sa(e.p);});indice=j;cb();
  }).catch(function(){caixa.innerHTML='<div class="nada">Não deu para carregar a busca.</div>';caixa.className='res on';});
}
function buscar(q){
  var termos=sa(q).split(/\s+/).filter(function(t){return t.length>0;});
  if(!termos.length)return[];
  var out=[];
  indice.forEach(function(e){
    var pt=0,ok=true;
    for(var i=0;i<termos.length;i++){
      var t=termos[i],s=0;
      if(e._t.indexOf(t)>=0)s+=e._t.indexOf(t)===0?12:8;
      if(e._p.indexOf(t)>=0)s+=3;
      if(e._x.indexOf(t)>=0)s+=1;
      if(!s){ok=false;break;}
      pt+=s;
    }
    if(ok)out.push([pt,e]);
  });
  out.sort(function(a,b){return b[0]-a[0];});
  return out.map(function(o){return o[1];});
}
function trecho(e,termos){
  var x=e.x,sx=e._x,pos=-1;
  for(var i=0;i<termos.length;i++){var p=sx.indexOf(termos[i]);if(p>=0){pos=p;break;}}
  if(pos<0)return esc(x.slice(0,110));
  var ini=Math.max(0,pos-40),fim=Math.min(x.length,pos+90);
  var s=esc(x.slice(ini,fim));
  return (ini>0?'…':'')+s+(fim<x.length?'…':'');
}
function mostrar(){
  var q=entrada.value.trim();
  if(!q){caixa.className='res';return;}
  carregar(function(){
    var termos=sa(q).split(/\s+/).filter(Boolean);
    var r=buscar(q).slice(0,12);
    if(!r.length){caixa.innerHTML='<div class="nada">Nada encontrado para “'+esc(q)+'”.</div>';}
    else caixa.innerHTML=r.map(function(e){return '<a href="'+raiz+e.u+'"><b>'+esc(e.t)+'</b><small>'+esc(e.p)+' · '+trecho(e,termos)+'</small></a>';}).join('');
    caixa.className='res on';
  });
}
var tm;entrada.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(mostrar,120);});
entrada.addEventListener('focus',function(){carregar(function(){});if(entrada.value)mostrar();});
document.addEventListener('click',function(e){if(!e.target.closest('.busca'))caixa.className='res';});
entrada.addEventListener('keydown',function(e){
  var itens=[].slice.call(caixa.querySelectorAll('a')),i=itens.findIndex(function(a){return a.classList.contains('sel');});
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!itens.length)return;
    if(i>=0)itens[i].classList.remove('sel');
    i=e.key==='ArrowDown'?(i+1)%itens.length:(i<=0?itens.length-1:i-1);itens[i].classList.add('sel');itens[i].scrollIntoView({block:'nearest'});}
  else if(e.key==='Enter'){var a=caixa.querySelector('a.sel')||caixa.querySelector('a');if(a)location.href=a.href;}
  else if(e.key==='Escape'){caixa.className='res';entrada.blur();}
});
document.addEventListener('keydown',function(e){if(e.key==='/'&&document.activeElement!==entrada&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();entrada.focus();}});
var mb=document.getElementById('menu'),sd=document.getElementById('side');
if(mb&&sd)mb.addEventListener('click',function(){sd.classList.toggle('on');});
})();

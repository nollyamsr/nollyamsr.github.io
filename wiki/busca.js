/* Wiki de Velárdia: busca, menu e navegação. Roda no aparelho, sem enviar nada a ninguém. */
(function(){
var raiz=document.documentElement.getAttribute('data-raiz')||'';
var indice=null,carregando=false,espera=[];
function sa(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function carregar(cb){
  if(indice)return cb();
  espera.push(cb);
  if(carregando)return;carregando=true;
  fetch(raiz+'busca.json').then(function(r){return r.json();}).then(function(j){
    j.forEach(function(e){e._t=sa(e.t);e._x=sa(e.x);e._p=sa(e.p);});indice=j;
    espera.splice(0).forEach(function(f){f();});
  }).catch(function(){carregando=false;espera=[];});
}
function buscar(q){
  var termos=sa(q).split(/\s+/).filter(function(t){return t.length>0;});
  if(!termos.length)return[];
  var out=[];
  indice.forEach(function(e){
    var pt=0;
    for(var i=0;i<termos.length;i++){
      var t=termos[i],s=0;
      if(e._t.indexOf(t)>=0)s+=e._t.indexOf(t)===0?12:8;
      if(e._p.indexOf(t)>=0)s+=3;
      if(e._x.indexOf(t)>=0)s+=1;
      if(!s)return;
      pt+=s;
    }
    if(e.u.indexOf('#')<0)pt+=2;
    out.push([pt,e]);
  });
  out.sort(function(a,b){return b[0]-a[0];});
  return out.map(function(o){return o[1];});
}
function marcar(txt,termos){
  var t=termos.slice().sort(function(a,b){return b.length-a.length;})[0]||'',p=t.length>1?sa(txt).indexOf(t):-1;
  if(p<0)return esc(txt);
  return esc(txt.slice(0,p))+'<mark>'+esc(txt.slice(p,p+t.length))+'</mark>'+esc(txt.slice(p+t.length));
}
function trecho(e,termos){
  var x=e.x,sx=e._x,pos=-1;
  for(var i=0;i<termos.length;i++){var p=sx.indexOf(termos[i]);if(p>=0){pos=p;break;}}
  if(pos<0)return esc(x.slice(0,110));
  var ini=Math.max(0,pos-40),fim=Math.min(x.length,pos+90);
  return (ini>0?'…':'')+marcar(x.slice(ini,fim),termos)+(fim<x.length?'…':'');
}
[].forEach.call(document.querySelectorAll('.busca'),function(bx){
  var entrada=bx.querySelector('.q'),caixa=bx.querySelector('.res');
  if(!entrada||!caixa)return;
  function mostrar(){
    var q=entrada.value.trim();
    if(!q){caixa.className='res';return;}
    carregar(function(){
      var termos=sa(q).split(/\s+/).filter(Boolean);
      var r=buscar(q).slice(0,12);
      if(!r.length)caixa.innerHTML='<div class="nada">Nada encontrado para “'+esc(q)+'”. Tente outra palavra.</div>';
      else caixa.innerHTML=r.map(function(e){return '<a href="'+raiz+e.u+'"><b>'+marcar(e.t,termos)+'</b><small><span class="cat">'+esc(e.p)+'</span>'+trecho(e,termos)+'</small></a>';}).join('');
      caixa.className='res on';
    });
  }
  var tm;entrada.addEventListener('input',function(){clearTimeout(tm);tm=setTimeout(mostrar,110);});
  entrada.addEventListener('focus',function(){carregar(function(){});if(entrada.value)mostrar();});
  entrada.addEventListener('keydown',function(e){
    var itens=[].slice.call(caixa.querySelectorAll('a')),i=itens.findIndex(function(a){return a.classList.contains('sel');});
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!itens.length)return;
      if(i>=0)itens[i].classList.remove('sel');
      i=e.key==='ArrowDown'?(i+1)%itens.length:(i<=0?itens.length-1:i-1);itens[i].classList.add('sel');itens[i].scrollIntoView({block:'nearest'});}
    else if(e.key==='Enter'){var a=caixa.querySelector('a.sel')||caixa.querySelector('a');if(a)location.href=a.href;}
    else if(e.key==='Escape'){caixa.className='res';entrada.blur();}
  });
});
document.addEventListener('click',function(e){
  [].forEach.call(document.querySelectorAll('.busca'),function(bx){if(!bx.contains(e.target))bx.querySelector('.res').className='res';});
});
function caixaPrincipal(){var g=document.querySelector('.busca.grande .q');if(g&&g.getBoundingClientRect().bottom>60)return g;return document.querySelector('.busca.topo .q');}
document.addEventListener('keydown',function(e){if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();var q=caixaPrincipal();if(q)q.focus();}});

/* menu lateral no celular */
var mb=document.getElementById('menu'),sd=document.getElementById('side'),veu=document.getElementById('veu');
function menu(on){if(!sd)return;sd.classList.toggle('on',on);if(veu)veu.classList.toggle('on',on);if(mb)mb.setAttribute('aria-expanded',on?'true':'false');document.body.style.overflow=on?'hidden':'';}
if(mb)mb.addEventListener('click',function(){menu(!sd.classList.contains('on'));});
if(veu)veu.addEventListener('click',function(){menu(false);});
if(sd)sd.addEventListener('click',function(e){if(e.target.closest('a'))menu(false);});
document.addEventListener('keydown',function(e){if(e.key==='Escape')menu(false);});
var at=sd&&sd.querySelector('a.atual');if(at&&at.scrollIntoView&&window.innerWidth>900){var r=at.getBoundingClientRect();if(r.bottom>window.innerHeight-40)sd.scrollTop+=r.top-120;}

/* links de âncora nos títulos */
[].forEach.call(document.querySelectorAll('main section[id]>h2'),function(h){
  var a=document.createElement('a');a.className='ancora';a.href='#'+h.parentNode.id;a.textContent='#';a.setAttribute('aria-label','Link desta seção');h.appendChild(a);
});

/* botão de voltar ao topo, busca do topo na capa e "Nesta página" */
var sobe=document.getElementById('sobe'),toc=[].slice.call(document.querySelectorAll('.toc a')),alvos=toc.map(function(a){return document.getElementById(a.getAttribute('href').slice(1));});
var ini=document.body.classList.contains('inicio'),grande=document.querySelector('.busca.grande');
var pend=false;
function rolar(){
  pend=false;var y=window.scrollY;
  if(sobe)sobe.classList.toggle('on',y>700);
  if(ini&&grande)document.body.classList.toggle('rolou',grande.getBoundingClientRect().bottom<60);
  if(toc.length){var k=0;for(var i=0;i<alvos.length;i++){if(alvos[i]&&alvos[i].getBoundingClientRect().top<120)k=i;}
    toc.forEach(function(a,i){a.classList.toggle('on',i===k);});}
}
window.addEventListener('scroll',function(){if(!pend){pend=true;requestAnimationFrame(rolar);}},{passive:true});
if(sobe)sobe.addEventListener('click',function(e){e.preventDefault();window.scrollTo(0,0);});
rolar();
})();

// Abas de dificuldade: a escolha vale para a wiki inteira.
(function () {
  var blocos = document.querySelectorAll(".difs"), chave = "velardia-dif", atual;
  if (!blocos.length) return;
  try { atual = localStorage.getItem(chave); } catch (e) {}
  function mostrar(d) {
    blocos.forEach(function (b) {
      var partes = b.querySelectorAll(".dif"), tem = b.querySelector('.dif[data-dif="' + d + '"]') || partes[0];
      partes.forEach(function (p) { p.hidden = p !== tem; });
      b.querySelectorAll(".abas button").forEach(function (x) { x.setAttribute("aria-selected", x.dataset.dif === tem.dataset.dif); });
    });
  }
  blocos.forEach(function (b) {
    var barra = document.createElement("div");
    barra.className = "abas"; barra.setAttribute("role", "tablist");
    b.querySelectorAll(".dif").forEach(function (p) {
      var t = p.querySelector("h4"), x = document.createElement("button");
      x.type = "button"; x.setAttribute("role", "tab"); x.dataset.dif = p.dataset.dif; x.textContent = t.textContent; t.hidden = true;
      x.addEventListener("click", function () {
        var y = barra.getBoundingClientRect().top;
        try { localStorage.setItem(chave, p.dataset.dif); } catch (e) {}
        mostrar(p.dataset.dif);
        window.scrollBy(0, barra.getBoundingClientRect().top - y);
      });
      barra.appendChild(x);
    });
    b.insertBefore(barra, b.firstChild);
  });
  mostrar(atual || "normal");
})();

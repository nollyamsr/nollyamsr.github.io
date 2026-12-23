/* Wiki de Velárdia: viagem da capa, ficha das criaturas, busca, filtros e contas. Roda no aparelho e não envia nada. */
(function () {
'use strict';
var RAIZ = document.documentElement.dataset.raiz || '', C = window.VEL_CENAS || { r: {}, s: {} };
var $ = function (i) { return document.getElementById(i); }, todos = function (q, o) { return [].slice.call((o || document).querySelectorAll(q)); };
var ELEM = { fogo: 'Fogo', gelo: 'Gelo', raio: 'Raio', caos: 'Caos', neutro: 'Neutro' }, DIFS = ['normal', 'dificil', 'pesadelo', 'inferno'], DN = ['Normal', 'Difícil', 'Pesadelo', 'Inferno'];
var TIPO = { comum: 'Monstro', guardiao: 'Guardião', chefe: 'Chefe da região', final: 'Chefe final' };
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function limpo(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function guardar(k, v) { try { localStorage.setItem('velardia-' + k, v); } catch (e) {} }
function lembrar(k) { try { return localStorage.getItem('velardia-' + k); } catch (e) { return null; } }
var pedidos = {};
function carregar(arq, nome, cb) {
  if (window[nome]) return cb(window[nome]);
  if (pedidos[arq]) return pedidos[arq].push(cb);
  pedidos[arq] = [cb];
  var s = document.createElement('script'); s.src = RAIZ + arq;
  s.onload = function () { pedidos[arq].forEach(function (f) { f(window[nome]); }); };
  s.onerror = function () { delete pedidos[arq]; };
  document.head.appendChild(s);
}
function num(n) {
  if (n < 1e6) return Math.round(n).toLocaleString('pt-BR');
  var g = n < 1e9 ? [1e6, ' mi'] : [1e9, ' bi'];
  return (n / g[0]).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + g[1];
}
function elem(e, t) { return '<span class="el e-' + e + '">' + (e !== 'neutro' ? '<img class="ie" alt="" src="' + RAIZ + 'img/elementos_elemento_' + e + '.webp">' : '') + (t || ELEM[e]) + '</span>'; }
function boneco(id, alt, larg) {
  var s = C.s[id]; if (!s) return '';
  var z = Math.min(alt / s[2], larg / s[1]), f = C.f[s[7]];
  return '<span class="boneco" aria-hidden="true" style="--n:' + s[0] + ';--w:' + (s[1] * z).toFixed(1) + 'px;--h:' + (s[2] * z).toFixed(1) + 'px;--s:' + (s[0] / s[3]).toFixed(2) + 's;--y:' + (s[8] * z).toFixed(1) + 'px;--fw:' + (f[0] * z).toFixed(1) + 'px;--fh:' + (f[1] * z).toFixed(1) + 'px;background-image:url(' + RAIZ + 'img/m/' + s[7] + '.webp)"></span>';
}
function pintar(el, rid) { var p = C.r[rid] && C.r[rid].p; if (!p) return; for (var k in p) if (k !== 'claro') el.style.setProperty('--' + k, p[k]); el.style.colorScheme = p.claro ? 'light' : 'dark'; }
function abrir(d) { if (!d.open) { d.showModal(); document.documentElement.classList.add('preso'); } }
todos('dialog').forEach(function (d) {
  d.addEventListener('close', function () { document.documentElement.classList.remove('preso'); });
  d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
});

/* ---------- dificuldade: uma escolha para a wiki inteira ---------- */
var dif = Math.max(0, DIFS.indexOf(lembrar('dif'))), ouvintes = [];
function mudarDif(i) { dif = i; guardar('dif', DIFS[i]); ouvintes.forEach(function (f) { f(); }); }
todos('.difs').forEach(function (b) {
  var partes = todos('.dif', b), barra = document.createElement('div'); barra.className = 'seg'; barra.setAttribute('role', 'group'); barra.setAttribute('aria-label', 'Dificuldade');
  partes.forEach(function (p) {
    var x = document.createElement('button'); x.type = 'button'; x.textContent = p.querySelector('h4').textContent; p.querySelector('h4').hidden = true;
    x.onclick = function () { var y = barra.getBoundingClientRect().top; mudarDif(DIFS.indexOf(p.dataset.dif)); scrollBy(0, barra.getBoundingClientRect().top - y); };
    x.dataset.d = p.dataset.dif; barra.appendChild(x);
  });
  b.insertBefore(barra, b.firstChild);
  function ver() { partes.forEach(function (p) { p.hidden = p.dataset.dif !== DIFS[dif]; }); todos('button', barra).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.d === DIFS[dif]); }); }
  ouvintes.push(ver); ver();
});

/* ---------- ficha da criatura ---------- */
var ficha = $('ficha'), aberta = null;
function abrirFicha(id) {
  carregar('criaturas.js', 'VEL_CRIATURAS', function (B) {
    var c = B[id]; if (!c) return;
    aberta = id; pintar(ficha, c.r);
    var h = '<button type="button" class="fechar" data-fechar>Fechar</button><div class="mundo vitral" data-cena="' + c.r + '" data-gente="' + id + ':.5" data-alto="' + (c.t === 'comum' ? 78 : 138) + '" data-sobra="14" data-fim=".16"></div><div class="dentro">';
    h += '<h2>' + esc(c.n) + '</h2><p class="sub">' + TIPO[c.t] + ' do Ato ' + c.a + ', <a href="' + RAIZ + 'aventura/ato-' + c.a + '.html#' + c.r + '">' + esc(c.rn) + '</a>' + (c.t === 'comum' ? '' : ', fase ' + c.f) + '</p>';
    h += '<dl class="elementos"><div class="forte"><dt>Leve</dt><dd>' + (c.w ? elem(c.w) + '<small>dano em dobro</small>' : 'Qualquer um<small>não tem fraqueza</small>') + '</dd></div><div><dt>Ele é de</dt><dd>' + elem(c.e) + '</dd></div>' +
      (c.z.length ? '<div><dt>Resiste a</dt><dd>' + c.z.map(function (e) { return elem(e); }).join(' ') + '</dd></div>' : '') + '</dl>';
    if (c.c) h += '<p><b>' + esc(c.p) + '.</b> ' + esc(c.c) + '</p>';
    if (c.g) h += '<h3>Golpes</h3><ul>' + c.g.map(function (g) { return '<li><b>' + esc(g[0]) + '.</b> ' + g[1] + '.</li>'; }).join('') +
      (c.v ? '<li><b>Na metade da Vida.</b> ' + c.v.charAt(0).toUpperCase() + c.v.slice(1) + '.</li>' : '') + (c.fu ? '<li><b>Com 30% da Vida.</b> Entra em Fúria: bate 40% mais forte e fica 30% mais rápido.</li>' : '') + '</ul>';
    if (c.et) h += '<p><b>1ª vitória:</b> ' + c.et + ' de Éter' + (c.t === 'guardiao' ? ', só na Normal.' : ' em cada dificuldade.') + '</p>';
    if (c.rl) h += '<p class="reliquia"><img class="ic p" alt="" src="' + RAIZ + 'img/reliquias_' + c.rl[0] + '.webp"><span><b>' + esc(c.rl[1]) + '</b> (Relíquia, 1ª vitória, ' + c.rl[3] + '). ' + esc(c.rl[2]) + '</span></p>';
    h += '<h3>Números</h3><div class="seg" role="group" aria-label="Dificuldade">' + DN.map(function (n, i) { return '<button type="button" data-d="' + i + '">' + n + '</button>'; }).join('') + '</div><dl class="grandes"></dl></div>';
    ficha.innerHTML = h; ficha._c = c; numeros(); abrir(ficha); ficha.scrollTop = 0;
    if (window.acenderCenas) window.acenderCenas(ficha);
  });
}
function numeros() {
  if (!ficha || !ficha._c) return; var v = ficha._c.d[DIFS[dif]], alvo = ficha.querySelector('.grandes'); if (!alvo) return;
  alvo.innerHTML = ['Nível', 'Vida', 'Ataque', 'Ouro', 'XP'].map(function (n, i) { return '<div><dt>' + n + '</dt><dd>' + num(v[i]) + '</dd></div>'; }).join('');
  todos('.seg button', ficha).forEach(function (b, i) { b.setAttribute('aria-pressed', i === dif); });
}
ouvintes.push(numeros);
if (ficha) ficha.addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) mudarDif(+b.dataset.d); if (e.target.closest('[data-fechar]')) ficha.close(); });
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-bicho]'); if (b) return abrirFicha(b.dataset.bicho);
  if (e.target.closest('[data-busca]')) { abrir($('busca')); $('q').focus(); carregar('indice.js', 'VEL_INDICE', preparar); }
  if (e.target.closest('[data-menu]')) abrir($('menu'));
});

/* ---------- busca ---------- */
var COLA = /^(a|o|as|os|e|de|do|da|dos|das|no|na|em|um|uma|que|qual|como|onde|para|pra|por|meu|minha|com|se|eu)$/, pronto = null, q = $('q'), res = $('res');
function preparar(I) { if (pronto) return; I.forEach(function (e) { e._t = limpo(e.t); e._x = limpo(e.x); e._p = limpo(e.p); }); pronto = I; procurar(); }
function procurar() {
  var frase = limpo(q.value).trim(), t = frase.split(/\s+/).filter(Boolean), uteis = t.filter(function (w) { return !COLA.test(w); });
  if (!pronto) return;
  if (!t.length) { res.innerHTML = '<p class="dica">Tente: ' + ['Vórax', 'refino', 'ovo', 'Torre', 'Gelo'].map(function (x) { return '<button type="button">' + x + '</button>'; }).join(' ') + '</p>'; return; }
  if (uteis.length) t = uteis;
  /* palavra rara vale mais; quem tem todas as palavras vem na frente de quem tem só algumas */
  var peso = t.map(function (w) { return Math.log((pronto.length + 1) / (1 + pronto.filter(function (e) { return e._t.indexOf(w) >= 0 || e._x.indexOf(w) >= 0; }).length)) + .4; });
  var r = [], mais = 0;
  pronto.forEach(function (e) {
    var p = 0, n = 0;
    t.forEach(function (w, i) { var a = (' ' + e._t).indexOf(' ' + w), s = (a === 0 ? 14 : a > 0 ? 11 : e._t.indexOf(w) >= 0 ? 5 : 0) + (e._p.indexOf(w) >= 0 ? 3 : 0) + (e._x.indexOf(w) >= 0 ? 1.5 : 0); if (s) { n++; p += s * peso[i]; } });
    if (!n) return;
    if (e.u.indexOf('#') < 0) p += 5; if (e.b) p += 1; if (e._t === frase) p += 30;
    mais = Math.max(mais, n); r.push([p, e, n]);
  });
  r = r.filter(function (x) { return x[2] === mais; }).sort(function (a, b) { return b[0] - a[0]; });
  res.innerHTML = r.length ? r.slice(0, 24).map(function (x, i) {
    var e = x[1], k = e._x.indexOf(t[0]), ini = k > 40 ? e.x.lastIndexOf(' ', k - 24) + 1 : 0, corte = e.x.slice(ini, ini + 90); if (ini + 90 < e.x.length) corte = corte.replace(/\s+\S*$/, '') + '…';
    return '<a role="option" href="' + RAIZ + e.u + '"' + (i ? '' : ' class="sel"') + (e.b && e.b.indexOf('pet_') ? ' data-b="' + e.b + '"' : '') + '>' + (e.b ? '<span class="mini">' + boneco(e.b, 40, 44) + '</span>' : '') + '<span><b>' + esc(e.t) + '</b><small>' + esc(e.p) + (e.x ? '. ' + esc((ini ? '…' : '') + corte) : '') + '</small></span></a>';
  }).join('') : '<p class="dica">Nada com “' + esc(q.value) + '”. Tente o nome do monstro, do item ou da tela do jogo.</p>';
}
if (q) {
  q.addEventListener('input', procurar);
  q.addEventListener('keydown', function (e) {
    var l = todos('a', res), i = l.findIndex(function (a) { return a.classList.contains('sel'); });
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!l.length) return; l[i] && l[i].classList.remove('sel'); i = (i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length; l[i].classList.add('sel'); l[i].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Enter') { e.preventDefault(); if (l[i]) l[i].click(); }
  });
  res.addEventListener('click', function (e) {
    var b = e.target.closest('.dica button'); if (b) { q.value = b.textContent; procurar(); q.focus(); return; }
    var a = e.target.closest('a'); if (!a) return;
    $('busca').close(); if (a.dataset.b) { e.preventDefault(); abrirFicha(a.dataset.b); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); document.querySelector('[data-busca]').click(); } });
}

/* ---------- capa: a viagem ---------- */
var gj = $('guia');
if (gj && window.Mundo) (function () {
  var G = JSON.parse(gj.textContent), jan = $('capa-mundo'), cv = document.createElement('canvas'), estr = $('v-estrada'), ato = $('v-ato'), nf = $('v-fase'), ach = $('achados');
  cv.setAttribute('aria-hidden', 'true'); jan.appendChild(cv);
  var PASSO = 150, fase = Math.min(1000, Math.max(1, +(lembrar('fase') || 25))), alvo = fase * PASSO, raiz = document.documentElement;
  function reg(f) { return G.regs[Math.min(39, Math.floor((f - 1) / 25))]; }
  function quem(f) { var r = reg(f), k = (f - 1) % 25; if (k === 12) return [r.c[0]]; if (k === 24) return [r.c[1]]; return [r.m[f % 4], r.m[(f + 1 + (f >> 2)) % 4]]; }
  var m = new Mundo(cv, { regiao: reg(fase).i, alto: 214, sobra: 30, fim: .22, x: alvo, move: function (m) { return Math.abs(alvo - m.x) > .5; },
    antes: function (m, dt) {
      var falta = alvo - m.x, passo = falta * Math.min(1, dt * 4.2), min = 70 * dt;
      if (Math.abs(passo) < min) passo = Math.abs(falta) < min ? falta : (falta > 0 ? min : -min);
      m.x += passo; m.vel = dt ? passo / dt : 0;
      var aqui = Math.min(1000, Math.max(1, Math.round(m.x / PASSO)));
      if (Math.abs(falta) < 1500 || Math.random() < .05) { var r = reg(aqui); if (r.i !== m.reg) { m.irPara(r.i); vestir(r.i); } }
      var hx = m.W * (m.W > 800 ? .3 : .24), S = m.S, a0 = Math.max(1, aqui - 3), a1 = Math.min(1000, aqui + 6);
      for (var f = a0; f <= a1; f++) {
        if (reg(f).i !== m.reg) continue;
        var q = quem(f), base = hx + (f * PASSO - m.x) * S + (q.length === 1 ? 88 : 62) * S;
        q.forEach(function (id, i) { m.boneco(id, base + i * 40 * S, -1); });
      }
      m.boneco(Math.abs(m.vel) > 12 ? 'heroi_andar' : 'heroi_parado', hx, m.vel < -12 ? -1 : 1);
    } });
  function vestir(id) { pintar(raiz, id); var t = document.querySelector('meta[name=theme-color]'); if (t && C.r[id]) t.content = C.r[id].fundo; m.op.cor = C.r[id] && C.r[id].fundo; }
  function dizer() {
    var r = reg(fase), k = (fase - 1) % 100 + 1, i = (fase - 1) % 25, n = r.l[dif], ini = fase - 1 - i, chefe = i <= 12 ? 0 : 1, fc = ini + (chefe ? 25 : 13), kc = (fc - 1) % 100 + 1;
    var ab = dif === 0 ? G.abre.filter(function (a) { return a[0] > fase; })[0] : null, ja = dif === 0 ? G.abre.filter(function (a) { return a[0] <= fase; }).pop() : null;
    var rl = G.rel.filter(function (x) { return x[1] === DN[dif] && x[0] >= fase; })[0];
    carregar('criaturas.js', 'VEL_CRIATURAS', function (B) {
      var c = B[r.c[chefe]], h = '';
      h += '<div><h2>' + esc(r.n) + '</h2><p>Ato ' + r.a + ', ' + esc(G.atos[r.a - 1]) + ', fase ' + k + '. Monstros no nível ' + (n[0] === n[1] ? n[0] : n[0] + ' a ' + n[1]) + '.</p><p><a href="aventura/ato-' + r.a + '.html#' + r.i + '">Quem vive aqui e o que cai</a></p></div>';
      h += '<div class="alvo"><button type="button" class="retrato" data-bicho="' + r.c[chefe] + '" aria-label="Ficha de ' + esc(c.n) + '">' + boneco(r.c[chefe], 96, 120) + '</button><div><h2>' + esc(c.n) + '</h2><p>' + (fc === fase ? 'É o chefe desta fase. ' : 'Seu próximo chefe, na fase ' + kc + '. ') +
        (c.w ? 'Leve ' + elem(c.w) + ', que dá dano em dobro.' : 'Não tem fraqueza.') + '</p><p><button type="button" class="lk" data-bicho="' + r.c[chefe] + '">Como vencer</button></p></div></div>';
      h += '<div><h2>O que vem</h2>' + (ab ? '<p><b>Fase ' + ab[0] + ':</b> <a href="' + ab[2] + '">' + esc(ab[1]) + '</a>.</p>' : '') +
        (rl ? '<p><b>Fase ' + ((rl[0] - 1) % 100 + 1) + (Math.ceil(rl[0] / 100) !== r.a ? ' do Ato ' + Math.ceil(rl[0] / 100) : '') + ':</b> a Relíquia ' + esc(rl[3]) + '. ' + esc(rl[4]) + '</p>' : '') +
        (!ab && !rl ? '<p>Você já passou por tudo que abre no ' + DN[dif] + '. Falta o Ignaroth.</p>' : '') + (ja && ab && ja[0] > 1 ? '<p class="mudo">Já abriu: ' + esc(ja[1]) + ', na fase ' + ja[0] + '.</p>' : '') + '</div>';
      ach.innerHTML = h;
    });
  }
  function ir(f, calado) {
    fase = Math.min(1000, Math.max(1, Math.round(f) || 1)); alvo = fase * PASSO; m.suja = true;
    estr.value = fase; estr.style.setProperty('--p', (fase - 1) / 9.99 + '%'); ato.value = Math.ceil(fase / 100); if (document.activeElement !== nf || !calado) nf.value = (fase - 1) % 100 + 1;
    estr.setAttribute('aria-valuetext', 'Ato ' + ato.value + ', fase ' + ((fase - 1) % 100 + 1)); guardar('fase', fase);
    todos('.marcos button').forEach(function (b, i) { b.classList.toggle('on', i < +ato.value); }); dizer();
  }
  estr.addEventListener('input', function () { ir(+estr.value); });
  ato.addEventListener('change', function () { ir((+ato.value - 1) * 100 + (+nf.value || 1)); });
  nf.addEventListener('input', function () { if (nf.value) ir((+ato.value - 1) * 100 + Math.min(100, Math.max(1, +nf.value)), true); });
  nf.addEventListener('blur', function () { ir(fase); });
  $('v-menos').onclick = function () { ir(fase - 1); }; $('v-mais').onclick = function () { ir(fase + 1); };
  todos('.marcos button').forEach(function (b) { b.onclick = function () { ir(+b.dataset.f); }; });
  var bd = todos('.comando .seg button');
  bd.forEach(function (b, i) { b.onclick = function () { mudarDif(i); }; });
  function marcaDif() { bd.forEach(function (b, i) { b.setAttribute('aria-checked', i === dif); }); dizer(); }
  ouvintes.push(marcaDif); m.irPara(reg(fase).i); m.mescla = 1; m.x = alvo - 260; vestir(reg(fase).i); ir(fase); marcaDif();
})();

/* ---------- filtros do Bestiário ---------- */
var fl = $('filtros');
if (fl) (function () {
  var feras = todos('.fera'), secs = todos('.ato-feras'), nome = $('f-nome'), fa = $('f-ato'), est = { tipo: '', fraco: '' };
  function filtrar() {
    var t = limpo(nome.value).trim(), n = 0;
    secs.forEach(function (s) {
      var v = 0; todos('.fera', s).forEach(function (b) {
        var ok = (!fa.value || fa.value === s.dataset.ato) && (!est.tipo || est.tipo === b.dataset.t) && (!est.fraco || est.fraco === b.dataset.w) && (!t || b.dataset.n.indexOf(t) >= 0);
        b.hidden = !ok; if (ok) v++;
      }); s.hidden = !v; n += v;
    });
    $('f-conta').innerHTML = '<b>' + n + '</b> ' + (n === 1 ? 'criatura' : 'criaturas'); $('f-vazio').hidden = n > 0;
  }
  todos('.filtro', fl).forEach(function (g) {
    g.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var k = g.dataset.filtro; est[k] = est[k] === b.dataset.v ? '' : b.dataset.v; todos('button', g).forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.v === est[k]); }); filtrar(); });
  });
  nome.addEventListener('input', filtrar); fa.addEventListener('change', filtrar);
  $('f-limpar').onclick = function () { nome.value = ''; fa.value = ''; est = { tipo: '', fraco: '' }; todos('.filtro button', fl).forEach(function (x) { x.setAttribute('aria-pressed', false); }); filtrar(); };
  function porEndereco() { var i = location.hash.slice(1), b = i && $(i); if (b && b.classList.contains('fera')) abrirFicha(i); }
  addEventListener('hashchange', porEndereco); porEndereco();
})();

/* ---------- pets: um de cada vez ---------- */
todos('[data-escolha]').forEach(function (e) {
  var abas = todos('[role=tab]', e), arts = todos('.pet', e); e.classList.add('viva');
  function ver(id, rolar) {
    if (!arts.some(function (a) { return a.id === id; })) id = arts[0].id;
    arts.forEach(function (a) { a.hidden = a.id !== id; }); abas.forEach(function (a) { var on = a.hash === '#' + id; a.setAttribute('aria-selected', on); a.tabIndex = on ? 0 : -1; if (on && rolar) a.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  }
  abas.forEach(function (a, i) {
    a.addEventListener('click', function (ev) { ev.preventDefault(); ver(a.hash.slice(1), true); history.replaceState(null, '', a.hash); });
    a.addEventListener('keydown', function (ev) { var d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0; if (d) { ev.preventDefault(); var p = abas[(i + d + abas.length) % abas.length]; p.focus(); p.click(); } });
  });
  ver(location.hash.slice(1) || (arts.length > 3 ? arts[arts.length - 3].id : arts[0].id)); addEventListener('hashchange', function () { ver(location.hash.slice(1), true); });
});

/* ---------- habilidades no nível do herói ---------- */
var hn = $('h-nivel');
if (hn) (function () {
  var hs = todos('details.hab'), v = +(lembrar('nivel') || 20); hn.value = v;
  hs.forEach(function (d) { var x = document.createElement('dl'); x.className = 'agora'; d.querySelector('.dentro').insertBefore(x, d.querySelector('.dentro').firstChild); });
  function ver() {
    var n = +hn.value, ab = 0, prox = null; hn.style.setProperty('--p', (n - 1) / .99 + '%'); $('h-saida').textContent = n;
    hs.forEach(function (d) {
      var s = d.dataset.sobe.split(',').map(Number), k = s.filter(function (x) { return x <= n; }).length, l = JSON.parse(d.dataset.linhas), dl = d.querySelector('.agora');
      d.classList.toggle('fechada', !k); d.querySelector('.lv').textContent = k ? 'Nível ' + k : 'Abre no ' + s[0]; if (k) ab++; else if (!prox || s[0] < prox[0]) prox = [s[0], d.querySelector('.nome b').textContent];
      dl.innerHTML = l.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[Math.max(1, k)]) + '</dd></div>'; }).join('');
    });
    $('h-resumo').innerHTML = '<b>' + ab + ' de ' + hs.length + '</b> abertas. ' + (prox ? 'A próxima é ' + esc(prox[1]) + ', no nível ' + prox[0] + '.' : 'O kit está completo.'); guardar('nivel', n);
  }
  hn.addEventListener('input', ver); ver();
  function porEndereco() { var d = $(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView({ block: 'center' }); } }
  addEventListener('hashchange', porEndereco); porEndereco();
})();

/* ---------- conta do refino: média de marteladas com a chance e a Bigorna ---------- */
todos('[data-refino]').forEach(function (e) {
  var R = JSON.parse(e.dataset.refino), de = $('r-de'), ate = $('r-ate');
  function ver() {
    var a = +de.value, b = +ate.value, t = 0, pior = 0, cr = {}; if (b <= a) { b = Math.min(R.length, a + 1); ate.value = b; }
    for (var i = a; i < b; i++) { var p = R[i][0], n = p >= 1 ? 1 : (1 - Math.pow(1 - p, R[i][1] + 1)) / p, m = p >= 1 ? 1 : R[i][1] + 1; t += n; pior += m; var c = cr[R[i][3]] = cr[R[i][3]] || [0, 0]; c[0] += n * R[i][2]; c[1] += m * R[i][2]; }
    var f = function (x) { return Math.ceil(x - 1e-9).toLocaleString('pt-BR'); };
    $('r-saida').innerHTML = Object.keys(cr).map(function (k) { return '<div><strong>' + f(cr[k][0]) + '</strong><span>' + (k === 'Bruto' ? 'Cristais Brutos' : k === 'Lapidado' ? 'Cristais Lapidados' : 'Cristais Puros') + '</span><small>no azar total, ' + f(cr[k][1]) + '</small></div>'; }).join('') +
      '<div><strong>' + f(t) + '</strong><span>marteladas, em média</span><small>a Bigorna garante em até ' + f(pior) + '</small></div>';
  }
  de.onchange = ate.onchange = ver; ver();
});

/* ---------- "Nesta página" acompanha a leitura ---------- */
var toc = todos('.toc a');
if (toc.length) { var ob = new IntersectionObserver(function () { var k = 0; toc.forEach(function (a, i) { var s = $(a.hash.slice(1)); if (s && s.getBoundingClientRect().top < 140) k = i; }); toc.forEach(function (a, i) { a.classList.toggle('on', i === k); }); }, { rootMargin: '-120px 0px -60% 0px' }); toc.forEach(function (a) { var s = $(a.hash.slice(1)); if (s) ob.observe(s); }); }
var aq = document.querySelector('.irmas [aria-current]'); if (aq) (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { aq.parentNode.scrollLeft = aq.offsetLeft - aq.parentNode.offsetLeft - 24; });
})();

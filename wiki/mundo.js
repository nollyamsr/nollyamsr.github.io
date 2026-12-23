/* Velárdia, a cena viva da wiki: o mesmo cenário em camadas da luta, com os bonecos do jogo andando nele.
   Uso: new Mundo(canvas, {regiao:'cripta', gente:[{id:'lobo',x:.7}], heroi:.25}) ou, na capa, com .viagem(fase). */
(function () {
'use strict';
var RAIZ = document.documentElement.dataset.raiz || '', D = window.VEL_CENAS || { r: {}, s: {} };
var PARADO = matchMedia('(prefers-reduced-motion: reduce)');
var IMG = {};
function img(u) {
  if (!IMG[u]) { var i = IMG[u] = new Image(); i.decoding = 'async'; i.onload = function () { i.ok = true; vivos.forEach(function (m) { m.suja = true; }); }; i.src = RAIZ + 'img/' + u; }
  return IMG[u];
}
/* medidas em pontos do cenário (1 ponto = 2 da régua do jogo) */
var FUNDO = 424, CHAO = 356, Y_FUNDO = -12, Y_MEIO = 176, Y_CHAO = 188, PE = 222, TOPO = -8;
var vivos = [], rodando = false, antes = 0;

function Mundo(cv, op) {
  op = op || {};
  this.cv = cv; this.cx = cv.getContext('2d', { alpha: false });
  this.op = op; this.t = Math.random() * 9; this.x = op.x || 0; this.reg = op.regiao; this.velha = null; this.mescla = 1;
  this.gente = op.gente || []; this.po = []; this.visivel = true; this.suja = true; this.anda = 0;
  var eu = this;
  new ResizeObserver(function () { eu.medir(); }).observe(cv.parentNode);
  new IntersectionObserver(function (e) { eu.visivel = e[e.length - 1].isIntersecting; ligar(); }, { rootMargin: '80px' }).observe(cv);
  this.medir(); vivos.push(this); ligar();
}
Mundo.prototype.medir = function () {
  var b = this.cv.parentNode.getBoundingClientRect(), W = Math.max(1, Math.round(b.width)), H = Math.max(1, Math.round(b.height));
  var s = this.op.escala || Math.max(2, Math.round(H / (this.op.alto || 236)), Math.ceil(H / 300));
  if (this.cv.width !== W) this.cv.width = W;
  if (this.cv.height !== H) this.cv.height = H;
  this.W = W; this.H = H; this.S = s; this.cx.imageSmoothingEnabled = false;
  /* a linha do pé fica a uma distância fixa do fim da janela */
  this.y0 = Math.max(TOPO, PE + (this.op.sobra || 22) - H / s);
  this.suja = true; this.desenhar();
};
/* repete a camada para os lados, uma vez direita e uma espelhada, igual ao jogo: assim a emenda não aparece */
function repetir(m, im, sx, sy, sw, sh, x, y, w) {
  var S = m.S, L = w * S, g = m.cx, n = Math.floor(x * S / L), Y = Math.round((y - m.y0) * S);
  for (var p = Math.round(n * L - x * S); p < m.W; p += L, n++) {
    if (n & 1) { g.save(); g.translate(p + L, 0); g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, 0, Y, L, sh * S); g.restore(); }
    else g.drawImage(im, sx, sy, sw, sh, p, Y, L, sh * S);
  }
}
Mundo.prototype.lugar = function (id, alfa) {
  var r = D.r[id]; if (!r) return true;
  var f = img('c/' + r.a + '_v.webp'), g = this.cx;
  if (!f.ok) { if (alfa >= 1) { g.fillStyle = r.fundo; g.fillRect(0, 0, this.W, this.H); } return false; }
  g.globalAlpha = alfa;
  var S = this.S, hor = (Y_CHAO - this.y0) * S;
  g.fillStyle = r.base; g.fillRect(0, 0, this.W, hor);
  repetir(this, f, 0, 0, FUNDO, 215, this.x * .22, Y_FUNDO, FUNDO);
  repetir(this, f, 0, 215, CHAO, 42, this.x * .5 + 20, Y_MEIO, CHAO);
  repetir(this, f, 0, 257, CHAO, 200, this.x, Y_CHAO, CHAO);
  var fim = (Y_CHAO + 200 - this.y0) * S;
  if (fim < this.H) { g.fillStyle = r.base; g.fillRect(0, fim, this.W, this.H - fim); }
  g.globalAlpha = 1;
  return true;
};
Mundo.prototype.irPara = function (id) {
  if (id === this.reg) return;
  this.velha = this.reg; this.reg = id; this.mescla = 0; this.po = []; this.suja = true;
};
/* um boneco: a tira tem os quadros lado a lado; o pé dele encosta no chão */
Mundo.prototype.boneco = function (id, x, lado, esc, quadro, pe) {
  var s = D.s[id]; if (!s) return null;
  var im = img('m/' + s[7] + '.webp'), S = this.S, w, h, z = s[6] ? (esc || s[4]) * S : Math.max(1, Math.round((esc || s[4]) * S)), cabe = (this.op.cabe || 0) * this.W, y = ((pe || PE) - this.y0) * S, g = this.cx;
  if (cabe && s[1] * z > cabe) z = cabe / s[1];
  if (!s[6] && y > 40 && s[2] * z > y - 6) z = (y - 6) / s[2];
  w = s[1] * z; h = s[2] * z;
  var cx = Math.round(x), topo = Math.round(y - h);
  if (cx + w / 2 < -20 || cx - w / 2 > this.W + 20) return null;
  g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.ellipse(cx, y - S * .5, w * .36, Math.max(3, S * 2.6), 0, 0, 7); g.fill();
  if (im.ok) {
    var q = quadro == null ? Math.floor(this.t * s[3] + s[5]) % s[0] : quadro % s[0];
    g.save(); g.translate(cx, topo); if (lado < 0) g.scale(-1, 1);
    g.imageSmoothingEnabled = !!s[6];
    g.drawImage(im, q * s[1], s[8], s[1], s[2], -Math.round(w / 2), 0, Math.round(w), Math.round(h)); g.restore();
    g.imageSmoothingEnabled = false;
  }
  return { x: cx - w / 2, y: topo, w: w, h: h };
};
Mundo.prototype.clima = function (dt) {
  var r = D.r[this.reg]; if (!r || PARADO.matches) return;
  var g = this.cx, S = this.S, n = Math.min(54, Math.round(this.W / 26)), W = this.W, H = this.H, t = r.clima;
  while (this.po.length < n) this.po.push({ x: Math.random() * W, y: Math.random() * H, v: .5 + Math.random(), f: Math.random() * 7, c: r.cores[this.po.length % r.cores.length], g: Math.random() < .25 ? 2 : 1 });
  for (var i = 0; i < n; i++) {
    var p = this.po[i], a = .75;
    if (t === 'sobe') { p.y -= p.v * 26 * dt; p.x += Math.sin(this.t * 1.3 + p.f) * 12 * dt; a = Math.min(1, Math.max(0, p.y / H)); }
    else if (t === 'cai') { p.y += p.v * 34 * dt; p.x += Math.sin(this.t + p.f) * 14 * dt; }
    else if (t === 'vento') { p.x -= p.v * 70 * dt; p.y += Math.sin(this.t + p.f) * 8 * dt; a = .45; }
    else { p.x += Math.sin(this.t * .7 + p.f) * 12 * dt; p.y += Math.cos(this.t * .5 + p.f * 2) * 9 * dt; a = .35 + .6 * Math.abs(Math.sin(this.t * 1.1 + p.f)); }
    p.x -= (this.vel || 0) * S * dt * p.v;
    if (p.y < -4) p.y = H; if (p.y > H + 4) p.y = -4; if (p.x < -4) p.x = W; if (p.x > W + 4) p.x = -4;
    g.globalAlpha = a * .85; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), S * p.g, S * p.g);
  }
  g.globalAlpha = 1;
};
Mundo.prototype.desenhar = function (dt) {
  dt = dt || 0;
  if (this.mescla < 1) { this.mescla = Math.min(1, this.mescla + dt * 2.6); if (this.velha) this.lugar(this.velha, 1); if (!this.lugar(this.reg, this.mescla)) this.mescla = Math.min(this.mescla, .02); }
  else this.lugar(this.reg, 1);
  this.caixas = [];
  if (this.op.antes) this.op.antes(this, dt);
  for (var i = 0; i < this.gente.length; i++) {
    var p = this.gente[i], b = this.boneco(p.id, p.x <= 1 ? p.x * this.W : p.x, p.lado || -1, p.esc, null, p.pe);
    this.caixas.push(b);
  }
  if (this.op.depois) this.op.depois(this, dt);
  this.clima(dt);
  /* o chão some na cor da página */
  var r = D.r[this.reg], h = Math.round(this.H * (this.op.fim || .1)), g = this.cx, cor = this.op.cor || r && r.fundo;
  if (cor) { var gr = g.createLinearGradient(0, this.H - h, 0, this.H); gr.addColorStop(0, cor + '00'); gr.addColorStop(1, cor); g.fillStyle = gr; g.fillRect(0, this.H - h, this.W, h); }
};
function quadro(agora) {
  if (agora - antes < 30) { requestAnimationFrame(quadro); return; } /* 30 quadros bastam e poupam bateria */
  var dt = Math.min(.05, (agora - antes) / 1000); antes = agora;
  var algum = false;
  vivos.forEach(function (m) {
    if (!m.visivel) return; algum = true;
    if (PARADO.matches && !m.suja && !(m.op.move && m.op.move(m))) return;
    m.t += PARADO.matches ? 0 : dt; m.suja = false; m.desenhar(dt);
  });
  if (algum && !document.hidden) requestAnimationFrame(quadro); else rodando = false;
}
function ligar() { if (!rodando && !document.hidden) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } }
document.addEventListener('visibilitychange', ligar);
Mundo.PE = PE; Mundo.D = D; Mundo.img = img; window.Mundo = Mundo;

/* cenas simples: <div class="mundo" data-cena="cripta" data-gente="lobo:.7 goblin:.8:1"> */
function acender(el) {
  if (el._m) return; var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.insertBefore(cv, el.firstChild);
  var gente = (el.dataset.gente || '').split(' ').filter(Boolean).map(function (x) { var p = x.split(':'); return { id: p[0], x: +p[1], lado: +(p[2] || -1), esc: p[3] ? +p[3] : 0, pe: p[4] ? +p[4] : 0 }; });
  el._m = new Mundo(cv, { regiao: el.dataset.cena, gente: gente, alto: +el.dataset.alto || 0, cor: el.dataset.cor, sobra: +el.dataset.sobra || 0, fim: +el.dataset.fim || 0, x: +el.dataset.x || 0, cabe: +el.dataset.cabe || 0 });
}
var perto = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { perto.unobserve(e.target); acender(e.target); } }); }, { rootMargin: '400px' });
window.acenderCenas = function (onde) { [].forEach.call((onde || document).querySelectorAll('.mundo[data-cena]'), function (e) { perto.observe(e); }); };
window.acenderCenas();
})();

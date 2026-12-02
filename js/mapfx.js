/* ANIMAÇÃO DOS MAPAS (só visual): Pântano = névoa passando + vagalumes roxos; Vila Natalina = neve em duas camadas + brilhos nas luzes.
 * back() é desenhado logo depois da arte (atrás dos lutadores); front() por cima de tudo. Sem desfoque; ~100 partículas. */
(function () {
  'use strict';
  var R = Math.random, st = {}, last = 0;
  function init(id) {
    var s = { ff: [], sn: [], sn2: [], tw: [] }, i;
    for (i = 0; i < 22; i++) s.ff.push({ x: R(), y: .25 + R() * .6, ph: R() * 6, sp: .03 + R() * .05, a: R() * 6 });
    for (i = 0; i < 55; i++) s.sn.push({ x: R(), y: R(), v: .03 + R() * .05, z: 1 + R() * 1.5, ph: R() * 6 });
    for (i = 0; i < 22; i++) s.sn2.push({ x: R(), y: R(), v: .1 + R() * .12, z: 3 + R() * 3, ph: R() * 6 });
    for (i = 0; i < 22; i++) s.tw.push({ x: R(), y: .06 + R() * .6, ph: R() * 6, sp: 1 + R() * 2.2 });
    return s;
  }
  function get(id) { return st[id] || (st[id] = init(id)); }
  var frameT = 0, frameDt = 0;
  function tick() { var n = performance.now(); if (n - frameT > 2) { frameDt = frameT ? Math.min(.05, (n - frameT) / 1000) : 0; frameT = n; } return frameDt; }
  window.SLMapFX = {
    back: function (ctx, W, H, id, camX) {
      var s = get(id), dt = tick(), t = performance.now() / 1000, i, o, k = H / 450, par = (camX || 0) * .0002;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      if (id === 'swamp') {
        for (i = 0; i < 3; i++) {                                   // névoa: faixas largas deslizando devagar
          var gx = ((t * (9 + i * 5) + i * W * .4) % (W * 1.6)) - W * .3, gy = H * (.5 + i * .12) + Math.sin(t * .4 + i) * 6 * k, g = ctx.createLinearGradient(0, gy - 40 * k, 0, gy + 40 * k);
          g.addColorStop(0, 'rgba(150,110,230,0)'); g.addColorStop(.5, 'rgba(170,130,255,' + (.2 + .08 * Math.sin(t * .6 + i)) + ')'); g.addColorStop(1, 'rgba(150,110,230,0)');
          ctx.fillStyle = g; ctx.fillRect(gx - W * .5, gy - 40 * k, W, 80 * k);
        }
        for (i = 0; i < s.ff.length; i++) {                         // vagalumes
          o = s.ff[i]; o.a += dt * .6; var x = ((o.x + Math.sin(o.a + o.ph) * .02 - par) % 1 + 1) % 1 * W, y = (o.y + Math.cos(o.a * 1.3 + o.ph) * .03) * H, fl = .35 + .65 * Math.abs(Math.sin(t * 1.5 + o.ph));
          ctx.globalAlpha = fl * .35; ctx.fillStyle = '#c98bff'; ctx.fillRect(Math.round(x - 4 * k), Math.round(y - 4 * k), 10 * k, 10 * k);
          ctx.globalAlpha = fl; ctx.fillStyle = '#f3dcff'; ctx.fillRect(Math.round(x - k), Math.round(y - k), 3 * k, 3 * k);
        }
      } else if (id === 'xmas') {
        for (i = 0; i < s.tw.length; i++) {                         // brilhos nas luzes e nas estrelas
          o = s.tw[i]; var a = Math.max(0, Math.sin(t * o.sp + o.ph)); if (a < .55) continue; var tx = ((o.x - par) % 1 + 1) % 1 * W, ty = o.y * H, r = 5 * k * a;
          ctx.globalAlpha = a; ctx.fillStyle = '#fff6c8'; ctx.fillRect(Math.round(tx - r), Math.round(ty), r * 2, Math.max(1, k)); ctx.fillRect(Math.round(tx), Math.round(ty - r), Math.max(1, k), r * 2);
        }
        ctx.fillStyle = '#fff';
        for (i = 0; i < s.sn.length; i++) { o = s.sn[i]; o.y += o.v * dt; o.x += Math.sin(t * .8 + o.ph) * .01 * dt + .006 * dt; if (o.y > 1) { o.y = -.02; o.x = R(); } ctx.globalAlpha = .55; ctx.fillRect(Math.round(((o.x - par) % 1 + 1) % 1 * W), Math.round(o.y * H), o.z * k, o.z * k); }
      }
      ctx.restore();
    },
    front: function (ctx, W, H, id) {
      if (id !== 'xmas') return; var s = get(id), t = performance.now() / 1000, k = H / 450, i, o, dt = frameDt;
      ctx.save(); ctx.fillStyle = '#fff'; ctx.imageSmoothingEnabled = false;
      for (i = 0; i < s.sn2.length; i++) { o = s.sn2[i]; o.y += o.v * dt; o.x += (Math.sin(t * .9 + o.ph) * .02 + .02) * dt; if (o.y > 1.02) { o.y = -.03; o.x = R(); } if (o.x > 1) o.x -= 1; ctx.globalAlpha = .85; ctx.fillRect(Math.round(o.x * W), Math.round(o.y * H), o.z * k, o.z * k); }
      ctx.restore();
    }
  };
})();

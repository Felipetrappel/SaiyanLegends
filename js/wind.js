/* EFEITO DE VENTO (lobby e partidas): rajadas de linhas claras + folhas/poeira levadas pelo vento. Só visual, sem desfoque, ~40 partículas. */
(function () {
  'use strict';
  var st = new WeakMap();
  function mk(W, H) {
    var s = { W: W, H: H, last: 0, gust: 0, gT: 2 + Math.random() * 3, str: [], lv: [] }, i;
    for (i = 0; i < 14; i++) s.str.push(strk(W, H, true));
    for (i = 0; i < 26; i++) s.lv.push(leaf(W, H, true));
    return s;
  }
  function strk(W, H, init) { return { x: init ? Math.random() * W : -Math.random() * W * .3, y: Math.random() * H * .85, l: .06 + Math.random() * .12, v: .5 + Math.random() * .6, a: .22 + Math.random() * .2, w: 1.2 + Math.random() * 1.6, ph: Math.random() * 6 }; }
  function leaf(W, H, init) { return { x: init ? Math.random() * W : -20, y: Math.random() * H, v: .25 + Math.random() * .5, sz: 2 + Math.random() * 3, ph: Math.random() * 6, c: Math.random() < .55 ? '#9ad65a' : (Math.random() < .5 ? '#e8d9a0' : '#ffffff'), a: .45 + Math.random() * .4 }; }
  window.SLWind = {
    draw: function (ctx, W, H) {
      if (!ctx || !W || !H) return;
      var s = st.get(ctx); if (!s || s.W !== W || s.H !== H) { s = mk(W, H); st.set(ctx, s); }
      var now = performance.now(), dt = s.last ? Math.min(.05, (now - s.last) / 1000) : 0; s.last = now;
      s.gT -= dt; if (s.gT <= 0) { s.gust = s.gust ? 0 : 1; s.gT = s.gust ? 1.6 + Math.random() * 1.6 : 2.5 + Math.random() * 4; }
      s.k = (s.k || 0) + ((s.gust ? 1 : 0) - (s.k || 0)) * Math.min(1, dt * 1.8);            // força da rajada (0..1, suave)
      var k = s.k, sp = W * (.35 + k * .9), i, o, t = now / 1000, sc = H / 450;
      ctx.save(); ctx.lineCap = 'round'; ctx.imageSmoothingEnabled = false;
      ctx.strokeStyle = '#fff';
      for (i = 0; i < s.str.length; i++) {
        o = s.str[i]; o.x += sp * o.v * dt; if (o.x - o.l * W > W) { s.str[i] = o = strk(W, H); }
        var yy = o.y + Math.sin(t * 1.3 + o.ph) * 6 * sc, ln = o.l * W * (.6 + k * .9);
        ctx.globalAlpha = o.a * (.45 + k * .75); ctx.lineWidth = o.w * sc; ctx.beginPath(); ctx.moveTo(o.x - ln, yy); ctx.quadraticCurveTo(o.x - ln * .5, yy - 4 * sc * Math.sin(t + o.ph), o.x, yy); ctx.stroke();
      }
      for (i = 0; i < s.lv.length; i++) {
        o = s.lv[i]; o.x += sp * o.v * 1.1 * dt; o.y += Math.sin(t * 2 + o.ph) * 18 * sc * dt + 6 * sc * dt * (1 - k);
        if (o.x > W + 20 || o.y > H + 20) { s.lv[i] = o = leaf(W, H); o.y = Math.random() * H * .9; }
        var z = o.sz * sc * (1 + k * .3); ctx.globalAlpha = o.a; ctx.fillStyle = o.c; ctx.save(); ctx.translate(Math.round(o.x), Math.round(o.y)); ctx.rotate(t * 3 * o.v + o.ph); ctx.fillRect(-z, -z * .5, z * 2, z); ctx.restore();
      }
      ctx.restore();
    }
  };
})();

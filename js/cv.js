/* ============================================================
   CV y casos: animaciones al bajar, contadores y botón de imprimir.
   - Sin JS todo se ve igual (el estado «escondido» solo existe con html.js).
   - Con «reducir movimiento» no se anima nada: se muestra directo.
   ============================================================ */
(function () {
    var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var elementos = Array.prototype.slice.call(document.querySelectorAll('.aparece, .tiempo, .grafica'));

    function contar(el) {
        var fin = parseInt(el.getAttribute('data-contar'), 10);
        var prefijo = el.getAttribute('data-prefijo') || '';
        if (isNaN(fin)) return;
        if (quieto) { el.textContent = prefijo + fin; return; }
        var inicio = null, dura = 1400;
        function paso(t) {
            if (!inicio) inicio = t;
            var avance = Math.min(1, (t - inicio) / dura);
            var suave = 1 - Math.pow(1 - avance, 3);
            el.textContent = prefijo + Math.round(fin * suave);
            if (avance < 1) requestAnimationFrame(paso);
        }
        el.textContent = prefijo + '0';
        requestAnimationFrame(paso);
    }

    function mostrar(el) {
        el.classList.add('esta-visible');
        Array.prototype.forEach.call(el.querySelectorAll('[data-contar]'), contar);
    }

    if (quieto || !('IntersectionObserver' in window)) {
        elementos.forEach(function (el) { el.classList.add('esta-visible'); });
    } else {
        var mirador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (e) {
                if (!e.isIntersecting) return;
                mostrar(e.target);
                mirador.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
        elementos.forEach(function (el) { mirador.observe(el); });
    }

    /* Antes de imprimir se muestra todo, aunque no se haya bajado hasta ahí. */
    window.addEventListener('beforeprint', function () {
        elementos.forEach(function (el) { el.classList.add('esta-visible'); });
        Array.prototype.forEach.call(document.querySelectorAll('[data-contar]'), function (el) {
            el.textContent = (el.getAttribute('data-prefijo') || '') + el.getAttribute('data-contar');
        });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-imprimir]'), function (b) {
        b.addEventListener('click', function () { window.print(); });
    });
})();

/* ===== ESTRELLAS DEL FONDO (20/12): titilan, se mueven apenas con el
   scroll y cada tanto cruza una fugaz. Quieto con «reducir movimiento». ===== */
(function () {
  var c = document.querySelector(".fondo-cv__estrellas");
  if (!c || !c.getContext) return;
  var ctx = c.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2);
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W, H, estrellas = [], fugaz = null, proxFugaz = 0;
  function armar() {
    W = c.clientWidth; H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(W * H / 5200);
    estrellas = [];
    for (var i = 0; i < n; i++) estrellas.push({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + 0.3,
      f: Math.random() * Math.PI * 2, v: 0.6 + Math.random() * 1.6,
      p: 0.15 + Math.random() * 0.6, verde: Math.random() < 0.18
    });
  }
  function dibujar(t) {
    t = t / 1000;
    ctx.clearRect(0, 0, W, H);
    var sc = (window.scrollY || 0);
    /* MODO CLARO (22/12): de día, polvo dorado casi invisible en vez de estrellas */
    var dia = document.documentElement.getAttribute("data-tema") === "claro";
    for (var i = 0; i < estrellas.length; i++) {
      var e = estrellas[i];
      var a = quieto ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t * e.v + e.f));
      var y = ((e.y - sc * e.p * 0.12) % H + H) % H;
      ctx.globalAlpha = dia ? a * 0.28 : a;
      ctx.fillStyle = dia ? (e.verde ? "#0a8f7a" : "#a8740a") : (e.verde ? "#64ffda" : "#e6f1ff");
      ctx.beginPath(); ctx.arc(e.x, y, e.r, 0, 6.283); ctx.fill();
    }
    if (dia) fugaz = null; // de día no hay fugaces (igual que en la web React)
    if (!quieto && !dia) {
      if (!fugaz && t > proxFugaz) {
        fugaz = { x: Math.random() * W * 0.7, y: Math.random() * H * 0.4, vx: 9 + Math.random() * 5, vy: 3 + Math.random() * 2, vida: 0 };
      }
      if (fugaz) {
        fugaz.vida++; fugaz.x += fugaz.vx; fugaz.y += fugaz.vy;
        var g = ctx.createLinearGradient(fugaz.x, fugaz.y, fugaz.x - fugaz.vx * 12, fugaz.y - fugaz.vy * 12);
        if (dia) { g.addColorStop(0, "rgba(168,116,10,.55)"); g.addColorStop(1, "rgba(168,116,10,0)"); }
        else { g.addColorStop(0, "rgba(100,255,218,.9)"); g.addColorStop(1, "rgba(100,255,218,0)"); }
        ctx.globalAlpha = Math.max(0, 1 - fugaz.vida / 70);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(fugaz.x, fugaz.y); ctx.lineTo(fugaz.x - fugaz.vx * 12, fugaz.y - fugaz.vy * 12); ctx.stroke();
        if (fugaz.vida > 70) { fugaz = null; proxFugaz = t + 4 + Math.random() * 7; }
      }
    }
    ctx.globalAlpha = 1;
    if (!quieto && !document.hidden) requestAnimationFrame(dibujar);
  }
  armar();
  window.addEventListener("resize", function () { armar(); if (quieto) dibujar(0); });
  document.addEventListener("gw-tema", function () { if (quieto) dibujar(0); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && !quieto) requestAnimationFrame(dibujar); });
  proxFugaz = 2;
  requestAnimationFrame(dibujar);
})();

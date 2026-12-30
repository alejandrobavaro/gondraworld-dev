// ============================================================
// FONDO MARTE — el fondo animado del hero de Proyectos
// Versión en JS común de FondoMarte.jsx de la web React: la foto,
// estrellas que titilan, brillos que respiran sobre los hologramas y
// profundidad con el mouse (solo en compu). Si el equipo pide "menos
// movimiento", queda quieto.
//
// El HTML ya trae las capas; acá se ponen los brillos (data-brillos =
// "x,y,tamaño;x,y,tamaño" en %) y se anima el canvas de estrellas.
// ============================================================
(function () {
  "use strict";
  document.querySelectorAll(".fondo-marte").forEach(function (raiz) {
    var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var conMouse = window.matchMedia("(pointer: fine)").matches;

    // Los brillos sobre los hologramas de la foto
    var capaBrillos = raiz.querySelector(".fondo-marte__brillos");
    (raiz.getAttribute("data-brillos") || "").split(";").filter(Boolean).forEach(function (b, i) {
      var v = b.split(",").map(Number);
      var s = document.createElement("span");
      s.className = "fondo-marte__brillo";
      s.style.left = v[0] + "%";
      s.style.top = v[1] + "%";
      s.style.width = v[2] + "%";
      s.style.animationDelay = i * 1.3 + "s";
      if (capaBrillos) capaBrillos.appendChild(s);
    });

    // Profundidad con el mouse
    var capas = Array.prototype.slice.call(raiz.querySelectorAll("[data-p]"));
    if (conMouse && !quieto) {
      window.addEventListener("mousemove", function (e) {
        var x = e.clientX / window.innerWidth - 0.5;
        var y = e.clientY / window.innerHeight - 0.5;
        capas.forEach(function (c) {
          var p = +c.getAttribute("data-p");
          c.style.transform = "translate(" + -x * p + "px, " + -y * p + "px)";
        });
      });
    }

    // Estrellas que titilan
    var ce = raiz.querySelector(".fondo-marte__estrellas");
    if (!ce) return;
    var g = ce.getContext("2d");
    var est = [];
    function tam() {
      ce.width = ce.clientWidth; ce.height = ce.clientHeight;
      est = Array.from({ length: Math.round(ce.width / 9) }, function () {
        return { x: Math.random() * ce.width, y: Math.random() * ce.height, r: Math.random() * 1.1 + 0.2, f: Math.random() * 6 };
      });
    }
    tam();
    window.addEventListener("resize", tam);

    var raf = 0, visible = true;
    /* MODO CLARO (22/12): de día las estrellas casi no se ven; quedan como
       polvo dorado (el oro de la paleta, --gw-acento-2), muy tenue. */
    var deDia = function () { return document.documentElement.getAttribute("data-tema") === "claro"; };
    function dibujar(t) {
      g.clearRect(0, 0, ce.width, ce.height);
      var dia = deDia();
      g.fillStyle = dia ? "#a8740a" : "#d8f5ff";
      est.forEach(function (s) {
        g.globalAlpha = (quieto ? 0.6 : 0.25 + 0.75 * Math.abs(Math.sin(t / 1100 + s.f))) * (dia ? 0.3 : 1);
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill();
      });
      if (visible && !quieto) raf = requestAnimationFrame(dibujar);
    }
    raf = requestAnimationFrame(dibujar);
    // Al cambiar de tema, con «reducir movimiento» hay que volver a dibujar a mano
    document.addEventListener("gw-tema", function () { if (quieto) dibujar(0); });
    // Fuera de pantalla no se dibuja: no tiene sentido gastar batería.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        visible = entradas[0].isIntersecting;
        if (visible && !quieto) { cancelAnimationFrame(raf); raf = requestAnimationFrame(dibujar); }
      }).observe(raiz);
    }
  });
})();

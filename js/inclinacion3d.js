// ============================================================
// INCLINACIÓN 3D CON EL MOUSE (22/12, pedido de Ale) — la misma pieza
// que useInclinacion3D.js de la web React, en JS común.
//
// Cualquier elemento con data-incl3d="8" (grados máximos) se inclina
// hacia el puntero; adentro, data-prof="20" corre una capa en px para dar
// profundidad. data-incl3d-brillo agrega la luz que sigue al mouse.
// Sirve también para lo que se dibuja después (tarjetas de proyectos):
// escucha en el documento y busca el elemento más cercano.
// Quieto en celular (sin mouse fino) y con «reducir movimiento».
// ============================================================
(function () {
  "use strict";
  if (!window.matchMedia("(pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var activo = null, cuadro = 0, px = 0.5, py = 0.5;

  function pintar() {
    cuadro = 0;
    if (!activo) return;
    var max = Number(activo.getAttribute("data-incl3d")) || 8;
    var rx = (0.5 - py) * 2 * max, ry = (px - 0.5) * 2 * max;
    activo.style.transform = "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(1.02)";
    activo.style.setProperty("--luz-x", (px * 100).toFixed(1) + "%");
    activo.style.setProperty("--luz-y", (py * 100).toFixed(1) + "%");
    var capas = activo.querySelectorAll("[data-prof]");
    for (var i = 0; i < capas.length; i++) {
      var p = Number(capas[i].getAttribute("data-prof")) || 0;
      capas[i].style.transform = "translate3d(" + ((px - 0.5) * 2 * p).toFixed(1) + "px," + ((py - 0.5) * 2 * p).toFixed(1) + "px,0)";
    }
  }

  function soltar(el) {
    el.classList.remove("incl3d--encima");
    el.style.transform = "";
    var capas = el.querySelectorAll("[data-prof]");
    for (var i = 0; i < capas.length; i++) capas[i].style.transform = "";
  }

  document.addEventListener("pointermove", function (e) {
    var el = e.target.closest && e.target.closest("[data-incl3d]");
    if (el !== activo) {
      if (activo) soltar(activo);
      activo = el;
      if (activo) {
        activo.classList.add("incl3d--vivo", "incl3d--encima");
        if (activo.hasAttribute("data-incl3d-brillo")) activo.classList.add("incl3d--brillo");
      }
    }
    if (!activo) return;
    var r = activo.getBoundingClientRect();
    px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    if (!cuadro) cuadro = requestAnimationFrame(pintar);
  }, { passive: true });

  document.addEventListener("pointerleave", function () { if (activo) { soltar(activo); activo = null; } });
})();

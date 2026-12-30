// ============================================================
// TOOLTIPS — el globito que explica al pasar el mouse
// Versión en JS común de Tooltips.jsx de la web React.
//
// Cualquier elemento con data-tip="texto" muestra ese texto arriba
// (o abajo, si no entra). Uno solo para toda la página: escucha el
// documento entero, así sirve también para lo que se dibuja después
// (tarjetas, ficha). Sale con el foco del teclado, y se va con Escape,
// con el scroll o al tocar. En pantallas táctiles no se muestra.
// ============================================================
(function () {
  "use strict";
  if (window.matchMedia && window.matchMedia("(hover: none)").matches) return;

  var DEMORA = 280; // ms: que no salte con cada pasada rápida del mouse
  var SELECTOR = "[data-tip], [title], a[href], button[aria-label], [role='button'][aria-label]";
  var globo = null;
  var reloj = null;
  var actual = null;

  /* Orden: data-tip → title → aria-label → a dónde lleva el enlace. */
  function textoDe(el) {
    if (el.hasAttribute("data-tip")) return el.getAttribute("data-tip");
    if (el.hasAttribute("title")) {
      var t = el.getAttribute("title");
      el.removeAttribute("title"); // si no, salen los dos globitos juntos
      if (t) { el.setAttribute("data-tip", t); return t; }
    }
    var etiqueta = el.getAttribute("aria-label");
    var visible = (el.textContent || "").trim();
    if (etiqueta && etiqueta.trim() !== visible) return etiqueta;
    if (el.tagName !== "A") return "";
    var href = el.getAttribute("href") || "";
    if (/wa\.me|whatsapp/i.test(href)) return "Abre WhatsApp para escribirnos directo";
    if (href.indexOf("mailto:") === 0) return "Escribinos un mail: " + href.slice(7).split("?")[0];
    if (/^https?:\/\//i.test(href)) {
      try {
        var u = new URL(href);
        if (u.origin !== window.location.origin) return "Se abre en otra pestaña: " + u.hostname.replace(/^www\./, "");
      } catch (e) { return ""; }
    }
    return "";
  }

  function ocultar() {
    clearTimeout(reloj);
    actual = null;
    if (globo) { globo.remove(); globo = null; }
  }

  function mostrar(el) {
    var texto = textoDe(el);
    if (!texto) return;
    clearTimeout(reloj);
    actual = el;
    reloj = setTimeout(function () {
      if (actual !== el || !document.contains(el)) return;
      var r = el.getBoundingClientRect();
      var abajo = r.top < 90; // pegado arriba: el globito va debajo
      if (globo) globo.remove();
      globo = document.createElement("div");
      globo.className = "gw-tip" + (abajo ? " gw-tip--abajo" : "");
      globo.setAttribute("role", "tooltip");
      globo.textContent = texto;
      globo.style.left = Math.min(Math.max(r.left + r.width / 2, 130), window.innerWidth - 130) + "px";
      globo.style.top = (abajo ? r.bottom + 10 : r.top - 10) + "px";
      document.body.appendChild(globo);
    }, DEMORA);
  }

  /* El más cercano que tenga algo para decir. */
  function buscar(desde) {
    var el = desde && desde.closest ? desde.closest(SELECTOR) : null;
    while (el && !textoDe(el)) el = el.parentElement && el.parentElement.closest(SELECTOR);
    return el;
  }

  function alEntrar(e) {
    var el = buscar(e.target);
    if (!el || el === actual) return;
    mostrar(el);
  }
  function alSalir(e) {
    var el = buscar(e.target);
    if (!el || el !== actual) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    ocultar();
  }

  document.addEventListener("mouseover", alEntrar);
  document.addEventListener("mouseout", alSalir);
  document.addEventListener("focusin", alEntrar);
  document.addEventListener("focusout", alSalir);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") ocultar(); });
  document.addEventListener("pointerdown", ocultar);
  window.addEventListener("scroll", ocultar, { passive: true, capture: true });
})();

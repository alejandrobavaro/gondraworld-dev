/* ============================================================
   MODO CLARO / MODO OSCURO (22/12) — pedido de Ale: «de día y de noche
   en esos mismos paisajes y todo claro o todo oscuro».
   Guía común con la web React: «- DOCUMENTACION/MODO-CLARO-OSCURO.md».

   · El atributo data-tema="claro|oscuro" va en <html>. Lo pone ANTES de
     pintar el script chiquito del <head> (así no parpadea); este archivo
     solo maneja el botón sol/luna y lo que depende del tema.
   · La elección se guarda en localStorage con la clave «gw-tema» (la misma
     que la web React). Si nunca eligió: lo que pide el equipo
     (prefers-color-scheme); si no pide nada, oscuro.
   · Al cambiar avisa con el evento «gw-tema» en document (los canvas de
     estrellas y las gráficas lo escuchan).
   · Imprimir: siempre claro.
   · Logos claros (hechos para el fondo oscuro): en modo claro se usa el
     original (logoAnterior) si se lee sobre claro; si no, se marcan con
     data-logo-claro y el CSS los da vuelta. La lista: datos/logos-de-dia.json.
   ============================================================ */
(function () {
  "use strict";
  var CLAVE = "gw-tema";
  var raiz = document.documentElement;
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pideClaro = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

  var guardado = function () { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };
  var actual = function () { return raiz.getAttribute("data-tema") === "claro" ? "claro" : "oscuro"; };

  function poner(tema, guardar) {
    if (tema !== "claro" && tema !== "oscuro") tema = "oscuro";
    var antes = actual();
    // Transición suave de colores, salvo con «reducir movimiento»
    if (!quieto && antes !== tema && guardar) {
      raiz.classList.add("tema-cambiando");
      clearTimeout(poner.t);
      poner.t = setTimeout(function () { raiz.classList.remove("tema-cambiando"); }, 450);
    }
    raiz.setAttribute("data-tema", tema);
    if (guardar) { try { localStorage.setItem(CLAVE, tema); } catch (e) { /* sin localStorage: vale para esta visita */ } }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", tema === "claro" ? "#eef6fb" : "#0a192f");
    actualizarBotones();
    if (antes !== tema) {
      var ev;
      try { ev = new CustomEvent("gw-tema", { detail: { tema: tema } }); }
      catch (e) { ev = document.createEvent("CustomEvent"); ev.initCustomEvent("gw-tema", false, false, { tema: tema }); }
      document.dispatchEvent(ev);
      revisarLogos();
    }
  }

  // ---------------- EL BOTÓN SOL / LUNA ----------------
  function actualizarBotones() {
    var claro = actual() === "claro";
    Array.prototype.forEach.call(document.querySelectorAll("[data-tema-boton]"), function (b) {
      b.setAttribute("aria-pressed", claro ? "true" : "false");
      b.setAttribute("aria-label", claro ? "Cambiar a modo oscuro" : "Cambiar a modo claro");
      b.setAttribute("title", claro ? "Modo oscuro (de noche)" : "Modo claro (de día)");
    });
  }
  function armarBotones() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-tema-boton]"), function (b) {
      b.hidden = false; // sin JS queda escondido: no serviría para nada
      b.addEventListener("click", function () { poner(actual() === "claro" ? "oscuro" : "claro", true); });
    });
    actualizarBotones();
  }

  // Si nunca eligió, sigue al equipo cuando este cambia (p. ej. el celular de noche)
  if (pideClaro) {
    var alCambiarEquipo = function (e) { if (!guardado()) poner(e.matches ? "claro" : "oscuro", false); };
    if (pideClaro.addEventListener) pideClaro.addEventListener("change", alCambiarEquipo);
    else if (pideClaro.addListener) pideClaro.addListener(alCambiarEquipo);
  }
  // Otra pestaña cambió el tema: esta la sigue
  window.addEventListener("storage", function (e) {
    if (e.key === CLAVE && (e.newValue === "claro" || e.newValue === "oscuro")) poner(e.newValue, false);
  });

  // ---------------- IMPRIMIR: SIEMPRE CLARO ----------------
  var antesDeImprimir = null;
  window.addEventListener("beforeprint", function () { antesDeImprimir = actual(); if (antesDeImprimir !== "claro") poner("claro", false); });
  window.addEventListener("afterprint", function () { if (antesDeImprimir && antesDeImprimir !== "claro") poner(antesDeImprimir, false); antesDeImprimir = null; });

  // ---------------- LOGOS CLAROS EN MODO CLARO ----------------
  /* datos/logos-de-dia.json (lo arma herramientas/armar-logos-de-dia.cjs
     midiendo cada logo): { "nombre-del-archivo": "ruta del original" | "" }.
     · con ruta → de día se muestra ese original (se lee sobre claro);
     · vacío → se marca data-logo-claro y el CSS lo da vuelta.
     Se pide recién la primera vez que la página está de día. */
  var mapa = null, pidiendo = null;
  var nombre = function (src) { return String(src || "").split("?")[0].split("/").pop().replace(/\.[a-z0-9]+$/i, ""); };
  var esLogo = function (img) { return /\/02-logos\//.test(img.getAttribute("src") || ""); };

  function pedirMapa() {
    if (mapa) return Promise.resolve(mapa);
    if (!pidiendo) {
      pidiendo = (window.fetch ? fetch("./datos/logos-de-dia.json").then(function (r) { return r.ok ? r.json() : {}; }) : Promise.resolve({}))
        .catch(function () { return {}; })
        .then(function (m) { mapa = m || {}; return mapa; });
    }
    return pidiendo;
  }

  function tratarLogo(img) {
    if (actual() !== "claro") {
      // de noche vuelve el logo de siempre
      if (img.hasAttribute("data-src-noche")) {
        img.src = img.getAttribute("data-src-noche");
        img.removeAttribute("data-src-noche");
      }
      return;
    }
    if (img.hasAttribute("data-src-noche") || !esLogo(img)) return;
    var n = nombre(img.getAttribute("src"));
    if (!mapa || !Object.prototype.hasOwnProperty.call(mapa, n)) { img.removeAttribute("data-logo-claro"); return; }
    if (mapa[n]) {
      img.setAttribute("data-src-noche", img.getAttribute("src"));
      img.removeAttribute("data-logo-claro");
      img.src = mapa[n];
    } else {
      img.setAttribute("data-logo-claro", "");
    }
  }
  function revisarLogos() {
    if (actual() !== "claro") { Array.prototype.forEach.call(document.images, tratarLogo); return; }
    pedirMapa().then(function () { Array.prototype.forEach.call(document.images, tratarLogo); });
  }
  // Los logos que dibuja el JS de la página aparecen después: se miran al cargar
  document.addEventListener("load", function (e) {
    var t = e.target;
    if (t && t.tagName === "IMG" && actual() === "claro") {
      if (mapa) tratarLogo(t); else pedirMapa().then(function () { tratarLogo(t); });
    }
  }, true);

  // ---------------- ARRANQUE ----------------
  function arrancar() {
    if (!raiz.getAttribute("data-tema")) poner(guardado() || (pideClaro && pideClaro.matches ? "claro" : "oscuro"), false);
    armarBotones();
    if (actual() === "claro") revisarLogos();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else arrancar();

  // Para que otros scripts lo usen sin repetir la lógica
  window.gwTema = { actual: actual, poner: function (t) { poner(t, true); } };
})();

// ============================================================
// SECCIONES — gráficas, muro de marcas y animaciones al entrar
//
// · EN NÚMEROS: cuatro gráficas en SVG propio (sin librerías),
//   calculadas de datos/proyectos.json. Ni un número escrito a mano.
//   Cada una trae su tabla con los datos (para lectores de pantalla y
//   para quien prefiera leer números).
// · MURO DE MARCAS: los logos de los que están en línea, en dos tiras
//   que corren en sentido contrario (como MainSliderFotos.jsx).
// · [data-aparece]: lo que entra en pantalla se anima una sola vez.
//
// Colores de las gráficas, validados contra el fondo #0a192f (contraste,
// daltonismo y separación): en línea #22b096 · próximamente #a07cf5.
// MODO CLARO (22/12): salen de las variables --gw-graf-vivo / --gw-graf-pronto
// (css/tema.css); de día son #0a8f7a y #7c4fd6, que se leen sobre claro.
// ============================================================
(function () {
  "use strict";

  var C_VIVO = "var(--gw-graf-vivo, #22b096)";
  var C_PRONTO = "var(--gw-graf-pronto, #a07cf5)";
  var NS = "http://www.w3.org/2000/svg";
  var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var esc = function (t) {
    return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  var rel = function (r) { r = String(r || ""); return r.charAt(0) === "/" && r.charAt(1) !== "/" ? "." + r : r; };
  var plural = function (n, uno, varios) { return n + " " + (n === 1 ? uno : varios); };

  // ---------------- ANIMAR AL ENTRAR EN PANTALLA ----------------
  var observador = null;
  function observar(el) {
    if (quieto || !("IntersectionObserver" in window)) { el.classList.add("esta-visible"); return; }
    if (!observador) {
      observador = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("esta-visible");
          observador.unobserve(e.target);
        });
      }, { threshold: 0.18 });
    }
    observador.observe(el);
  }
  document.querySelectorAll("[data-aparece]").forEach(observar);

  // ---------------- AYUDAS PARA EL SVG ----------------
  function svg(ancho, alto, etiqueta) {
    var s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 " + ancho + " " + alto);
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", etiqueta);
    s.classList.add("grafica__svg");
    return s;
  }
  function nodo(tipo, attrs, padre) {
    var n = document.createElementNS(NS, tipo);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (padre) padre.appendChild(n);
    return n;
  }
  function texto(t, attrs, padre) {
    var n = nodo("text", attrs, padre);
    n.textContent = t;
    return n;
  }
  function tabla(fig, cabeza, filas) {
    var d = document.createElement("details");
    d.className = "grafica__tabla";
    d.innerHTML = "<summary>Ver los datos en una tabla</summary><table><thead><tr>" +
      cabeza.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      filas.map(function (f) { return "<tr>" + f.map(function (c, i) { return (i ? "<td>" : "<th scope=\"row\">") + esc(c) + (i ? "</td>" : "</th>"); }).join("") + "</tr>"; }).join("") +
      "</tbody></table>";
    fig.appendChild(d);
  }
  function leyenda(fig, items) {
    var l = document.createElement("p");
    l.className = "grafica__leyenda";
    l.innerHTML = items.map(function (it) {
      return '<span><i style="background:' + it.color + '"></i>' + esc(it.texto) + "</span>";
    }).join("");
    fig.appendChild(l);
  }

  // ---------------- 1. PROYECTOS POR RUBRO (barras apiladas) ----------------
  /* EN EL CELULAR, A ESCALA 1:1 (20/12). El SVG se dibujaba siempre de 900
     o 460 de ancho y se achicaba a lo que hubiera: en 360 px las letras
     quedaban de 4 a 8 px, ilegibles. Si la figura es angosta, se dibuja del
     ancho real de la figura y el texto queda en sus 12 px. */
  function anchoAngosto(fig) {
    var cs = getComputedStyle(fig);
    var w = fig.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return w > 0 && w < 560 ? Math.floor(w) : 0;
  }

  function graficaRubros(fig, cats) {
    var filas = cats.map(function (c) {
      var vivos = c.proyectos.filter(function (p) { return !p.proximamente; }).length;
      return { titulo: c.titulo, vivos: vivos, pronto: c.proyectos.length - vivos, total: c.proyectos.length };
    });
    var max = Math.max.apply(null, filas.map(function (f) { return f.total; }));
    var ALTO_FILA = 26, IZQ = 230, DER = 48, ANCHO = 900;
    // Angosta: el nombre del rubro va ARRIBA de su barra, no al costado.
    var angosto = anchoAngosto(fig);
    if (angosto) { ALTO_FILA = 40; IZQ = 0; DER = 40; ANCHO = angosto; }
    var util = ANCHO - IZQ - DER;
    var s = svg(ANCHO, filas.length * ALTO_FILA + 8, "Proyectos por rubro, en línea y próximamente");
    // líneas guía cada 10 proyectos, tenues
    for (var g = 10; g <= max; g += 10) {
      var x = IZQ + util * g / max;
      nodo("line", { x1: x, x2: x, y1: 0, y2: filas.length * ALTO_FILA, class: "grafica__guia" }, s);
      texto(String(g), { x: x, y: filas.length * ALTO_FILA + 8, class: "grafica__eje", "text-anchor": "middle" }, s);
    }
    filas.forEach(function (f, i) {
      var y = i * ALTO_FILA;
      var fila = nodo("g", { class: "grafica__fila", style: "--i:" + i,
        "data-tip": f.titulo + ": " + plural(f.total, "proyecto", "proyectos") + " (" + f.vivos + " en línea, " + f.pronto + " próximamente)" }, s);
      nodo("rect", { x: 0, y: y, width: ANCHO, height: ALTO_FILA, class: "grafica__zona" }, fila); // zona de hover más grande que la barra
      if (angosto) texto(f.titulo, { x: 0, y: y + 14, class: "grafica__etiqueta" }, fila);
      else texto(f.titulo, { x: IZQ - 10, y: y + ALTO_FILA / 2 + 4, class: "grafica__etiqueta", "text-anchor": "end" }, fila);
      var wV = util * f.vivos / max, wP = util * f.pronto / max;
      var yB = angosto ? y + 20 : y + 6, hB = angosto ? 13 : ALTO_FILA - 12, yT = angosto ? y + 31 : y + ALTO_FILA / 2 + 4;
      var barras = nodo("g", { class: "grafica__crece" }, fila);
      if (f.vivos) nodo("rect", { x: IZQ, y: yB, width: Math.max(wV - (f.pronto ? 1 : 0), 1), height: hB, rx: 4, style: "fill:" + C_VIVO }, barras);
      if (f.pronto) nodo("rect", { x: IZQ + wV + (f.vivos ? 1 : 0), y: yB, width: Math.max(wP - (f.vivos ? 1 : 0), 1), height: hB, rx: 4, style: "fill:" + C_PRONTO }, barras);
      texto(String(f.total), { x: IZQ + wV + wP + 8, y: yT, class: "grafica__valor" }, fila);
    });
    fig.appendChild(s);
    leyenda(fig, [{ color: C_VIVO, texto: "En línea" }, { color: C_PRONTO, texto: "Próximamente" }]);
    tabla(fig, ["Rubro", "En línea", "Próximamente", "Total"], filas.map(function (f) { return [f.titulo, f.vivos, f.pronto, f.total]; }));
  }

  // ---------------- 2. EN LÍNEA Y PRÓXIMAMENTE (anillo) ----------------
  function graficaEstado(fig, cats) {
    var total = 0, vivos = 0;
    cats.forEach(function (c) { c.proyectos.forEach(function (p) { total++; if (!p.proximamente) vivos++; }); });
    var pronto = total - vivos;
    var R = 80, L = 2 * Math.PI * R, HUECO = 3; // 3px de aire entre los dos tramos
    // El largo de cada tramo va en --fin: el CSS lo dibuja de 0 a --fin al aparecer.
    var s = svg(240, 240, vivos + " en línea y " + pronto + " próximamente, de " + total);
    var g = nodo("g", { transform: "rotate(-90 120 120)" }, s);
    nodo("circle", { cx: 120, cy: 120, r: R, class: "grafica__anillo-fondo" }, g);
    var lV = L * vivos / total, lP = L * pronto / total;
    nodo("circle", { cx: 120, cy: 120, r: R, class: "grafica__arco",
      style: "stroke:" + C_VIVO + "; --largo:" + L + "; --fin:" + Math.max(lV - HUECO, 0),
      "data-tip": vivos + " en línea (" + Math.round(vivos * 100 / total) + "%)" }, g);
    nodo("circle", { cx: 120, cy: 120, r: R, class: "grafica__arco",
      "stroke-dashoffset": -lV, style: "stroke:" + C_PRONTO + "; --largo:" + L + "; --fin:" + Math.max(lP - HUECO, 0),
      "data-tip": pronto + " próximamente (" + Math.round(pronto * 100 / total) + "%)" }, g);
    texto(String(total), { x: 120, y: 120, class: "grafica__centro", "text-anchor": "middle" }, s);
    texto("proyectos", { x: 120, y: 142, class: "grafica__centro-sub", "text-anchor": "middle" }, s);
    fig.appendChild(s);
    leyenda(fig, [
      { color: C_VIVO, texto: "En línea: " + vivos + " (" + Math.round(vivos * 100 / total) + "%)" },
      { color: C_PRONTO, texto: "Próximamente: " + pronto + " (" + Math.round(pronto * 100 / total) + "%)" }
    ]);
    tabla(fig, ["Estado", "Proyectos"], [["En línea", vivos], ["Próximamente", pronto], ["Total", total]]);
  }

  // ---------------- 3 y 4. BARRAS DE UNA SOLA SERIE ----------------
  function barrasSimples(fig, datos, unidad, etiqueta, horizontal) {
    var max = Math.max.apply(null, datos.map(function (d) { return d[1]; }));
    var s;
    if (horizontal) {
      var AF = 24, IZQ = 120, ANCHO = anchoAngosto(fig) || 460;
      if (ANCHO < 460) { AF = 26; IZQ = 104; }
      var util = ANCHO - IZQ - 44;
      s = svg(ANCHO, datos.length * AF, etiqueta);
      datos.forEach(function (d, i) {
        var y = i * AF, w = Math.max(util * d[1] / max, 2);
        var fila = nodo("g", { class: "grafica__fila", style: "--i:" + i, "data-tip": d[0] + ": " + plural(d[1], unidad[0], unidad[1]) }, s);
        nodo("rect", { x: 0, y: y, width: ANCHO, height: AF, class: "grafica__zona" }, fila);
        texto(d[0], { x: IZQ - 10, y: y + AF / 2 + 4, class: "grafica__etiqueta", "text-anchor": "end" }, fila);
        var b = nodo("g", { class: "grafica__crece" }, fila);
        nodo("rect", { x: IZQ, y: y + 5, width: w, height: AF - 10, rx: 4, style: "fill:" + C_VIVO }, b);
        texto(String(d[1]), { x: IZQ + w + 8, y: y + AF / 2 + 4, class: "grafica__valor" }, fila);
      });
    } else {
      var ALTO = 220, ABAJO = 30, ARRIBA = 24, AN = anchoAngosto(fig) || 460, paso = AN / datos.length, ancho = Math.min(paso * 0.5, 90);
      s = svg(AN, ALTO, etiqueta);
      nodo("line", { x1: 0, x2: AN, y1: ALTO - ABAJO, y2: ALTO - ABAJO, class: "grafica__base" }, s);
      datos.forEach(function (d, i) {
        var h = Math.max((ALTO - ABAJO - ARRIBA) * d[1] / max, 2);
        var x = paso * i + (paso - ancho) / 2;
        var col = nodo("g", { class: "grafica__fila grafica__fila--columna", style: "--i:" + i, "data-tip": d[0] + ": " + plural(d[1], unidad[0], unidad[1]) }, s);
        nodo("rect", { x: paso * i, y: 0, width: paso, height: ALTO, class: "grafica__zona" }, col);
        var b = nodo("g", { class: "grafica__crece grafica__crece--sube" }, col);
        nodo("rect", { x: x, y: ALTO - ABAJO - h, width: ancho, height: h, rx: 4, style: "fill:" + C_VIVO }, b);
        texto(String(d[1]), { x: x + ancho / 2, y: ALTO - ABAJO - h - 8, class: "grafica__valor", "text-anchor": "middle" }, col);
        texto(d[0], { x: x + ancho / 2, y: ALTO - 8, class: "grafica__etiqueta", "text-anchor": "middle" }, col);
      });
    }
    fig.appendChild(s);
    tabla(fig, [horizontal ? "Tecnología" : "Año", "Proyectos"], datos);
  }

  // ---------------- MURO DE MARCAS ----------------
  function muro(cats) {
    var caja = document.getElementById("muroTiras");
    if (!caja) return;
    var logos = [];
    cats.forEach(function (c) { c.proyectos.forEach(function (p) { if (p.logo && !p.proximamente) logos.push(p); }); });
    if (!logos.length) return;
    var tira = function (lista, sentido) {
      var item = function (p, copia) {
        return '<a class="muro__item" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer"' +
          (copia ? ' tabindex="-1" aria-hidden="true"' : "") + ' data-tip="' + esc(p.nombre + ": abrir el sitio") + '">' +
          '<img src="' + esc(rel(p.logo)) + '" alt="' + esc(copia ? "" : p.nombre) + '" loading="lazy" decoding="async" /></a>';
      };
      return '<div class="muro__tira muro__tira--' + sentido + '"><div class="muro__pista">' +
        lista.map(function (p) { return item(p, false); }).join("") +
        lista.map(function (p) { return item(p, true); }).join("") + "</div></div>";
    };
    caja.innerHTML = tira(logos.filter(function (_, i) { return i % 2 === 0; }), "izq") +
      tira(logos.filter(function (_, i) { return i % 2 === 1; }), "der");
    // Si falta un logo, se saca de la tira en vez de dejar el ícono roto.
    caja.addEventListener("error", function (e) {
      var a = e.target && e.target.closest && e.target.closest(".muro__item");
      if (a) a.remove();
    }, true);
  }

  // ---------------- CARGA ----------------
  fetch("./datos/proyectos.json").then(function (r) {
    if (!r.ok) throw new Error("sin datos");
    return r.json();
  }).then(function (d) {
    var cats = d.categorias || [];
    var figura = function (id) { return document.querySelector('.grafica[data-grafica="' + id + '"]'); };

    if (figura("rubros")) graficaRubros(figura("rubros"), cats);
    if (figura("estado")) graficaEstado(figura("estado"), cats);

    var cuentaTech = {}, cuentaAnio = {};
    cats.forEach(function (c) {
      c.proyectos.forEach(function (p) {
        String(p.tech || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean)
          .forEach(function (t) { cuentaTech[t] = (cuentaTech[t] || 0) + 1; });
        if (p.fecha) cuentaAnio[p.fecha] = (cuentaAnio[p.fecha] || 0) + 1;
      });
    });
    var techs = Object.keys(cuentaTech).map(function (t) { return [t, cuentaTech[t]]; })
      .sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
    if (figura("tecnologias")) barrasSimples(figura("tecnologias"), techs, ["proyecto", "proyectos"], "Tecnologías más usadas, por cantidad de proyectos", true);
    var anios = Object.keys(cuentaAnio).sort().map(function (a) { return [a, cuentaAnio[a]]; });
    if (figura("anios")) {
      if (anios.length) barrasSimples(figura("anios"), anios, ["proyecto", "proyectos"], "Proyectos por año", false);
      else figura("anios").remove();
    }
    document.querySelectorAll(".grafica").forEach(observar);
    muro(cats);
  }).catch(function () {
    var n = document.getElementById("en-numeros");
    if (n) n.hidden = true;
  });
})();

// ============================================================
// PROYECTOS — el porfolio de Gondra World en JS común
//
// Es la misma página que /proyectos de la web React (Proyectos.jsx,
// BarraRubros.jsx y FichaProyecto.jsx), sin React ni build:
//   · lee datos/proyectos.json (rubros y proyectos, en ese orden) y
//     datos/proyectos-detalle.json (lo que cada sitio dice de sí mismo
//     y su recorrido en fotos)
//   · dibuja la barra de rubros (pegajosa, marca el rubro actual), el
//     buscador sin tildes, el filtro En línea / Todos, las tarjetas, el
//     cartel de «sin resultados», el slider de logos y la ficha a
//     pantalla completa
//   · usa las MISMAS clases que React, así el CSS compilado de su SCSS
//     (css/proyectos.css) se aplica tal cual
//
// ⚠ Todas las rutas son RELATIVAS (./img/...): GitHub Pages sirve el
// sitio en una subcarpeta (/gondraworld-dev/), no en la raíz. El JSON
// trae los logos como "/img/..." y acá se les pone el punto adelante.
//
// ⚠ CERO INVENCIÓN: todo lo que se muestra sale de los dos JSON. Si un
// dato no está, esa parte no se dibuja.
// ============================================================
(function () {
  "use strict";

  // ---------------- UTILIDADES ----------------

  /* Se comparan los textos sin tildes: "menu" y "menú" encuentran lo mismo. */
  var sinTildes = function (t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  };

  /* "/img/..." → "./img/..." (las URL de afuera quedan como están). */
  var rel = function (ruta) {
    ruta = String(ruta || "");
    return ruta.charAt(0) === "/" && ruta.charAt(1) !== "/" ? "." + ruta : ruta;
  };

  var esc = function (t) {
    return String(t == null ? "" : t)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };

  var LOGO_FALLBACK = "./img/02-logos/logogondraworld1.webp";

  /* El nombre de las capturas sale del dominio, igual que en React
     (baseDeUrl en Proyectos.jsx) y que en el script que las saca. */
  var baseDeUrl = function (url) {
    return String(url).replace(/^https?:\/\//, "").replace(/[/?#]+$/, "").replace(/[^a-z0-9]/gi, "-");
  };
  var archivoDe = function (p) { return p.vistaPrevia || baseDeUrl(p.url); };
  var capturaDe = function (p, vista) {
    return "./img/10-proyectos/capturas/" + archivoDe(p) + "-" + vista + ".webp";
  };
  var nombreRecortado = function (logo) {
    return String(logo).split("/").pop().replace(/\.[a-z0-9]+$/i, "");
  };
  /* La copia del logo sin margen (recortados/). En React se pide siempre y
     si da 404 cae al original; acá se sabe de antemano cuáles existen
     (datos/logos-recortados.json) y no se pide lo que no está. */
  var logoRecortado = function (logo) {
    if (!logo) return LOGO_FALLBACK;
    return recortados[nombreRecortado(logo)]
      ? "./img/02-logos/recortados/" + nombreRecortado(logo) + ".webp"
      : rel(logo);
  };
  var sinFoto = function (p) { return p.proximamente && !p.vistaPrevia; };
  var dominioDe = function (url) { return String(url || "").replace(/^https?:\/\//, "").replace(/\/$/, ""); };

  /* Qué es cada tecnología, en una línea (utils/explicaTech.js de React). */
  var EXPLICA = {
    "react": "La base de la pantalla: arma la web por piezas y la hace rápida al navegar",
    "vite": "La herramienta que empaqueta la web para que cargue liviana",
    "node.js": "El motor del lado del servidor: recibe pedidos y guarda los datos",
    "node": "El motor del lado del servidor: recibe pedidos y guarda los datos",
    "javascript": "El lenguaje que le da vida a la página: botones, filtros, animaciones",
    "html": "La estructura de la página: títulos, textos, imágenes",
    "css": "El diseño: colores, tipografías y cómo se acomoda en cada pantalla",
    "scss": "El diseño, ordenado en piezas reutilizables",
    "express": "El servidor que atiende la tienda: productos, pedidos y usuarios",
    "postgresql": "La base de datos donde queda guardado todo, segura y ordenada",
    "mercado pago": "Cobros online: tarjeta, débito y dinero en cuenta",
    "sse": "Avisos en vivo: la pantalla se actualiza sola cuando pasa algo",
    "jwt": "El pase seguro con el que cada usuario entra a su parte privada",
    "bcrypt": "Las claves se guardan cifradas: ni el sistema las puede leer",
    "supabase": "Base de datos y usuarios en la nube",
    "netlify": "Donde está publicado el sitio, con certificado seguro (https)",
    "firebase": "Base de datos y usuarios en la nube de Google",
    "ocr": "Lee el texto de fotos y documentos escaneados",
    "xlsx": "Exporta e importa planillas de Excel",
    "wsaa/wsfe": "La conexión oficial con ARCA para hacer facturas electrónicas",
    "qr": "Códigos QR que se escanean con el celular"
  };
  var explicaTech = function (t) {
    return EXPLICA[String(t).trim().toLowerCase()] || "Tecnología usada en el proyecto";
  };

  // ---------------- ESTADO ----------------

  var categorias = [];
  /* FILTRO POR TECNOLOGÍA: una a la vez ("" = todas). Se suma al
     buscador, al filtro por estado y a las dos vistas. */
  var techElegida = "";
  var techsDe = function (p) {
    return String(p.tech || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean);
  };
  var detalles = {};
  var recortados = {};
  /* Copias recortadas al ras (herramientas/emparejar-logos.cjs) para la vista de logos. */
  var parejos = {};
  var busqueda = "";
  /* ARRANCA MOSTRANDO TODOS (pedido de Ale, 20/12): el porfolio entero,
     con los «próximamente» marcados. El botón «En línea» sigue al lado
     para quien quiera ver solo lo que se puede abrir ahora. */
  var soloEnLinea = false;

  /* DOS VISTAS DE LOS MISMOS PROYECTOS
     · "logos": la grilla de logos grandes sin tarjeta, sobre el fondo
       espacial. Es la página original, la primera web de Ale, y por eso
       es la que arranca.
     · "tarjetas": la de la web React, con captura, estado y tecnologías.
     La elegida se guarda en el navegador (localStorage). */
  var CLAVE_VISTA = "gondra-porfolio-vista";
  var vista = "logos";
  try { if (localStorage.getItem(CLAVE_VISTA) === "tarjetas") vista = "tarjetas"; } catch (e) { /* sin localStorage: arranca en logos */ }
  var filtradas = [];
  var listaPlana = [];
  var modal = null;       // el proyecto abierto en la ficha
  var ampliada = null;    // la foto agrandada dentro de la ficha
  var veniaDe = null;     // de dónde venía el foco antes de abrir la ficha

  var app = document.getElementById("proyectosApp");
  var fichaRaiz = document.getElementById("fichaRaiz");
  if (!app || !fichaRaiz) return;

  var totalProyectos = 0;
  var enLinea = 0;

  // ---------------- FILTRADO ----------------
  /* EL BUSCADOR (22/12, «que encuentre aunque escriban mal»):
     · busca en el nombre, el rubro (título y nombre corto), la descripción,
       las tecnologías y el dominio de cada proyecto;
     · sin tildes ni mayúsculas ni signos: «menú QR», «menu qr» y «Menu-QR»
       son lo mismo;
     · tolera errores chicos de tipeo: una letra de más, de menos, cambiada o
       dos letras dadas vuelta («trunos» → turnos, «veterinria» →
       veterinaria). Desde 5 letras se acepta un error y desde 9, dos; y
       solo para la palabra que no aparece tal cual en ningún proyecto (si
       «boda» está escrita en alguno, no se suman «toda» ni «moda»);
     · con varias palabras tienen que estar todas («tienda ropa» busca los
       que sean las dos cosas). Las palabras de relleno (de, la, para…) no
       cuentan si hay otras;
     · los que coinciden mejor (en el nombre, sin errores) van primero
       dentro de su rubro. */
  var RELLENO = { de: 1, del: 1, la: 1, las: 1, el: 1, los: 1, y: 1, e: 1, o: 1, u: 1, a: 1, al: 1, en: 1, para: 1, con: 1, por: 1, un: 1, una: 1, que: 1, mi: 1, sistema: 0 };
  var normalizar = function (t) {
    return sinTildes(t).replace(/[^a-z0-9]+/g, " ").trim();
  };
  var palabrasDe = function (t) {
    var n = normalizar(t);
    return n ? n.split(" ") : [];
  };
  var palabrasDeBusqueda = function (q) {
    var ps = palabrasDe(q);
    var utiles = ps.filter(function (w) { return !RELLENO[w]; });
    return utiles.length ? utiles : ps;
  };

  /* Distancia entre dos palabras (letras a cambiar, sumar, sacar o dar
     vuelta), cortando apenas pasa del máximo: así es barata. */
  function distancia(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var antes2 = null, antes = [], fila, i, j;
    for (j = 0; j <= lb; j++) antes[j] = j;
    for (i = 1; i <= la; i++) {
      fila = [i];
      var menor = i;
      for (j = 1; j <= lb; j++) {
        var costo = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        var v = Math.min(antes[j] + 1, fila[j - 1] + 1, antes[j - 1] + costo);
        if (antes2 && i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) v = Math.min(v, antes2[j - 2] + 1);
        fila[j] = v;
        if (v < menor) menor = v;
      }
      if (menor > max) return max + 1;
      antes2 = antes; antes = fila;
    }
    return antes[lb];
  }
  /* Palabras comunes de las descripciones que no sirven como «parecido»:
     sin esto, «bodas» encontraba «todas» y «casa», «cada». */
  var COMUNES = {};
  ("todas todos toda todo para como cada desde entre sobre donde cuando tiene tienen hace hacen esta este estos estas esto " +
   "pero porque tambien mismo misma cual cuales solo sola sus nuestra nuestro nuestros nuestras otra otro otras otros " +
   "puede pueden hasta segun mucho mucha muchos muchas menos mas casa cosa dias horas forma parte cada lista listo listos " +
   "tanto tanta mejor mejores nuevo nueva nuevos nuevas propia propio sin con una uno unos unas que del los las").split(" ")
    .forEach(function (w) { COMUNES[w] = 1; });
  var tolerancia = function (w) { return w.length >= 9 ? 2 : w.length >= 5 ? 1 : 0; };

  /* Lo que se busca de cada proyecto se arma una sola vez. */
  var indiceBusqueda = function (p, cat) {
    if (p.__busca) return p.__busca;
    var nombre = normalizar(p.nombre);
    var texto = normalizar([p.nombre, cat.titulo, cat.corto, p.descripcion, p.tech, dominioDe(p.url)].join(" "));
    var vistas = {};
    /* Para los parecidos solo cuentan las palabras con contenido (4 letras o más, no comunes). */
    var palabras = texto.split(" ").filter(function (w) { if (!w || w.length < 4 || COMUNES[w] || vistas[w]) return false; vistas[w] = 1; return true; });
    p.__busca = { nombre: " " + nombre + " ", texto: " " + texto + " ", palabras: palabras };
    return p.__busca;
  };

  /* Cuánto se parece el proyecto a la búsqueda: 0 = no va. */
  function puntaje(p, cat, palabras, exactas) {
    if (!palabras.length) return 1;
    var b = indiceBusqueda(p, cat), total = 0;
    for (var k = 0; k < palabras.length; k++) {
      var w = palabras[k], mejor = 0;
      if (b.nombre.indexOf(" " + w) !== -1) mejor = 6;            // el nombre empieza con eso
      else if (b.nombre.indexOf(w) !== -1) mejor = 5;
      else if (b.texto.indexOf(" " + w) !== -1) mejor = 4;        // una palabra empieza con eso
      else if (b.texto.indexOf(w) !== -1) mejor = 3;
      else {
        var tol = exactas && exactas[w] ? 0 : tolerancia(w);
        if (tol) {
          for (var i = 0; i < b.palabras.length && mejor < 2; i++) {
            var x = b.palabras[i];
            /* La palabra entera o su comienzo (mientras se termina de escribir). */
            if (distancia(w, x, tol) <= tol || (x.length > w.length && distancia(w, x.slice(0, w.length), tol) <= tol)) mejor = 2;
          }
        }
      }
      if (!mejor) return 0;
      total += mejor;
    }
    return total;
  }

  /* Las palabras que aparecen tal cual en algún proyecto: esas no se buscan aproximadas. */
  function palabrasExactas(palabras) {
    var hay = {};
    palabras.forEach(function (w) {
      hay[w] = categorias.some(function (cat) {
        return cat.proyectos.some(function (p) { return indiceBusqueda(p, cat).texto.indexOf(w) !== -1; });
      });
    });
    return hay;
  }

  function filtrar() {
    var palabras = palabrasDeBusqueda(busqueda);
    var exactas = palabrasExactas(palabras);
    filtradas = categorias
      .map(function (cat) {
        var conPuntaje = [];
        cat.proyectos.forEach(function (p, orden) {
          if (soloEnLinea && p.proximamente) return;
          if (techElegida && techsDe(p).indexOf(techElegida) === -1) return;
          var pts = puntaje(p, cat, palabras, exactas);
          if (pts) conPuntaje.push({ p: p, pts: pts, orden: orden });
        });
        if (palabras.length) conPuntaje.sort(function (a, b) { return b.pts - a.pts || a.orden - b.orden; });
        return {
          id: cat.id, numero: cat.numero, titulo: cat.titulo, corto: cat.corto, icono: cat.icono,
          proyectos: conPuntaje.map(function (x) { return x.p; })
        };
      })
      /* Un rubro sin nada que mostrar no se dibuja: un encabezado con la
         grilla vacía abajo se lee como que la página está rota. */
      .filter(function (cat) { return cat.proyectos.length > 0; });

    listaPlana = [];
    filtradas.forEach(function (c) {
      c.proyectos.forEach(function (p) {
        listaPlana.push(Object.assign({}, p, { _cat: c.id, _catTitulo: c.titulo }));
      });
    });
  }

  /* ¿No apareció nada porque no existe, o porque el filtro por estado lo
     tapa? Son dos mensajes distintos. */
  function tapadosPorElFiltro() {
    var palabras = palabrasDeBusqueda(busqueda);
    if ((!palabras.length && !techElegida) || !soloEnLinea) return false;
    var exactas = palabrasExactas(palabras);
    return categorias.some(function (cat) {
      return cat.proyectos.some(function (p) {
        if (!p.proximamente) return false;
        if (techElegida && techsDe(p).indexOf(techElegida) === -1) return false;
        return puntaje(p, cat, palabras, exactas) > 0;
      });
    });
  }

  /* Para el «sin resultados»: los nombres de proyectos y rubros que más se
     parecen a lo que se escribió (hasta 4), para ofrecerlos con un toque. */
  function parecidos() {
    var q = normalizar(busqueda);
    if (!q) return [];
    var candidatos = [];
    var vistos = {};
    var sumar = function (texto, tipo) {
      var n = normalizar(texto);
      if (!n || vistos[n]) return;
      vistos[n] = 1;
      /* Se compara con el nombre entero y con cada palabra del nombre. */
      var tol = Math.max(2, Math.ceil(q.length / 3));
      var d = distancia(q, n, tol);
      n.split(" ").forEach(function (w) { if (w.length >= 3) d = Math.min(d, distancia(q, w, tol)); });
      if (d <= tol) candidatos.push({ texto: texto, d: d, tipo: tipo });
    };
    categorias.forEach(function (c) {
      if (c.id === "adultos") return;
      sumar(c.corto || c.titulo, "rubro");
      c.proyectos.forEach(function (p) { sumar(p.nombre, "proyecto"); });
    });
    candidatos.sort(function (a, b) { return a.d - b.d || a.texto.length - b.texto.length; });
    return candidatos.slice(0, 4);
  }

  /* Rubros con más proyectos, para el «probá con…» cuando no hay parecidos. */
  function rubrosParaProbar() {
    return categorias
      .filter(function (c) { return c.id !== "adultos" && c.proyectos.some(function (p) { return !p.proximamente; }); })
      .sort(function (a, b) { return b.proyectos.length - a.proyectos.length; })
      .slice(0, 6)
      .map(function (c) { return c.corto || c.titulo; });
  }

  // ---------------- LA BÚSQUEDA EN LA DIRECCIÓN ----------------
  /* ?q=turnos&estado=en-linea&rubro=gastronomia: se puede copiar el enlace y
     compartir la búsqueda (pedido de Ale 22/12). Con replaceState, así el
     botón «atrás» no se llena de letras. El canonical de la página sigue
     siendo la principal: para Google es la misma página. */
  var rubroEnUrl = "";
  var relojUrl = 0;
  function leerDeLaDireccion() {
    var u;
    try { u = new URLSearchParams(location.search); } catch (e) { return; }
    busqueda = (u.get("q") || "").slice(0, 80);
    if (u.get("estado") === "en-linea") soloEnLinea = true;
    rubroEnUrl = u.get("rubro") || "";
  }
  function escribirEnLaDireccion(yaMismo) {
    clearTimeout(relojUrl);
    var hacer = function () {
      if (!window.history || !history.replaceState) return;
      var u;
      try { u = new URLSearchParams(location.search); } catch (e) { return; }
      var q = busqueda.trim();
      if (q) u.set("q", q); else u.delete("q");
      if (soloEnLinea) u.set("estado", "en-linea"); else u.delete("estado");
      if (rubroEnUrl) u.set("rubro", rubroEnUrl); else u.delete("rubro");
      var qs = u.toString();
      var nueva = location.pathname + (qs ? "?" + qs : "") + location.hash;
      if (nueva !== location.pathname + location.search + location.hash) {
        try { history.replaceState(history.state, "", nueva); } catch (e) { /* file:// u otro: no pasa nada */ }
      }
    };
    if (yaMismo) hacer(); else relojUrl = setTimeout(hacer, 350);
  }

  // ---------------- BARRA DE RUBROS ----------------
  // Se dibuja una sola vez; después se actualizan sus partes. Si se
  // redibujara entera, el buscador perdería el foco con cada letra.
  //
  // UNA SOLA LÍNEA QUE SE DESLIZA (pedido de Ale, 20/12): con 23 rubros
  // centrados la barra ocupaba tres renglones más la fila de controles. Ahora
  // los rubros van en una sola línea que se corre de costado (rueda, arrastre,
  // dedo o las flechitas ‹ ›), con un degradé que avisa que hay más, y el
  // rubro que se está mirando se acomoda solo a la vista. Los cuatro de Gondra
  // Salud van en un solo botón «Salud ▾» que despliega un menú. El menú NO
  // vive adentro de la línea (su overflow lo recortaría): es un hermano con
  // position fixed que se ubica midiendo el botón. Igual que BarraRubros.jsx.

  var barra, riel, rielCaja, chipsCaja, menuSalud, btnEnLinea, btnTodos, inputBuscar, btnLimpiar, resultadosSpan, cuerpo;
  var centinelaBarra = null, mirarBarraYa = null;
  var rubroActivo = null;
  var obsRubros = null;
  var menuAbierto = false;
  var salto = null; // el rubro elegido con clic, mientras dura el salto
  var relojSalto = 0;

  var GRUPO = { nombre: "Salud", esDelGrupo: function (id) { return id === "salud" || id.indexOf("salud-") === 0; } };
  /* El nombre dentro del menú: el corto ("Medicina"). Si el corto es igual al
     del botón ("Salud" adentro de "Salud"), lo que va después del «·». */
  var nombreEnMenu = function (c) {
    if (c.corto && c.corto !== GRUPO.nombre) return c.corto;
    var partes = String(c.titulo).split("·");
    return partes[partes.length - 1].trim();
  };
  var cuantos = function (n) { return n + " " + (n === 1 ? "proyecto" : "proyectos"); };
  var grupoSalud = function () { return filtradas.filter(function (c) { return GRUPO.esDelGrupo(c.id); }); };

  function armarEsqueleto() {
    app.innerHTML =
      '<div class="barra-rubros__centinela" aria-hidden="true"></div>' +
      '<nav class="barra-rubros" aria-label="Rubros del porfolio">' +
        '<div class="barra-rubros__interior">' +
          '<div class="barra-rubros__riel">' +
            /* Las flechitas son un atajo para el mouse: con teclado, Tab recorre los rubros y el navegador corre la línea solo. */
            '<button type="button" class="barra-rubros__flecha barra-rubros__flecha--izq" data-correr="-1" tabindex="-1" aria-hidden="true"><i class="bi bi-chevron-left"></i></button>' +
            '<div class="barra-rubros__chips"></div>' +
            '<button type="button" class="barra-rubros__flecha barra-rubros__flecha--der" data-correr="1" tabindex="-1" aria-hidden="true"><i class="bi bi-chevron-right"></i></button>' +
          '</div>' +
          '<div id="barra-rubros-menu-salud" class="barra-rubros__menu" role="menu" aria-label="Rubros de Gondra Salud" hidden></div>' +
          '<div class="barra-rubros__controles">' +
            /* El selector de vista va DENTRO de la barra pegajosa: así se ve siempre, en cualquier parte de la página. */
            '<div class="vistas" role="group" aria-label="Cómo ver los proyectos">' +
            '<span class="vistas__titulo">Ver como</span>' +
            '<button type="button" class="vistas__boton" data-vista="logos" data-tip="Los logos en grande, como la página original"><i class="bi bi-stars" aria-hidden="true"></i> <span class="vistas__texto">Logos</span></button>' +
            '<button type="button" class="vistas__boton" data-vista="tarjetas" data-tip="Tarjetas con la captura del sitio, el estado y con qué está hecho"><i class="bi bi-window-stack" aria-hidden="true"></i> <span class="vistas__texto">Tarjetas</span></button>' +
            '</div>' +
            '<div class="barra-rubros__estado" role="group" aria-label="Filtrar por estado">' +
              '<button type="button" data-estado="enlinea" data-tip="Mostrar solo los publicados, que se pueden abrir ahora">En línea <span>' + enLinea + '</span></button>' +
              '<button type="button" data-estado="todos" data-tip="Mostrar también los que vienen en camino (en gris)">Todos <span>' + totalProyectos + '</span></button>' +
            '</div>' +
            /* role="search": los lectores de pantalla lo ofrecen como «zona de búsqueda». */
            '<div class="barra-rubros__buscar" role="search" aria-label="Buscar en el porfolio">' +
              '<div class="barra-rubros__campo" data-tip="Buscá por nombre, rubro, lo que hace o con qué está hecho: «turnos», «tienda», «menú qr», «react»… Con o sin tildes. Atajo: tecla /">' +
                '<i class="bi bi-search" aria-hidden="true"></i>' +
                '<input type="text" inputmode="search" enterkeyhint="search" id="buscar-proyectos" placeholder="' + (window.innerWidth < 768 ? "Buscar…" : "Buscar proyecto, rubro o tecnología…") + '"' +
                  ' aria-label="Buscar proyectos por nombre, rubro, descripción o tecnología" aria-describedby="buscar-resultados" aria-controls="proyectos-cuerpo" autocomplete="off" spellcheck="false" maxlength="80" />' +
                '<button type="button" class="barra-rubros__limpiar" aria-label="Borrar la búsqueda" style="display: none"><i class="bi bi-x-lg" aria-hidden="true"></i></button>' +
              '</div>' +
              '<span class="barra-rubros__resultados" id="buscar-resultados" role="status" aria-live="polite" style="display: none"></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</nav>' +
      /* «Hecho con» oculto a pedido de Ale (20/12): las tecnologías quedan en la ficha de cada proyecto. */ '<div class="tecnologias" role="group" aria-label="Filtrar por tecnología" hidden></div>' +
      '<div class="proyectos__cuerpo" id="proyectos-cuerpo"></div>';

    barra = app.querySelector(".barra-rubros");
    rielCaja = app.querySelector(".barra-rubros__riel");
    chipsCaja = riel = app.querySelector(".barra-rubros__chips");
    menuSalud = app.querySelector(".barra-rubros__menu");
    btnEnLinea = app.querySelector('[data-estado="enlinea"]');
    btnTodos = app.querySelector('[data-estado="todos"]');
    inputBuscar = app.querySelector(".barra-rubros__campo input");
    btnLimpiar = app.querySelector(".barra-rubros__limpiar");
    resultadosSpan = app.querySelector(".barra-rubros__resultados");
    cuerpo = app.querySelector(".proyectos__cuerpo");

    /* Se mira en cada scroll si el centinela quedó ARRIBA de la pantalla.
       Con IntersectionObserver fallaba: al cargar la página el centinela
       está abajo (también «fuera») y el velo tapaba el logo; y con un scroll
       rápido saltaba de abajo a arriba sin avisar y la barra quedaba sin velo. */
    var centinela = app.querySelector(".barra-rubros__centinela");
    var mirarBarra = function () {
      /* Y solo mientras la barra sigue pegada arriba: pasado el último rubro
         la barra se va con su sección, pero el velo es fixed y quedaba
         tapando la franja de arriba en Números, Equipo, Preguntas… (20/12). */
      barra.classList.toggle("esta-fija", centinela.getBoundingClientRect().top < 0 && barra.getBoundingClientRect().top > -2);
    };
    centinelaBarra = centinela; mirarBarraYa = mirarBarra;
    window.addEventListener("scroll", mirarBarra, { passive: true });
    window.addEventListener("resize", mirarBarra);
    mirarBarra();
    /* El velo tiene que tapar la barra ENTERA: se mide y se pasa al CSS. El
       alto también va a la raíz (--alto-barra-rubros): de ahí sale el
       scroll-margin de cada rubro y dónde arranca la franja que lo marca. */
    var altoBarra = 0;
    if ("ResizeObserver" in window) {
      new ResizeObserver(function () {
        var h = barra.offsetHeight;
        barra.style.setProperty("--alto-barra", h + "px");
        document.documentElement.style.setProperty("--alto-barra-rubros", h + "px");
        if (h !== altoBarra) { altoBarra = h; observarRubros(); }
      }).observe(barra);
    }

    btnEnLinea.addEventListener("click", function () { ponerFiltro(true); });
    btnTodos.addEventListener("click", function () { ponerFiltro(false); });
    inputBuscar.value = busqueda;
    inputBuscar.addEventListener("input", function () {
      busqueda = inputBuscar.value;
      rubroEnUrl = ""; // con otra lista, el rubro de la dirección ya no corresponde
      dibujar();
      escribirEnLaDireccion();
    });
    /* Escape borra lo escrito; Enter no hace nada raro (no hay formulario). */
    inputBuscar.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && inputBuscar.value) { e.preventDefault(); buscar(""); }
      else if (e.key === "Enter") { e.preventDefault(); }
    });
    btnLimpiar.addEventListener("click", function () { buscar(""); inputBuscar.focus(); });
    /* Atajo: «/» lleva al buscador (si no se está escribiendo en otro lado). */
    document.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || fichaEl) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      e.preventDefault();
      inputBuscar.focus();
      inputBuscar.select();
    });

    chipsCaja.addEventListener("click", function (e) {
      var b = e.target.closest(".barra-rubros__grupo");
      if (b) {
        // Con teclado (Enter/Espacio llegan como clic con detail 0) el foco entra al menú.
        if (menuAbierto) cerrarMenu(false); else abrirMenu(e.detail === 0 ? "primero" : null);
        return;
      }
      var a = e.target.closest("a[data-rubro]");
      if (!a) return;
      e.preventDefault();
      irAlRubro(a.getAttribute("data-rubro"));
      rubroEnUrl = a.getAttribute("data-rubro");
      escribirEnLaDireccion(true);
    });
    chipsCaja.addEventListener("keydown", function (e) {
      if (!e.target.closest(".barra-rubros__grupo")) return;
      if (e.key === "ArrowDown") { e.preventDefault(); abrirMenu("primero"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); abrirMenu("ultimo"); }
      else if (e.key === "Escape" && menuAbierto) { e.preventDefault(); cerrarMenu(true); }
    });

    menuSalud.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-rubro]");
      if (!a) return;
      e.preventDefault();
      irAlRubro(a.getAttribute("data-rubro"));
      rubroEnUrl = a.getAttribute("data-rubro");
      escribirEnLaDireccion(true);
      cerrarMenu(true);
    });
    menuSalud.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(menuSalud.querySelectorAll('[role="menuitem"]'));
      var i = items.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); cerrarMenu(true); }
      else if (e.key === "Tab") { cerrarMenu(false); }
      else if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === " ") { e.preventDefault(); document.activeElement.click(); }
    });
    // Se cierra tocando afuera.
    document.addEventListener("pointerdown", function (e) {
      if (!menuAbierto) return;
      if (menuSalud.contains(e.target) || e.target.closest(".barra-rubros__grupo")) return;
      cerrarMenu(false);
    });
    // Si se mueve la página o la línea, el menú acompaña al botón.
    window.addEventListener("scroll", function () { if (menuAbierto) ubicarMenu(); }, { passive: true });
    window.addEventListener("resize", function () { if (menuAbierto) ubicarMenu(); medirBordes(); });

    armarRiel();

    /* Durante el salto por clic manda el rubro elegido: se suelta cuando
       termina el desplazamiento (scrollend, con reserva por tiempo) o cuando
       la persona mueve la página por su cuenta. Sin esto, al tocar el ÚLTIMO
       rubro la franja volvía a encender el anterior. */
    var soltar = function () { salto = null; clearTimeout(relojSalto); };
    window.addEventListener("scrollend", soltar);
    window.addEventListener("wheel", soltar, { passive: true });
    window.addEventListener("touchstart", soltar, { passive: true });
    window.addEventListener("keydown", soltar);

    app.querySelector(".vistas").addEventListener("click", function (e) {
      var b = e.target.closest("[data-vista]");
      if (!b || b.getAttribute("data-vista") === vista) return;
      vista = b.getAttribute("data-vista");
      try { localStorage.setItem(CLAVE_VISTA, vista); } catch (err) { /* no se guarda, no pasa nada */ }
      dibujar();
    });

    /* Los chips de tecnología: ordenados por cuántos proyectos la usan. */
    var cuenta = {};
    categorias.forEach(function (c) {
      c.proyectos.forEach(function (p) { techsDe(p).forEach(function (t) { cuenta[t] = (cuenta[t] || 0) + 1; }); });
    });
    var techs = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a] || a.localeCompare(b); });
    var cajaTech = app.querySelector(".tecnologias");
    cajaTech.innerHTML = '<span class="tecnologias__titulo"><i class="bi bi-code-slash" aria-hidden="true"></i> Hecho con</span>' +
      '<button type="button" class="tecnologias__chip" data-tech="" aria-pressed="true">Todas</button>' +
      techs.map(function (t) {
        return '<button type="button" class="tecnologias__chip" data-tech="' + esc(t) + '" aria-pressed="false" data-tip="' + esc(explicaTech(t)) + '">' +
          esc(t) + " <span>" + cuenta[t] + "</span></button>";
      }).join("");
    cajaTech.addEventListener("click", function (e) {
      var b = e.target.closest("[data-tech]");
      if (!b) return;
      var t = b.getAttribute("data-tech");
      techElegida = techElegida === t ? "" : t; // tocar la puesta la saca
      dibujar();
    });

    cuerpo.addEventListener("click", alClicCuerpo);
    cuerpo.addEventListener("keydown", alTeclaCuerpo);
    // `error` no burbujea: se escucha en captura para las imágenes que fallen.
    cuerpo.addEventListener("error", alFallarImagen, true);
  }

  function irAlRubro(id) {
    var destino = document.getElementById(id);
    if (!destino) return;
    // Se enciende de una, sin esperar a que termine el desplazamiento suave.
    salto = id;
    clearTimeout(relojSalto);
    relojSalto = setTimeout(function () { salto = null; }, 2000);
    marcarRubro(id);
    destino.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------- LA LÍNEA DESLIZANTE ---------------- */

  /* Si hay rubros escondidos a cada lado: prende el degradé y la flechita. */
  function medirBordes() {
    if (!riel) return;
    var max = riel.scrollWidth - riel.clientWidth;
    rielCaja.classList.toggle("hay-izq", riel.scrollLeft > 2);
    rielCaja.classList.toggle("hay-der", riel.scrollLeft < max - 2);
  }

  function armarRiel() {
    riel.addEventListener("scroll", function () { medirBordes(); if (menuAbierto) ubicarMenu(); }, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(medirBordes).observe(riel);

    rielCaja.addEventListener("click", function (e) {
      var f = e.target.closest("[data-correr]");
      if (!f) return;
      riel.scrollBy({ left: Number(f.getAttribute("data-correr")) * riel.clientWidth * 0.7, behavior: "smooth" });
    });

    /* La rueda del mouse corre la línea de costado. En la punta, la rueda
       vuelve a mover la página: no queda trabada. */
    riel.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // ya es horizontal
      var max = riel.scrollWidth - riel.clientWidth;
      if (max <= 0) return;
      var va = e.deltaY > 0 ? riel.scrollLeft < max - 1 : riel.scrollLeft > 1;
      if (!va) return;
      e.preventDefault();
      riel.scrollLeft += e.deltaY;
    }, { passive: false });

    /* Arrastrar con el mouse (con el dedo ya desliza solo). Si hubo
       arrastre, el clic que llega al soltar no cuenta. */
    var arrastre = null;
    riel.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      arrastre = { x: e.clientX, desde: riel.scrollLeft, movio: false };
    });
    riel.addEventListener("pointermove", function (e) {
      if (!arrastre) return;
      var dx = e.clientX - arrastre.x;
      if (!arrastre.movio && Math.abs(dx) < 6) return;
      if (!arrastre.movio) { arrastre.movio = true; riel.classList.add("esta-arrastrando"); }
      riel.scrollLeft = arrastre.desde - dx;
    });
    var soltarArrastre = function () {
      if (!arrastre) return;
      riel.classList.remove("esta-arrastrando");
      // Se borra después del clic, que llega justo detrás del pointerup.
      setTimeout(function () { arrastre = null; }, 0);
    };
    riel.addEventListener("pointerup", soltarArrastre);
    riel.addEventListener("pointerleave", soltarArrastre);
    riel.addEventListener("click", function (e) {
      if (arrastre && arrastre.movio) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    riel.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  /* El rubro actual siempre a la vista: si quedó detrás de un borde, la
     línea se desliza sola hasta dejarlo en el medio. Se mueve el riel a mano
     y no con scrollIntoView, que también movería la página. */
  function traerALaVista() {
    var chip = chipsCaja.querySelector(".rubro-actual");
    if (!chip) return;
    var r = riel.getBoundingClientRect();
    var c = chip.getBoundingClientRect();
    var margen = 48; // lo que tapan el degradé y la flechita
    if (c.left >= r.left + margen && c.right <= r.right - margen) return;
    var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    riel.scrollTo({ left: riel.scrollLeft + (c.left - r.left) - (r.width - c.width) / 2, behavior: quieto ? "auto" : "smooth" });
  }

  /* ---------------- EL DESPLEGABLE DE SALUD ---------------- */

  function ubicarMenu() {
    var b = chipsCaja.querySelector(".barra-rubros__grupo");
    if (!b) return;
    var r = b.getBoundingClientRect();
    var ancho = menuSalud.offsetWidth || 220;
    menuSalud.style.top = (r.bottom + 8) + "px";
    // Que no se salga de la pantalla por la derecha.
    menuSalud.style.left = Math.max(8, Math.min(r.left, window.innerWidth - ancho - 8)) + "px";
  }

  function abrirMenu(foco) {
    var b = chipsCaja.querySelector(".barra-rubros__grupo");
    if (!b) return;
    menuAbierto = true;
    menuSalud.hidden = false;
    b.classList.add("esta-abierto");
    b.setAttribute("aria-expanded", "true");
    ubicarMenu();
    var items = menuSalud.querySelectorAll('[role="menuitem"]');
    if (foco === "primero" && items[0]) items[0].focus();
    if (foco === "ultimo" && items.length) items[items.length - 1].focus();
  }

  function cerrarMenu(devolverFoco) {
    menuAbierto = false;
    menuSalud.hidden = true;
    var b = chipsCaja.querySelector(".barra-rubros__grupo");
    if (!b) return;
    b.classList.remove("esta-abierto");
    b.setAttribute("aria-expanded", "false");
    if (devolverFoco) b.focus();
  }

  function ponerFiltro(valor) {
    soloEnLinea = valor;
    dibujar();
    escribirEnLaDireccion(true);
  }

  /* Pone una búsqueda desde un botón (los «quisiste decir…», «borrar»). */
  function buscar(texto) {
    busqueda = texto;
    if (inputBuscar) inputBuscar.value = texto;
    rubroEnUrl = "";
    dibujar();
    escribirEnLaDireccion(true);
  }

  function marcarRubro(id) {
    rubroActivo = id;
    Array.prototype.forEach.call(app.querySelectorAll(".barra-rubros a[data-rubro]"), function (a) {
      var es = a.getAttribute("data-rubro") === id;
      a.classList.toggle("rubro-actual", es);
      if (es) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    /* El botón Salud se enciende si se mira cualquiera de los cuatro, y dice cuál. */
    var b = chipsCaja.querySelector(".barra-rubros__grupo");
    if (b) {
      var grupo = grupoSalud();
      var activo = null;
      grupo.forEach(function (c) { if (c.id === id) activo = c; });
      b.classList.toggle("rubro-actual", !!activo);
      b.querySelector(".barra-rubros__grupo-sub").textContent = activo ? " · " + nombreEnMenu(activo) : "";
      b.setAttribute("aria-label", activo
        ? GRUPO.nombre + ": estás en " + nombreEnMenu(activo) + ". Abrir los " + grupo.length + " rubros"
        : GRUPO.nombre + ": abrir los " + grupo.length + " rubros");
    }
    traerALaVista();
  }

  function actualizarBarra() {
    var grupo = grupoSalud();
    var hayGrupo = grupo.length > 1;
    var totalGrupo = grupo.reduce(function (n, c) { return n + c.proyectos.length; }, 0);
    var chip = function (c) {
      return '<a href="#' + esc(c.id) + '" data-rubro="' + esc(c.id) + '"' +
        ' data-tip="' + esc("Ir a " + c.titulo + " (" + cuantos(c.proyectos.length) + ")") + '">' +
        esc(c.corto || c.titulo) + "</a>";
    };
    chipsCaja.innerHTML = filtradas.map(function (c) {
      if (!hayGrupo || !GRUPO.esDelGrupo(c.id)) return chip(c);
      // El grupo entero aparece en el lugar del primero de sus rubros.
      if (c.id !== grupo[0].id) return "";
      return '<button type="button" class="barra-rubros__grupo" aria-haspopup="menu" aria-expanded="false" aria-controls="barra-rubros-menu-salud"' +
        ' data-tip="' + esc("Gondra Salud: " + grupo.length + " rubros (" + cuantos(totalGrupo) + ")") + '">' +
        esc(GRUPO.nombre) + '<span class="barra-rubros__grupo-sub"></span><i class="bi bi-chevron-down" aria-hidden="true"></i></button>';
    }).join("");
    menuSalud.innerHTML = hayGrupo ? grupo.map(function (c) {
      return '<a role="menuitem" tabindex="-1" href="#' + esc(c.id) + '" data-rubro="' + esc(c.id) + '">' +
        "<span>" + esc(nombreEnMenu(c)) + "</span><small>" + c.proyectos.length + "</small></a>";
    }).join("") : "";
    // Se redibujó el botón: el menú arranca cerrado.
    menuAbierto = false;
    menuSalud.hidden = true;
    if (rubroActivo) marcarRubro(rubroActivo);
    medirBordes();

    btnEnLinea.classList.toggle("esta-puesto", soloEnLinea);
    btnEnLinea.setAttribute("aria-pressed", String(soloEnLinea));
    btnTodos.classList.toggle("esta-puesto", !soloEnLinea);
    btnTodos.setAttribute("aria-pressed", String(!soloEnLinea));

    /* Con style y no con `hidden`: el CSS les pone display y le gana al atributo. */
    btnLimpiar.style.display = busqueda ? "" : "none";
    var n = listaPlana.length, r = filtradas.length;
    var hayBusqueda = !!busqueda.trim();
    resultadosSpan.style.display = hayBusqueda ? "" : "none";
    resultadosSpan.textContent = !hayBusqueda ? "" : n
      ? cuantos(n) + (r > 1 ? " en " + r + " rubros" : "")
      : "Ninguno";
    resultadosSpan.setAttribute("aria-label", !hayBusqueda ? "" : n
      ? "Encontramos " + cuantos(n) + (r > 1 ? " en " + r + " rubros" : "") + " para " + busqueda.trim()
      : "No encontramos proyectos para " + busqueda.trim());
  }

  /* Marca el rubro que se está mirando. Se lleva la cuenta de cuáles están
     dentro de la franja y se enciende el primero en orden de página.
     La franja arranca justo debajo de la barra pegada (+16px): con un número
     fijo (90px) quedaba ARRIBA de donde el salto deja el título, y la cola del
     rubro anterior entraba: tocabas «Terapias» y se marcaba «Estética». */
  function observarRubros() {
    if (obsRubros) obsRubros.disconnect();
    if (!("IntersectionObserver" in window)) return;
    var secciones = filtradas.map(function (c) { return document.getElementById(c.id); }).filter(Boolean);
    if (!secciones.length) return;
    var tope = (parseFloat(getComputedStyle(barra).top) || 0) + barra.offsetHeight + 16;
    var visibles = Object.create(null);
    obsRubros = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { visibles[e.target.id] = e.isIntersecting; });
      if (salto) return;
      for (var i = 0; i < secciones.length; i++) {
        if (visibles[secciones[i].id]) { marcarRubro(secciones[i].id); return; }
      }
    }, { rootMargin: "-" + Math.round(tope) + "px 0px -55% 0px" });
    secciones.forEach(function (s) { obsRubros.observe(s); });
  }

  // ---------------- TARJETAS Y CATEGORÍAS ----------------

  function tarjeta(p, cat, i) {
    var conMedalla = !sinFoto(p) && p.logo;
    var clase = "proy-card" + (p.proximamente ? " is-proximamente" : "") + (conMedalla ? " tiene-medalla" : "");
    /* La tarjeta del proyecto caído no lleva href, para que ni el ctrl+clic
       ni la rueda terminen en el 404. Se declara botón con teclado. */
    var atributos = p.proximamente
      ? ' role="button" tabindex="0"'
      : ' href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer"';

    var h = '<a' + atributos + ' class="' + clase + '" data-incl3d="7" data-incl3d-brillo="" aria-label="' + esc("Ver la ficha de " + p.nombre) + '"' +
      ' data-cat="' + esc(cat.id) + '" data-i="' + i + '">';

    // La foto del sitio (o el logo en grande, si todavía no tiene)
    h += '<span class="proy-card__vista' + (sinFoto(p) ? " proy-card__vista--sinfoto" : "") + '"' +
      ' data-tip="' + esc(p.proximamente ? "Todavía no está publicado. Tocá para ver la ficha" : "Tocá para ver la ficha completa (Ctrl+clic abre el sitio)") + '">' +
      '<img src="' + esc(sinFoto(p) ? rel(p.logo) : capturaDe(p, "escritorio")) + '" alt="' + esc(sinFoto(p) ? "Logo de " + p.nombre : "Captura del sitio de " + p.nombre) + '"' +
      ' width="1000" height="625" loading="lazy" decoding="async" data-err="vista" data-logo="' + esc(rel(p.logo) || LOGO_FALLBACK) + '" /></span>';

    // El logo en grande, flotando sobre el borde de la foto
    if (conMedalla) {
      h += '<span class="proy-card__medalla" aria-hidden="true"><img src="' + esc(logoRecortado(p.logo)) + '" alt="" loading="lazy" decoding="async"' +
        ' data-err="medalla" data-logo="' + esc(rel(p.logo)) + '" /></span>';
    }

    // El estado, arriba a la derecha
    if (p.proximamente) {
      h += '<span class="proy-card__cinta" data-tip="Hecho o en desarrollo: todavía no está publicado">Próximamente</span>';
    } else {
      h += '<span class="proy-card__estado es-vivo" data-tip="Publicado: se puede abrir y probar ahora">' +
        '<span class="proy-card__punto" aria-hidden="true"></span>En línea</span>';
    }

    h += '<span class="proy-card__cuerpo"><span class="proy-card__encabezado">' +
      '<span class="proy-card__logo"><img src="' + esc(rel(p.logo) || LOGO_FALLBACK) + '" alt="' + esc("Logo de " + p.nombre) + '" loading="lazy" decoding="async" data-err="logo" /></span>' +
      '<span class="proy-card__nombre">' + esc(p.nombre) + "</span></span>";
    if (p.descripcion) h += '<span class="proy-card__desc">' + esc(p.descripcion) + "</span>";
    if (p.tech) {
      h += '<span class="proy-card__tech">' + p.tech.split(",").slice(0, 3).map(function (t) {
        return '<span class="proy-card__chip" data-tip="' + esc(explicaTech(t)) + '">' + esc(t.trim()) + "</span>";
      }).join("") + "</span>";
    }
    h += "</span></a>";
    return h;
  }

  /* VISTA DE LOGOS — el marcado y las clases de la página original
     (commit 35ed4be): logo grande sin caja, el nombre abajo y los que
     no están publicados, marcados. Mismo comportamiento que la tarjeta:
     abre la ficha; Ctrl+clic en uno en línea abre el sitio. */
  function logoSuelto(p, cat, i) {
    var atributos = p.proximamente
      ? ' class="project-link is-proximamente" role="button" tabindex="0"'
      : ' href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" class="project-link"';
    return '<div class="project-card" data-incl3d="12"><a' + atributos + ' data-cat="' + esc(cat.id) + '" data-i="' + i + '"' +
      ' aria-label="' + esc("Ver la ficha de " + p.nombre) + '"' +
      ' data-tip="' + esc(p.proximamente ? "Todavía no está publicado. Tocá para ver la ficha" : "Tocá para ver la ficha (Ctrl+clic abre el sitio)") + '">' +
      '<span class="project-logo"><img src="' + esc(p.logo && parejos[nombreRecortado(p.logo)] ? "./img/02-logos/parejos/" + nombreRecortado(p.logo) + ".webp" : logoRecortado(p.logo)) + '" alt="' + esc("Logo de " + p.nombre) + '" loading="lazy" decoding="async" data-err="logo" data-parejo="" /></span>' +
      '<span class="project-nombre">' + esc(p.nombre) + "</span>" +
      (p.proximamente ? '<span class="project-proximamente">Próximamente</span>' : "") +
      "</a></div>";
  }

  function rubroEnLogos(cat) {
    return '<section class="category-section" id="' + esc(cat.id) + '" data-category="' + esc(cat.id) + '">' +
      '<div class="category-header">' +
        '<div class="category-number">' + esc(cat.numero) + "</div>" +
        '<h2 class="category-title"><i class="bi ' + esc(cat.icono) + '" aria-hidden="true"></i><span>' + esc(cat.titulo) + "</span></h2>" +
        '<div class="category-line"></div>' +
      "</div>" +
      '<div class="projects-grid">' + cat.proyectos.map(function (p, i) { return logoSuelto(p, cat, i); }).join("") + "</div>" +
    "</section>";
  }

  function dibujarCuerpo() {
    var h = vista === "logos" ? filtradas.map(rubroEnLogos).join("") : filtradas.map(function (cat) {
      return '<div id="' + esc(cat.id) + '" class="proy-categoria">' +
        '<div class="proy-categoria__header">' +
          '<span class="proy-categoria__num">' + esc(cat.numero) + "</span>" +
          '<h2 class="proy-categoria__titulo"><i class="bi ' + esc(cat.icono) + '" aria-hidden="true"></i> ' + esc(cat.titulo) + "</h2>" +
          '<span class="proy-categoria__linea"></span>' +
        "</div>" +
        '<div class="proy-grid">' + cat.proyectos.map(function (p, i) { return tarjeta(p, cat, i); }).join("") + "</div>" +
      "</div>";
    }).join("");

    /* En el celular el contador de la barra no entra (queda solo para el
       lector de pantalla): arriba de los resultados va una línea con cuántos son. */
    if (busqueda.trim() && listaPlana.length) {
      h = '<p class="resultados-movil" aria-hidden="true"><i class="bi bi-search"></i> ' + esc(cuantos(listaPlana.length)) +
        (filtradas.length > 1 ? " en " + filtradas.length + " rubros" : "") + ' para <strong>«' + esc(busqueda.trim()) + '»</strong></p>' + h;
    }

    // Sin resultados: ¿no existe, o lo tapa el filtro por estado?
    if (!filtradas.length) {
      var loBuscado = [busqueda.trim() ? "«" + busqueda.trim() + "»" : "", techElegida ? "hecho con " + techElegida : ""].filter(Boolean).join(" ");
      if (tapadosPorElFiltro()) {
        h += '<div class="proy-estado"><i class="bi bi-cloud-slash" aria-hidden="true"></i> ' + esc(loBuscado) + ' está en el porfolio, pero todavía no está en línea.' +
          '<button type="button" class="proy-estado__accion" data-accion="mostrar-todos">Mostrar también los que no están en línea</button></div>';
      } else {
        /* «SIN RESULTADOS» QUE AYUDA (22/12): qué se buscó, lo más parecido
           que hay (un toque y se busca eso), rubros para probar, borrar la
           búsqueda, y si de verdad no está, el camino para pedirlo. */
        var sugeridos = parecidos();
        var probar = rubrosParaProbar();
        h += '<div class="sin-resultados" role="note">' +
          '<p class="sin-resultados__titulo"><i class="bi bi-search" aria-hidden="true"></i> No encontramos proyectos ' +
            (busqueda.trim() ? "con <strong>«" + esc(busqueda.trim()) + "»</strong>" : "") +
            (techElegida ? esc((busqueda.trim() ? " " : "") + "hechos con " + techElegida) : "") + ".</p>" +
          (sugeridos.length
            ? '<p class="sin-resultados__linea">¿Quisiste decir…? ' + sugeridos.map(function (x) {
                return '<button type="button" class="sin-resultados__opcion" data-buscar="' + esc(x.texto) + '">' + esc(x.texto) + "</button>";
              }).join("") + "</p>"
            : "") +
          (probar.length
            ? '<p class="sin-resultados__linea">Probá con un rubro: ' + probar.map(function (t) {
                return '<button type="button" class="sin-resultados__opcion" data-buscar="' + esc(t) + '">' + esc(t) + "</button>";
              }).join("") + "</p>"
            : "") +
          '<p class="sin-resultados__linea sin-resultados__acciones">' +
            (busqueda.trim() ? '<button type="button" class="sin-resultados__opcion" data-accion="borrar-busqueda"><i class="bi bi-x-lg" aria-hidden="true"></i> Borrar la búsqueda</button>' : "") +
            (soloEnLinea ? '<button type="button" class="sin-resultados__opcion" data-accion="mostrar-todos">Ver también los próximamente</button>' : "") +
            '<a class="sin-resultados__opcion" href="https://gondraworlddev.com.ar/empezar" target="_blank" rel="noopener">¿No está lo que buscás? Contanos tu idea <i class="bi bi-arrow-up-right" aria-hidden="true"></i></a>' +
          "</p>" +
        "</div>";
      }
    }

    // Slider de marcas (solo sin búsqueda)
    var logosSlider = [];
    categorias.forEach(function (c) {
      c.proyectos.forEach(function (p) { if (p.logo && !p.proximamente) logosSlider.push(p); });
    });
    if (!sinTildes(busqueda.trim()) && logosSlider.length) {
      h += '<div class="proy-slider"><div class="proy-slider__track">' +
        /* Va dos veces para que el giro no tenga corte: la copia no se tabula ni la lee el lector de pantalla. */
        logosSlider.concat(logosSlider).map(function (p, n) {
          var copia = n >= logosSlider.length;
          return '<a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" class="proy-slider__item"' +
            (copia ? ' tabindex="-1" aria-hidden="true"' : "") +
            ' data-tip="' + esc(p.nombre + ": abrir el sitio") + '">' +
            '<img src="' + esc(rel(p.logo)) + '" alt="' + esc(copia ? "" : "Logo de " + p.nombre + " (abre el sitio)") + '" loading="lazy" decoding="async" data-err="logo" /></a>';
        }).join("") + "</div></div>";
    }

    cuerpo.innerHTML = h;
    cuerpo.setAttribute("data-vista", vista);
  }

  function dibujar() {
    filtrar();
    actualizarBarra();
    Array.prototype.forEach.call(app.querySelectorAll("[data-vista]"), function (b) {
      if (b === cuerpo) return;
      var es = b.getAttribute("data-vista") === vista;
      b.classList.toggle("esta-puesta", es);
      b.setAttribute("aria-pressed", String(es));
    });
    Array.prototype.forEach.call(app.querySelectorAll("[data-tech]"), function (b) {
      var es = b.getAttribute("data-tech") === techElegida;
      b.classList.toggle("esta-puesta", es);
      b.setAttribute("aria-pressed", String(es));
    });
    dibujarCuerpo();
    observarRubros();
    despuesDeDibujar();
  }

  /* Buscar o filtrar desde la barra pegada, con la página muy abajo, achica
     la lista de golpe: en el celular uno quedaba mirando «En números» sin
     ver los resultados, y con el velo de la barra flotando arriba (20/12).
     Si la lista quedó entera por encima de la pantalla, se vuelve a su
     comienzo; y el velo se vuelve a medir. */
  function despuesDeDibujar() {
    if (!centinelaBarra || !cuerpo) return;
    var abajo = cuerpo.getBoundingClientRect().bottom;
    if (centinelaBarra.getBoundingClientRect().top < 0 && abajo < window.innerHeight * 0.4) {
      window.scrollTo({ top: Math.max(0, centinelaBarra.getBoundingClientRect().top + window.pageYOffset), behavior: "auto" });
    }
    if (mirarBarraYa) mirarBarraYa();
  }

  // ---------------- EVENTOS DE LAS TARJETAS ----------------

  function proyectoDeTarjeta(card) {
    var cat = categorias.filter(function (c) { return c.id === card.getAttribute("data-cat"); })[0];
    var f = filtradas.filter(function (c) { return c.id === card.getAttribute("data-cat"); })[0];
    if (!cat || !f) return null;
    var p = f.proyectos[+card.getAttribute("data-i")];
    return p ? Object.assign({}, p, { _cat: cat.id, _catTitulo: cat.titulo }) : null;
  }

  function alClicCuerpo(e) {
    var boton = e.target.closest('[data-accion="mostrar-todos"]');
    if (boton) { ponerFiltro(false); return; }
    if (e.target.closest('[data-accion="borrar-busqueda"]')) { buscar(""); if (inputBuscar) inputBuscar.focus(); return; }
    var sugerido = e.target.closest("[data-buscar]");
    if (sugerido) { buscar(sugerido.getAttribute("data-buscar")); if (inputBuscar) inputBuscar.focus(); return; }
    var card = e.target.closest(".proy-card, .project-link");
    if (!card) return;
    var p = proyectoDeTarjeta(card);
    if (!p) return;
    // Ctrl/Cmd/Shift siguen abriendo el sitio en otra pestaña.
    if (!p.proximamente && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
    e.preventDefault();
    abrirFicha(p);
  }

  function alTeclaCuerpo(e) {
    var card = e.target.closest && e.target.closest(".proy-card.is-proximamente, .project-link.is-proximamente");
    if (!card || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    var p = proyectoDeTarjeta(card);
    if (p) abrirFicha(p);
  }

  /* LOGOS DEL MISMO TAMAÑO (pedido de Ale 20/12: «fijate el tamaño de Lina,
     Feria Usados o Deira, así los demás quedan todos de ese tamaño»).
     Se usa la copia recortada (sin margen) y a cada logo se le da la MISMA
     SUPERFICIE: uno muy ancho queda más bajito y uno cuadrado más alto, pero
     todos pesan lo mismo a la vista. Con alto y ancho máximos para los extremos. */
  function emparejarLogo(img) {
    var w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return;
    /* En el celular la columna mide ~170px: 0,8 llena mejor la celda sin pasarse. */
    var escala = window.innerWidth < 768 ? 0.8 : 1;
    var area = 8320 * escala * escala, r = w / h; // 20% más chicos (20/12)
    var ancho = Math.sqrt(area * r), alto = Math.sqrt(area / r);
    var maxAlto = 94 * escala, maxAncho = 172 * escala;
    if (alto > maxAlto) { ancho *= maxAlto / alto; alto = maxAlto; }
    if (ancho > maxAncho) { alto *= maxAncho / ancho; ancho = maxAncho; }
    img.style.width = Math.round(ancho) + "px";
    img.style.height = Math.round(alto) + "px";
  }
  document.addEventListener("load", function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-parejo")) emparejarLogo(e.target);
  }, true);

  /* Si falta un archivo, la tarjeta se ve entera igual (como el onError de React). */
  function alFallarImagen(e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG") return;
    var tipo = img.getAttribute("data-err");
    if (tipo === "vista") {
      var vista = img.closest(".proy-card__vista");
      if (vista) vista.classList.add("proy-card__vista--sinfoto");
      img.alt = "";
      if (img.getAttribute("src") !== img.getAttribute("data-logo")) img.src = img.getAttribute("data-logo") || LOGO_FALLBACK;
      else if (img.getAttribute("src") !== LOGO_FALLBACK) img.src = LOGO_FALLBACK;
    } else if (tipo === "medalla") {
      if (!img.getAttribute("data-original")) { img.setAttribute("data-original", "1"); img.src = img.getAttribute("data-logo"); return; }
      var medalla = img.closest(".proy-card__medalla");
      if (medalla) medalla.remove();
    } else if (tipo === "logo") {
      if (img.getAttribute("src") !== LOGO_FALLBACK) img.src = LOGO_FALLBACK;
    } else if (tipo === "ocultar") {
      var caja = img.closest("[data-ocultable]");
      if (caja) caja.setAttribute("hidden", "");
    }
  }

  // ---------------- LA FICHA (pantalla completa) ----------------
  /* Arma el MISMO HTML que FichaProyecto.jsx: una página que se recorre
     bajando (portada → el proyecto → recorrido → ficha técnica → cierre),
     con Anterior / Siguiente flotando abajo, cerrar siempre arriba y un
     índice liviano a la derecha. Si se cambia allá, se cambia acá. */

  var fichaEl = null, cuentaEl = null, obsFicha = null, activa = "portada";

  var ONDAS = [
    "M0,70 C180,118 380,8 640,46 C900,84 1080,128 1260,64 C1350,32 1400,40 1440,52 L1440,120 L0,120 Z",
    "M0,28 C260,96 520,104 760,58 C1000,12 1220,30 1440,86 L1440,120 L0,120 Z",
    "M0,92 C200,40 330,24 560,60 C820,100 1100,6 1440,40 L1440,120 L0,120 Z",
    "M0,50 C240,10 470,110 720,92 C980,74 1180,12 1440,70 L1440,120 L0,120 Z"
  ];
  var onda = function (n) {
    return '<svg class="ficha__onda ficha__onda--' + n + '" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="' + ONDAS[n % ONDAS.length] + '"></path></svg>';
  };
  var dosCifras = function (n) { return (n < 10 ? "0" : "") + n; };

  function posModal() {
    if (!modal) return -1;
    for (var i = 0; i < listaPlana.length; i++) {
      if (listaPlana[i].nombre === modal.nombre && listaPlana[i]._cat === modal._cat) return i;
    }
    return -1;
  }

  /* Los vecinos (mismo cálculo que irA: si no está en la lista, los dos van al primero). */
  function vecino(paso) {
    if (listaPlana.length < 2) return null;
    var pos = posModal();
    return listaPlana[pos < 0 ? 0 : (pos + paso + listaPlana.length) % listaPlana.length];
  }

  function irA(paso) {
    if (!listaPlana.length) return;
    var pos = posModal();
    var i = pos < 0 ? 0 : (pos + paso + listaPlana.length) % listaPlana.length;
    modal = listaPlana[i];
    ampliada = null;
    dibujarHoja();
  }

  function abrirFicha(p) {
    modal = p;
    ampliada = null;
    veniaDe = document.activeElement;
    fichaRaiz.innerHTML =
      '<div class="ficha" role="dialog" aria-modal="true" aria-labelledby="ficha-nombre" tabindex="-1">' +
        '<div class="ficha__arriba">' +
          '<span class="ficha__cuenta" data-tip="Qué número de proyecto estás mirando, de los que muestra la lista"></span>' +
          '<div class="ficha__acciones">' +
            '<button type="button" class="ficha__redondo ficha__redondo--chico" data-ficha="imprimir" aria-label="Imprimir la ficha" data-tip="Imprimir la ficha o guardarla como PDF"><i class="bi bi-printer" aria-hidden="true"></i></button>' +
            '<button type="button" class="ficha__redondo ficha__cerrar" data-ficha="cerrar" aria-label="Cerrar la ficha" data-tip="Cerrar (también con Escape)"><i class="bi bi-x-lg" aria-hidden="true"></i></button>' +
          "</div>" +
        "</div>" +
      "</div>";
    fichaEl = fichaRaiz.querySelector(".ficha");
    cuentaEl = fichaEl.querySelector(".ficha__cuenta");
    fichaEl.addEventListener("click", alClicFicha);
    fichaEl.addEventListener("error", alFallarImagen, true);
    document.addEventListener("keydown", alTeclaFicha, true);

    // Que la página de atrás no se mueva mientras la ficha está abierta.
    document.body.style.overflow = "hidden";
    document.body.classList.add("ficha-abierta"); // para imprimir solo la ficha

    dibujarHoja();
    /* Se enfoca la ficha entera, no el primer botón: así un lector de
       pantalla lee primero de qué se trata la ventana. */
    fichaEl.focus({ preventScroll: true });
  }

  function cerrarFicha() {
    if (!fichaEl) return;
    document.removeEventListener("keydown", alTeclaFicha, true);
    if (obsFicha) { obsFicha.disconnect(); obsFicha = null; }
    fichaRaiz.innerHTML = "";
    fichaEl = null;
    modal = null;
    ampliada = null;
    document.body.style.overflow = "";
    document.body.classList.remove("ficha-abierta");
    // El foco vuelve a la tarjeta de donde se abrió.
    if (veniaDe && document.contains(veniaDe) && veniaDe.focus) veniaDe.focus({ preventScroll: true });
  }

  /* La sección que se está mirando: marca el índice y, al llegar al cierre,
     esconde los flotantes (ahí están las tarjetas grandes). */
  function marcarActiva(id) {
    activa = id;
    if (!fichaEl) return;
    Array.prototype.forEach.call(fichaEl.querySelectorAll("[data-ir]"), function (b) {
      if (!b.closest(".ficha__indice")) return;
      var si = b.getAttribute("data-ir") === id;
      b.classList.toggle("es-activa", si);
      if (si) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    /* Se desactivan también, para que el Tab no caiga en un botón invisible. */
    Array.prototype.forEach.call(fichaEl.querySelectorAll(".ficha__flota"), function (b) {
      b.classList.toggle("es-oculta", id === "seguir");
      b.disabled = id === "seguir";
    });
  }

  function irASeccion(id) {
    var el = fichaEl && fichaEl.querySelector('[data-seccion="' + id + '"]');
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function dibujarHoja() {
    var p = modal;
    var archivo = archivoDe(p);
    var detalle = detalles[archivo];
    var vivo = !p.proximamente;
    var conFotos = !p.proximamente || p.vistaPrevia;
    var fotos = detalle && detalle.fotos
      ? Array.from({ length: detalle.fotos }, function (_, i) { return "./img/10-proyectos/recorrido/" + archivo + "-" + (i + 1) + ".webp"; })
      : [];
    var secciones = (detalle && detalle.secciones) || [];
    var frase = detalle && detalle.h1 && detalle.h1 !== p.nombre ? detalle.h1 : "";
    var dicePropio = detalle && detalle.descripcion && detalle.descripcion !== p.descripcion ? detalle.descripcion : "";
    var techs = String(p.tech || "").split(",").map(function (t) { return t.trim(); }).filter(Boolean);
    var logoGrande = logoRecortado(p.logo);
    var anterior = vecino(-1), siguiente = vecino(1);
    var escritorio = capturaDe(p, "escritorio");

    fichaEl.classList.toggle("ficha--proximamente", !vivo);
    cuentaEl.innerHTML = '<span class="ficha__cuenta-marca">Proyecto</span> ' + (posModal() + 1) + ' <span aria-hidden="true">/</span> ' + listaPlana.length;

    // ----- índice liviano (pantallas grandes): solo las partes que tiene -----
    var indice = [["portada", "Portada"], ["proyecto", "El proyecto"]];
    if (fotos.length) indice.push(["recorrido", "Recorrido"]);
    indice.push(["datos", "Ficha técnica"], ["seguir", vivo ? "Abrir el sitio" : "Seguir"]);
    var h = '<nav class="ficha__indice" aria-label="Partes de la ficha"><ul>' +
      indice.map(function (x) {
        return '<li><button type="button" data-ir="' + x[0] + '"><span class="ficha__indice-texto">' + esc(x[1]) + '</span><span class="ficha__indice-punto" aria-hidden="true"></span></button></li>';
      }).join("") + "</ul></nav>";

    h += '<article class="ficha__pagina">';

    // ===== PORTADA =====
    h += '<header class="ficha__portada' + (conFotos ? "" : " ficha__portada--sinfoto") + '" data-seccion="portada">';
    if (conFotos) {
      h += '<div class="ficha__portada-ambiente" aria-hidden="true"><img src="' + esc(escritorio) + '" alt="" data-err="ocultar" data-ocultable="" /></div>';
    }
    h += '<div class="ficha__portada-texto">' +
      '<div class="ficha__logo" data-tip="' + esc("Logo de " + p.nombre) + '"><img src="' + esc(logoGrande) + '" alt="' + esc("Logo de " + p.nombre) + '" data-err="logo" /></div>' +
      '<span class="ficha__rubro" data-tip="El rubro del porfolio donde está este proyecto">' + esc(p._catTitulo) + "</span>" +
      '<h2 class="ficha__nombre" id="ficha-nombre">' + esc(p.nombre) + "</h2>" +
      (frase ? '<p class="ficha__frase" data-tip="La frase con la que recibe su propia portada">«' + esc(frase) + "»</p>" : "") +
      '<span class="ficha__estado' + (vivo ? " es-vivo" : "") + '" data-tip="' + (vivo ? "Publicado: se puede abrir y probar ahora" : "Hecho o en desarrollo; todavía no está publicado") + '">' +
        (vivo ? '<span class="ficha__punto" aria-hidden="true"></span>' : "") + (vivo ? "En línea" : "Próximamente") +
        (vivo && p.url ? '<span class="ficha__estado-dominio">' + esc(dominioDe(p.url)) + "</span>" : "") +
      "</span>" +
      '<div class="ficha__portada-acciones">' +
        (vivo
          ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" class="ficha__abrir" data-tip="Se abre en una pestaña nueva: probalo como un cliente">Abrir el sitio <i class="bi bi-arrow-up-right" aria-hidden="true"></i></a>'
          : '<span class="ficha__pronto" data-tip="Cuando se publique, desde acá se va a poder abrir"><i class="bi bi-hourglass-split" aria-hidden="true"></i> Todavía no publicado</span>') +
        '<button type="button" class="ficha__bajar" data-ir="proyecto">Recorrer el proyecto <i class="bi bi-arrow-down" aria-hidden="true"></i></button>' +
      "</div>" +
    "</div>";
    if (conFotos) {
      h += '<div class="ficha__vitrina">' +
        '<figure class="ficha__compu" data-ocultable="" data-tip="Así se ve en una computadora. Tocá para agrandar">' +
          '<button type="button" data-ampliar="' + esc(escritorio) + '" aria-label="Agrandar la portada en computadora">' +
            '<img src="' + esc(escritorio) + '" alt="' + esc(p.nombre + " en una computadora") + '" data-err="ocultar" /></button>' +
        "</figure>" +
        '<figure class="ficha__cel" data-ocultable="" data-tip="Y así en el celular: se acomoda solo a la pantalla">' +
          '<img src="' + esc(capturaDe(p, "celular")) + '" alt="' + esc(p.nombre + " en un celular") + '" data-err="ocultar" />' +
        "</figure>" +
        (vivo ? "" : '<span class="ficha__cartel">Próximamente</span>') +
      "</div>";
    } else {
      h += '<div class="ficha__vitrina ficha__vitrina--logo" aria-hidden="true">' +
        '<img src="' + esc(logoGrande) + '" alt="" data-err="logo" />' +
        '<span class="ficha__cartel">Próximamente</span>' +
        '<span class="ficha__vitrina-nota">En camino: todavía no se puede ver en línea</span>' +
      "</div>";
    }
    h += "</header>";

    // ===== EL PROYECTO =====
    h += '<section class="ficha__seccion ficha__proyecto" data-seccion="proyecto" aria-labelledby="ficha-t-proyecto">' + onda(0) +
      '<div class="ficha__proyecto-cuerpo">' +
        '<div class="ficha__proyecto-texto"><h3 class="ficha__subtit" id="ficha-t-proyecto"><span>01</span> El proyecto</h3>' +
          '<p class="ficha__texto">' + esc(p.descripcion) + "</p></div>" +
        (dicePropio ? '<blockquote class="ficha__cita" data-tip="Lo que el sitio dice de sí mismo, tal cual está publicado"><i class="bi bi-quote" aria-hidden="true"></i>' + esc(dicePropio) + "<cite>Lo que dice su propia página</cite></blockquote>" : "") +
      "</div>";
    if (secciones.length) {
      h += '<div class="ficha__adentro"><h4 class="ficha__subtit-chico">Lo que vas a encontrar adentro</h4><ul class="ficha__secciones">' +
        secciones.map(function (s, i) {
          return '<li style="--i: ' + i + '" data-tip="Sección real de la página publicada">' + esc(s) + "</li>";
        }).join("") + "</ul></div>";
    }
    if (p.reemplaza) {
      h += '<div class="ficha__adentro ficha__adentro--reemplaza"><h4 class="ficha__subtit-chico">Se llevó adentro estos servicios</h4>' +
        '<p class="ficha__texto ficha__texto--chico">' + esc(p.reemplaza.nota) + "</p>" +
        '<ul class="ficha__reemplaza">' + (p.reemplaza.items || []).map(function (it) {
          return "<li><strong>" + esc(it.nombre) + "</strong> <span>" + esc(it.donde) + "</span><small>" + esc(it.detalle) + "</small></li>";
        }).join("") + "</ul></div>";
    }
    h += "</section>";

    // ===== EL RECORRIDO =====
    if (fotos.length) {
      h += '<section class="ficha__seccion ficha__recorrido" data-seccion="recorrido" aria-labelledby="ficha-t-recorrido">' + onda(1) +
        '<h3 class="ficha__subtit" id="ficha-t-recorrido"><span>02</span> Un recorrido por la página</h3><ol class="ficha__tramos">' +
        fotos.map(function (src, i) {
          var de = i === 0 ? "Así arranca" : i === fotos.length - 1 ? "Y más abajo" : "Bajando";
          return '<li class="ficha__tramo" data-ocultable="">' +
            '<figure class="ficha__foto"><button type="button" data-ampliar="' + esc(src) + '" aria-label="Agrandar la parte ' + (i + 1) + '" data-tip="Tocá para verla en grande">' +
              '<img src="' + esc(src) + '" alt="' + esc(p.nombre + ": parte " + (i + 1) + " de la página") + '" loading="lazy" data-err="ocultar" /></button></figure>' +
            '<div class="ficha__tramo-texto" aria-hidden="true"><span class="ficha__tramo-num">' + dosCifras(i + 1) + "</span>" +
              '<span class="ficha__tramo-de">' + de + "<small>Parte " + (i + 1) + " de " + fotos.length + "</small></span></div>" +
          "</li>";
        }).join("") + "</ol></section>";
    }

    // ===== FICHA TÉCNICA =====
    h += '<section class="ficha__seccion ficha__datos-seccion" data-seccion="datos" aria-labelledby="ficha-t-datos">' + onda(2) +
      '<div class="ficha__datos-panel"><h3 class="ficha__subtit" id="ficha-t-datos"><span>' + (fotos.length ? "03" : "02") + "</span> Ficha técnica</h3>" +
      '<dl class="ficha__datos">' +
        '<div data-tip="El rubro del porfolio"><dt>Rubro</dt><dd>' + esc(p._catTitulo) + "</dd></div>" +
        (p.fecha ? '<div data-tip="Año en que se hizo"><dt>Año</dt><dd>' + esc(p.fecha) + "</dd></div>" : "") +
        '<div data-tip="' + (vivo ? "Publicado y andando" : "Todavía no publicado") + '"><dt>Estado</dt><dd>' + (vivo ? "En línea" : "Próximamente") + "</dd></div>" +
        (vivo && p.url ? '<div data-tip="La dirección donde está publicado"><dt>Dirección</dt><dd class="ficha__dominio">' + esc(dominioDe(p.url)) + "</dd></div>" : "") +
        (conFotos ? '<div data-tip="Pensado para verse bien en las dos pantallas"><dt>Pantallas</dt><dd><i class="bi bi-display"></i> Compu · <i class="bi bi-phone"></i> Celular</dd></div>' : "") +
      "</dl>" +
      (techs.length
        ? '<h4 class="ficha__subtit-chico">Con qué está hecho</h4><ul class="ficha__techs">' +
          techs.map(function (t) { return '<li data-tip="' + esc(explicaTech(t)) + '">' + esc(t) + "</li>"; }).join("") + "</ul>"
        : "") +
      "</div></section>";

    // ===== CIERRE =====
    h += '<section class="ficha__seccion ficha__seguir" data-seccion="seguir" aria-label="Qué hacer ahora">' + onda(3) +
      '<div class="ficha__seguir-cta">' +
        (vivo
          ? '<a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" class="ficha__abrir ficha__abrir--grande" data-tip="Se abre en una pestaña nueva: probalo como un cliente"><span>Abrir el sitio</span><small>' + esc(dominioDe(p.url)) + '</small><i class="bi bi-arrow-up-right" aria-hidden="true"></i></a>'
          : '<span class="ficha__pronto ficha__pronto--grande" data-tip="Cuando se publique, desde acá se va a poder abrir"><i class="bi bi-hourglass-split" aria-hidden="true"></i> Próximamente en línea</span>') +
        /* En React lleva a /contacto dentro del mismo sitio; acá ese contacto
           vive en el sitio de la empresa. */
        '<a href="https://gondraworlddev.com.ar/contacto" target="_blank" rel="noopener" class="ficha__quiero" data-ficha="quiero" data-tip="Contanos tu negocio y te armamos algo así, a tu medida">Quiero uno así <i class="bi bi-arrow-right" aria-hidden="true"></i></a>' +
      "</div>" +
      '<div class="ficha__vecinos">' +
        (anterior ? '<button type="button" class="ficha__vecino ficha__vecino--anterior" data-ficha="anterior"><small><i class="bi bi-arrow-left" aria-hidden="true"></i> Proyecto anterior</small><strong>' + esc(anterior.nombre) + "</strong><span>" + esc(anterior._catTitulo) + "</span></button>" : "") +
        (siguiente ? '<button type="button" class="ficha__vecino ficha__vecino--siguiente" data-ficha="siguiente"><small>Proyecto siguiente <i class="bi bi-arrow-right" aria-hidden="true"></i></small><strong>' + esc(siguiente.nombre) + "</strong><span>" + esc(siguiente._catTitulo) + "</span></button>" : "") +
      "</div>" +
      '<footer class="ficha__pie"><span>Gondra World Dev · Sistemas web a medida · Mar del Plata</span><span>gondraworlddev.com.ar</span></footer>' +
    "</section>";
    h += "</article>";

    // ----- Anterior / Siguiente, flotando abajo (en una franja fija: así el Tab los cuenta) -----
    if (anterior || siguiente) h += '<div class="ficha__flotantes">';
    if (anterior) {
      h += '<button type="button" class="ficha__flota ficha__flota--anterior" data-ficha="anterior" aria-label="' + esc("Proyecto anterior: " + anterior.nombre) + '" data-tip="También con la flecha ←">' +
        '<i class="bi bi-arrow-left" aria-hidden="true"></i><span><small>Anterior</small><strong>' + esc(anterior.nombre) + "</strong></span></button>";
    }
    if (siguiente) {
      h += '<button type="button" class="ficha__flota ficha__flota--siguiente" data-ficha="siguiente" aria-label="' + esc("Proyecto siguiente: " + siguiente.nombre) + '" data-tip="También con la flecha →">' +
        '<span><small>Siguiente</small><strong>' + esc(siguiente.nombre) + '</strong></span><i class="bi bi-arrow-right" aria-hidden="true"></i></button>';
    }
    if (anterior || siguiente) h += "</div>";

    /* Se reemplaza todo menos lo de arriba (como el key={archivo} de React:
       las animaciones arrancan de nuevo). Si el foco estaba en un botón que
       se rearma (los flotantes), vuelve al mismo botón nuevo. */
    var act = document.activeElement;
    var flotaConFoco = act && act.classList && act.classList.contains("ficha__flota") ? act.getAttribute("data-ficha") : null;
    var perdia = act && fichaEl.contains(act) && !act.closest(".ficha__arriba");
    Array.prototype.forEach.call(fichaEl.querySelectorAll(".ficha__indice, .ficha__pagina, .ficha__flotantes, .ficha__ampliada"), function (el) { el.remove(); });
    fichaEl.insertAdjacentHTML("beforeend", h);
    if (flotaConFoco) {
      var igual = fichaEl.querySelector('.ficha__flota[data-ficha="' + flotaConFoco + '"]');
      (igual || fichaEl).focus({ preventScroll: true });
    } else if (perdia) {
      fichaEl.focus({ preventScroll: true });
    }
    fichaEl.style.scrollBehavior = "auto";
    fichaEl.scrollTop = 0;
    fichaEl.style.scrollBehavior = "";

    // Qué sección se está mirando: la que cruza la mitad de la pantalla.
    marcarActiva("portada");
    if (obsFicha) obsFicha.disconnect();
    if (typeof IntersectionObserver !== "undefined") {
      obsFicha = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) { if (en.isIntersecting) marcarActiva(en.target.getAttribute("data-seccion")); });
      }, { root: fichaEl, rootMargin: "-45% 0px -50% 0px" });
      Array.prototype.forEach.call(fichaEl.querySelectorAll("[data-seccion]"), function (s) { obsFicha.observe(s); });
    }
  }

  function dibujarAmpliada() {
    var amp = fichaEl.querySelector(".ficha__ampliada");
    if (amp) amp.remove();
    if (!ampliada) return;
    fichaEl.insertAdjacentHTML("beforeend",
      '<div class="ficha__ampliada"><img src="' + esc(ampliada) + '" alt="' + esc(modal.nombre + " en grande") + '" /></div>');
  }

  function alClicFicha(e) {
    if (e.target.closest(".ficha__ampliada")) { ampliada = null; dibujarAmpliada(); return; }
    var accion = e.target.closest("[data-ficha]");
    if (accion) {
      var que = accion.getAttribute("data-ficha");
      if (que === "anterior") irA(-1);
      else if (que === "siguiente") irA(1);
      else if (que === "imprimir") window.print();
      else if (que === "cerrar") cerrarFicha();
      else if (que === "quiero") cerrarFicha(); // el enlace se abre igual en otra pestaña
      return;
    }
    var ir = e.target.closest("[data-ir]");
    if (ir) { irASeccion(ir.getAttribute("data-ir")); return; }
    var foto = e.target.closest("[data-ampliar]");
    if (foto) { ampliada = foto.getAttribute("data-ampliar"); dibujarAmpliada(); }
  }

  /* Lo que el navegador considera alcanzable con Tab (modalAccesible.js). */
  var ALCANZABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function alTeclaFicha(e) {
    if (!fichaEl) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      // Con una foto agrandada, Escape cierra SOLO la foto.
      if (ampliada) { ampliada = null; dibujarAmpliada(); } else cerrarFicha();
      return;
    }
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !ampliada) {
      if (e.target.closest && e.target.closest("input, textarea")) return;
      irA(e.key === "ArrowRight" ? 1 : -1);
      return;
    }
    if (e.key !== "Tab") return;
    // El Tab da vueltas adentro de la ficha: no se escapa a la página de atrás.
    var items = Array.prototype.filter.call(fichaEl.querySelectorAll(ALCANZABLE), function (el) {
      return el.offsetParent !== null || el === document.activeElement;
    });
    if (!items.length) { e.preventDefault(); return; }
    var primero = items[0], ultimo = items[items.length - 1], activo = document.activeElement;
    if (!fichaEl.contains(activo)) { e.preventDefault(); primero.focus(); return; }
    if (e.shiftKey && (activo === primero || activo === fichaEl)) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && activo === ultimo) { e.preventDefault(); primero.focus(); }
  }

  // ---------------- NOVEDADES ----------------
  /* Una tira que corre sola con los últimos sumados (datos/novedades.json).
     Va duplicada para que el giro no tenga corte; la copia no se tabula ni
     la lee el lector de pantalla. Un clic abre la ficha. */
  function dibujarNovedades(lista) {
    var seccion = document.getElementById("novedades");
    var pista = seccion && seccion.querySelector(".novedades__pista");
    if (!pista || !lista || !lista.length) return;
    var items = [];
    lista.forEach(function (n) {
      var cat = categorias.filter(function (c) { return c.id === n.cat; })[0];
      var p = cat && cat.proyectos.filter(function (x) { return x.nombre === n.nombre; })[0];
      if (p) items.push({ p: p, cat: cat, sumado: n.sumado });
    });
    if (!items.length) return;
    var fechaLinda = function (iso) { var d = String(iso).split("-"); return d.length === 3 ? d[2] + "/" + d[1] + "/" + d[0] : iso; };
    var uno = function (x, i, copia) {
      return '<button type="button" class="novedad' + (x.p.proximamente ? " es-proximamente" : "") + '" data-nov="' + i + '"' +
        (copia ? ' tabindex="-1" aria-hidden="true"' : "") +
        ' data-tip="' + esc("Sumado al porfolio el " + fechaLinda(x.sumado) + ". Tocá para ver la ficha") + '">' +
        '<span class="novedad__logo"><img src="' + esc(rel(x.p.logo) || LOGO_FALLBACK) + '" alt="' + esc(copia ? "" : "Logo de " + x.p.nombre) + '" loading="lazy" decoding="async" data-err="logo" /></span>' +
        '<span class="novedad__texto"><span class="novedad__nombre">' + esc(x.p.nombre) + "</span>" +
        '<span class="novedad__fecha"><i class="bi bi-calendar-plus" aria-hidden="true"></i> ' + esc(fechaLinda(x.sumado)) + " · " + esc(x.cat.titulo) + "</span></span>" +
        (x.p.proximamente ? '<span class="novedad__estado">Próximamente</span>' : '<span class="novedad__estado es-vivo">En línea</span>') +
        "</button>";
    };
    pista.innerHTML = items.map(function (x, i) { return uno(x, i, false); }).join("") +
      items.map(function (x, i) { return uno(x, i, true); }).join("");
    pista.style.setProperty("--cuantos", items.length);
    pista.addEventListener("click", function (e) {
      var b = e.target.closest("[data-nov]");
      if (!b) return;
      var x = items[+b.getAttribute("data-nov")];
      abrirFicha(Object.assign({}, x.p, { _cat: x.cat.id, _catTitulo: x.cat.titulo }));
    });
    pista.addEventListener("error", alFallarImagen, true);
    seccion.hidden = false;
  }

  // ---------------- CARGA DE DATOS ----------------

  function pedirJson(ruta) {
    return fetch(ruta).then(function (r) {
      if (!r.ok) throw new Error("Error al cargar proyectos");
      return r.json();
    });
  }

  // El detalle y los recortados son opcionales: sin ellos la página anda igual.
  pedirJson("./datos/proyectos-detalle.json").then(function (d) { detalles = d || {}; }).catch(function () {});

  Promise.all([
    pedirJson("./datos/proyectos.json"),
    pedirJson("./datos/logos-recortados.json").catch(function () { return []; }),
    pedirJson("./datos/logos-parejos.json").catch(function () { return []; })
  ]).then(function (res) {
    categorias = (res[0] && res[0].categorias) || [];
    (res[1] || []).forEach(function (n) { recortados[n] = true; });
    (res[2] || []).forEach(function (n) { parejos[n] = true; });

    categorias.forEach(function (c) {
      totalProyectos += c.proyectos.length;
      enLinea += c.proyectos.filter(function (p) { return !p.proximamente; }).length;
    });

    var poner = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    poner("datoTotal", totalProyectos);
    poner("datoEnLinea", enLinea);
    poner("datoRubros", categorias.length);

    if (!totalProyectos) { app.innerHTML = ""; return; }
    leerDeLaDireccion();
    armarEsqueleto();
    dibujar();
    pedirJson("./datos/novedades.json").then(dibujarNovedades).catch(function () { /* sin novedades, no se muestra la tira */ });

    /* La entrada animada de la página vieja (.page-load-animation) corre una
       sola vez: si no, cada letra del buscador volvería a hacer aparecer
       los rubros uno por uno. */
    setTimeout(function () { document.body.classList.remove("page-load-animation"); }, 2600);

    /* Si llegaron con un rubro en la dirección (?rubro=gastronomia o
       #gastronomia), se lo muestra. Con una búsqueda (?q=), los resultados. */
    var hash = rubroEnUrl || decodeURIComponent(location.hash.slice(1));
    if (busqueda.trim() && !rubroEnUrl) {
      requestAnimationFrame(function () {
        var c = document.getElementById("proyectos");
        if (c) c.scrollIntoView({ block: "start" });
      });
    }
    if (hash && document.getElementById(hash) && hash !== "proyectos") {
      requestAnimationFrame(function () {
        /* Como en un clic: manda el rubro pedido mientras dura el salto, si no
           la franja encendía el anterior. */
        salto = hash;
        clearTimeout(relojSalto);
        relojSalto = setTimeout(function () { salto = null; }, 2000);
        document.getElementById(hash).scrollIntoView({ block: "start" });
        marcarRubro(hash);
      });
    }
  }).catch(function (err) {
    app.innerHTML = '<div class="proy-estado proy-estado--error">Error: ' + esc(err.message) + "</div>";
  });
})();

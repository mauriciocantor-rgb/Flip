/* Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP) · lógica de la interfaz
   Versión preliminar: solo estructura. No guarda datos, no usa almacenamiento local
   ni se conecta a ningún servidor (CSP connect-src 'none'). */
(function () {
  "use strict";
  var E = window.RI_ESTRUCTURA;
  var TRD = window.BIC_TRD || { tipologias: [] };
  var $ = function (id) { return document.getElementById(id); };
  var rolActual = E.roles[0];

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function anunciar(t) { $("estado").textContent = ""; setTimeout(function () { $("estado").textContent = t; }, 30); }
  function opciones(sel, lista, vacio) {
    sel.textContent = "";
    if (vacio) sel.appendChild(el("option", { value: "" }, vacio));
    lista.forEach(function (o) { sel.appendChild(el("option", { value: o[0] }, o[1])); });
  }

  var subseries = [];
  E.cuadro.forEach(function (g) { g.subseries.forEach(function (s) { subseries.push(s); }); });
  var tipos = [];
  var vistos = {};
  TRD.tipologias.forEach(function (t) {
    if (t[3] === "BIC" && !vistos[t[2]]) { vistos[t[2]] = 1; tipos.push([t[1], t[2] + " (" + t[0] + ")"]); }
  });
  var niveles = E.niveles.map(function (n) { return [n[0], n[1]]; });

  /* ---------- Navegación ---------- */
  var botones = Array.prototype.slice.call(document.querySelectorAll("#menu button"));
  function mostrar(vista, foco) {
    botones.forEach(function (b) {
      var activo = b.dataset.vista === vista;
      if (activo) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    document.querySelectorAll(".vista").forEach(function (s) { s.hidden = s.id !== "v-" + vista; });
    if (foco) { var h = document.querySelector("#v-" + vista + " h2"); h.setAttribute("tabindex", "-1"); h.focus(); }
    if (location.hash !== "#" + vista) history.replaceState(null, "", "#" + vista);
  }
  botones.forEach(function (b) { b.addEventListener("click", function () { mostrar(b.dataset.vista, true); }); });

  /* ---------- Vista previa por rol ---------- */
  opciones($("verComo"), E.roles.map(function (r) { return [r.id, r.nombre]; }));
  function aplicarRol() {
    rolActual = E.roles.filter(function (r) { return r.id === $("verComo").value; })[0];
    botones.forEach(function (b) {
      var p = b.dataset.permiso;
      b.parentNode.hidden = p ? !rolActual.permisos[p] : false;
    });
    var actual = document.querySelector("#menu button[aria-current='page']");
    if (actual && actual.parentNode.hidden) mostrar("inicio", false);
    pintarInicio();
    anunciar("Vista previa como " + rolActual.nombre + ".");
  }
  $("verComo").addEventListener("change", aplicarRol);

  /* ---------- Inicio ---------- */
  var modulos = [
    ["explorar", "Explorar por TRD", "Recorre las series y subseries del cuadro de clasificación de la oficina 124000.", null],
    ["buscar", "Buscar", "Encuentra documentos por texto, subserie, tipo documental, fecha o nivel de acceso.", null],
    ["cargar", "Cargar documento", "Sube un documento con su ficha; el renombrador propone el nombre del archivo.", "cargar"],
    ["ficha", "Ficha del documento", "Consulta los metadatos que acompañan a cada documento.", null],
    ["bitacora", "Bitácora", "Revisa quién cargó, consultó o modificó cada documento.", "bitacora"],
    ["reportes", "Reportes", "Genera el inventario documental (FUID) y las alertas de retención.", "reportes"],
    ["admin", "Administración", "Gestiona usuarios, roles y el cuadro de clasificación.", "administrar"]
  ];
  function pintarInicio() {
    var c = $("tarjetasInicio");
    c.textContent = "";
    modulos.forEach(function (m) {
      if (m[3] && !rolActual.permisos[m[3]]) return;
      var t = el("div", { "class": "card tarjeta" });
      t.appendChild(el("h3", null, m[1]));
      t.appendChild(el("p", null, m[2]));
      var b = el("button", { type: "button", "class": "btn alt" }, "Abrir");
      b.setAttribute("aria-label", "Abrir " + m[1]);
      b.addEventListener("click", function () { mostrar(m[0], true); });
      t.appendChild(b);
      c.appendChild(t);
    });
  }
  $("cSeries").textContent = String(subseries.length);

  /* ---------- Explorador ---------- */
  function pintarArbol() {
    var a = $("arbol");
    E.cuadro.forEach(function (g, i) {
      var d = el("details");
      if (i === 0) d.open = true;
      d.appendChild(el("summary", null, g.grupo));
      var ul = el("ul", { role: "list" });
      g.subseries.forEach(function (s) {
        var li = el("li");
        var b = el("button", { type: "button", "aria-pressed": "false" });
        b.appendChild(el("span", { "class": "cod" }, s[0]));
        b.appendChild(el("span", null, s[1]));
        b.addEventListener("click", function () { seleccionarSerie(s, b); });
        li.appendChild(b); ul.appendChild(li);
      });
      d.appendChild(ul);
      a.appendChild(d);
    });
  }
  function seleccionarSerie(s, boton) {
    document.querySelectorAll("#arbol button[aria-pressed]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    boton.setAttribute("aria-pressed", "true");
    var p = $("panelSerie");
    p.textContent = "";
    p.appendChild(el("p", { "class": "cod" }, s[0]));
    p.appendChild(el("h3", null, s[1]));
    var v = el("div", { "class": "vacio" });
    v.appendChild(el("p", { "class": "vacio-tit" }, "Esta subserie aún no tiene documentos."));
    v.appendChild(el("p", null, "Sus documentos se cargarán durante la migración desde el Drive."));
    p.appendChild(v);
    anunciar("Subserie " + s[0] + ", " + s[1] + ": sin documentos.");
  }

  /* ---------- Formularios ---------- */
  var listaSeries = subseries.map(function (s) { return [s[0], s[0] + " · " + s[1]]; });
  opciones($("bSerie"), listaSeries, "Todas");
  opciones($("bTipo"), tipos, "Todos");
  opciones($("bNivel"), niveles, "Todos");
  opciones($("cSerie"), listaSeries, "Elige una subserie");
  opciones($("cTipo"), tipos, "Elige un tipo documental");
  opciones($("cNivel"), niveles, "Elige un nivel");
  opciones($("cDisp"), E.disposicion.map(function (d) { return [d, d]; }), "Elige una opción");

  $("formBuscar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    anunciar("Búsqueda sin resultados: aún no hay documentos cargados.");
  });

  $("btnValidar").addEventListener("click", function () {
    var campos = ["cSerie", "cTipo", "cTitulo", "cFecha", "cDep", "cNivel", "cRet", "cDisp"];
    var faltan = [];
    campos.forEach(function (id) {
      var c = $(id), lab = c.closest("label");
      var malo = !c.value || (id === "cRet" && (Number(c.value) < 0 || Number(c.value) > 100));
      lab.classList.toggle("bad", malo);
      c.setAttribute("aria-invalid", malo ? "true" : "false");
      if (malo) faltan.push(lab.firstChild.textContent.replace("*", "").trim());
    });
    var m = $("cMsg");
    if (faltan.length) {
      m.className = "msg err";
      m.textContent = "Falta completar: " + faltan.join(", ") + ".";
    } else {
      m.className = "msg ok";
      m.textContent = "La ficha está completa. La carga se habilitará cuando el servidor esté activo.";
    }
  });
  $("formCargar").addEventListener("submit", function (ev) { ev.preventDefault(); });

  /* ---------- Ficha, roles ---------- */
  var tb = document.querySelector("#tablaFicha tbody");
  E.ficha.forEach(function (f) {
    var tr = el("tr");
    tr.appendChild(el("th", { scope: "row" }, f[0]));
    tr.appendChild(el("td", null, f[1]));
    tr.appendChild(el("td", null, f[2]));
    tb.appendChild(tr);
  });
  E.niveles.forEach(function (n) {
    var li = el("li");
    li.appendChild(el("strong", null, n[1] + ": "));
    li.appendChild(document.createTextNode(n[2]));
    $("listaNiveles").appendChild(li);
  });
  var th = document.querySelector("#tablaRoles thead"), trh = el("tr");
  trh.appendChild(el("th", { scope: "col" }, "Rol"));
  E.permisosEtiquetas.forEach(function (p) { trh.appendChild(el("th", { scope: "col" }, p[1])); });
  th.appendChild(trh);
  var tbr = document.querySelector("#tablaRoles tbody");
  E.roles.forEach(function (r) {
    var tr = el("tr"), c = el("th", { scope: "row" });
    c.appendChild(el("strong", null, r.nombre));
    c.appendChild(el("br"));
    c.appendChild(el("span", { "class": "nota" }, r.desc));
    tr.appendChild(c);
    E.permisosEtiquetas.forEach(function (p) {
      var si = r.permisos[p[0]];
      tr.appendChild(el("td", { "class": si ? "si" : "no" }, si ? "Sí" : "No"));
    });
    tbr.appendChild(tr);
  });

  $("version").textContent = "Versión " + E.version + " · " + E.fecha;

  pintarArbol();
  aplicarRol();
  var inicial = (location.hash || "#inicio").slice(1);
  var valida = botones.some(function (b) { return b.dataset.vista === inicial && !b.parentNode.hidden; });
  mostrar(valida ? inicial : "inicio", false);
})();

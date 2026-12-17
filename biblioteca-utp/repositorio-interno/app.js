/* Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP) · lógica de la interfaz
   Versión preliminar: solo estructura. No guarda datos, no usa almacenamiento local
   ni se conecta a ningún servidor (CSP connect-src 'none'). El inicio de sesión real
   se hará con la cuenta institucional de Google a través del servidor de la UTP. */
(function () {
  "use strict";
  var E = window.RI_ESTRUCTURA;
  var TRD = window.BIC_TRD || { tipologias: [] };
  var $ = function (id) { return document.getElementById(id); };
  var rolActual = E.roles[0];
  var dlg = $("dlgSesion");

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

  var carpetas = [];
  E.cuadro.forEach(function (g) { g.subseries.forEach(function (s) { carpetas.push(s); }); });
  var tipos = [], vistos = {};
  TRD.tipologias.forEach(function (t) {
    if (t[3] === "BIC" && !vistos[t[2]]) { vistos[t[2]] = 1; tipos.push([t[1], t[2]]); }
  });
  tipos.sort(function (a, b) { return a[1].localeCompare(b[1], "es"); });
  var niveles = E.niveles.map(function (n) { return [n[0], n[1]]; });

  /* ---------- Acceso por carpeta ----------
     Entrar con el correo solo abre la portada; cada carpeta tiene sus personas
     autorizadas. En la vista previa se simula por perfil. En la versión real el
     servidor decide el acceso: ocultar algo en la interfaz no es seguridad. */
  var dDen = $("dlgDenegado");
  function abrirModal(d) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
  function cerrarModal(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
  var accesoActual = [];
  function puedeVer(cod) {
    var a = accesoActual;
    return a === "*" || (a || []).indexOf(cod) >= 0;
  }
  function conAcceso(cod, nombre, abrir) {
    if (puedeVer(cod)) { abrir(); return; }
    $("dCarpeta").textContent = nombre;
    abrirModal(dDen);
    $("dCerrar").focus();
    anunciar("Acceso no permitido a " + nombre + ". Solicita el acceso al administrador.");
  }
  $("dCerrar").addEventListener("click", function () { cerrarModal(dDen); });

  /* ---------- Inicio de sesión ---------- */
  $("sContacto").textContent = E.contacto;

  function privado(ver) {
    document.querySelectorAll("[data-privado]").forEach(function (n) { n.hidden = !ver; });
  }
  function abrirSesion() {
    $("sError").textContent = "";
    $("sCorreo").removeAttribute("aria-invalid");
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    $("sCorreo").focus();
  }
  dlg.addEventListener("cancel", function (ev) { ev.preventDefault(); }); // no se cierra sin entrar

  $("formSesion").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var correo = $("sCorreo").value.trim().toLowerCase();
    var valido = /^[a-z0-9._%+-]+@utp\.edu\.co$/.test(correo);
    if (!valido) {
      $("sCorreo").setAttribute("aria-invalid", "true");
      $("sError").textContent = correo ? "Ese correo no es de la UTP. Debe terminar en @" + E.dominio + "." : "Escribe tu correo institucional.";
      $("sCorreo").focus();
      return;
    }
    huella(correo).then(function (h) {
      var u = E.usuariosPrueba.filter(function (x) { return x.huella === h; })[0];
      if (!u) {
        $("sCorreo").setAttribute("aria-invalid", "true");
        $("sError").textContent = "Tu correo no tiene acceso al repositorio interno. Solicita el acceso al administrador del repositorio.";
        $("sCorreo").focus();
        return;
      }
      rolActual = E.roles.filter(function (r) { return r.id === u.rol; })[0];
      accesoActual = u.acceso;
      var nombre = u.nombre;
      $("saludo").textContent = "Hola, " + nombre;
      $("perfil").textContent = "Perfil: " + rolActual.nombre;
      if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
      privado(true);
      aplicarRol();
      mostrar("inicio", true);
      anunciar("Entraste como " + rolActual.nombre + ".");
    });
  });
  function huella(texto) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve("");
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    });
  }
  $("btnSalir").addEventListener("click", function () {
    $("sCorreo").value = "";
    $("saludo").textContent = "Hola";
    $("perfil").textContent = "";
    $("panelSerie").hidden = true;
    privado(false);
    abrirSesion();
  });

  /* ---------- Menú ---------- */
  var botones = Array.prototype.slice.call(document.querySelectorAll("#menu button"));
  function mostrar(vista, foco) {
    botones.forEach(function (b) {
      if (b.dataset.vista === vista) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    document.querySelectorAll(".vista").forEach(function (s) { s.hidden = s.id !== "v-" + vista; });
    if (foco) { var h = document.querySelector("#v-" + vista + " h2"); h.setAttribute("tabindex", "-1"); h.focus(); }
    if (location.hash !== "#" + vista) history.replaceState(null, "", "#" + vista);
  }
  botones.forEach(function (b) { b.addEventListener("click", function () { mostrar(b.dataset.vista, true); }); });

  function aplicarRol() {
    botones.forEach(function (b) {
      var p = b.dataset.permiso;
      b.parentNode.hidden = p ? !rolActual.permisos[p] : false;
    });
    $("eSubir").hidden = !rolActual.permisos.cargar;
    pintarListas();
    document.querySelectorAll(".circulo[data-permiso]").forEach(function (c) { c.hidden = !rolActual.permisos[c.dataset.permiso]; });
  }

  /* ---------- Equipos (inicio) ---------- */
  var porCodigo = {};
  carpetas.forEach(function (s) { porCodigo[s[0]] = s; });
  var codigosEquipo = {};
  E.equipos.forEach(function (q) { codigosEquipo[q[0]] = 1; });
  var equipoActual = null;

  function estadoAcceso(cod) {
    return puedeVer(cod) ? ["abierto", "🔓 Tienes acceso"] : ["sin", "🔒 Sin acceso"];
  }
  function pintarListas() {
    $("tarjetasEquipos").textContent = "";
    $("otrasCarpetas").textContent = "";
    $("listaCarpetas").textContent = "";
    pintarEquipos(); pintarOtras(); pintarCarpetas();
  }
  function pintarEquipos() {
    var c = $("tarjetasEquipos");
    E.equipos.forEach(function (q) {
      var s = porCodigo[q[0]];
      var b = el("button", { type: "button", "class": "tarjeta-equipo" });
      b.appendChild(el("span", { "class": "icono-grande", "aria-hidden": "true" }, q[2]));
      b.appendChild(el("span", { "class": "equipo-tit" }, q[1]));
      b.appendChild(el("span", { "class": "equipo-desc" }, s ? s[2] : ""));
      var st = estadoAcceso(q[0]);
      b.classList.add("acceso-" + st[0]);
      b.appendChild(el("span", { "class": "estado-acceso" }, st[1]));
      b.appendChild(el("span", { "class": "equipo-pie" }, st[0] === "sin" ? "Pedir acceso" : "Entrar"));
      b.addEventListener("click", function () { abrirEquipo(q); });
      c.appendChild(b);
    });
  }
  function pintarOtras() {
    var c = $("otrasCarpetas");
    carpetas.forEach(function (s) {
      if (codigosEquipo[s[0]]) return;
      c.appendChild(botonCarpeta(s, function (bt) { conAcceso(s[0], s[1], function () { mostrar("carpetas", false); verCarpeta(s, buscarBoton(s[0]) || bt); }); }));
    });
  }
  function abrirEquipo(q) {
    conAcceso(q[0], q[1], function () { entrarEquipo(q); });
  }
  function entrarEquipo(q) {
    equipoActual = q;
    var s = porCodigo[q[0]];
    $("eIcono").textContent = q[2];
    $("t-equipo").textContent = q[1];
    $("eCodigo").textContent = (s ? s[2] + " " : "") + "Carpeta " + q[0] + ".";
    mostrar("equipo", true);
    anunciar("Espacio del equipo " + q[1] + ".");
  }
  document.querySelectorAll(".circulo").forEach(function (c) {
    c.addEventListener("click", function () { mostrar(c.dataset.ir, true); });
  });
  $("btnVolver").addEventListener("click", function () { mostrar("inicio", true); });
  $("eSubir").addEventListener("click", function () {
    if (equipoActual) $("cSerie").value = equipoActual[0];
    mostrar("subir", true);
  });
  $("eBuscar").addEventListener("click", function () {
    if (equipoActual) { $("bSerie").value = equipoActual[0]; $("formBuscar").querySelector(".mas-opciones").open = true; }
    mostrar("buscar", true);
  });
  $("formInicio").addEventListener("submit", function (ev) {
    ev.preventDefault();
    $("bTexto").value = $("iTexto").value;
    mostrar("buscar", true);
    anunciar("Búsqueda sin resultados: todavía no hay documentos.");
  });

  /* ---------- Carpetas ---------- */
  function botonCarpeta(s, alClic) {
    var b = el("button", { type: "button", "class": "carpeta", "aria-pressed": "false", "data-codigo": s[0] });
    b.appendChild(el("span", { "class": "icono", "aria-hidden": "true" }, puedeVer(s[0]) ? "📁" : "🔒"));
    var t = el("span", { "class": "carpeta-txt" });
    t.appendChild(el("span", { "class": "carpeta-tit" }, s[1]));
    t.appendChild(el("span", { "class": "carpeta-desc" }, s[2]));
    var st = estadoAcceso(s[0]);
    b.classList.add("acceso-" + st[0]);
    t.appendChild(el("span", { "class": "estado-acceso" }, st[1]));
    t.appendChild(el("span", { "class": "cod" }, "Código " + s[0]));
    b.appendChild(t);
    b.addEventListener("click", function () { alClic(b); });
    return b;
  }
  function buscarBoton(cod) { return document.querySelector("#listaCarpetas .carpeta[data-codigo='" + cod + "']"); }
  function pintarCarpetas() {
    var c = $("listaCarpetas");
    carpetas.forEach(function (s) { c.appendChild(botonCarpeta(s, function (bt) { conAcceso(s[0], s[1], function () { verCarpeta(s, buscarBoton(s[0]) || bt); }); })); });
  }
  var carpetaActual = null;
  function verCarpeta(s, boton) {
    carpetaActual = s[0];
    document.querySelectorAll("#listaCarpetas .carpeta").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    boton.setAttribute("aria-pressed", "true");
    var p = $("panelSerie");
    p.textContent = "";
    p.hidden = false;
    p.appendChild(el("h3", null, "📁 " + s[1]));
    p.appendChild(el("p", { "class": "nota" }, s[2] + " Código " + s[0] + "."));
    var v = el("div", { "class": "vacio" });
    v.appendChild(el("p", { "class": "vacio-tit" }, "Esta carpeta todavía está vacía."));
    v.appendChild(el("p", null, "Sus documentos llegarán cuando se pasen desde el Drive."));
    p.appendChild(v);
    p.setAttribute("tabindex", "-1");
    p.focus();
    anunciar("Carpeta " + s[1] + ": vacía.");
  }

  /* ---------- Formularios ---------- */
  var listaCarpetas = carpetas.map(function (s) { return [s[0], s[1]]; });
  opciones($("bSerie"), listaCarpetas, "Todas las carpetas");
  opciones($("bTipo"), tipos, "Todos los tipos");
  opciones($("bNivel"), niveles, "Cualquiera");
  opciones($("cSerie"), listaCarpetas, "Elige una carpeta");
  opciones($("cTipo"), tipos, "Elige un tipo");
  opciones($("cNivel"), niveles, "Elige quién puede verlo");
  opciones($("cDisp"), E.disposicion.map(function (d) { return [d, d]; }), "Según la tabla");

  $("formBuscar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    anunciar("Búsqueda sin resultados: todavía no hay documentos.");
  });

  var obligatorios = [["cSerie", "la carpeta"], ["cTipo", "el tipo de documento"], ["cTitulo", "el nombre"],
    ["cFecha", "la fecha"], ["cDep", "quién lo produjo"], ["cNivel", "quién puede verlo"]];
  $("btnValidar").addEventListener("click", function () {
    var faltan = [];
    obligatorios.forEach(function (o) {
      var c = $(o[0]), malo = !c.value;
      c.closest("label").classList.toggle("bad", malo);
      c.setAttribute("aria-invalid", malo ? "true" : "false");
      if (malo) faltan.push(o[1]);
    });
    var r = $("cRet");
    if (r.value && (Number(r.value) < 0 || Number(r.value) > 100)) faltan.push("los años (entre 0 y 100)");
    var m = $("cMsg");
    if (faltan.length) {
      m.className = "msg err";
      m.textContent = "Te falta: " + faltan.join(", ") + ".";
    } else {
      m.className = "msg ok";
      m.textContent = "¡Todo listo! Podrás subirlo cuando el repositorio esté conectado al servidor.";
    }
  });
  $("formSubir").addEventListener("submit", function (ev) { ev.preventDefault(); });

  /* ---------- Ayuda y configuración ---------- */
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
  var trh = el("tr");
  trh.appendChild(el("th", { scope: "col" }, "Perfil"));
  E.permisosEtiquetas.forEach(function (p) { trh.appendChild(el("th", { scope: "col" }, p[1])); });
  document.querySelector("#tablaRoles thead").appendChild(trh);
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

  var tha = el("tr");
  tha.appendChild(el("th", { scope: "col" }, "Carpeta de equipo"));
  E.roles.forEach(function (r) { tha.appendChild(el("th", { scope: "col" }, r.nombre)); });
  document.querySelector("#tablaAcceso thead").appendChild(tha);
  E.equipos.forEach(function (q) {
    var tr = el("tr");
    tr.appendChild(el("th", { scope: "row" }, q[1]));
    E.roles.forEach(function (r) {
      var a = E.accesoSimulado[r.id], si = a === "*" || a.indexOf(q[0]) >= 0;
      tr.appendChild(el("td", { "class": si ? "si" : "no" }, si ? "Sí" : "No"));
    });
    document.querySelector("#tablaAcceso tbody").appendChild(tr);
  });

  $("version").textContent = "Versión " + E.version + " · " + E.fecha;

  aplicarRol();
  mostrar("inicio", false);
  abrirSesion();

  /* ---------- Carrusel de salas (v0.4) ---------- */
  (function carrusel() {
    var diapos = document.querySelectorAll("#carrusel .diapo");
    var puntos = document.querySelectorAll("#carruselControles .punto");
    var pausa = document.getElementById("carruselPausa");
    if (!diapos.length || !pausa) return;
    var actual = 0, temporizador = null;
    var quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function cargar(n) { diapos[(n + diapos.length) % diapos.length].classList.add("cargada"); }
    function ir(n) {
      actual = (n + diapos.length) % diapos.length;
      cargar(actual); cargar(actual + 1); // descarga diferida: solo la foto visible y la siguiente
      diapos.forEach(function (d, i) {
        d.classList.toggle("activa", i === actual);
        if (i === actual) d.removeAttribute("aria-hidden"); else d.setAttribute("aria-hidden", "true");
      });
      puntos.forEach(function (p, i) {
        p.classList.toggle("activo", i === actual);
        if (i === actual) p.setAttribute("aria-current", "true"); else p.removeAttribute("aria-current");
      });
    }
    function iniciar() { detener(); temporizador = setInterval(function () { ir(actual + 1); }, 6000);
      pausa.textContent = "❚❚"; pausa.setAttribute("aria-label", "Pausar el carrusel de fotos"); }
    function detener() { if (temporizador) clearInterval(temporizador); temporizador = null;
      pausa.textContent = "▶"; pausa.setAttribute("aria-label", "Reanudar el carrusel de fotos"); }
    pausa.addEventListener("click", function () { if (temporizador) detener(); else iniciar(); });
    puntos.forEach(function (p) { p.addEventListener("click", function () { ir(+p.dataset.diapo); detener(); }); });
    if (quieto) detener();
    else window.addEventListener("load", function () { cargar(1); iniciar(); });
  })();
})();

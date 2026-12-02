/* Antifaz · Anonimizador de datos · Biblioteca Jorge Roa Martínez (UTP) · v1.1
   Todo se procesa en el navegador: no hay peticiones de red (CSP connect-src 'none'). */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };

// ======================= utilidades =======================
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function deaccent(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function norm(s) { return deaccent(s).toLowerCase().replace(/[\s.\-()+]/g, ''); }
function plain(h) { return deaccent(h).toLowerCase(); }
// Evita que Excel ejecute fórmulas al abrir el archivo (inyección CSV)
function safeCell(v) { v = String(v == null ? '' : v); return (/^[=+@\t\r]/.test(v) || /^-[^\d\s]/.test(v)) ? "'" + v : v; }
function csvCell(v, d) {
  v = safeCell(v);
  return (v.indexOf(d) > -1 || /["\n\r]/.test(v)) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
function say(el, text, isErr) {
  el.textContent = text;
  el.classList.toggle('err', !!isErr);
  if (!isErr && text) { setTimeout(function () { if (el.textContent === text) el.textContent = ''; }, 6000); }
}
function saveBlob(name, blob) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name; a.hidden = true; a.textContent = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function saveText(name, text, type) {
  // BOM para que Excel abra bien las tildes
  saveBlob(name, new Blob(['﻿' + text], { type: type || 'text/plain;charset=utf-8' }));
}
function copyText(text, msgEl, okText) {
  function fallback() {
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', '');
    t.className = 'sr-only';
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    say(msgEl, ok ? okText : 'No se pudo copiar. Selecciona el texto y usa Ctrl + C.', !ok);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { say(msgEl, okText); }, fallback);
  } else { fallback(); }
}
// Zona para soltar archivos
function setupDrop(zone, onFile) {
  ['dragenter', 'dragover'].forEach(function (ev) {
    zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    zone.addEventListener(ev, function () { zone.classList.remove('over'); });
  });
  zone.addEventListener('drop', function (e) {
    e.preventDefault();
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) onFile(f);
  });
}

// Aviso cuando la herramienta está embebida en otra página
var framed = false;
try { framed = window.self !== window.top; } catch (e) { framed = true; }
if (framed) $('frameNote').hidden = false;

// ======================= pestañas (con teclado) =======================
var tabs = Array.prototype.slice.call(document.querySelectorAll('[role=tab]'));
function selectTab(t) {
  tabs.forEach(function (x) {
    var on = x === t;
    x.setAttribute('aria-selected', on ? 'true' : 'false');
    x.tabIndex = on ? 0 : -1;
    var p = $(x.getAttribute('aria-controls'));
    p.classList.toggle('on', on); p.hidden = !on;
  });
}
tabs.forEach(function (t, i) {
  t.addEventListener('click', function () { selectTab(t); });
  t.addEventListener('keydown', function (e) {
    var n = null;
    if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
    if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
    if (e.key === 'Home') n = tabs[0];
    if (e.key === 'End') n = tabs[tabs.length - 1];
    if (n) { e.preventDefault(); selectTab(n); n.focus(); }
  });
});

// ======================= MOTOR DE DETECCIÓN =======================
var MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
var VIA = 'calle|cll|cl|carrera|cra|kra|kr|cr|avenida|av|ak|ac|diagonal|dg|transversal|tv|tr|circular|cq|circunvalar|autopista';
// opt: casilla que la activa · grp: grupo de captura que contiene el dato
var PATTERNS = {
  correo: { opt: 'correo', label: 'CORREO', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  url: { opt: 'url', label: 'ENLACE', re: /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi },
  ip: { opt: 'ip', label: 'IP', re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
  clave: { opt: 'clave', label: 'CLAVE', grp: 1, re: /(?:\b(?:api[_-]?key|apikey|token|secret|password|passwd|pwd|contrase(?:ñ|n)a|clave)\b["']?\s*[:=]\s*["']?)([^\s"',;]{4,})|\b(?=[A-Za-z0-9_-]*[A-Za-z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{24,}\b/gi },
  tarjeta: { opt: 'tarjeta', label: 'TARJETA', re: /\b\d(?:[ -]?\d){12,18}\b/g, check: luhn },
  direccion: { opt: 'direccion', label: 'DIRECCIÓN', re: new RegExp(
    '\\b(?:' + VIA + ')\\.?\\s*\\d{1,3}\\s?[a-z]?(?:\\s?bis)?(?:\\s?[a-z])?(?:\\s(?:sur|norte|este|oeste))?\\s*(?:#|n[°º]|no\\.?|n[uú]mero)\\s*\\d{1,3}\\s?[a-z]?\\s*[-–]\\s*\\d{1,3}(?:\\s(?:sur|norte|este|oeste))?' +
    '(?:\\s*,?\\s*(?:apto|apartamento|casa|interior|int|torre|bloque|piso|local|of|oficina)\\.?\\s*[\\w-]{1,6})*' +
    '|\\b(?:manzana|mz)\\.?\\s*[\\w]{1,3}\\s*,?\\s*(?:casa|cs|lote|lt)\\.?\\s*\\d{1,3}\\b', 'gi') },
  placa: { opt: 'placa', label: 'PLACA', grp: 1, re: /\b(?:placas?|veh[ií]culo|moto(?:cicleta)?|carro|taxi|bus|camioneta)\b[^.\n]{0,25}?\b([A-Za-z]{3}[\s-]?\d{2}[\dA-Za-z])\b/gi },
  pasaporte: { opt: 'documento', label: 'DOCUMENTO', grp: 1, re: /\b(?:pasaporte|passport|c\.\s?e\.|c[ée]dula de extranjer[ií]a|t\.\s?i\.|tarjeta de identidad|registro civil|nuip|nit|c\.\s?c\.)\s*(?:no\.?|n[°º]|n[uú]mero|#)?\s*:?\s*([A-Za-z]{0,3}\d[\d.]{4,14}\d(?:-\d)?)/gi },
  fecha: { opt: 'fecha', label: 'FECHA', re: new RegExp('\\b\\d{1,2}[\\/.-]\\d{1,2}[\\/.-](?:\\d{4}|\\d{2})\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}\\s+de\\s+(?:' + MESES + ')(?:\\s+(?:de|del)\\s+\\d{4})?\\b', 'gi') },
  telefono: { opt: 'telefono', label: 'TELÉFONO', re: /(?:\+?57[\s.-]?)?(?:\(\d{3}\)\s?|\b)(?:3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|60\d[\s.-]?\d{3}[\s.-]?\d{4})\b|\(60\d\)\s?\d{3}[\s.-]?\d{4}\b|\b\d{3}[\s-]\d{2}[\s-]\d{2}\b/g },
  documento: { opt: 'documento', label: 'DOCUMENTO', re: /(?<![$\d.,])\b(?:\d{1,3}(?:\.\d{3}){2,3}(?:-\d)?|\d{6,10}(?:-\d)?)\b(?![.,]\d)/g, check: notAmount }
};
var ORDER = ['correo', 'url', 'ip', 'clave', 'tarjeta', 'direccion', 'placa', 'pasaporte', 'fecha', 'telefono', 'documento'];

function luhn(v) {
  var d = v.replace(/\D/g, ''); if (d.length < 13 || d.length > 19) return false;
  var sum = 0, alt = false;
  for (var i = d.length - 1; i >= 0; i--) { var n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } sum += n; alt = !alt; }
  return sum % 10 === 0;
}
// Cifras de dinero, páginas o medidas no son documentos
function notAmount(v, s, e, src) {
  var before = src.slice(Math.max(0, s - 14), s), after = src.slice(e, e + 16);
  if (/(?:\$|cop|usd)\s*$/i.test(before)) return false;
  if (/(?:\bpp?\.|\bp[áa]gs?\.?|\bp[áa]ginas?|\bfolios?|\bart[íi]culo|\bart\.)\s*$/i.test(before)) return false;
  if (/^\s*(?:pesos|cop\b|usd\b|d[óo]lares|euros|millones|mil\b|%|m2|m²|km|kg|hect[áa]reas|ha\b|habitantes|personas|unidades)/i.test(after)) return false;
  return true;
}

// Nombres con o sin tilde, mayúsculas o minúsculas y espacios variables
function keyOf(s) { var m = deaccent(s).toLowerCase().match(/[\p{L}\p{N}]+/gu); return m ? m.join(' ') : ''; }
var HONOR = /^(?:don|dona|doña|sr|sra|srta|senor|senora|señor|señora|dr|dra|doctor|doctora|profe|profesor|profesora|ing|lic|de|del|la|las|los|y|e|san|santa|el)$/i;
var SEP = /^(?:\s+|\.\s*|\s*-\s*)$/;

// Diccionario de nombres: se recorre el texto palabra por palabra (rápido aunque haya miles de nombres)
// y se compara sin tildes ni mayúsculas. entries: [{text, kind, ck, shown, fixed}]
function buildMatcher(entries) {
  var map = {}, maxW = 0;
  entries.forEach(function (en) {
    var k = keyOf(en.text);
    if (k.length < 2 || map[k]) return;
    map[k] = en; maxW = Math.max(maxW, k.split(' ').length);
  });
  return maxW ? { map: map, maxW: maxW } : null;
}
function wordsOf(src) {
  var re = /[\p{L}\p{N}]+/gu, m, out = [];
  while ((m = re.exec(src))) out.push({ s: m.index, e: m.index + m[0].length, w: deaccent(m[0]).toLowerCase() });
  return out;
}
// Lista de personas → matcher completo + matcher de partes (nombre o apellido sueltos)
function personMatchers(list, partial) {
  // list: [{text, ck, shown, fixed}]
  var full = buildMatcher(list.map(function (p) { return { text: p.text, kind: 'PERSONA', ck: p.ck, shown: p.shown, fixed: p.fixed }; }));
  var part = null;
  if (partial) {
    var owners = {};
    list.forEach(function (p) {
      p.text.split(/\s+/).forEach(function (tk) {
        var k = keyOf(tk);
        if (k.length < 3 || k.indexOf(' ') > -1 || HONOR.test(k)) return;
        owners[k] = owners[k] || { text: tk, ids: {}, first: p };
        owners[k].ids[p.ck] = true;
      });
    });
    var ents = Object.keys(owners).map(function (k) {
      var o = owners[k], ambiguous = Object.keys(o.ids).length > 1;
      // Si el apellido lo comparten dos personas, recibe su propio código
      return ambiguous ? { text: o.text, kind: 'PERSONA', ck: 'PERSONA|amb|' + k, shown: o.text + ' (compartido)' }
                       : { text: o.text, kind: 'PERSONA', ck: o.first.ck, shown: o.first.shown, fixed: o.first.fixed };
    });
    part = buildMatcher(ents);
  }
  return { full: full, part: part };
}
function newState() { return { codes: {}, count: {}, key: [] }; }
function codeFor(st, sp) {
  if (sp.fixed) return sp.fixed;
  var ck = sp.ck;
  if (!ck) {
    var nv = norm(sp.val);
    if (sp.kind === 'TELÉFONO') { nv = nv.replace(/\D/g, ''); if (nv.length === 12 && nv.indexOf('57') === 0) nv = nv.slice(2); }
    if (sp.kind === 'TARJETA' || sp.kind === 'DOCUMENTO') nv = nv.replace(/\D/g, '') || nv;
    ck = sp.kind + '|' + nv;
  }
  if (!st.codes[ck]) {
    st.count[sp.kind] = (st.count[sp.kind] || 0) + 1;
    st.codes[ck] = sp.kind + '_' + st.count[sp.kind];
    st.key.push([st.codes[ck], sp.kind, sp.shown || sp.val]);
  }
  return st.codes[ck];
}
// cfg: {active, persons:{full,part}, places, state}
function anonymize(src, cfg) {
  var spans = [];
  function add(s, e, o) {
    if (e <= s) return;
    for (var j = 0; j < spans.length; j++) { if (s < spans[j].e && e > spans[j].s) return; }
    o.s = s; o.e = e; spans.push(o);
  }
  var ws = null;
  function runMatcher(mt) {
    if (!mt) return;
    ws = ws || wordsOf(src);
    for (var i = 0; i < ws.length; i++) {
      for (var len = Math.min(mt.maxW, ws.length - i); len >= 1; len--) {
        var ok = true, k = ws[i].w;
        for (var j = i + 1; j < i + len; j++) {
          if (!SEP.test(src.slice(ws[j - 1].e, ws[j].s))) { ok = false; break; }
          k += ' ' + ws[j].w;
        }
        var en = ok && mt.map[k];
        if (en) { add(ws[i].s, ws[i + len - 1].e, { kind: en.kind, ck: en.ck, shown: en.shown, fixed: en.fixed, val: src.slice(ws[i].s, ws[i + len - 1].e) }); i += len - 1; break; }
      }
    }
  }
  function runPatterns(keys) {
    keys.forEach(function (k) {
      var p = PATTERNS[k];
      if (!cfg.active[p.opt]) return;
      var m; p.re.lastIndex = 0;
      while ((m = p.re.exec(src))) {
        if (m[0] === '') { p.re.lastIndex++; continue; }
        var s = m.index, v = m[0];
        if (p.grp && m[p.grp]) { s = m.index + m[0].lastIndexOf(m[p.grp]); v = m[p.grp]; }
        if (p.check && !p.check(v, s, s + v.length, src)) continue;
        add(s, s + v.length, { kind: p.label, val: v });
      }
    });
  }
  // 1) correos, enlaces, IP y claves enteros (antes que los nombres que contienen)
  runPatterns(ORDER.slice(0, 4));
  // 2) nombres completos, lugares y luego nombre o apellido sueltos
  if (cfg.persons) runMatcher(cfg.persons.full);
  runMatcher(cfg.places);
  if (cfg.persons) runMatcher(cfg.persons.part);
  // 3) el resto de patrones
  runPatterns(ORDER.slice(4));
  spans.sort(function (a, b) { return a.s - b.s; });
  var out = '', html = '', i = 0;
  spans.forEach(function (sp) {
    var c = codeFor(cfg.state, sp);
    out += src.slice(i, sp.s) + '[' + c + ']';
    html += esc(src.slice(i, sp.s)) + '<mark class="g">[' + esc(c) + ']</mark>';
    i = sp.e;
  });
  out += src.slice(i); html += esc(src.slice(i));
  return { out: out, html: html, n: spans.length };
}
function activeOpts() {
  var a = {};
  Array.prototype.forEach.call(document.querySelectorAll('.opts input[data-k]'), function (i) { a[i.dataset.k] = i.checked; });
  return a;
}

// ======================= TEXTO =======================
var txtKey = [], txtPlain = '';
function splitList(id) {
  return $(id).value.split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
}
function anonText() {
  var src = $('txtIn').value;
  var active = activeOpts();
  var st = newState();
  var persons = personMatchers(splitList('names').map(function (n) { return { text: n, ck: 'PERSONA|' + keyOf(n), shown: n }; }), active.partes);
  var places = buildMatcher(splitList('places').map(function (n) { return { text: n, kind: 'LUGAR', ck: 'LUGAR|' + keyOf(n), shown: n }; }));
  var r = anonymize(src, { active: active, persons: persons, places: places, state: st });
  txtKey = st.key; txtPlain = r.out;
  $('txtOut').innerHTML = src ? r.html : '<span class="empty">Sin texto.</span>';
  var box = $('txtStats'); box.textContent = '';
  Object.keys(st.count).forEach(function (k) {
    var c = document.createElement('span'); c.className = 'chip'; c.textContent = k.toLowerCase() + ': ' + st.count[k]; box.appendChild(c);
  });
  if (src && !r.n) {
    var c = document.createElement('span'); c.className = 'chip'; c.textContent = 'No se detectaron datos. Revisa a mano.'; box.appendChild(c);
  }
  $('btnCopy').disabled = $('btnTxt').disabled = !src;
  $('btnKey').disabled = $('btnKeyCopy').disabled = !txtKey.length;
  if (src) say($('txtMsg'), r.n ? 'Listo: ' + r.n + (r.n === 1 ? ' dato reemplazado.' : ' datos reemplazados.') + ' Revisa el resultado.' : 'No se detectaron datos. Revisa el texto a mano.');
}
function keyCsvText(d) {
  return ['codigo', 'tipo', 'dato_original'].join(d) + '\n' + txtKey.map(function (r) { return r.map(function (x) { return csvCell(x, d); }).join(d); }).join('\n');
}
$('btnAnon').addEventListener('click', anonText);
$('btnEj').addEventListener('click', function () {
  $('txtIn').value = 'Entrevista a Gloria Patiño (C.C. 42.123.987), 12 de marzo de 2025.\nComo única docente de la escuela de la vereda El Manzano, desde 2023 atiendo sola a los niños, entre ellos el hijo de don Arturo. Gloria vive en la Calle 10 # 5-23, apto 301.\nContacto: gloria.patino@gmail.com · 310 555 0198\nAPI_KEY = "a7F3kQ9xT2mLp8RzW4"';
  $('names').value = 'Gloria Patiño, don Arturo';
  $('places').value = 'El Manzano';
  anonText();
});
$('btnClr').addEventListener('click', function () {
  $('txtIn').value = ''; $('names').value = ''; $('places').value = '';
  $('txtOut').textContent = ''; $('txtStats').textContent = ''; txtKey = []; txtPlain = '';
  $('btnCopy').disabled = $('btnTxt').disabled = $('btnKey').disabled = $('btnKeyCopy').disabled = true;
  $('txtIn').focus();
});
$('btnCopy').addEventListener('click', function () { copyText(txtPlain, $('txtMsg'), 'Resultado copiado.'); });
$('btnTxt').addEventListener('click', function () { saveText('texto_anonimizado.txt', txtPlain); });
$('btnKeyCopy').addEventListener('click', function () { copyText(keyCsvText('\t'), $('txtMsg'), 'Tabla de códigos copiada. Guárdala en un lugar privado.'); });
$('btnKey').addEventListener('click', function () { saveText('PRIVADO_tabla_de_codigos.csv', keyCsvText(';'), 'text/csv;charset=utf-8'); });

// ======================= TABLA =======================
var rows = [], head = [], tKey = [], tOut = [], book = null;
function parseDelim(text) {
  text = text.replace(/^﻿/, '');
  var first = text.split(/\r?\n/)[0] || '';
  var d = first.indexOf('\t') > -1 ? '\t' : ((first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',');
  var out = [], row = [], f = '', q = false;
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === d) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); out.push(row); }
  return out.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
}
// --- Sugerencias por palabra del encabezado (no por fragmento: «antigüedad» no es «edad»)
function words(h) {
  return plain(String(h).replace(/([a-z])([A-Z])/g, '$1 $2')).split(/[^a-z0-9]+/).filter(Boolean);
}
function hasW(ws, list) { return ws.some(function (w) { return list.indexOf(w) > -1; }); }
var W = {
  drop: ['telefono', 'telefonos', 'tel', 'celular', 'cel', 'movil', 'whatsapp', 'correo', 'email', 'mail', 'direccion', 'domicilio', 'residencia', 'placa', 'firma', 'ip', 'foto', 'fotografia', 'huella', 'cuenta', 'tarjeta', 'iban', 'contrasena', 'clave', 'password', 'usuario_red'],
  id: ['cedula', 'documento', 'doc', 'cc', 'nit', 'id', 'identificacion', 'pasaporte', 'historia', 'nuip', 'ti', 'codigo', 'carnet', 'matricula', 'identidad'],
  name: ['nombre', 'nombres', 'apellido', 'apellidos', 'paciente', 'cliente', 'estudiante', 'participante', 'acudiente', 'usuario', 'encuestado', 'entrevistado', 'docente', 'empleado', 'trabajador', 'persona', 'beneficiario', 'responsable', 'madre', 'padre', 'nombrecompleto'],
  age: ['edad', 'edades'],
  date: ['fecha', 'nacimiento', 'nac', 'fnac', 'cumpleanos'],
  text: ['observacion', 'observaciones', 'comentario', 'comentarios', 'descripcion', 'nota', 'notas', 'respuesta', 'respuestas', 'testimonio', 'relato', 'transcripcion', 'detalle', 'motivo', 'opinion', 'pregunta'],
  sens: ['diagnostico', 'enfermedad', 'enfermedades', 'salud', 'eps', 'discapacidad', 'religion', 'creencia', 'etnia', 'etnico', 'etnica', 'raza', 'orientacion', 'sexual', 'politica', 'partido', 'sindicato', 'victima', 'biometrico', 'vih', 'embarazo', 'medicamento', 'medicamentos', 'tratamiento', 'psicologico', 'psiquiatrico', 'consumo', 'antecedentes'],
  loc: ['barrio', 'vereda', 'municipio', 'corregimiento', 'comuna', 'localidad', 'sede', 'colegio', 'institucion', 'empresa', 'finca']
};
function suggest(h) {
  var ws = words(h);
  if (hasW(ws, ['identidad']) && hasW(ws, ['tarjeta'])) return 'code';
  if (hasW(ws, W.drop) || (hasW(ws, ['e']) && hasW(ws, ['mail']))) return 'drop';
  if (hasW(ws, W.id) || hasW(ws, W.name)) return 'code';
  if (hasW(ws, W.age)) return 'age';
  if (hasW(ws, W.date) || (hasW(ws, ['f']) && hasW(ws, ['nac']))) return 'year';
  if (hasW(ws, W.text)) return 'text';
  return 'keep';
}
function isNameCol(h) { var ws = words(h); return hasW(ws, W.name) && !hasW(ws, W.id); }
function flagOf(h) {
  var ws = words(h);
  if (hasW(ws, W.sens)) return ['Dato sensible (Ley 1581, art. 5)', ''];
  if (hasW(ws, W.loc)) return ['Generaliza a mano (ej.: barrio → comuna)', 'loc'];
  return null;
}
var ACTIONS = [['keep', 'Conservar'], ['drop', 'Eliminar columna'], ['code', 'Codificar (P-001)'], ['text', 'Texto libre: anonimizar'], ['age', 'Edad: rango de 10 años'], ['year', 'Fecha: solo el año'], ['mask', 'Enmascarar (••••1234)'], ['initial', 'Solo la inicial']];

function showTable(p, note) {
  if (p.length < 2) { say($('tblMsg'), 'La tabla necesita una fila de encabezados y al menos una fila de datos.', true); $('colsCard').hidden = $('resCard').hidden = true; return; }
  var width = p.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
  head = []; for (var x = 0; x < width; x++) head.push(String(p[0][x] == null ? '' : p[0][x]).trim() || ('columna_' + (x + 1)));
  rows = p.slice(1);
  var t = $('colsTable'); t.textContent = '';
  var thead = t.createTHead().insertRow();
  ['Columna', 'Ejemplo', 'Acción'].forEach(function (x) { var th = document.createElement('th'); th.scope = 'col'; th.textContent = x; thead.appendChild(th); });
  var tb = t.createTBody();
  head.forEach(function (c, i) {
    var r = tb.insertRow();
    var a = r.insertCell(); var b = document.createElement('b'); b.textContent = c; a.appendChild(b);
    var fl = flagOf(c);
    if (fl) { a.appendChild(document.createElement('br')); var sp = document.createElement('span'); sp.className = 'flag ' + fl[1]; sp.textContent = fl[0]; a.appendChild(sp); }
    var ex = ''; for (var k = 0; k < rows.length && !ex; k++) ex = String(rows[k][i] == null ? '' : rows[k][i]).trim();
    r.insertCell().textContent = ex.length > 60 ? ex.slice(0, 60) + '…' : ex;
    var cell = r.insertCell();
    var lab = document.createElement('label'); lab.className = 'sr-only'; lab.htmlFor = 'act' + i; lab.textContent = 'Acción para ' + c;
    var sel = document.createElement('select'); sel.id = 'act' + i;
    var sg = suggest(c);
    ACTIONS.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (o[0] === sg) op.selected = true; sel.appendChild(op); });
    cell.appendChild(lab); cell.appendChild(sel);
  });
  $('colsCard').hidden = false; $('resCard').hidden = true;
  say($('tblMsg'), (note ? note + ' ' : '') + rows.length + ' filas y ' + head.length + ' columnas leídas. Revisa la acción de cada columna.');
}
function readTable(text) { showTable(parseDelim(text)); }
$('btnLeer').addEventListener('click', function () { $('sheetBox').hidden = true; readTable($('csvIn').value); });

// --- Lectura de archivos: .xlsx (con JSZip, alojado en el repositorio) y texto UTF-8 o Windows-1252
function readFile(f) {
  var name = f.name.toLowerCase();
  if (/\.(xls|ods|numbers)$/.test(name)) { say($('tblMsg'), 'Formato no compatible. En Excel usa Archivo › Guardar como › Libro de Excel (.xlsx) o CSV UTF-8.', true); return; }
  if (f.size > 25 * 1024 * 1024) { say($('tblMsg'), 'El archivo pesa más de 25 MB. Divide la tabla o quita las columnas que no necesitas.', true); return; }
  f.arrayBuffer().then(function (buf) {
    var u8 = new Uint8Array(buf);
    if (u8[0] === 0x50 && u8[1] === 0x4B) { readXlsx(buf); return; }
    var text, note = '';
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(u8); }
    catch (e) { text = new TextDecoder('windows-1252').decode(u8); note = 'El archivo estaba en codificación de Windows (ANSI); las tildes se recuperaron.'; }
    $('sheetBox').hidden = true;
    $('csvIn').value = text.replace(/^﻿/, '');
    showTable(parseDelim(text), note);
  }, function () { say($('tblMsg'), 'No se pudo leer el archivo.', true); });
}
function xmlDoc(s) { return new DOMParser().parseFromString(s, 'application/xml'); }
function tags(el, n) { return Array.prototype.slice.call(el.getElementsByTagNameNS('*', n)); }
function readXlsx(buf) {
  if (!window.JSZip) { say($('tblMsg'), 'No se pudo cargar el lector de Excel. Guarda la hoja como CSV UTF-8.', true); return; }
  window.JSZip.loadAsync(buf).then(function (zip) {
    var get = function (p) { var f = zip.file(p); return f ? f.async('string') : Promise.resolve(''); };
    return Promise.all([get('xl/workbook.xml'), get('xl/_rels/workbook.xml.rels'), get('xl/sharedStrings.xml'), get('xl/styles.xml')]).then(function (r) {
      if (!r[0]) throw new Error('nox');
      var wb = xmlDoc(r[0]), rels = xmlDoc(r[1] || '<x/>');
      var target = {};
      tags(rels, 'Relationship').forEach(function (x) { target[x.getAttribute('Id')] = x.getAttribute('Target'); });
      var sheets = tags(wb, 'sheet').map(function (s) {
        var rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        var t = (target[rid] || '').replace(/^\//, '');
        return { name: s.getAttribute('name'), path: t.indexOf('xl/') === 0 ? t : 'xl/' + t };
      });
      var shared = r[2] ? tags(xmlDoc(r[2]), 'si').map(function (si) { return tags(si, 't').map(function (t) { return t.textContent; }).join(''); }) : [];
      var dateXf = {};
      if (r[3]) {
        var st = xmlDoc(r[3]), custom = {};
        tags(st, 'numFmt').forEach(function (n) { custom[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; });
        var xfs = tags(st, 'cellXfs')[0];
        if (xfs) tags(xfs, 'xf').forEach(function (xf, i) {
          var id = +xf.getAttribute('numFmtId');
          var code = (custom[id] || '').replace(/"[^"]*"|\[[^\]]*\]/g, '');
          if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[dy]/i.test(code) || /m.*[dy]|[dy].*m/i.test(code)) dateXf[i] = true;
        });
      }
      book = { zip: zip, sheets: sheets, shared: shared, dateXf: dateXf };
      var sel = $('sheetSel'); sel.textContent = '';
      sheets.forEach(function (s, i) { var o = document.createElement('option'); o.value = i; o.textContent = s.name; sel.appendChild(o); });
      $('sheetBox').hidden = sheets.length < 2;
      return loadSheet(0);
    });
  }).catch(function () { say($('tblMsg'), 'No se pudo leer el libro de Excel. Guárdalo de nuevo como .xlsx o como CSV UTF-8.', true); });
}
function colIdx(ref) { var m = /^[A-Z]+/.exec(ref || ''), n = 0; if (!m) return -1; for (var i = 0; i < m[0].length; i++) n = n * 26 + m[0].charCodeAt(i) - 64; return n - 1; }
function serialDate(v) {
  var ms = Math.round((v - 25569) * 86400000), d = new Date(ms);
  var p = function (x) { return String(x).padStart(2, '0'); };
  return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
}
function loadSheet(i) {
  var sh = book.sheets[i], f = book.zip.file(sh.path);
  if (!f) { say($('tblMsg'), 'No se encontró la hoja «' + sh.name + '».', true); return Promise.resolve(); }
  return f.async('string').then(function (xml) {
    var out = [];
    tags(xmlDoc(xml), 'row').forEach(function (row) {
      var arr = [], ri = (+row.getAttribute('r') || out.length + 1) - 1;
      tags(row, 'c').forEach(function (c, k) {
        var ci = colIdx(c.getAttribute('r')); if (ci < 0) ci = k;
        var t = c.getAttribute('t'), vEl = tags(c, 'v')[0], v = vEl ? vEl.textContent : '';
        if (t === 's') v = book.shared[+v] || '';
        else if (t === 'inlineStr') v = tags(c, 't').map(function (x) { return x.textContent; }).join('');
        else if (t === 'b') v = v === '1' ? 'VERDADERO' : 'FALSO';
        else if (!t || t === 'n') { if (v !== '' && book.dateXf[+c.getAttribute('s')] && +v > 59 && +v < 2958466) v = serialDate(+v); }
        arr[ci] = v;
      });
      for (var z = 0; z < arr.length; z++) if (arr[z] == null) arr[z] = '';
      out[ri] = arr;
    });
    out = out.filter(function (r) { return r; });
    $('csvIn').value = out.map(function (r) { return r.map(function (x) { return String(x).replace(/[\t\r\n]+/g, ' '); }).join('\t'); }).join('\n');
    showTable(out.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); }), 'Hoja «' + sh.name + '».');
  });
}
$('sheetSel').addEventListener('change', function () { if (book) loadSheet(+this.value); });
$('csvFile').addEventListener('change', function (e) { var f = e.target.files[0]; if (f) readFile(f); });
setupDrop($('dropT'), readFile);
$('btnEjT').addEventListener('click', function () {
  var ej = 'nombre\tcedula\tedad\tbarrio\ttelefono\tfecha_ingreso\tdiagnostico\tobservacion\n' +
    'Laura Gómez P.\t1088123456\t34\tVilla Santana\t310 555 0101\t14/02/2025\tHipertensión\tAcompañada por Andrés Ríos\n' +
    'Andrés Ríos\t10023456\t71\tCuba\t311 555 0177\t03/03/2025\tDiabetes tipo 2\tEscribe a andres.rios@gmail.com\n' +
    'Marta Lucía Ospina\t42123987\t52\tBoston\t320 555 0145\t21/03/2025\tHipertensión\tSin novedad\n' +
    'Laura Gómez P.\t1088123456\t34\tVilla Santana\t310 555 0101\t02/05/2025\tControl\tLaura llegó tarde';
  $('sheetBox').hidden = true;
  $('csvIn').value = ej; readTable(ej);
});
function apply() {
  var acts = head.map(function (_, i) { return $('act' + i).value; });
  var keepIdx = head.map(function (_, i) { return i; }).filter(function (i) { return acts[i] !== 'drop'; });
  var codeCols = keepIdx.filter(function (i) { return acts[i] === 'code'; });
  var pref = 'P';
  if (codeCols.length) {
    var ws = []; codeCols.forEach(function (j) { ws = ws.concat(words(head[j])); });
    if (hasW(ws, ['cliente', 'clientes'])) pref = 'CLI'; else if (hasW(ws, ['estudiante', 'estudiantes'])) pref = 'EST'; else if (hasW(ws, ['empresa', 'nit'])) pref = 'EMP'; else if (hasW(ws, ['paciente', 'pacientes'])) pref = 'PAC';
  }
  var rowCode = {}, rc = 0; tKey = [];
  function codeOf(r) {
    var rk = codeCols.map(function (j) { return norm(String(r[j] == null ? '' : r[j])); }).join('|');
    if (rk.replace(/\|/g, '') === '') return '';
    if (!rowCode[rk]) {
      rc++; rowCode[rk] = pref + '-' + String(rc).padStart(3, '0');
      tKey.push([rowCode[rk], codeCols.map(function (j) { return head[j] + ': ' + String(r[j] == null ? '' : r[j]).trim(); }).join(' | ')]);
    }
    return rowCode[rk];
  }
  var codes = rows.map(codeOf);
  // Texto libre: los nombres de la propia tabla se reemplazan por su código (EST-001)
  var textCols = keepIdx.filter(function (i) { return acts[i] === 'text'; });
  var st = newState(), cfg = null;
  if (textCols.length) {
    var people = [], seen = {};
    rows.forEach(function (r, ri) {
      if (!codes[ri]) return;
      codeCols.forEach(function (j) {
        if (!isNameCol(head[j])) return;
        var v = String(r[j] == null ? '' : r[j]).trim();
        if (v.length < 3 || seen[keyOf(v)]) return;
        seen[keyOf(v)] = true;
        people.push({ text: v, ck: 'ROW|' + codes[ri], shown: v, fixed: codes[ri] });
      });
    });
    var act = activeOpts();
    cfg = { active: act, persons: personMatchers(people, true), places: null, state: st };
  }
  var outCols = [], codeDone = false;
  keepIdx.forEach(function (i) {
    if (acts[i] === 'code') { if (!codeDone) { outCols.push({ i: i, a: 'code', h: 'codigo' }); codeDone = true; } }
    else outCols.push({ i: i, a: acts[i], h: head[i] });
  });
  var minors = 0, textRepl = 0;
  tOut = [outCols.map(function (c) { return c.h; })];
  rows.forEach(function (r, ri) {
    tOut.push(outCols.map(function (c) {
      var v = String(r[c.i] == null ? '' : r[c.i]).trim();
      if (c.a === 'code') return codes[ri];
      if (c.a === 'text') { if (!v) return ''; var res = anonymize(v, cfg); textRepl += res.n; return res.out; }
      if (c.a === 'age') { if (!/^\d{1,3}$/.test(v)) return v; var n = parseInt(v, 10); if (n < 18) minors++; if (n >= 70) return '70 o más'; var lo = Math.floor(n / 10) * 10; return lo + '-' + (lo + 9); }
      if (c.a === 'year') { var m = v.match(/\b(\d{4})\b/); if (m) return m[1]; m = v.match(/\b\d{1,2}[\/.-]\d{1,2}[\/.-](\d{2})\b/); if (!m) return ''; var yy = parseInt(m[1], 10), cur = new Date().getFullYear() % 100; return String(yy > cur ? 1900 + yy : 2000 + yy); }
      if (c.a === 'mask') { var d = v.replace(/\s/g, ''); return d ? (d.length > 4 ? '••••' + d.slice(-4) : '••••') : ''; }
      if (c.a === 'initial') return v ? v.charAt(0).toUpperCase() + '.' : '';
      return v;
    }));
  });
  st.key.forEach(function (k) { tKey.push([k[0], k[1].toLowerCase() + ': ' + k[2]]); });
  var rt = $('resTable'); rt.textContent = '';
  var hr = rt.createTHead().insertRow();
  tOut[0].forEach(function (h) { var th = document.createElement('th'); th.scope = 'col'; th.textContent = h; hr.appendChild(th); });
  var tb = rt.createTBody();
  tOut.slice(1, 26).forEach(function (r) { var tr = tb.insertRow(); r.forEach(function (c) { tr.insertCell().textContent = c; }); });
  var dropped = head.filter(function (_, i) { return acts[i] === 'drop'; });
  $('resInfo').textContent = rows.length + ' filas, ' + rc + ' personas codificadas. ' + (dropped.length ? 'Columnas eliminadas: ' + dropped.join(', ') + '. ' : '') + (textRepl ? textRepl + ' datos reemplazados en texto libre. ' : '') + (rows.length > 25 ? 'Se muestran las primeras 25.' : '');
  // Advertencias legales y de riesgo de reidentificación
  var warns = [];
  var keptSens = keepIdx.filter(function (i) { var f = flagOf(head[i]); return f && !f[1] && acts[i] === 'keep'; }).map(function (i) { return head[i]; });
  if (keptSens.length) warns.push('Conservas datos sensibles (' + keptSens.join(', ') + '). Publícalos solo si el estudio los necesita y hay autorización expresa.');
  if (minors) warns.push((minors === 1 ? 'Hay 1 registro de una persona menor' : 'Hay ' + minors + ' registros de personas menores') + ' de 18 años. Verifica la autorización de su representante legal y que ningún otro dato permita reconocerlos.');
  var keptLoc = keepIdx.filter(function (i) { var f = flagOf(head[i]); return f && f[1] === 'loc' && acts[i] === 'keep'; }).map(function (i) { return head[i]; });
  if (keptLoc.length) warns.push('Las columnas ' + keptLoc.join(', ') + ' pueden identificar a alguien junto con la edad o el sexo. Generalízalas antes de publicar.');
  if (!codeCols.length && keepIdx.some(function (i) { return isNameCol(head[i]); })) warns.push('Hay una columna de nombres que se conserva sin codificar.');
  var w = $('resWarn'); w.textContent = '';
  if (warns.length) {
    var b = document.createElement('b'); b.textContent = 'Revisa antes de publicar:'; w.appendChild(b);
    var ul = document.createElement('ul'); warns.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }); w.appendChild(ul);
  }
  w.hidden = !warns.length;
  $('resCard').hidden = false;
  $('btnKeyT').disabled = $('btnKeyTCopy').disabled = !tKey.length;
  say($('resMsg'), 'Tabla anonimizada: revisa la vista previa.');
}
function tableText(d) { return tOut.map(function (r) { return r.map(function (x) { return csvCell(x, d); }).join(d); }).join('\n'); }
function keyTText(d) { return ['codigo', 'datos_originales'].join(d) + '\n' + tKey.map(function (r) { return r.map(function (x) { return csvCell(x, d); }).join(d); }).join('\n'); }
$('btnAplicar').addEventListener('click', apply);
$('btnTsv').addEventListener('click', function () { copyText(tableText('\t'), $('resMsg'), 'Tabla copiada. Pégala en Excel.'); });
$('btnCsv').addEventListener('click', function () { saveText('tabla_anonimizada.csv', tableText(';'), 'text/csv;charset=utf-8'); });
$('btnKeyTCopy').addEventListener('click', function () { copyText(keyTText('\t'), $('resMsg'), 'Tabla de códigos copiada. Guárdala en un lugar privado.'); });
$('btnKeyT').addEventListener('click', function () { saveText('PRIVADO_tabla_de_codigos.csv', keyTText(';'), 'text/csv;charset=utf-8'); });

// ======================= IMAGEN =======================
var cv = $('cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
var bmp = null, boxes = [], drag = null, kb = null, fname = 'imagen';
var MAXPX = 40e6;
function mode() { return document.querySelector('input[name=modo]:checked').value; }
function paintBox(b) {
  if (b.mode === 'pixel') {
    // Bloques grandes con el color promedio: el detalle no se puede reconstruir
    var s = Math.max(16, Math.round(Math.min(b.w, b.h) / 8));
    for (var y = b.y; y < b.y + b.h; y += s) {
      for (var x = b.x; x < b.x + b.w; x += s) {
        var w = Math.min(s, b.x + b.w - x), h = Math.min(s, b.y + b.h - y);
        var d = ctx.getImageData(x, y, w, h).data, r = 0, g = 0, bl = 0, n = d.length / 4;
        for (var k = 0; k < d.length; k += 4) { r += d[k]; g += d[k + 1]; bl += d[k + 2]; }
        ctx.fillStyle = 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(bl / n) + ')';
        ctx.fillRect(x, y, w, h);
      }
    }
  } else { ctx.fillStyle = '#000'; ctx.fillRect(b.x, b.y, b.w, b.h); }
}
function draw(preview) {
  if (!bmp) return;
  ctx.drawImage(bmp, 0, 0);
  boxes.forEach(paintBox);
  if (preview) {
    var lw = Math.max(2, bmp.width / 400);
    ctx.save(); ctx.lineWidth = lw; ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#000'; ctx.strokeRect(preview.x, preview.y, preview.w, preview.h);
    ctx.lineDashOffset = 7; ctx.strokeStyle = '#F2A900'; ctx.strokeRect(preview.x, preview.y, preview.w, preview.h);
    ctx.restore();
  }
}
function pos(e) {
  var r = cv.getBoundingClientRect();
  return { x: Math.max(0, Math.min(cv.width, (e.clientX - r.left) * cv.width / r.width)), y: Math.max(0, Math.min(cv.height, (e.clientY - r.top) * cv.height / r.height)) };
}
function box(a, b) { return { x: Math.round(Math.min(a.x, b.x)), y: Math.round(Math.min(a.y, b.y)), w: Math.round(Math.abs(a.x - b.x)), h: Math.round(Math.abs(a.y - b.y)) }; }
function upd() {
  $('btnUndo').disabled = $('btnReset').disabled = $('btnAll').disabled = !boxes.length;
  $('btnPng').disabled = $('btnImgCopy').disabled = !bmp;
}
function commit(b) {
  if (b.w > 3 && b.h > 3) { b = { x: b.x, y: b.y, w: b.w, h: b.h, mode: mode() }; boxes.push(b); say($('imgMsg'), 'Zona tapada (' + boxes.length + ').'); }
  upd();
}
cv.addEventListener('pointerdown', function (e) { if (!bmp) return; drag = { a: pos(e) }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', function (e) { if (drag) draw(box(drag.a, pos(e))); });
cv.addEventListener('pointerup', function (e) {
  if (!drag) return;
  var b = box(drag.a, pos(e)); drag = null;
  commit(b); draw(kb);
});
cv.addEventListener('pointercancel', function () { drag = null; draw(kb); });
// --- Teclado (WCAG 2.1.1): recuadro que se mueve con flechas
cv.addEventListener('focus', function () {
  // Solo al llegar con el teclado (Tab); con el mouse no aparece el recuadro
  if (!bmp || kb || !cv.matches(':focus-visible')) return;
  kb = { x: Math.round(bmp.width * 0.35), y: Math.round(bmp.height * 0.4), w: Math.max(8, Math.round(bmp.width * 0.3)), h: Math.max(8, Math.round(bmp.height * 0.12)) };
  draw(kb);
});
cv.addEventListener('blur', function () { kb = null; draw(); });
cv.addEventListener('keydown', function (e) {
  if (!bmp) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); return; }
  if (e.key === 'Escape') { kb = null; draw(); return; }
  var dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (!kb && (dirs[e.key] || e.key === 'Enter' || e.key === ' ')) { kb = { x: Math.round(bmp.width * 0.35), y: Math.round(bmp.height * 0.4), w: Math.round(bmp.width * 0.3), h: Math.round(bmp.height * 0.12) }; }
  if (dirs[e.key]) {
    e.preventDefault();
    var st = e.altKey ? 1 : Math.max(4, Math.round(Math.min(bmp.width, bmp.height) / 50)), d = dirs[e.key];
    if (e.shiftKey) { kb.w = Math.max(8, Math.min(bmp.width - kb.x, kb.w + d[0] * st)); kb.h = Math.max(8, Math.min(bmp.height - kb.y, kb.h + d[1] * st)); }
    else { kb.x = Math.max(0, Math.min(bmp.width - kb.w, kb.x + d[0] * st)); kb.y = Math.max(0, Math.min(bmp.height - kb.h, kb.y + d[1] * st)); }
    draw(kb); return;
  }
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit(kb); draw(kb); }
});
function loadImage(f, label) {
  if (!f) return;
  if (/hei[cf]$/i.test(f.type) || /\.hei[cf]$/i.test(f.name || '')) { say($('imgMsg'), 'Las fotos HEIC del iPhone no se pueden abrir aquí. Envíala como JPG o toma una captura de pantalla.', true); return; }
  fname = (label || f.name || 'imagen').replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '_') || 'imagen';
  createImageBitmap(f, { imageOrientation: 'from-image' }).then(function (b) {
    if (b.width * b.height > MAXPX) { say($('imgMsg'), 'La imagen es demasiado grande (' + b.width + ' × ' + b.height + ' px). Redúcela a menos de 40 megapíxeles.', true); return; }
    bmp = b; cv.width = b.width; cv.height = b.height; boxes = []; kb = null;
    $('cbox').hidden = false; $('kbHelp').hidden = false; draw(); upd();
    say($('imgMsg'), 'Imagen cargada (' + b.width + ' × ' + b.height + ' px). Arrastra sobre cada dato que quieras tapar.');
  }, function () { say($('imgMsg'), 'No se pudo abrir la imagen. Usa PNG, JPG o WebP.', true); });
}
$('imgFile').addEventListener('change', function (e) { loadImage(e.target.files[0]); });
setupDrop($('dropI'), function (f) { loadImage(f); });
// Pegar una captura con Ctrl + V cuando la pestaña Imagen está abierta
document.addEventListener('paste', function (e) {
  if ($('p-imagen').hidden) return;
  var items = (e.clipboardData && e.clipboardData.items) || [];
  for (var i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image/') === 0) { e.preventDefault(); loadImage(items[i].getAsFile(), 'captura'); return; }
  }
});
function undo() { if (!boxes.length) return; boxes.pop(); draw(kb); upd(); say($('imgMsg'), boxes.length ? 'Zona quitada. Quedan ' + boxes.length + '.' : 'No quedan zonas tapadas.'); }
$('btnUndo').addEventListener('click', undo);
$('btnAll').addEventListener('click', function () {
  var m = mode(); boxes.forEach(function (b) { b.mode = m; }); draw();
  say($('imgMsg'), (m === 'pixel' ? 'Pixelado' : 'Bloque negro') + ' aplicado a ' + (boxes.length === 1 ? 'la zona marcada.' : 'las ' + boxes.length + ' zonas marcadas.'));
});
$('btnReset').addEventListener('click', function () { boxes = []; draw(); upd(); say($('imgMsg'), 'Imagen original restaurada.'); });
$('btnPng').addEventListener('click', function () { draw(); cv.toBlob(function (b) { saveBlob(fname + '_anonimizada.png', b); }, 'image/png'); });
$('btnImgCopy').addEventListener('click', function () {
  draw();
  cv.toBlob(function (b) {
    if (navigator.clipboard && window.ClipboardItem) {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(
        function () { say($('imgMsg'), 'Imagen copiada. Pégala en tu documento con Ctrl + V.'); },
        function () { say($('imgMsg'), 'Este navegador no permitió copiar la imagen. Usa Descargar imagen.', true); });
    } else { say($('imgMsg'), 'Este navegador no permite copiar imágenes. Usa Descargar imagen.', true); }
  }, 'image/png');
});
}());

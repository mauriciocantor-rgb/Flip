(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };

// ---------- utilidades ----------
function esc(s) {
return String(s).replace(/[&<>"']/g, function (c) {
return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
});
}
function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function csvCell(v, d) {
v = String(v == null ? '' : v);
return (v.indexOf(d) > -1 || /["\n\r]/.test(v)) ? '"' + v.replace(/"/g, '""') + '"' : v;
}
function say(el, text, isErr) {
el.textContent = text;
el.classList.toggle('err', !!isErr);
if (!isErr && text) { setTimeout(function () { if (el.textContent === text) el.textContent = ''; }, 4000); }
}
// Descargas: dentro del visor de Claude se usa su capacidad de descarga; fuera, un enlace normal
var dl = null;
if (window.claude && typeof window.claude.use === 'function') {
window.claude.use('downloads').then(function (d) { dl = d; }, function () { dl = null; });
}
function saveBlob(name, blob) {
if (dl) {
dl.save({ filename: name, data: blob }).catch(function (e) {
if (e && e.code === 'declined') return;
alertMsg('No se pudo descargar. Usa los botones Copiar.');
});
return;
}
var a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = name;
document.body.appendChild(a);
a.click();
setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function alertMsg(t) {
var el = document.querySelector('.panel.on .msg');
if (el) say(el, t, true);
}
function saveText(name, text, type) {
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

// Aviso cuando la herramienta está embebida en otra página
var framed = false;
try { framed = window.self !== window.top; } catch (e) { framed = true; }
if (framed) $('frameNote').hidden = false;

// ---------- pestañas (con flechas del teclado) ----------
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

// ================= TEXTO =================
var MESES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';
var PATTERNS = {
correo: { label: 'CORREO', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
url: { label: 'ENLACE', re: /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi },
ip: { label: 'IP', re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g },
clave: { label: 'CLAVE', re: /(?:\b(?:api[_-]?key|apikey|token|secret|password|passwd|pwd|contrase(?:ñ|n)a|clave)\b["']?\s*[:=]\s*["']?)([^\s"',;]{4,})|\b(?=[A-Za-z0-9_-]*[A-Za-z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{24,}\b/gi },
telefono: { label: 'TELÉFONO', re: /(?:\+?57[\s.-]?)?(?:\(\d{3}\)\s?|\b)(?:3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}|60\d[\s.-]?\d{3}[\s.-]?\d{4})\b|\(60\d\)\s?\d{3}[\s.-]?\d{4}\b|\b\d{3}[\s-]\d{2}[\s-]\d{2}\b/g },
documento: { label: 'DOCUMENTO', re: /(?<![$\d.,])\b(?:\d{1,3}(?:\.\d{3}){2,3}(?:-\d)?|\d{6,10}(?:-\d)?)\b(?![.,]\d)/g },
fecha: { label: 'FECHA', re: new RegExp('\\b\\d{1,2}[\\/.-]\\d{1,2}[\\/.-](?:\\d{4}|\\d{2})\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|\\b\\d{1,2}\\s+de\\s+(?:' + MESES + ')(?:\\s+(?:de|del)\\s+\\d{4})?\\b', 'gi') }
};
var ORDER = ['correo', 'url', 'ip', 'clave', 'fecha', 'telefono', 'documento'];
var txtKey = [], txtPlain = '';

function splitList(id) {
return $(id).value.split(/[,;\n]/).map(function (x) { return x.trim(); })
.filter(function (x) { return x.length > 1; })
.sort(function (a, b) { return b.length - a.length; });
}
function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s.\-()+]/g, ''); }

function anonText() {
var src = $('txtIn').value;
var active = {};
Array.prototype.forEach.call(document.querySelectorAll('.opts input[data-k]'), function (i) { active[i.dataset.k] = i.checked; });
var spans = [];
function add(s, e, kind, val) {
for (var j = 0; j < spans.length; j++) { if (s < spans[j].e && e > spans[j].s) return; }
spans.push({ s: s, e: e, kind: kind, val: val });
}
function addList(list, kind) {
list.forEach(function (n) {
var re = new RegExp('(?<![\\p{L}\\p{N}])' + reEsc(n) + '(?![\\p{L}\\p{N}])', 'giu'), m;
while ((m = re.exec(src))) add(m.index, m.index + m[0].length, kind, m[0]);
});
}
addList(splitList('names'), 'PERSONA');
addList(splitList('places'), 'LUGAR');
ORDER.forEach(function (k) {
if (!active[k]) return;
var p = PATTERNS[k], m; p.re.lastIndex = 0;
while ((m = p.re.exec(src))) {
if (m[0] === '') { p.re.lastIndex++; continue; }
var s = m.index, v = m[0];
if (k === 'clave' && m[1]) { s = m.index + m[0].lastIndexOf(m[1]); v = m[1]; }
add(s, s + v.length, p.label, v);
}
});
spans.sort(function (a, b) { return a.s - b.s; });
var codes = {}, count = {}; txtKey = [];
function codeFor(kind, val) {
var nv = norm(val); if (kind === 'TELÉFONO') { nv = nv.replace(/\D/g, ''); if (nv.length === 12 && nv.indexOf('57') === 0) nv = nv.slice(2); }
var k = kind + '|' + nv;
if (!codes[k]) { count[kind] = (count[kind] || 0) + 1; codes[k] = kind + '_' + count[kind]; txtKey.push([codes[k], kind, val]); }
return codes[k];
}
var out = '', html = '', i = 0;
spans.forEach(function (sp) {
var c = codeFor(sp.kind, sp.val);
out += src.slice(i, sp.s) + '[' + c + ']';
html += esc(src.slice(i, sp.s)) + '<mark class="g">[' + esc(c) + ']</mark>';
i = sp.e;
});
out += src.slice(i); html += esc(src.slice(i));
txtPlain = out;
$('txtOut').innerHTML = src ? html : '<span class="empty">Sin texto.</span>';
var st = $('txtStats'); st.textContent = '';
Object.keys(count).forEach(function (k) {
var c = document.createElement('span'); c.className = 'chip'; c.textContent = k.toLowerCase() + ': ' + count[k]; st.appendChild(c);
});
if (src && !spans.length) {
var c = document.createElement('span'); c.className = 'chip'; c.textContent = 'No se detectaron datos. Revisa a mano.'; st.appendChild(c);
}
$('btnCopy').disabled = $('btnTxt').disabled = !src;
$('btnKey').disabled = $('btnKeyCopy').disabled = !txtKey.length;
}
function keyCsvText() {
return 'codigo;tipo;dato_original\n' + txtKey.map(function (r) { return r.map(function (x) { return csvCell(x, ';'); }).join(';'); }).join('\n');
}
$('btnAnon').addEventListener('click', anonText);
$('btnEj').addEventListener('click', function () {
$('txtIn').value = 'Entrevista a Gloria Patiño (C.C. 42.123.987), 12 de marzo de 2025.\nComo única docente de la escuela de la vereda El Manzano, desde 2023 atiendo sola a los niños, entre ellos el hijo de don Arturo.\nContacto: gloria.patino@gmail.com · 310 555 0198\nAPI_KEY = "a7F3kQ9xT2mLp8RzW4"';
$('names').value = 'Gloria Patiño, don Arturo';
$('places').value = 'El Manzano';
document.querySelector('.opts input[data-k=fecha]').checked = true;
anonText();
});
$('btnClr').addEventListener('click', function () {
$('txtIn').value = ''; $('names').value = ''; $('places').value = '';
$('txtOut').textContent = ''; $('txtStats').textContent = ''; txtKey = []; txtPlain = '';
$('btnCopy').disabled = $('btnTxt').disabled = $('btnKey').disabled = $('btnKeyCopy').disabled = true;
});
$('btnCopy').addEventListener('click', function () { copyText(txtPlain, $('txtMsg'), 'Resultado copiado.'); });
$('btnTxt').addEventListener('click', function () { saveText('texto_anonimizado.txt', txtPlain); });
$('btnKeyCopy').addEventListener('click', function () { copyText(keyCsvText().replace(/;/g, '\t'), $('txtMsg'), 'Tabla de códigos copiada. Guárdala en un lugar privado.'); });
$('btnKey').addEventListener('click', function () { saveText('PRIVADO_tabla_de_codigos.csv', keyCsvText(), 'text/csv;charset=utf-8'); });

// ================= TABLA =================
var rows = [], head = [], tKey = [], tOut = [];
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
return out.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
}
var ACTIONS = [['keep', 'Conservar'], ['drop', 'Eliminar columna'], ['code', 'Codificar (P-001)'], ['age', 'Edad: rango de 10 años'], ['year', 'Fecha: solo el año'], ['mask', 'Enmascarar (••••1234)'], ['initial', 'Solo la inicial']];
function plain(h) { return h.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function suggest(h) {
var s = plain(h);
if (/(telefono|celular|movil|correo|email|e-mail|direccion|placa|firma|\bip\b)/.test(s)) return 'drop';
if (/(cedula|documento|\bdoc\b|\bcc\b|\bnit\b|\bid\b|identificacion|pasaporte|historia)/.test(s)) return 'code';
if (/(nombre|apellido|paciente|cliente|estudiante|participante|acudiente|usuario|encuestado|entrevistado)/.test(s)) return 'code';
if (/edad/.test(s)) return 'age';
if (/(fecha|nacimiento|f_nac)/.test(s)) return 'year';
return 'keep';
}
function readTable(text) {
var p = parseDelim(text);
if (p.length < 2) { say($('tblMsg'), 'La tabla necesita una fila de encabezados y al menos una fila de datos.', true); return; }
say($('tblMsg'), '');
head = p[0].map(function (h, i) { return h.trim() || ('columna_' + (i + 1)); });
rows = p.slice(1);
var t = $('colsTable'); t.textContent = '';
var thead = t.createTHead().insertRow();
['Columna', 'Ejemplo', 'Acción'].forEach(function (x) { var th = document.createElement('th'); th.textContent = x; thead.appendChild(th); });
var tb = t.createTBody();
head.forEach(function (c, i) {
var r = tb.insertRow();
var a = r.insertCell(); var b = document.createElement('b'); b.textContent = c; a.appendChild(b);
r.insertCell().textContent = String(rows[0][i] == null ? '' : rows[0][i]);
var cell = r.insertCell();
var lab = document.createElement('label'); lab.className = 'sr-only'; lab.htmlFor = 'act' + i; lab.textContent = 'Acción para ' + c;
var sel = document.createElement('select'); sel.id = 'act' + i;
var sg = suggest(c);
ACTIONS.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; if (o[0] === sg) op.selected = true; sel.appendChild(op); });
cell.appendChild(lab); cell.appendChild(sel);
});
$('colsCard').hidden = false; $('resCard').hidden = true;
}
$('btnLeer').addEventListener('click', function () { readTable($('csvIn').value); });
$('csvFile').addEventListener('change', function (e) {
var f = e.target.files[0]; if (!f) return;
var r = new FileReader();
r.onload = function () { $('csvIn').value = r.result; readTable(r.result); };
r.onerror = function () { say($('tblMsg'), 'No se pudo leer el archivo.', true); };
r.readAsText(f, 'utf-8');
});
$('btnEjT').addEventListener('click', function () {
var ej = 'nombre\tcedula\tedad\tbarrio\ttelefono\tfecha_ingreso\tdiagnostico\n' +
'Laura Gómez P.\t1088123456\t34\tVilla Santana\t310 555 0101\t14/02/2025\tHipertensión\n' +
'Andrés Ríos\t10023456\t71\tCuba\t311 555 0177\t03/03/2025\tDiabetes tipo 2\n' +
'Marta Lucía Ospina\t42123987\t52\tBoston\t320 555 0145\t21/03/2025\tHipertensión\n' +
'Laura Gómez P.\t1088123456\t34\tVilla Santana\t310 555 0101\t02/05/2025\tControl';
$('csvIn').value = ej; readTable(ej);
});
function apply() {
var acts = head.map(function (_, i) { return $('act' + i).value; });
var keepIdx = head.map(function (_, i) { return i; }).filter(function (i) { return acts[i] !== 'drop'; });
var codeCols = keepIdx.filter(function (i) { return acts[i] === 'code'; });
var pref = 'P';
if (codeCols.length) {
var s = plain(head[codeCols[0]]);
if (/cliente/.test(s)) pref = 'CLI'; else if (/estudiante/.test(s)) pref = 'EST'; else if (/(empresa|nit)/.test(s)) pref = 'EMP';
}
var rowCode = {}, rc = 0; tKey = [];
function codeOf(r) {
var rk = codeCols.map(function (j) { return norm(String(r[j] == null ? '' : r[j])); }).join('|');
if (rk.replace(/\|/g, '') === '') return '';
if (!rowCode[rk]) {
rc++; rowCode[rk] = pref + '-' + String(rc).padStart(3, '0');
tKey.push([rowCode[rk]].concat(codeCols.map(function (j) { return head[j] + ': ' + String(r[j] == null ? '' : r[j]).trim(); })));
}
return rowCode[rk];
}
var outCols = [], codeDone = false;
keepIdx.forEach(function (i) {
if (acts[i] === 'code') { if (!codeDone) { outCols.push({ i: i, a: 'code', h: 'codigo' }); codeDone = true; } }
else outCols.push({ i: i, a: acts[i], h: head[i] });
});
tOut = [outCols.map(function (c) { return c.h; })];
rows.forEach(function (r) {
tOut.push(outCols.map(function (c) {
var v = String(r[c.i] == null ? '' : r[c.i]).trim();
if (c.a === 'code') return codeOf(r);
if (c.a === 'age') { if (!/^\d{1,3}$/.test(v)) return v; var n = parseInt(v, 10); if (n >= 70) return '70 o más'; var lo = Math.floor(n / 10) * 10; return lo + '-' + (lo + 9); }
if (c.a === 'year') { var m = v.match(/\b(\d{4})\b/); if (m) return m[1]; m = v.match(/\b\d{1,2}[\/.-]\d{1,2}[\/.-](\d{2})\b/); if (!m) return ''; var yy = parseInt(m[1], 10), cur = new Date().getFullYear() % 100; return String(yy > cur ? 1900 + yy : 2000 + yy); }
if (c.a === 'mask') { var d = v.replace(/\s/g, ''); return d ? (d.length > 4 ? '••••' + d.slice(-4) : '••••') : ''; }
if (c.a === 'initial') return v ? v.charAt(0).toUpperCase() + '.' : '';
return v;
}));
});
var rt = $('resTable'); rt.textContent = '';
var hr = rt.createTHead().insertRow();
tOut[0].forEach(function (h) { var th = document.createElement('th'); th.textContent = h; hr.appendChild(th); });
var tb = rt.createTBody();
tOut.slice(1, 26).forEach(function (r) { var tr = tb.insertRow(); r.forEach(function (c) { tr.insertCell().textContent = c; }); });
var dropped = head.filter(function (_, i) { return acts[i] === 'drop'; });
$('resInfo').textContent = rows.length + ' filas, ' + tKey.length + ' personas codificadas. ' + (dropped.length ? 'Columnas eliminadas: ' + dropped.join(', ') + '. ' : '') + (rows.length > 25 ? 'Se muestran las primeras 25.' : '');
$('resCard').hidden = false;
$('btnKeyT').disabled = $('btnKeyTCopy').disabled = !tKey.length;
}
function tableText(d) { return tOut.map(function (r) { return r.map(function (x) { return csvCell(x, d); }).join(d); }).join('\n'); }
function keyTText(d) { return ['codigo', 'datos_originales'].join(d) + '\n' + tKey.map(function (r) { return [r[0], r.slice(1).join(' | ')].map(function (x) { return csvCell(x, d); }).join(d); }).join('\n'); }
$('btnAplicar').addEventListener('click', apply);
$('btnTsv').addEventListener('click', function () { copyText(tableText('\t'), $('resMsg'), 'Tabla copiada. Pégala en Excel.'); });
$('btnCsv').addEventListener('click', function () { saveText('tabla_anonimizada.csv', tableText(';'), 'text/csv;charset=utf-8'); });
$('btnKeyTCopy').addEventListener('click', function () { copyText(keyTText('\t'), $('resMsg'), 'Tabla de códigos copiada. Guárdala en un lugar privado.'); });
$('btnKeyT').addEventListener('click', function () { saveText('PRIVADO_tabla_de_codigos.csv', keyTText(';'), 'text/csv;charset=utf-8'); });

// ================= IMAGEN =================
var cv = $('cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
var bmp = null, boxes = [], drag = null, fname = 'imagen';
function paintBox(b) {
if (b.mode === 'pixel') {
// bloques grandes con el color promedio: el detalle no se puede reconstruir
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
ctx.save(); ctx.strokeStyle = '#F2A900'; ctx.lineWidth = Math.max(2, bmp.width / 400); ctx.setLineDash([8, 6]);
ctx.strokeRect(preview.x, preview.y, preview.w, preview.h); ctx.restore();
}
}
function pos(e) {
var r = cv.getBoundingClientRect();
return { x: Math.max(0, Math.min(cv.width, (e.clientX - r.left) * cv.width / r.width)), y: Math.max(0, Math.min(cv.height, (e.clientY - r.top) * cv.height / r.height)) };
}
function box(a, b) { return { x: Math.round(Math.min(a.x, b.x)), y: Math.round(Math.min(a.y, b.y)), w: Math.round(Math.abs(a.x - b.x)), h: Math.round(Math.abs(a.y - b.y)) }; }
function upd() {
$('btnUndo').disabled = $('btnReset').disabled = !boxes.length;
$('btnPng').disabled = $('btnImgCopy').disabled = !bmp;
}
cv.addEventListener('pointerdown', function (e) { if (!bmp) return; drag = { a: pos(e) }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', function (e) { if (drag) draw(box(drag.a, pos(e))); });
function endDrag(e) {
if (!drag) return;
var b = box(drag.a, pos(e)); drag = null;
if (b.w > 3 && b.h > 3) { b.mode = document.querySelector('input[name=modo]:checked').value; boxes.push(b); say($('imgMsg'), 'Zona tapada (' + boxes.length + ').'); }
draw(); upd();
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', function () { drag = null; draw(); });
$('imgFile').addEventListener('change', function (e) {
var f = e.target.files[0]; if (!f) return;
fname = f.name.replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '_') || 'imagen';
createImageBitmap(f).then(function (b) {
bmp = b; cv.width = b.width; cv.height = b.height; boxes = [];
$('cbox').hidden = false; draw(); upd();
say($('imgMsg'), 'Imagen cargada. Arrastra sobre cada dato que quieras tapar.');
}, function () { say($('imgMsg'), 'No se pudo abrir la imagen. Usa PNG, JPG o WebP.', true); });
});
// El modo elegido se aplica también a las zonas ya marcadas
Array.prototype.forEach.call(document.querySelectorAll('input[name=modo]'), function (r) {
r.addEventListener('change', function () {
if (!boxes.length) return;
boxes.forEach(function (b) { b.mode = r.value; });
draw();
say($('imgMsg'), (r.value === 'pixel' ? 'Pixelado' : 'Bloque negro') + ' aplicado a ' + (boxes.length === 1 ? 'la zona marcada.' : 'las ' + boxes.length + ' zonas marcadas.'));
});
});
$('btnUndo').addEventListener('click', function () { boxes.pop(); draw(); upd(); });
$('btnReset').addEventListener('click', function () { boxes = []; draw(); upd(); });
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

/*
  Conversor de PDF a Flipbook · v2.0 (versión segura) · Biblioteca Jorge Roa Martínez (UTP)

  Todo ocurre en el navegador: el PDF se lee con pdf.js 6.5.438 alojado en
  ../comun/vendor/pdfjs-6 y nunca se envía a un servidor. Medidas de seguridad:
  - pdf.js 6 (sin la falla CVE-2024-4367) y CSP sin 'unsafe-eval' ni 'unsafe-inline'.
  - Se verifica la firma %PDF del archivo, no solo la extensión.
  - Límites de 100 MB y 300 páginas para no agotar la memoria del equipo.
  - El texto del PDF solo se usa para buscar; nunca se inserta como HTML.
  - Las páginas se guardan como imágenes (Blob) fuera de la memoria de JavaScript.
*/
import * as pdfjsLib from '../../../comun/vendor/pdfjs-6/pdf.min.mjs';
import { descargarFlipbook } from './exportar.js';

const VENDOR = new URL('../../../comun/vendor/pdfjs-6/', import.meta.url).href;
pdfjsLib.GlobalWorkerOptions.workerSrc = VENDOR + 'pdf.worker.min.mjs';

const LIMITE_BYTES = 100 * 1024 * 1024;
const LIMITE_PAGINAS = 300;
const ESCALA_BASE = 2.0;
const ESCALA_MAXIMA = 4.2;
const CALIDAD_JPEG = 0.9;

const $ = (id) => document.getElementById(id);
const el = {
  zona: $('zona'), archivo: $('archivo'), progreso: $('progreso'), progresoTexto: $('progresoTexto'),
  barra: $('barra'), mensaje: $('mensaje'), visor: $('visor'), docTitulo: $('docTitulo'),
  marco: $('libroMarco'), escenario: $('escenario'), miniaturas: $('miniaturas'), fondo: $('fondoMiniaturas'),
  campoPagina: $('campoPagina'), total: $('totalPaginas'), aviso: $('avisoVisor'),
  buscador: $('buscador'), campoBuscar: $('campoBuscar'), btnBuscar: $('btnBuscar'), btnMini: $('btnMiniaturas')
};

const estado = {
  archivo: null, pdf: null, paginas: [], textos: [], resolucion: [], flip: null, libro: null,
  zoom: 1, tarea: 0, ultimoIndice: 0
};

// ---------------------------------------------------------------- mensajes
function avisar(texto, esError) {
  el.mensaje.textContent = texto;
  el.mensaje.classList.toggle('error', !!esError);
}
function anunciar(texto) { el.aviso.textContent = ''; requestAnimationFrame(() => { el.aviso.textContent = texto; }); }
function normalizar(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' '); }
function mb(bytes) { return (bytes / 1048576).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' MB'; }

// ---------------------------------------------------------------- carga
el.archivo.addEventListener('change', () => { if (el.archivo.files[0]) procesar(el.archivo.files[0]); });
['dragenter', 'dragover'].forEach((ev) => el.zona.addEventListener(ev, (e) => { e.preventDefault(); el.zona.classList.add('arrastrando'); }));
['dragleave', 'drop'].forEach((ev) => el.zona.addEventListener(ev, () => el.zona.classList.remove('arrastrando')));
el.zona.addEventListener('drop', (e) => {
  e.preventDefault();
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) procesar(f);
});

async function esPdf(file) {
  const cabeza = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const texto = String.fromCharCode.apply(null, cabeza);
  return texto.indexOf('%PDF-') !== -1;
}

async function cerrarPdf() {
  const pdf = estado.pdf; estado.pdf = null;
  if (pdf) { try { await pdf.loadingTask.destroy(); } catch (_) {} }
}

function liberarPaginas() {
  estado.paginas.forEach((p) => URL.revokeObjectURL(p.url));
  estado.paginas = []; estado.textos = []; estado.resolucion = [];
}

async function procesar(file) {
  const miTarea = ++estado.tarea;
  avisar('');
  if (file.size > LIMITE_BYTES) {
    avisar(`El archivo pesa ${mb(file.size)}. El límite es 100 MB: comprime el PDF o divídelo en partes.`, true); return;
  }
  if (!(await esPdf(file))) {
    avisar('El archivo no es un PDF. Elige un documento con extensión .pdf.', true); return;
  }
  await cerrarPdf();
  liberarPaginas();
  estado.archivo = file;
  el.progreso.hidden = false; el.barra.value = 0; el.progresoTexto.textContent = 'Abriendo el PDF…';

  let pdf;
  try {
    const datos = new Uint8Array(await file.arrayBuffer());
    pdf = await pdfjsLib.getDocument({
      data: datos,
      cMapUrl: VENDOR + 'cmaps/', cMapPacked: true,
      standardFontDataUrl: VENDOR + 'standard_fonts/',
      wasmUrl: VENDOR + 'wasm/', iccUrl: VENDOR + 'iccs/',
      enableXfa: false, stopAtErrors: false
    }).promise;
  } catch (err) {
    el.progreso.hidden = true;
    if (err && err.name === 'PasswordException') avisar('Este PDF está protegido con contraseña. Quita la contraseña y vuelve a cargarlo.', true);
    else avisar('No se pudo abrir el PDF: el archivo está dañado o no es un PDF válido.', true);
    return;
  }
  if (miTarea !== estado.tarea) { pdf.loadingTask.destroy(); return; }
  if (pdf.numPages > LIMITE_PAGINAS) {
    el.progreso.hidden = true; pdf.loadingTask.destroy();
    avisar(`El PDF tiene ${pdf.numPages} páginas. El límite es ${LIMITE_PAGINAS}: divide el documento en partes.`, true); return;
  }
  estado.pdf = pdf;

  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      if (miTarea !== estado.tarea) return;
      el.progresoTexto.textContent = `Convirtiendo página ${i} de ${pdf.numPages}…`;
      el.barra.value = Math.round(((i - 1) / pdf.numPages) * 100);
      const pagina = await pdf.getPage(i);
      estado.paginas.push(await renderizar(pagina, ESCALA_BASE));
      estado.resolucion.push(ESCALA_BASE);
      try {
        const c = await pagina.getTextContent();
        estado.textos.push(normalizar(c.items.map((it) => it.str || '').join(' ')));
      } catch (_) { estado.textos.push(''); }
      pagina.cleanup();
    }
  } catch (err) {
    el.progreso.hidden = true; liberarPaginas();
    avisar('Ocurrió un error al convertir el PDF. Intenta con otro archivo.', true); return;
  }
  if (miTarea !== estado.tarea) return;
  el.barra.value = 100;
  el.progreso.hidden = true;
  abrirVisor();
}

async function renderizar(pagina, escala) {
  const viewport = pagina.getViewport({ scale: escala });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
  await pagina.render({ canvas, viewport, background: '#ffffff' }).promise;
  const blob = await new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error('toBlob'))), 'image/jpeg', CALIDAD_JPEG));
  canvas.width = canvas.height = 0;
  return { blob, url: URL.createObjectURL(blob), w: viewport.width, h: viewport.height };
}

// ---------------------------------------------------------------- visor
const fueraDelVisor = () => [document.querySelector('header.band'), document.getElementById('principal'), document.querySelector('footer.pie'), document.querySelector('.saltar')];

function abrirVisor() {
  el.docTitulo.textContent = estado.archivo.name;
  el.total.textContent = String(estado.paginas.length);
  estado.zoom = 1; estado.ultimoIndice = 0;
  el.visor.hidden = false;
  document.body.classList.add('leyendo');
  fueraDelVisor().forEach((n) => n && (n.inert = true));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    construir(0);
    construirMiniaturas();
    $('btnSiguiente').focus();
    anunciar(`Documento listo: ${estado.paginas.length} páginas. Usa las flechas izquierda y derecha para pasar página.`);
  }));
}

function cerrarVisor() {
  estado.tarea++;
  destruirFlip();
  el.visor.hidden = true;
  document.body.classList.remove('leyendo');
  fueraDelVisor().forEach((n) => n && (n.inert = false));
  cerrarMiniaturas(); cerrarBuscador();
  el.miniaturas.textContent = '';
  cerrarPdf();
  liberarPaginas();
  el.archivo.value = '';
  avisar('');
  el.archivo.focus();
}
$('btnNuevo').addEventListener('click', cerrarVisor);

function tamanoBase() {
  const p0 = estado.paginas[0];
  const proporcion = p0 ? p0.h / p0.w : 1.33;
  const angosto = window.innerWidth < 480;
  const anchoDisp = Math.min(window.innerWidth - (angosto ? 16 : 60), 520);
  const altoDisp = Math.min(window.innerHeight - (angosto ? 210 : 190), anchoDisp * proporcion);
  const ancho = Math.max(200, Math.min(anchoDisp, altoDisp / proporcion));
  return { ancho: Math.round(ancho), alto: Math.round(ancho * proporcion), proporcion };
}

function destruirFlip() {
  if (estado.flip) { try { estado.flip.destroy(); } catch (_) {} estado.flip = null; }
  el.marco.textContent = '';
}

function construir(indice) {
  const base = tamanoBase();
  const ancho = Math.round(base.ancho * estado.zoom);
  const alto = Math.round(ancho * base.proporcion);
  destruirFlip();
  const libro = document.createElement('div');
  libro.className = 'libro';
  libro.style.width = ancho + 'px';
  libro.style.height = alto + 'px';
  estado.paginas.forEach((p, i) => {
    const d = document.createElement('div');
    d.className = 'pagina';
    const img = document.createElement('img');
    img.src = p.url; img.alt = `Página ${i + 1}`; img.draggable = false;
    d.appendChild(img); libro.appendChild(d);
  });
  // Con un número impar de páginas, page-flip falla al mostrar el último pliego
  // en vista de dos páginas; se completa con una página en blanco que no se cuenta.
  if (estado.paginas.length % 2 === 1) {
    const b = document.createElement('div');
    b.className = 'pagina blanca'; b.setAttribute('aria-hidden', 'true');
    libro.appendChild(b);
  }
  el.marco.appendChild(libro);
  estado.libro = libro;
  estado.flip = new window.St.PageFlip(libro, {
    width: ancho, height: alto, size: 'fixed', usePortrait: true, showCover: false,
    maxShadowOpacity: 0.5, mobileScrollSupport: true, useMouseEvents: true
  });
  estado.flip.loadFromHTML(libro.querySelectorAll('.pagina'));
  estado.flip.on('flip', alPasar);
  if (indice > 0) estado.flip.turnToPage(Math.min(indice, estado.paginas.length - 1));
  alPasar();
}

function indiceActual() {
  if (!estado.flip) return 0;
  return Math.min(estado.flip.getCurrentPageIndex(), estado.paginas.length - 1);
}

function alPasar() {
  const i = indiceActual();
  estado.ultimoIndice = i;
  el.campoPagina.value = String(i + 1);
  const n = estado.paginas.length;
  $('btnPrimera').disabled = $('btnAnterior').disabled = i <= 0;
  const alFinal = estado.flip && (estado.flip.getOrientation && estado.flip.getOrientation() === 'landscape' ? i >= n - 2 + (n % 2) : i >= n - 1);
  $('btnUltima').disabled = $('btnSiguiente').disabled = !!alFinal;
  // Un botón deshabilitado pierde el foco: se pasa al botón contrario para no dejar al teclado sin rumbo.
  const foco = document.activeElement;
  if (foco && foco.disabled && foco.closest('.barra-herr')) $(i <= 0 ? 'btnSiguiente' : 'btnAnterior').focus();
  marcarMiniatura(i);
  anunciar(`Página ${i + 1} de ${n}`);
  if (estado.zoom > 1.15) { mejorarNitidez(i); mejorarNitidez(i + 1); }
}

function irA(indice) {
  if (!estado.flip) return;
  const destino = Math.max(0, Math.min(indice, estado.paginas.length - 1));
  try { estado.flip.turnToPage(destino); } catch (_) { construir(destino); }
  alPasar();
}

$('btnPrimera').addEventListener('click', () => irA(0));
$('btnUltima').addEventListener('click', () => irA(estado.paginas.length - 1));
$('btnAnterior').addEventListener('click', () => { if (estado.flip) estado.flip.flipPrev(); });
$('btnSiguiente').addEventListener('click', () => {
  if (!estado.flip || $('btnSiguiente').disabled) return;
  estado.flip.flipNext();
});
el.campoPagina.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const n = parseInt(el.campoPagina.value, 10);
  if (n >= 1 && n <= estado.paginas.length) irA(n - 1);
  else { el.campoPagina.value = String(indiceActual() + 1); anunciar(`Escribe un número entre 1 y ${estado.paginas.length}.`); }
});

document.addEventListener('keydown', (e) => {
  if (el.visor.hidden) return;
  if (e.key === 'Escape') {
    if (!el.miniaturas.hidden) { cerrarMiniaturas(); el.btnMini.focus(); return; }
    if (!el.buscador.hidden) { cerrarBuscador(); el.btnBuscar.focus(); return; }
  }
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); $('btnSiguiente').click(); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); $('btnAnterior').click(); }
  else if (e.key === 'Home') { e.preventDefault(); irA(0); }
  else if (e.key === 'End') { e.preventDefault(); irA(estado.paginas.length - 1); }
});

// ---------------------------------------------------------------- miniaturas
function construirMiniaturas() {
  el.miniaturas.textContent = '';
  estado.paginas.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mini'; b.dataset.i = String(i);
    b.setAttribute('aria-label', `Ir a la página ${i + 1}`);
    const img = document.createElement('img'); img.src = p.url; img.alt = ''; img.loading = 'lazy';
    const s = document.createElement('span'); s.className = 'num'; s.textContent = String(i + 1); s.setAttribute('aria-hidden', 'true');
    b.append(img, s);
    b.addEventListener('click', () => { irA(i); cerrarMiniaturas(); $('btnSiguiente').focus(); });
    el.miniaturas.appendChild(b);
  });
}
function marcarMiniatura(i) {
  el.miniaturas.querySelectorAll('.mini').forEach((m) => {
    if (Number(m.dataset.i) === i) m.setAttribute('aria-current', 'page'); else m.removeAttribute('aria-current');
  });
}
function abrirMiniaturas() {
  el.miniaturas.hidden = false; el.fondo.hidden = false; el.btnMini.setAttribute('aria-expanded', 'true');
  const actual = el.miniaturas.querySelector('[aria-current="page"]') || el.miniaturas.querySelector('.mini');
  if (actual) { actual.scrollIntoView({ block: 'nearest' }); actual.focus(); }
}
function cerrarMiniaturas() { el.miniaturas.hidden = true; el.fondo.hidden = true; el.btnMini.setAttribute('aria-expanded', 'false'); }
el.btnMini.addEventListener('click', () => (el.miniaturas.hidden ? abrirMiniaturas() : cerrarMiniaturas()));
el.fondo.addEventListener('click', cerrarMiniaturas);

// ---------------------------------------------------------------- búsqueda
function abrirBuscador() { el.buscador.hidden = false; el.btnBuscar.setAttribute('aria-expanded', 'true'); el.campoBuscar.focus(); }
function cerrarBuscador() { el.buscador.hidden = true; el.btnBuscar.setAttribute('aria-expanded', 'false'); }
el.btnBuscar.addEventListener('click', () => (el.buscador.hidden ? abrirBuscador() : cerrarBuscador()));
$('btnCerrarBuscar').addEventListener('click', () => { cerrarBuscador(); el.btnBuscar.focus(); });
function buscarSiguiente() {
  const t = normalizar(el.campoBuscar.value).trim();
  if (!t) { anunciar('Escribe una palabra para buscar.'); return; }
  const n = estado.textos.length, inicio = indiceActual();
  for (let k = 1; k <= n; k++) {
    const i = (inicio + k) % n;
    if (estado.textos[i] && estado.textos[i].includes(t)) { irA(i); anunciar(`Encontrado en la página ${i + 1}.`); return; }
  }
  anunciar('No se encontraron coincidencias. Si el PDF es escaneado, no tiene texto para buscar.');
}
$('btnBuscarSig').addEventListener('click', buscarSiguiente);
el.campoBuscar.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); buscarSiguiente(); } });

// ---------------------------------------------------------------- zoom y nitidez
let reconstruyendo = null;
function reconstruir(retraso) {
  if (!estado.flip) return;
  clearTimeout(reconstruyendo);
  reconstruyendo = setTimeout(() => {
    const i = indiceActual();
    requestAnimationFrame(() => requestAnimationFrame(() => construir(i)));
  }, retraso || 0);
}
$('btnAcercar').addEventListener('click', () => { estado.zoom = Math.min(3, +(estado.zoom + 0.3).toFixed(2)); reconstruir(0); anunciar(`Zoom ${Math.round(estado.zoom * 100)} %`); });
$('btnAlejar').addEventListener('click', () => { estado.zoom = Math.max(0.6, +(estado.zoom - 0.3).toFixed(2)); reconstruir(0); anunciar(`Zoom ${Math.round(estado.zoom * 100)} %`); });
window.addEventListener('resize', () => reconstruir(250));
document.addEventListener('fullscreenchange', () => reconstruir(200));

async function mejorarNitidez(i) {
  if (!estado.pdf || i < 0 || i >= estado.paginas.length) return;
  const necesaria = Math.min(ESCALA_BASE * estado.zoom, ESCALA_MAXIMA);
  if ((estado.resolucion[i] || ESCALA_BASE) >= necesaria - 0.15) return;
  estado.resolucion[i] = necesaria;
  try {
    const pagina = await estado.pdf.getPage(i + 1);
    const nueva = await renderizar(pagina, necesaria);
    pagina.cleanup();
    URL.revokeObjectURL(estado.paginas[i].url);
    estado.paginas[i] = nueva;
    const imgs = estado.libro ? estado.libro.querySelectorAll('.pagina img') : [];
    if (imgs[i]) imgs[i].src = nueva.url;
    const mini = el.miniaturas.querySelectorAll('.mini img')[i];
    if (mini) mini.src = nueva.url;
  } catch (_) { estado.resolucion[i] = ESCALA_BASE; }
}

// ---------------------------------------------------------------- pantalla completa y descargas
$('btnPantalla').addEventListener('click', () => {
  if (!document.fullscreenElement) { if (el.visor.requestFullscreen) el.visor.requestFullscreen().catch(() => {}); }
  else if (document.exitFullscreen) document.exitFullscreen();
});

function nombreSeguro(nombre) {
  return (nombre || 'documento').replace(/\.pdf$/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80) || 'documento';
}
function guardar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
$('btnDescargarPdf').addEventListener('click', () => {
  if (estado.archivo) guardar(estado.archivo, nombreSeguro(estado.archivo.name) + '.pdf');
});
$('btnDescargarFlip').addEventListener('click', async () => {
  if (!estado.paginas.length) return;
  const b = $('btnDescargarFlip');
  b.disabled = true; anunciar('Preparando el flipbook para descargar…');
  try {
    const html = await descargarFlipbook({ titulo: estado.archivo.name.replace(/\.pdf$/i, ''), paginas: estado.paginas, textos: estado.textos });
    guardar(new Blob([html], { type: 'text/html;charset=utf-8' }), 'flipbook-' + nombreSeguro(estado.archivo.name) + '.html');
    anunciar('Flipbook descargado. Ábrelo con doble clic: funciona sin internet.');
  } catch (_) {
    anunciar('No se pudo preparar la descarga. Intenta de nuevo.');
  } finally { b.disabled = false; }
});

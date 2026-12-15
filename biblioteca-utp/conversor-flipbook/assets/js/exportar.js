/*
  Conversor de PDF a Flipbook · v2.0 · exportación del flipbook para compartir
  Genera UN solo archivo HTML que funciona sin internet:
  - Las páginas van como imágenes JPEG incrustadas (data:), en un bloque JSON que no se ejecuta.
  - page-flip 2.0.7 (MIT), las fuentes del CRIE, el búho y los ojos del búho de fondo van incrustados: no hay CDN.
  - Lleva su propia CSP: solo se ejecutan el script y los estilos cuya huella SHA-256
    coincide (sin 'unsafe-inline'), y no puede conectarse a ningún servidor.
*/
const RAIZ = new URL('../../../comun/', import.meta.url).href;

async function aBase64(blob) {
  return new Promise((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => mal(r.error);
    r.readAsDataURL(blob);
  });
}
async function traer(ruta, tipo) {
  const resp = await fetch(RAIZ + ruta, { cache: 'force-cache', credentials: 'omit' });
  if (!resp.ok) throw new Error('No se pudo leer ' + ruta);
  return tipo === 'texto' ? resp.text() : resp.blob();
}
async function huella(texto) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  let s = ''; new Uint8Array(d).forEach((b) => { s += String.fromCharCode(b); });
  return "'sha256-" + btoa(s) + "'";
}
function escaparHtml(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// JSON seguro dentro de <script type="application/json">: nada puede cerrar la etiqueta.
function jsonSeguro(v) {
  return JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
// El CSS que page-flip inserta por su cuenta: se autoriza por huella.
function cssDePageFlip(codigo) {
  const m = codigo.match(/\}\("(\.stf__parent[\s\S]*?)"\s*\)/);
  return m ? JSON.parse('"' + m[1] + '"') : '';
}

const ICONOS = {
  mini: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  alejar: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/>',
  primera: '<line x1="6" y1="5" x2="6" y2="19"/><polyline points="17,5 9,12 17,19"/>',
  anterior: '<polyline points="15,5 8,12 15,19"/>',
  siguiente: '<polyline points="9,5 16,12 9,19"/>',
  ultima: '<line x1="18" y1="5" x2="18" y2="19"/><polyline points="7,5 15,12 7,19"/>',
  acercar: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/><line x1="11" y1="8" x2="11" y2="14"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  pantalla: '<polyline points="9,3 3,3 3,9"/><polyline points="15,3 21,3 21,9"/><polyline points="3,15 3,21 9,21"/><polyline points="21,15 21,21 15,21"/>',
  cerrar: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>'
};
const boton = (id, nombre, icono, extra) => `<button type="button" class="tbtn${extra ? ' ' + extra : ''}" id="${id}" aria-label="${nombre}" title="${nombre}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[icono]}</svg></button>`;

function cssVisor(fNoto, fAtkinson, ojos) {
  return [
    `@font-face{font-family:'Noto Sans';font-weight:400;font-display:swap;src:url(${fNoto}) format('woff2')}`,
    `@font-face{font-family:'Atkinson Hyperlegible';font-weight:700;font-display:swap;src:url(${fAtkinson}) format('woff2')}`,
    ':root{--navy-dark:#00204A;--gold:#F2A900;--barra:rgba(6,22,51,.9);--borde:rgba(255,255,255,.18);--icono:#eef3ff;--tenue:#b7c6e3}',
    '*{box-sizing:border-box}html,body{margin:0;height:100%}',
    'body{display:flex;flex-direction:column;font-family:"Noto Sans",system-ui,Arial,sans-serif;background:linear-gradient(160deg,#0a2a63,#05173c);color:var(--icono);overflow:hidden}',
    ':focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    `body::before{content:"";position:fixed;z-index:-1;left:50%;top:50%;width:min(92vw,1100px);aspect-ratio:308/153;transform:translate(-50%,-52%);background:url(${ojos}) center/contain no-repeat;opacity:.06;pointer-events:none}`,
    'body{isolation:isolate}',
    '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}',
    '.cab{display:flex;align-items:center;gap:10px;padding:12px 16px;flex-shrink:0}',
    '.cab img{width:26px;height:auto}',
    '.cab h1{margin:0;font-family:"Atkinson Hyperlegible","Noto Sans",Arial,sans-serif;font-size:.95rem;color:#dce6fb;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.buscador{display:flex;gap:8px;align-items:center;padding:0 16px 10px;flex-wrap:wrap}',
    '.buscador[hidden],.minis[hidden],.fondo[hidden]{display:none}',
    '.buscador input{flex:1 1 200px;min-height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.1);color:#fff;padding:8px 16px;font:inherit}',
    '.btn-claro{min-height:44px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:22px;padding:8px 16px;font:inherit;font-weight:700;cursor:pointer}',
    '.escenario{flex:1;display:flex;overflow:auto;padding:6px 12px 110px}',
    '.marco{margin:auto;flex-shrink:0}',
    '.libro{box-shadow:0 25px 60px rgba(0,0,0,.45);background:#fff}',
    '.pagina{background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid rgba(0,0,0,.08)}',
    '.pagina img{width:100%;height:100%;object-fit:contain;display:block;user-select:none}',
    '.barra{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;background:var(--barra);border:1px solid var(--borde);border-radius:999px;padding:4px 8px;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:calc(100vw - 16px);z-index:20}',
    '.sep{width:1px;align-self:stretch;margin:8px 4px;background:var(--borde)}',
    '.tbtn{background:transparent;border:0;color:var(--icono);width:44px;height:44px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0}',
    '.tbtn:hover{background:rgba(255,255,255,.16)}.tbtn:disabled{opacity:.45;cursor:default}',
    '.tbtn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.tbtn.acento{background:var(--gold);color:var(--navy-dark)}',
    '.caja{display:flex;align-items:center;gap:4px;font-size:.85rem;padding:0 6px;white-space:nowrap}',
    '.caja input{width:44px;min-height:36px;text-align:center;background:rgba(255,255,255,.1);border:1px solid var(--borde);border-radius:6px;color:#fff;font:inherit}',
    '.caja .total{color:var(--tenue)}',
    '.fondo{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:30}',
    '.minis{position:fixed;top:0;bottom:0;left:0;width:170px;max-width:75vw;background:rgba(4,16,38,.97);padding:16px 12px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;z-index:40}',
    '.mini{position:relative;display:block;width:100%;padding:0;border:3px solid transparent;border-radius:6px;overflow:hidden;background:#fff;cursor:pointer}',
    '.mini[aria-current="page"]{border-color:var(--gold)}.mini img{width:100%;display:block}',
    '.mini span{position:absolute;bottom:3px;right:4px;font-size:.72rem;font-weight:700;background:rgba(0,0,0,.7);color:#fff;padding:0 5px;border-radius:3px}',
    '@media (max-width:640px){.barra{width:calc(100vw - 12px);flex-wrap:wrap;justify-content:center;border-radius:22px;padding:4px;gap:0}.sep{display:none}.escenario{padding:6px 6px 150px}}'
  ].join('\n');
}

// Visor del archivo descargado. Se serializa con toString(): no usa nada de este módulo.
function visorAutonomo() {
  'use strict';
  var D = JSON.parse(document.getElementById('datos').textContent);
  var P = D.paginas, T = D.textos, n = P.length;
  var $ = function (id) { return document.getElementById(id); };
  var marco = $('marco'), campo = $('campoPagina'), minis = $('minis'), fondo = $('fondo'), aviso = $('aviso');
  var flip = null, libro = null, zoom = 1, prop = D.proporcion || 1.33;
  function anunciar(t) { aviso.textContent = ''; requestAnimationFrame(function () { aviso.textContent = t; }); }
  function norm(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' '); }
  function tam() {
    var ang = innerWidth < 480;
    var aD = Math.min(innerWidth - (ang ? 16 : 60), 520), hD = Math.min(innerHeight - (ang ? 210 : 170), aD * prop);
    var a = Math.max(200, Math.min(aD, hD / prop)) * zoom;
    return { a: Math.round(a), h: Math.round(a * prop) };
  }
  function actual() { return flip ? Math.min(flip.getCurrentPageIndex(), n - 1) : 0; }
  function construir(i) {
    var t = tam();
    if (flip) { try { flip.destroy(); } catch (e) {} }
    marco.textContent = '';
    libro = document.createElement('div'); libro.className = 'libro';
    libro.style.width = t.a + 'px'; libro.style.height = t.h + 'px';
    P.forEach(function (src, k) {
      var d = document.createElement('div'); d.className = 'pagina';
      var im = document.createElement('img'); im.src = src; im.alt = 'Página ' + (k + 1); im.draggable = false;
      d.appendChild(im); libro.appendChild(d);
    });
    if (n % 2 === 1) { var b = document.createElement('div'); b.className = 'pagina'; b.setAttribute('aria-hidden', 'true'); libro.appendChild(b); }
    marco.appendChild(libro);
    flip = new St.PageFlip(libro, { width: t.a, height: t.h, size: 'fixed', usePortrait: true, showCover: false, maxShadowOpacity: 0.5, mobileScrollSupport: true });
    flip.loadFromHTML(libro.querySelectorAll('.pagina'));
    flip.on('flip', alPasar);
    if (i > 0) flip.turnToPage(Math.min(i, n - 1));
    alPasar();
  }
  function alPasar() {
    var i = actual();
    campo.value = String(i + 1);
    $('bPrimera').disabled = $('bAnterior').disabled = i <= 0;
    var fin = flip.getOrientation() === 'landscape' ? i >= n - 2 + (n % 2) : i >= n - 1;
    $('bUltima').disabled = $('bSiguiente').disabled = fin;
    var ms = minis.querySelectorAll('.mini');
    for (var k = 0; k < ms.length; k++) { if (k === i) ms[k].setAttribute('aria-current', 'page'); else ms[k].removeAttribute('aria-current'); }
    anunciar('Página ' + (i + 1) + ' de ' + n);
  }
  function ir(i) { i = Math.max(0, Math.min(i, n - 1)); try { flip.turnToPage(i); } catch (e) { construir(i); } alPasar(); }
  function cerrarMinis() { minis.hidden = true; fondo.hidden = true; $('bMini').setAttribute('aria-expanded', 'false'); }
  P.forEach(function (src, k) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; b.setAttribute('aria-label', 'Ir a la página ' + (k + 1));
    var im = document.createElement('img'); im.src = src; im.alt = ''; im.loading = 'lazy';
    var s = document.createElement('span'); s.textContent = String(k + 1); s.setAttribute('aria-hidden', 'true');
    b.appendChild(im); b.appendChild(s);
    b.addEventListener('click', function () { ir(k); cerrarMinis(); $('bSiguiente').focus(); });
    minis.appendChild(b);
  });
  $('bMini').addEventListener('click', function () {
    var abrir = minis.hidden; minis.hidden = !abrir; fondo.hidden = !abrir; this.setAttribute('aria-expanded', String(abrir));
    if (abrir) { var a = minis.querySelector('[aria-current="page"]'); if (a) { a.scrollIntoView({ block: 'nearest' }); a.focus(); } }
  });
  fondo.addEventListener('click', cerrarMinis);
  $('bPrimera').addEventListener('click', function () { ir(0); });
  $('bUltima').addEventListener('click', function () { ir(n - 1); });
  $('bAnterior').addEventListener('click', function () { flip.flipPrev(); });
  $('bSiguiente').addEventListener('click', function () { if (!this.disabled) flip.flipNext(); });
  campo.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var v = parseInt(campo.value, 10);
    if (v >= 1 && v <= n) ir(v - 1); else { campo.value = String(actual() + 1); anunciar('Escribe un número entre 1 y ' + n + '.'); }
  });
  var espera = null;
  function rehacer(ms) { clearTimeout(espera); espera = setTimeout(function () { var i = actual(); requestAnimationFrame(function () { requestAnimationFrame(function () { construir(i); }); }); }, ms || 0); }
  $('bAcercar').addEventListener('click', function () { zoom = Math.min(3, +(zoom + 0.3).toFixed(2)); rehacer(0); });
  $('bAlejar').addEventListener('click', function () { zoom = Math.max(0.6, +(zoom - 0.3).toFixed(2)); rehacer(0); });
  addEventListener('resize', function () { rehacer(250); });
  document.addEventListener('fullscreenchange', function () { rehacer(200); });
  $('bPantalla').addEventListener('click', function () {
    if (!document.fullscreenElement) { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); }
    else document.exitFullscreen();
  });
  var bus = $('buscador'), cb = $('campoBuscar');
  $('bBuscar').addEventListener('click', function () { var a = bus.hidden; bus.hidden = !a; this.setAttribute('aria-expanded', String(a)); if (a) cb.focus(); });
  $('bCerrarBuscar').addEventListener('click', function () { bus.hidden = true; $('bBuscar').setAttribute('aria-expanded', 'false'); $('bBuscar').focus(); });
  function buscar() {
    var t = norm(cb.value).trim(); if (!t) return;
    var ini = actual();
    for (var k = 1; k <= n; k++) { var i = (ini + k) % n; if (T[i] && T[i].indexOf(t) !== -1) { ir(i); anunciar('Encontrado en la página ' + (i + 1) + '.'); return; } }
    anunciar('No se encontraron coincidencias.');
  }
  $('bBuscarSig').addEventListener('click', buscar);
  cb.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); buscar(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!minis.hidden) { cerrarMinis(); $('bMini').focus(); return; } if (!bus.hidden) { bus.hidden = true; $('bBuscar').focus(); return; } }
    var tg = e.target; if (tg && tg.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); $('bSiguiente').click(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); flip.flipPrev(); }
    else if (e.key === 'Home') { e.preventDefault(); ir(0); }
    else if (e.key === 'End') { e.preventDefault(); ir(n - 1); }
  });
  $('total').textContent = String(n);
  construir(0);
}

export async function descargarFlipbook({ titulo, paginas, textos }) {
  const [pageflip, noto, atkinson, buho, ojos] = await Promise.all([
    traer('vendor/page-flip.browser.js', 'texto'),
    traer('fonts/noto-sans-latin-400-normal.woff2').then(aBase64),
    traer('fonts/atkinson-hyperlegible-latin-700-normal.woff2').then(aBase64),
    traer('img/logo-bic-utp.svg').then((b) => aBase64(new Blob([b], { type: 'image/svg+xml' }))),
    traer('img/ojos-buho.svg').then((b) => aBase64(new Blob([b], { type: 'image/svg+xml' })))
  ]);
  const imagenes = [];
  for (const p of paginas) imagenes.push(await aBase64(p.blob));

  const css = cssVisor(noto, atkinson, ojos);
  const js = (pageflip + '\n;(' + visorAutonomo.toString() + ')();').replace(/<\/(script)/gi, '<\\/$1');
  const cssPF = cssDePageFlip(pageflip);
  const csp = [
    "default-src 'none'",
    'script-src ' + (await huella(js)),
    // page-flip crea su <style> vacío y luego le pone el texto: se autorizan ambas huellas.
    'style-src ' + (await huella(css)) + (cssPF ? ' ' + (await huella(cssPF)) + ' ' + (await huella('')) : ''),
    'img-src data:', 'font-src data:', "base-uri 'none'", "form-action 'none'", "object-src 'none'"
  ].join('; ');
  const t = escaparHtml(titulo || 'Documento');
  const datos = jsonSeguro({ paginas: imagenes, textos: textos || [], proporcion: paginas[0] ? paginas[0].h / paginas[0].w : 1.33 });

  return [
    '<!DOCTYPE html>', '<html lang="es">', '<head>', '<meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
    '<meta name="referrer" content="no-referrer">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<title>${t}</title>`,
    '<meta name="generator" content="Conversor de PDF a Flipbook · v2.0 · Biblioteca e Información Científica (BIC) · Universidad Tecnológica de Pereira">',
    `<style>${css}</style>`, '</head>', '<body>',
    `<header class="cab"><img src="${buho}" alt="" width="26" height="25"><h1>${t}</h1></header>`,
    '<div class="buscador" id="buscador" hidden><label for="campoBuscar" class="sr">Buscar texto</label><input type="search" id="campoBuscar" placeholder="Buscar texto en el documento" autocomplete="off"><button type="button" class="btn-claro" id="bBuscarSig">Buscar siguiente</button>' + boton('bCerrarBuscar', 'Cerrar búsqueda', 'cerrar') + '</div>',
    '<div class="fondo" id="fondo" hidden></div><nav class="minis" id="minis" aria-label="Miniaturas de las páginas" hidden></nav>',
    '<main class="escenario"><div class="marco" id="marco"></div></main>',
    '<p class="sr" id="aviso" role="status" aria-live="polite"></p>',
    '<div class="barra" role="toolbar" aria-label="Controles del visor">',
    boton('bMini', 'Miniaturas', 'mini').replace('<button', '<button aria-expanded="false" aria-controls="minis"'), '<span class="sep" aria-hidden="true"></span>',
    boton('bAlejar', 'Alejar', 'alejar'), boton('bPrimera', 'Primera página', 'primera'), boton('bAnterior', 'Página anterior', 'anterior'),
    '<span class="caja"><label for="campoPagina" class="sr">Ir a la página</label><input id="campoPagina" type="text" inputmode="numeric" value="1" autocomplete="off"><span aria-hidden="true">/</span><span class="total" id="total">1</span></span>',
    boton('bSiguiente', 'Página siguiente', 'siguiente'), boton('bUltima', 'Última página', 'ultima'), boton('bAcercar', 'Acercar', 'acercar'),
    '<span class="sep" aria-hidden="true"></span>',
    boton('bBuscar', 'Buscar texto', 'buscar').replace('<button', '<button aria-expanded="false" aria-controls="buscador"'), boton('bPantalla', 'Pantalla completa', 'pantalla', 'acento'),
    '</div>',
    `<script type="application/json" id="datos">${datos}</script>`,
    `<script>${js}</script>`,
    '</body>', '</html>'
  ].join('\n');
}

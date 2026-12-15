# Conversor de PDF a Flipbook · Biblioteca Jorge Roa Martínez (UTP)

Herramienta interna de la Biblioteca e Información Científica (BIC) de la Universidad Tecnológica de Pereira. Convierte un PDF en una publicación digital con efecto de pasar página, sin alterar el contenido original. Todo ocurre en el navegador de quien la usa: el PDF no se envía a ningún servidor.

- **Herramienta:** `https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/conversor-flipbook/`
- **Versión:** 2.0 (versión segura) · diciembre de 2026
- **Para quién:** docentes y diseñadores de cursos (Univirtual), Vicerrectoría de Investigaciones, Editorial UTP, grupos de investigación y estudiantes.

## Qué cambió en la versión 2.0

| Antes (v1) | Ahora (v2.0) |
|---|---|
| pdf.js 3.11.174 desde cdnjs, vulnerable a CVE-2024-4367 (un PDF malicioso podía ejecutar código) | pdf.js 6.5.438 alojado en `../comun/vendor/pdfjs-6/`, sin el código afectado, y CSP sin `unsafe-eval` |
| page-flip desde jsDelivr; el flipbook descargado también dependía de jsDelivr | page-flip 2.0.7 alojado en `../comun/vendor/`; el flipbook descargado lo lleva incrustado y abre sin internet |
| Sin CSP; HTML, CSS y JS en un solo archivo | CSP estricta y archivos separados, según los lineamientos del CRIE |
| Solo comprobaba el tipo de archivo que informa el navegador | Verifica la firma `%PDF` del contenido; mensajes claros para PDF dañado o con contraseña |
| Sin límites (250 páginas usaban ~144 MB de memoria de JavaScript) | Límites de 100 MB y 300 páginas; las páginas se guardan como Blob (250 páginas: ~11 MB) |
| «Última página» fallaba con un número impar de páginas | Corregido |
| Búsqueda con ventanas emergentes (`prompt`/`alert`) | Campo de búsqueda en el visor, sin importar tildes ni mayúsculas |
| Fuentes del sistema y búho en línea | Noto Sans y Atkinson Hyperlegible del repositorio, búho oficial y ojos del búho de fondo |

## Estructura

```
conversor-flipbook/
├── index.html            ← solo estructura, CSP estricta
├── README.md
├── descargas/            ← paquete ZIP de la v2.0 y portada (los mismos archivos del registro del Repositorio)
└── assets/
    ├── css/styles.css    ← identidad BIC (navy/dorado, búho, ojos de fondo, Noto/Atkinson), modo oscuro
    └── js/
        ├── app.js        ← carga, validación, conversión, visor, búsqueda, zoom, descargas
        └── exportar.js   ← flipbook descargable (un solo HTML sin conexión, con CSP por huellas)

comun/ (compartido con otras herramientas)
├── fonts/  css/fuentes.css  css/base.css
├── img/logo-bic-utp.svg  ← búho oficial
├── img/ojos-buho.svg     ← ojos y pico del búho oficial (trazos copiados sin cambios), motivo de fondo
└── vendor/
    ├── pdfjs-6/          ← pdf.js 6.5.438 (Apache 2.0): pdf.min.mjs, pdf.worker.min.mjs, cmaps, standard_fonts, iccs, wasm
    ├── page-flip.browser.js  ← page-flip 2.0.7 (MIT)
    └── LICENSE-pdfjs-6.txt  LICENSE-page-flip.txt
```

`comun/vendor/pdf.min.js` (pdf.js 3.11.174) **no se tocó**: lo usa el Renombrador, que ya tiene la mitigación `isEvalSupported: false`.

## Uso

1. Abrir la herramienta y elegir o arrastrar un PDF (hasta 300 páginas y 100 MB).
2. Esperar la barra de progreso; el visor se abre en la misma ventana.
3. Pasar página con los botones, las flechas del teclado, Inicio/Fin o escribiendo el número.
4. Miniaturas, zoom (0,6× a 3×, con nueva nitidez al acercar), búsqueda de texto y pantalla completa.
5. Descargar el PDF original (idéntico) o el flipbook como un único `.html` que se abre con doble clic, sin internet.

## Seguridad

| Medida | Detalle |
|---|---|
| CSP de la herramienta | `default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'` + 2 huellas SHA-256 (el CSS exacto que inserta page-flip y la etiqueta vacía que crea antes); `connect-src 'self'`; `img-src 'self' data: blob:`; sin `unsafe-inline` ni `unsafe-eval`. |
| CSP del flipbook descargado | `default-src 'none'`; solo se ejecutan el script y los estilos con huella SHA-256; imágenes y fuentes solo `data:`; no puede conectarse a ningún servidor. |
| PDF malicioso | pdf.js 6.5.438 (corrige CVE-2024-4367). No se usa el motor de JavaScript de PDF (quickjs no se incluye) ni XFA. Las páginas se dibujan como imágenes: los enlaces y scripts del PDF no se activan. |
| Validación | Firma `%PDF` en los primeros 1 024 bytes, 100 MB, 300 páginas, PDF con contraseña o dañado. |
| Datos | Sin red, cookies ni almacenamiento. El texto del PDF solo se usa para buscar y nunca se inserta como HTML. |

## Requisitos

| Requisito | Cómo se cumple |
|---|---|
| **CRIE**: tipografía | Noto Sans (texto) y Atkinson Hyperlegible (títulos) desde `../comun/fonts/`. |
| **CRIE**: archivos separados | HTML, CSS y JS separados; sin estilos, scripts ni manejadores en línea. |
| **CRIE**: CSP y despliegue | CSP estricta; GitHub Pages, sin compilación. |
| **ISO/IEC 25010** adecuación funcional | Conversión, navegación, miniaturas, zoom, búsqueda, pantalla completa y dos descargas, probadas. |
| eficiencia de desempeño | 60 páginas en 3,8 s; 250 páginas en 11,8 s con ~11 MB de memoria de JavaScript (Chrome, equipo de pruebas). |
| compatibilidad | Chrome, Edge, Firefox y Safari actuales (pdf.js 6 requiere navegadores recientes); escritorio y móvil. |
| capacidad de interacción | Mensajes que dicen qué hacer, teclado completo, anuncios de página para lectores de pantalla. |
| fiabilidad | Rechaza archivos falsos, dañados, con contraseña o demasiado grandes; permite cambiar de PDF a mitad de una conversión. |
| seguridad | Ver la tabla de seguridad. |
| mantenibilidad | Módulos ES, librerías versionadas en `comun/vendor/` con su licencia. |
| flexibilidad | El flipbook descargado funciona sin conexión en cualquier navegador. |
| **Ley 1581 de 2012** y Decreto 1074 de 2015 | Privacidad desde el diseño: el documento no sale del equipo. |
| **Derechos de autor** (Ley 23 de 1982, Decisión Andina 351 de 1993) | La herramienta recuerda usarla solo con obras propias o autorizadas; la obra no se cede a plataformas de terceros. |
| **WCAG 2.2 AA** | 0 violaciones con axe-core en modo claro y oscuro (inicio y visor); foco visible dorado; botones de 44 px; «Saltar al contenido»; sin desplazamiento horizontal a 360 px. |

## Pruebas (15 de diciembre de 2026)

**38 de 38 pruebas correctas** con Google Chrome y Playwright, solo con archivos simulados. Cubren: CSP, fuentes, búho, peticiones externas (ninguna), navegación con número impar de páginas, teclado, miniaturas, zoom, búsqueda con y sin tildes, descargas, flipbook descargado sin conexión, seis archivos que deben rechazarse, PDF con JavaScript incrustado, estrés con 60 y 250 páginas, cambio de PDF a mitad de conversión, 10 cargas seguidas, axe-core en modo claro y oscuro, y móvil a 360 px.

## Para insertarla en otra página

```html
<iframe src="https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/conversor-flipbook/"
        title="Conversor de PDF a Flipbook · Biblioteca Jorge Roa Martínez (UTP)"
        width="100%" height="760" loading="lazy"
        allow="fullscreen"
        sandbox="allow-scripts allow-same-origin allow-downloads allow-popups"></iframe>
```

## Límites conocidos

- Los PDF escaneados no tienen texto: la búsqueda no encuentra nada en ellos.
- El flipbook descargado no incluye pdf.js: con zoom muy alto se ve algo menos nítido que en el visor en línea.
- En vista de dos páginas, si el PDF tiene un número impar de páginas se agrega al final una página en blanco que no se cuenta.

## Licencias de terceros

pdf.js 6.5.438 (Apache 2.0, `comun/vendor/LICENSE-pdfjs-6.txt` y `comun/vendor/pdfjs-6/wasm/LICENSE_*`), page-flip 2.0.7 (MIT, `comun/vendor/LICENSE-page-flip.txt`), Noto Sans y Atkinson Hyperlegible (SIL OFL 1.1, `comun/fonts/`).

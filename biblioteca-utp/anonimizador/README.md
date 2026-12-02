# Antifaz · Anonimizador de datos personales · Biblioteca Jorge Roa Martínez (UTP)

**Antifaz** es la herramienta interna de la Biblioteca e Información Científica (BIC) para quitar o
reemplazar datos personales de **textos**, **tablas (Excel .xlsx y CSV)** e
**imágenes** antes de publicar un trabajo de grado en el Repositorio Institucional.
Acompaña la *Guía de anonimización de datos personales* (Repositorio UTP,
[hdl 11059/17516](https://hdl.handle.net/11059/17516)). La herramienta está registrada
en el Repositorio como aplicativo ([hdl 11059/17518](https://hdl.handle.net/11059/17518)).

- **Herramienta:** `https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/anonimizador/`
- **Versión:** 1.1 · diciembre de 2026
- **Nombre:** «Antifaz» es el nombre para la comunidad académica; «anonimizador de datos» se conserva como descriptor para que la encuentren por búsqueda.

## Qué hace

| Pestaña | Funciones |
|---|---|
| Texto | Reemplaza por códigos consistentes (`PERSONA_1`, `CORREO_1`…): correos, teléfonos (celular y fijo, con o sin +57), cédulas, NIT, T.I., cédula de extranjería y pasaportes, direcciones colombianas (calle, carrera, manzana, apto), tarjetas bancarias (validadas con Luhn), placas de vehículos (con contexto), claves y tokens, enlaces, IP y fechas exactas. Nombres y lugares que escribe el usuario se encuentran con o sin tilde, en mayúsculas o minúsculas, y también el nombre o el apellido sueltos. |
| Tabla | Lee `.xlsx` (con selector de hoja y fechas de Excel), CSV UTF-8, CSV de Windows (ANSI) y celdas pegadas desde Excel. Sugiere por columna: eliminar, codificar (`EST-001`), anonimizar texto libre, rango de edad, solo el año, enmascarar o inicial. Marca datos sensibles y ubicaciones, y avisa si hay menores de edad. |
| Imagen | Bloque negro o pixelado fuerte con mouse, pantalla táctil o teclado. Carga por archivo, arrastrar y soltar o `Ctrl + V`. La imagen resultante no conserva metadatos (GPS, cámara). |

En las tres pestañas se puede copiar o descargar el resultado y, aparte, la **tabla de
códigos privada**.

## Lineamientos del CRIE

| Lineamiento | Cómo se cumple |
|---|---|
| Tipografía | Texto en Noto Sans, títulos en Atkinson Hyperlegible y resultados en Noto Sans Mono, alojadas en `../comun/fonts/`. |
| HTML, CSS y JS separados | `index.html`, `assets/css/styles.css`, `assets/js/app.js`. Sin estilos, scripts ni manejadores en línea. |
| Sin servidores de terceros | JSZip 3.10.1 (lectura de .xlsx) se sirve desde `../comun/vendor/` con su licencia. Ninguna petición fuera del sitio. |
| Seguridad | CSP estricta: `script-src 'self'`, `style-src 'self'`, `connect-src 'none'` (la página no puede enviar datos a ningún servidor), sin `eval`. Sin cookies ni almacenamiento local. |
| Despliegue | GitHub Pages. No necesita servidor ni backend. |
| Identidad | La misma de la Guía de anonimización (hdl 11059/17516): navy plano #00204A, tarjetas #143159, dorado institucional #F2A900 (el de las demás herramientas de la BIC), búho oficial (`../comun/img/logo-bic-utp.svg`, y su recorte sin texto en `assets/img/buho-marca.svg` para la marca de agua y el ícono), etiqueta «Repositorio Institucional · UTP» y marca «Herramienta interna · BIC · UTP». Modo claro y oscuro. |

### Código de inserción para el campus

`allow-downloads` es necesario para que funcionen las descargas dentro del iframe, y
`clipboard-write` para el botón Copiar imagen.

```html
<iframe src="https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/anonimizador/"
        title="Antifaz · Anonimizador de datos personales · Biblioteca Jorge Roa Martínez"
        width="100%" height="1000" loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
        allow="clipboard-write"
        sandbox="allow-scripts allow-same-origin allow-downloads allow-popups"></iframe>
```

## Requisitos y cómo se cumplen

### Calidad del producto (ISO/IEC 25010, familia SQuaRE ISO/IEC 25000)

| Característica | Cómo se atiende |
|---|---|
| Adecuación funcional | 12 tipos de dato detectados en texto; 8 acciones por columna; 2 modos de ocultar en imágenes. Batería de 63 pruebas (ver abajo). |
| Eficiencia de desempeño | Nombres buscados con diccionario palabra por palabra: 100 000 caracteres en menos de 2 s y 5 000 filas con texto libre en menos de 5 s. |
| Compatibilidad | Exporta CSV con BOM y punto y coma (Excel en español) y TSV para pegar. Funciona embebida en iframe. |
| Capacidad de interacción (usabilidad) | Pasos numerados, sugerencias automáticas, ejemplos cargables, mensajes que dicen qué hacer, opciones avanzadas plegadas. |
| Fiabilidad | Lectura robusta de comillas, saltos de línea en celdas y codificaciones; mensajes de error claros para .xls, .ods, HEIC e imágenes de más de 40 MP. |
| Seguridad | CSP estricta, salida escapada (sin inyección HTML), protección contra inyección de fórmulas en CSV, nada sale del navegador. |
| Mantenibilidad | Un solo motor de detección para texto y tablas; patrones declarados en una tabla (`PATTERNS`); código comentado en español. |
| Flexibilidad (portabilidad) | Sitio estático: se aloja en GitHub Pages o en cualquier servidor de la UTP copiando la carpeta y `../comun/`. |

### Funcionales y de negocio

- Seudonimizar trabajos de grado antes del depósito en el Repositorio Institucional.
- Código consistente: la misma persona o dato recibe el mismo código en todo el documento o la tabla.
- En tablas, los nombres de los participantes que aparecen en el texto libre se reemplazan por el código de su fila.
- Tabla de códigos separada, con prefijo `PRIVADO_` en el nombre del archivo.

### Legales y de cumplimiento

- Ley 1581 de 2012 y Decreto 1074 de 2015 (protección de datos personales): datos sensibles (art. 5) y de niñas, niños y adolescentes (art. 7) se señalan en la tabla y en los avisos.
- Advierte que codificar es seudonimizar: la tabla de códigos debe guardarse aparte y destruirse según el consentimiento informado.
- Privacidad desde el diseño: sin red, sin cookies, sin almacenamiento; la imagen exportada no lleva metadatos.

### Accesibilidad e inclusión (WCAG 2.2 AA)

- 0 violaciones con axe-core en las tres pestañas y en modo oscuro.
- Todo se usa con teclado: pestañas con flechas, enlace «Saltar al contenido», recuadro de imagen con flechas, `Mayús` + flechas, `Enter` y `Ctrl + Z`.
- Foco visible con contraste suficiente, objetivos táctiles de 44 px, regiones desplazables enfocables, mensajes anunciados a lectores de pantalla (`role="status"`).
- Lenguaje claro en español; tipografía Atkinson Hyperlegible para baja visión; sin desplazamiento horizontal a 360 px.

### Operativos y de despliegue

- Sin dependencias de compilación ni backend; actualizar = reemplazar archivos en el repositorio.
- Versión visible en el pie de página.
- Respeta `prefers-color-scheme` y `prefers-reduced-motion`.

### Mercado y plataforma

- Navegadores actuales (Chrome, Edge, Firefox, Safari 16.4 o superior) en Windows, macOS, Linux, Android e iOS.
- Formatos de uso real en la UTP: .xlsx, CSV de Excel (UTF-8 y ANSI), PNG, JPG, WebP y capturas pegadas.

## Pruebas (2 de diciembre de 2026)

Prueba automatizada en Chromium (Playwright) con archivos simulados: CSV UTF-8 con
comillas y saltos de línea, CSV de Windows, CSV con fórmulas, libro .xlsx con dos hojas,
fechas, menores de edad y datos sensibles, CSV de 5 000 filas, JPEG con GPS y una
imagen de 4000 × 3000 px. **Resultado: 63 de 63 pruebas correctas.**

## Límites conocidos

- Los nombres y lugares deben escribirse: la herramienta no adivina nombres propios.
- Apodos, cargos únicos, parentescos y otros rasgos indirectos se revisan a mano.
- No lee archivos .xls (antiguo), .ods ni fotos HEIC: se piden como .xlsx, CSV o JPG.
- No detecta rostros automáticamente en las imágenes.

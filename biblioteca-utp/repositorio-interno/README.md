# Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP)

Portal del repositorio interno de la Biblioteca e Información Científica (BIC), organizado según las Tablas de Retención Documental de la oficina 124000. Reemplazará la carpeta de Google Drive «Repositorio interno Sistema de Bibliotecas Jorge Roa Martínez».

- **Herramienta (versión preliminar):** `https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/repositorio-interno/`
- **Estado:** versión 0.1.0-preliminar (16/12/2026). **Solo estructura**: no contiene documentos ni se conecta a ningún servidor.

## Arquitectura prevista

| Capa | Qué hace | Dónde vive |
|---|---|---|
| Interfaz | Esta carpeta: HTML, CSS y JS separados, lineamientos del CRIE | GitHub Pages |
| Servicio | API en Python: sesión con cuenta @utp.edu.co, permisos, fichas y bitácora | Servidor de la UTP (pendiente de confirmar con el CRIE) |
| Almacenamiento | Base de datos de fichas y carpeta protegida con los archivos | Servidor de la UTP, con copias de seguridad |

**Los documentos nunca se alojan en GitHub**, porque es público. Esta carpeta solo contiene la interfaz.

## Archivos

| Archivo | Contenido |
|---|---|
| `index.html` | Estructura de la página: Inicio, Explorar por TRD, Buscar, Cargar documento, Ficha, Bitácora, Reportes y Administración |
| `estilos.css` | Identidad visual BIC (navy, dorado, búho oficial y ojos del búho de fondo), modo claro y oscuro |
| `app.js` | Navegación, vista previa por rol, validación de la ficha. Sin red ni almacenamiento |
| `datos-estructura.js` | Cuadro de clasificación (18 subseries del Drive), niveles de acceso, campos de la ficha y roles |

Reutiliza `../comun/` (fuentes Noto Sans, Atkinson Hyperlegible y Noto Sans Mono, búho oficial) y los tipos documentales de `../renombrador/datos-trd.js`.

## Lineamientos del CRIE y seguridad

- Fuentes alojadas en el repositorio; sin Google Fonts ni CDN.
- HTML, CSS y JS separados; sin estilos ni scripts en línea.
- CSP estricta: `script-src 'self'`, `style-src 'self'`, `connect-src 'none'` (no hay backend todavía).
- Sin cookies ni almacenamiento local.

Código de inserción:

```html
<iframe src="https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/repositorio-interno/" title="Repositorio interno · BIC UTP" width="100%" height="900" loading="lazy" style="border:0"></iframe>
```

## Pruebas (16/12/2026)

26 de 26 pruebas correctas en Chromium (Playwright): carga sin errores de consola ni CSP, ninguna petición externa, fuentes del CRIE cargadas, las ocho vistas, explorador, validación de la ficha, vista previa por rol, navegación con teclado, sin almacenamiento, axe-core WCAG 2.2 AA sin violaciones en modo claro y oscuro, y sin desplazamiento horizontal a 360 px.

## Pendiente

- Confirmar con el CRIE el servidor para el servicio y el almacenamiento.
- Confirmar los nombres de los grupos 124000.01 a 124000.07 con la TRD vigente.
- Definir usuarios, roles y series asignadas.
- Conectar el renombrador al formulario de carga.

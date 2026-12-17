# Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP)

Portal del repositorio interno de la Biblioteca e Información Científica (BIC), organizado según las Tablas de Retención Documental de la oficina 124000. Reemplazará la carpeta de Google Drive «Repositorio interno Sistema de Bibliotecas Jorge Roa Martínez».

- **Herramienta (versión preliminar):** `https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/repositorio-interno/`
- **Estado:** versión 0.5.0-prueba (16/12/2026). **Solo estructura**: no contiene documentos ni se conecta a ningún servidor.

## Cómo funciona (versión de prueba 0.5)

1. **Cuadro de inicio de sesión** al abrir la página: correo @utp.edu.co (en la versión real se confirma con la cuenta de Google de la UTP). Nada del contenido se ve antes de entrar.
2. **Portada** con banner al estilo del sitio de la biblioteca, botones circulares de acceso rápido y las **tarjetas de los 8 equipos de trabajo**, más las otras carpetas.
3. **Acceso por carpeta:** entrar con el correo solo abre la portada. Si alguien abre un equipo al que no está autorizado, aparece una figura animada (un candado que se ríe y una mano que dice «no») con la nota «Acceso no permitido. Solicita el acceso al administrador del repositorio».
4. **Usuarios autorizados (versión de prueba):** solo entran los correos de la lista `usuariosPrueba` (en `datos-estructura.js`), guardados como huella SHA-256, sin el correo en texto. Cada usuario tiene un perfil y sus carpetas permitidas: el administrador abre todo; el usuario de prueba de acceso (perfil «Equipo de la biblioteca») abre Brigadas, Redes sociales, Píldoras del conocimiento y Códigos QR, y tiene restringidos SEBIC, Estilos de citación, Identidad digital en la web y Cultura y entretenimiento. Un correo @utp.edu.co que no está en la lista no entra y se le pide solicitar acceso al administrador.
5. Lenguaje sencillo para cualquier usuario; los datos de gestión documental (retención y disposición final) quedan en «opciones avanzadas» y los calcula el sistema.

En la vista previa, el acceso por carpeta se simula con esa lista, y cualquiera que lea el código podría saltarlo. En la versión real lo decide el servidor: ocultar algo en la interfaz no es seguridad. Los integrantes de cada equipo no se publican en esta página; vendrán del servidor.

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
| `estilos.css` | Identidad visual BIC (navy, dorado, búho oficial y ojos del búho de fondo), banner, botones circulares, animación de acceso no permitido (respeta «reducir movimiento»), modo claro y oscuro |
| `img/banner-sala-1.jpg` a `img/banner-sala-4.jpg` | Fotos originales de cuatro salas de la Biblioteca Jorge Roa Martínez (carpeta «Fotos ruta virtual Roa»: IMG_0088, IMG_0084, IMG_0100, IMG_0087), recortadas a 1800 × 665, sin metadatos EXIF y sin personas reconocibles; se muestran en un carrusel con pausa (WCAG 2.2.2) que no se mueve si el usuario pidió reducir el movimiento |
| `app.js` | Inicio de sesión, navegación, acceso por carpeta, vista previa por perfil y revisión de la ficha. Sin red ni almacenamiento |
| `datos-estructura.js` | 18 carpetas del Drive con descripción sencilla, 8 equipos, quién puede ver cada documento, datos de la ficha, perfiles y acceso simulado |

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

## Pruebas (16/12/2026, versión 0.2)

48 de 48 pruebas correctas en Chromium (Playwright): carga sin errores de consola ni CSP, ninguna petición externa, fuentes del CRIE, cuadro de sesión al entrar (foco en el correo, Escape no lo salta, rechaza correos que no son de la UTP y correos UTP no autorizados), usuario de prueba con 4 equipos abiertos y 4 restringidos, contenido oculto antes de entrar, 8 tarjetas de equipos, botones circulares por perfil, acceso no permitido con la figura animada, subir desde un equipo con su carpeta preseleccionada, revisión de la ficha, cerrar sesión, sin almacenamiento, axe-core WCAG 2.2 AA sin violaciones (modo claro y oscuro, incluidos los cuadros de diálogo) y sin desplazamiento horizontal a 360 px.

## Pendiente

- Confirmar con el CRIE el servidor para el servicio y el almacenamiento.
- Confirmar los nombres de los grupos 124000.01 a 124000.07 con la TRD vigente.
- Definir usuarios, roles y series asignadas.
- Conectar el renombrador al formulario de carga.
- Confirmar las descripciones de las carpetas (son una propuesta) y reemplazar la ilustración del banner por la foto oficial si se desea.

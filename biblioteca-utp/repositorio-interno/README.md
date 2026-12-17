# Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP)

Portal del repositorio interno de la Biblioteca e Información Científica (BIC), organizado según las Tablas de Retención Documental (TRD) de la oficina 124000. Reemplazará la carpeta de Google Drive «Repositorio interno Sistema de Bibliotecas Jorge Roa Martínez» (actividad 25 del Plan de trabajo 2027 del Repositorio Institucional).

- **Herramienta (versión de prueba):** `https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/repositorio-interno/`
- **Estado:** versión 0.5.1-prueba (16/12/2026). **Solo interfaz**: no contiene documentos ni se conecta a ningún servidor.
- **Responsable:** Profesional Administrador del Repositorio Institucional, BIC, UTP.

## 1. Qué problema resuelve y para quién

| | |
|---|---|
| **Problema** | Los documentos de trabajo de la biblioteca están en una carpeta de Google Drive sin control de acceso por equipo, sin ficha descriptiva, sin registro de uso y sin relación con la TRD. |
| **Usuarios** | Personal de la BIC (equipos de trabajo), administrador del repositorio, auditoría y control interno. Lenguaje sencillo para cualquier usuario, no solo especialistas en archivo. |
| **Resultado esperado** | Un portal embebido en el sitio de la biblioteca donde cada persona entra con su correo institucional, ve solo las carpetas autorizadas y sube documentos con una ficha mínima. El sistema asigna la retención y la disposición final según la TRD. |

## 2. Cómo funciona (versión de prueba 0.5)

1. **Ingreso:** al abrir la página aparece el cuadro «Ingresa con tu correo institucional UTP». No se ve nada del contenido antes de entrar, y el cuadro no se cierra con Escape.
2. **Usuarios autorizados:** solo entran los correos de la lista `usuariosPrueba` (en `datos-estructura.js`), guardados como huella SHA-256, nunca en texto. Un correo @utp.edu.co que no está en la lista recibe el mensaje «Tu correo no tiene acceso al repositorio interno. Solicita el acceso al administrador del repositorio».

   | Usuario de prueba | Perfil | Equipos abiertos | Equipos restringidos |
   |---|---|---|---|
   | Administrador | Administrador | Todos | Ninguno |
   | Usuario de prueba de acceso | Equipo de la biblioteca | Brigadas, Redes sociales, Píldoras del conocimiento, Códigos QR | SEBIC, Estilos de citación, Identidad digital en la web, Cultura y entretenimiento |

3. **Portada:** carrusel con fotos de cuatro salas de la biblioteca, botones circulares de acceso rápido, las **tarjetas de los 8 equipos de trabajo** (cada una indica «Tienes acceso» o «Sin acceso») y las otras 10 carpetas de la TRD.
4. **Acceso no permitido:** si alguien abre un equipo que no le corresponde, aparece un candado animado que se ríe, con la nota «Acceso no permitido. Solicita el acceso al administrador del repositorio».
5. **Menú:** Equipos, Buscar, Todas las carpetas, Subir documento, Historial, Informes, Configuración y Ayuda. Las opciones de subir, historial, informes y configuración se muestran según el perfil.
6. **Subir documento:** ficha sencilla (tipo, título, fecha, dependencia, nivel de acceso). Los datos de gestión documental (retención y disposición final) quedan en «opciones avanzadas» y los calcula el sistema.

> **Importante:** en esta versión de prueba la lista de autorizados y los permisos viven en el navegador, y cualquiera con conocimientos técnicos podría saltarlos. Sirven para mostrar el funcionamiento. En la versión real los decide el servidor de la UTP: ocultar algo en la interfaz no es seguridad. Los integrantes de cada equipo no se publican; vendrán del servidor.

## 3. Arquitectura prevista

| Capa | Qué hace | Dónde vive |
|---|---|---|
| Interfaz | Esta carpeta: HTML, CSS y JS separados, lineamientos del CRIE | GitHub Pages, embebida por iframe en el sitio de la biblioteca |
| Servicio | API en Python: inicio de sesión con la cuenta institucional @utp.edu.co, perfiles y permisos por carpeta, fichas, **registro de uso** | Servidor de la UTP (pendiente de confirmar con el CRIE) |
| Almacenamiento | Base de datos de fichas y carpeta protegida con los archivos | Servidor de la UTP, con copias de seguridad |

**Los documentos nunca se alojan en GitHub**, porque es público. Esta carpeta solo contiene la interfaz.

### Registro de uso (versión real)

El servidor guardará, sin que el navegador pueda borrarlo: quién (correo confirmado), cuándo, qué hizo (ingreso, salida, consulta, carga, descarga, eliminación, cambio de permisos), sobre qué carpeta o documento, resultado (**permitido o denegado**, lo que incluye los intentos de entrar a equipos no autorizados), dirección IP y navegador. Lo consultan el Administrador y el perfil Auditoría en Historial e Informes, con un informe de accesos denegados y una alerta por intentos repetidos. Responde al requisito de trazabilidad del modelo SGDEA del AGN y a la responsabilidad demostrada de la Ley 1581 de 2012. Su tiempo de conservación debe definirse en la TRD.

## 4. Archivos

| Archivo | Tamaño | Contenido |
|---|---|---|
| `index.html` | 22 KB | Estructura: cuadro de ingreso, aviso de acceso no permitido, banner en carrusel, portada con equipos, vistas del menú |
| `estilos.css` | 18 KB | Identidad visual BIC (navy, dorado, búho oficial), banner y carrusel, botones circulares, candado animado, modo claro y oscuro, respeta «reducir movimiento» |
| `app.js` | 17 KB | Ingreso con lista de autorizados, navegación, acceso por carpeta, carrusel con pausa y descarga diferida de fotos, revisión de la ficha. Sin red ni almacenamiento |
| `datos-estructura.js` | 7 KB | 18 carpetas del Drive con descripción sencilla, 8 equipos, niveles de acceso, datos de la ficha, perfiles, usuarios de prueba |
| `pruebas/` | — | Pruebas automáticas (Playwright y axe-core) y medición de desempeño, con sus resultados |
| `img/banner-sala-1.jpg` a `img/banner-sala-4.jpg` | 120–200 KB c/u | Fotos originales de cuatro salas de la Biblioteca Jorge Roa Martínez (carpeta Drive «Fotos ruta virtual Roa»: IMG_0088, IMG_0084, IMG_0100, IMG_0087). Recortadas a 1800 × 665 px, sin metadatos EXIF, sin personas reconocibles y sin polisombras |

Reutiliza `../comun/` (fuentes, búho oficial, estilos base) y los tipos documentales de `../renombrador/datos-trd.js`.

## 5. Lineamientos del CRIE

| Lineamiento | Cómo se cumple |
|---|---|
| Tipografía | Texto en Noto Sans, títulos en Atkinson Hyperlegible, código en Noto Sans Mono, alojadas en `../comun/fonts/`. Sin Google Fonts ni CDN |
| Código separado | HTML, CSS y JS en archivos separados; sin estilos, scripts ni manejadores en línea |
| CSP estricta | `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'` |
| Despliegue | GitHub Pages, sin compilación |
| Inserción | Código de iframe abajo |

```html
<iframe src="https://mauriciocantor-rgb.github.io/Flip/biblioteca-utp/repositorio-interno/" title="Repositorio interno · BIC UTP" width="100%" height="900" loading="lazy" style="border:0"></iframe>
```

## 6. Calidad del producto: ISO/IEC 25010:2023

| Característica | Cómo se cumple en la versión de prueba | Evidencia | Pendiente para la versión real |
|---|---|---|---|
| **Adecuación funcional** | Las 18 carpetas del Drive y los 8 equipos están representados; ingreso, acceso por carpeta, búsqueda, carga con ficha, historial, informes y configuración tienen su vista | Pruebas de cada vista y de la ficha (sección 8) | Funciones reales de carga, búsqueda y registro en el servidor |
| **Eficiencia de desempeño** | Sin bibliotecas externas; fotos comprimidas (sin EXIF); solo se descarga la foto visible del carrusel y la siguiente | Mediciones de la sección 7 | Medir tiempos de la API con documentos reales |
| **Compatibilidad** | HTML, CSS y JS estándar, sin compilación; funciona embebida por iframe y en navegadores actuales de escritorio y celular | Pruebas en Chromium a 1280 px y 360 px | Probar en Firefox y Safari y en el sitio de la biblioteca |
| **Capacidad de interacción** (usabilidad y accesibilidad) | Lenguaje sencillo; WCAG 2.2 AA: enlace «Saltar al contenido», todo operable con teclado, foco visible, objetivos táctiles de 44 px, mensajes con `role="status"`, carrusel con pausa (2.2.2), modo oscuro, sin desplazamiento horizontal a 360 px | axe-core sin violaciones en modo claro y oscuro; prueba solo con teclado | Prueba con usuarios de la BIC |
| **Fiabilidad** | Sin dependencias de red: no hay fallos por servicios caídos; validación de correo y de la ficha con mensajes que dicen qué hacer | Pruebas de correo inválido, correo no autorizado y ficha incompleta | Copias de seguridad y recuperación en el servidor |
| **Seguridad** | CSP estricta; sin cookies ni almacenamiento; correos solo como huella SHA-256; ningún documento en GitHub | Pruebas: ninguna petición externa, sin almacenamiento, correos ausentes del código | Inicio de sesión institucional, permisos y **registro de uso** en el servidor (la lista del navegador se puede saltar) |
| **Mantenibilidad** | Datos (carpetas, equipos, perfiles, usuarios) separados de la lógica en `datos-estructura.js`; código comentado en español; un commit por cambio | Historial de GitHub | Pruebas automáticas de la API |
| **Flexibilidad** | Agregar una carpeta, un equipo o un usuario es editar una línea de datos; la interfaz se adapta a cualquier ancho | Prueba a 360 px | Conectar el renombrador al formulario de carga |
| **Protección** (*safety*) | No modifica ni borra nada; no hay acciones irreversibles en la versión de prueba | — | Confirmación antes de eliminar y papelera recuperable |

## 7. Desempeño medido (16/12/2026)

Mediana de 5 cargas en Chromium sin caché (`pruebas/desempeno.py`; resultados en `pruebas/desempeno.json`):

| Medida | Red local | 4G lenta (1,6 Mb/s, 150 ms) |
|---|---|---|
| Página lista (DOMContentLoaded) | 90 ms | 0,94 s |
| Cuadro de ingreso visible | 0,12 s | 1,0 s |
| Carga completa | 94 ms | 2,2 s (antes de la descarga diferida: 4,5 s) |
| Ingresar y ver los equipos | 83 ms | 76 ms |
| Cambiar de vista | 48 ms | 30 ms |
| Datos transferidos al abrir | 501 KB | 501 KB (antes: 839 KB) |

## 8. Pruebas (16/12/2026, versión 0.5.1)

**50 de 50 pruebas correctas** en Chromium con Playwright y axe-core (`pruebas/probar.py`; resultados en `pruebas/resultados.json`). Para ejecutarlas, los correos de prueba se pasan por variables de entorno y no se publican:

```
RI_CORREO_ADMIN=… RI_CORREO_LECTOR=… RI_AXE=ruta/axe.min.js python3 pruebas/probar.py
```

Cubren:

- Carga sin errores de consola ni CSP, ninguna petición externa, fuentes del CRIE cargadas.
- Cuadro de ingreso al abrir: foco en el correo, Escape no lo salta, contenido oculto antes de entrar.
- Rechaza correos que no son de la UTP y correos UTP no autorizados.
- Administrador: saludo, perfil, 8 equipos, 6 botones circulares, 10 carpetas generales, entra a cualquier equipo.
- Usuario de prueba de acceso: perfil «Equipo de la biblioteca», 4 equipos abiertos y 4 restringidos, candado animado al abrir uno restringido, sin opciones de subir ni configurar.
- Subir desde un equipo con su carpeta preseleccionada; revisión de la ficha incompleta y completa.
- Todas las vistas del menú; cerrar sesión vuelve al cuadro de ingreso.
- Sin almacenamiento local ni cookies; los correos autorizados no aparecen en el código.
- Carrusel: las fotos 3 y 4 no se descargan al abrir.
- Solo con teclado: ingresar y abrir un equipo.
- axe-core WCAG 2.2 AA sin violaciones en todas las vistas y cuadros de diálogo, en modo claro y oscuro.
- Sin desplazamiento horizontal a 360 px.

## 9. Datos personales (Ley 1581 de 2012 y Decreto 1074 de 2015)

- **Versión de prueba:** no recoge, envía ni guarda datos. El correo escrito se compara en el navegador contra huellas SHA-256 y se descarta al cerrar.
- **Fotos:** sin personas reconocibles; la persona que pasaba a lo lejos en IMG_0088 quedó fuera del recorte. Falta confirmar con el autor de las fotos o con comunicaciones que se pueden publicar.
- **Versión real:** tratará correos institucionales y el registro de uso. Necesita aviso de privacidad, finalidad declarada (control de acceso y trazabilidad documental), tiempo de conservación definido en la TRD y acceso al registro solo para Administrador y Auditoría.

## 10. Licencias de terceros

- Noto Sans, Noto Sans Mono y Atkinson Hyperlegible: SIL Open Font License 1.1 (`../comun/fonts/OFL-*.txt`).
- Búho oficial de la Biblioteca Jorge Roa Martínez: uso institucional de la UTP.
- Fotos de las salas: propiedad de la UTP (carpeta «Fotos ruta virtual Roa»).

## 11. Límites conocidos y pendientes

- La lista de usuarios y los permisos están en el navegador: no son seguridad real.
- No hay registro de uso hasta que exista el servidor.
- Confirmar con el CRIE el servidor para el servicio y el almacenamiento.
- Confirmar los nombres de los grupos 124000.01 a 124000.07 y las descripciones de las carpetas con la TRD vigente.
- Definir usuarios, perfiles y carpetas asignadas reales.
- Conectar el renombrador al formulario de carga.
- Confirmar el permiso de uso de las fotos.

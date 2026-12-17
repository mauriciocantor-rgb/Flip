/* Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP)
   Estructura de carpetas y modelo de datos. Solo estructura: no contiene documentos.

   Fuente: carpetas de primer nivel del Drive «Repositorio interno Sistema de Bibliotecas
   Jorge Roa Martínez», codificadas a partir de las Tablas de Retención Documental (TRD)
   de la oficina 124000 (consulta del 16 de diciembre de 2026). Los nombres de los grupos
   (01 a 07) están pendientes de confirmar con la TRD vigente. */
window.RI_ESTRUCTURA = {
  version: "0.5.1-prueba",
  fecha: "16/12/2026",
  contacto: "biblioteca@utp.edu.co",
  dominio: "utp.edu.co",

  /* Carpetas: [código TRD, nombre visible, descripción sencilla] */
  cuadro: [
    { grupo: "124000.01", subseries: [
      ["124000.01.01", "Cronograma general", "Planeación y calendario de actividades de la biblioteca."],
      ["124000.01.02", "Propuestas varias", "Propuestas y proyectos presentados por el equipo."] ] },
    { grupo: "124000.02", subseries: [
      ["124000.02.01", "Procedimientos", "Procedimientos, formatos e instructivos del sistema de calidad."] ] },
    { grupo: "124000.03", subseries: [
      ["124000.03.01", "Estilos de citación", "Guías y material sobre normas de citación (APA, Vancouver y otras)."],
      ["124000.03.02", "Píldoras de conocimiento", "Material breve de formación para usuarios."],
      ["124000.03.03", "Brigadas por facultad", "Actividades de la biblioteca en las facultades."],
      ["124000.03.04", "Gamificación", "Juegos y actividades para la formación de usuarios."] ] },
    { grupo: "124000.04", subseries: [
      ["124000.04.01", "Referencia", "Servicio de referencia y atención a usuarios."],
      ["124000.04.02", "SEBIC", "Servicio especializado de búsqueda de información científica."],
      ["124000.04.03", "Bibliometría", "Informes y análisis de producción científica."],
      ["124000.04.04", "Repositorio Institucional", "Gestión del Repositorio Institucional: informes, planes y licencias."],
      ["124000.04.05", "Estadísticas", "Estadísticas de uso de los servicios."] ] },
    { grupo: "124000.05", subseries: [
      ["124000.05.01", "Desarrollo de colecciones", "Selección, compra, canje y descarte de material."] ] },
    { grupo: "124000.06", subseries: [
      ["124000.06.01", "Redes sociales", "Piezas y publicaciones de las redes de la biblioteca."],
      ["124000.06.02", "Identidad digital y web", "Contenidos del sitio web e identidad visual."],
      ["124000.06.03", "Códigos QR", "Códigos QR de servicios y espacios."],
      ["124000.06.04", "Testimonios y reconocimientos", "Testimonios de usuarios y reconocimientos recibidos."] ] },
    { grupo: "124000.07", subseries: [
      ["124000.07.01", "Cultura y entretenimiento", "Actividades culturales y de bienestar."] ] }
  ],

  /* Equipos de trabajo de la BIC (fuente: «Integrantes_equipos.pdf» del Drive).
     Solo el nombre del equipo y su carpeta: los integrantes NO se publican aquí;
     vendrán del servidor de la UTP con la sesión institucional.
     [código de la carpeta, nombre del equipo, icono] */
  equipos: [
    ["124000.03.03", "Brigadas por facultad", "🎓"],
    ["124000.06.01", "Redes sociales", "📣"],
    ["124000.06.02", "Identidad digital en la web", "🌐"],
    ["124000.07.01", "Cultura y entretenimiento", "🎭"],
    ["124000.03.02", "Píldoras del conocimiento", "💡"],
    ["124000.04.02", "SEBIC", "🔬"],
    ["124000.03.01", "Estilos de citación", "📝"],
    ["124000.06.03", "Códigos QR", "🔳"]
  ],

  /* Quién puede ver un documento: [id, opción visible, explicación] */
  niveles: [
    ["interno", "Todo el equipo de la biblioteca", "Cualquier persona de la BIC que entre con su cuenta institucional."],
    ["restringido", "Solo los responsables de la carpeta", "Quienes administran esa carpeta y la dirección."],
    ["reservado", "Confidencial", "Tiene datos personales o información delicada. Solo la dirección y el administrador."]
  ],

  disposicion: ["Conservar siempre", "Eliminar al vencer el plazo", "Conservar una muestra", "Digitalizar"],

  /* Datos de cada documento: [nombre sencillo, para qué sirve, quién lo llena] */
  ficha: [
    ["Carpeta", "Dónde se guarda el documento.", "Tú"],
    ["Tipo de documento", "Acta, informe, memorando, licencia y otros.", "Tú"],
    ["Nombre del documento", "Un título que diga de qué trata.", "Tú"],
    ["Fecha del documento", "Cuándo se elaboró.", "Tú"],
    ["Quién lo produjo", "Persona o dependencia que lo elaboró.", "Tú"],
    ["Quién puede verlo", "Todo el equipo, solo responsables o confidencial.", "Tú"],
    ["Palabras clave", "Palabras que ayudan a encontrarlo.", "Tú (opcional)"],
    ["Nombre del archivo", "Se pone solo, con la nomenclatura de la biblioteca.", "El sistema"],
    ["Tiempo que se guarda", "Se calcula según las Tablas de Retención Documental.", "El sistema"],
    ["Qué pasa al final", "Conservar, eliminar o digitalizar, según las tablas.", "El sistema"],
    ["Versión", "Número de versión si el documento cambia.", "El sistema"],
    ["Quién lo subió y cuándo", "Usuario y fecha de la carga.", "El sistema"],
    ["Huella de seguridad", "Código que demuestra que el archivo no se alteró.", "El sistema"]
  ],

  /* Versión de prueba: solo entran los correos de esta lista. Cada correo se guarda como
     su huella SHA-256 (no se publica en texto). «acceso» son las carpetas que puede abrir
     ("*" = todas). En la versión real, el servidor de la UTP confirma la identidad con el
     inicio de sesión institucional y decide perfiles y carpetas. */
  usuariosPrueba: [
    { huella: "1f6f0f06b122e88adbcf2eda6a43044ed20b74bc6748175834372a2734839d02", nombre: "Mauricio", rol: "admin", acceso: "*" },
    { huella: "b8a47624d12fe5a18270d4bdf1adb67888ca9a5947bac05e2e12066f2e3c6d5e", nombre: "Richard", rol: "lector",
      acceso: ["124000.03.03", "124000.06.01", "124000.03.02", "124000.06.03"] }
  ],

  /* SIMULACIÓN para la vista previa: carpetas autorizadas por perfil. En la versión real
     las asigna el administrador persona por persona y las comprueba el servidor. */
  accesoSimulado: {
    admin: "*",
    editor: ["124000.04.02", "124000.03.01"],
    lector: ["124000.03.03", "124000.03.02", "124000.07.01"],
    auditor: "*"
  },

  roles: [
    { id: "admin", nombre: "Administrador", desc: "Configura el repositorio, las carpetas y los permisos.",
      permisos: { ver: true, buscar: true, cargar: true, bitacora: true, reportes: true, administrar: true } },
    { id: "editor", nombre: "Responsable de carpeta", desc: "Sube y actualiza documentos en sus carpetas.",
      permisos: { ver: true, buscar: true, cargar: true, bitacora: false, reportes: false, administrar: false } },
    { id: "lector", nombre: "Equipo de la biblioteca", desc: "Consulta y descarga documentos.",
      permisos: { ver: true, buscar: true, cargar: false, bitacora: false, reportes: false, administrar: false } },
    { id: "auditor", nombre: "Auditoría", desc: "Consulta documentos, historial e informes.",
      permisos: { ver: true, buscar: true, cargar: false, bitacora: true, reportes: true, administrar: false } }
  ],

  permisosEtiquetas: [
    ["ver", "Ver carpetas"], ["buscar", "Buscar"], ["cargar", "Subir documentos"],
    ["bitacora", "Ver historial"], ["reportes", "Ver informes"], ["administrar", "Configurar"]
  ]
};

/* Repositorio interno · Sistema de Bibliotecas Jorge Roa Martínez (UTP)
   Estructura de clasificación y modelo de datos. Solo estructura: no contiene documentos.

   Fuente del cuadro: carpetas de primer nivel del Drive «Repositorio interno Sistema de
   Bibliotecas Jorge Roa Martínez», codificadas a partir de las Tablas de Retención
   Documental de la oficina 124000 (consulta del 16 de diciembre de 2026). Los nombres
   de grupo (01 a 07) están pendientes de confirmar con la TRD vigente. */
window.RI_ESTRUCTURA = {
  version: "0.1.0-preliminar",
  fecha: "16/12/2026",
  oficina: ["124000", "Biblioteca e Información Científica (BIC)"],

  cuadro: [
    { grupo: "124000.01", subseries: [
      ["124000.01.01", "Cronograma general"],
      ["124000.01.02", "Propuestas varios"] ] },
    { grupo: "124000.02", subseries: [
      ["124000.02.01", "Procedimientos"] ] },
    { grupo: "124000.03", subseries: [
      ["124000.03.01", "Estilos de citación"],
      ["124000.03.02", "Píldoras de conocimiento"],
      ["124000.03.03", "Brigadas por facultad"],
      ["124000.03.04", "Gamificación"] ] },
    { grupo: "124000.04", subseries: [
      ["124000.04.01", "Referencia"],
      ["124000.04.02", "SEBIC"],
      ["124000.04.03", "Bibliometría"],
      ["124000.04.04", "Repositorio Institucional"],
      ["124000.04.05", "Estadísticas"] ] },
    { grupo: "124000.05", subseries: [
      ["124000.05.01", "Desarrollo de colecciones"] ] },
    { grupo: "124000.06", subseries: [
      ["124000.06.01", "Redes sociales"],
      ["124000.06.02", "Identidad digital y web"],
      ["124000.06.03", "Códigos QR"],
      ["124000.06.04", "Testimonios y reconocimientos"] ] },
    { grupo: "124000.07", subseries: [
      ["124000.07.01", "Cultura y entretenimiento"] ] }
  ],

  niveles: [
    ["interno", "Interno", "Todo el personal de la BIC con sesión institucional."],
    ["restringido", "Restringido", "Solo los editores de la serie y la dirección."],
    ["reservado", "Reservado", "Contiene datos personales o información clasificada; solo administración y dirección."]
  ],

  disposicion: ["Conservación total", "Eliminación", "Selección", "Microfilmación o digitalización"],

  ficha: [
    ["Código de clasificación", "Serie o subserie TRD (por ejemplo, 124000.04.04).", "Obligatorio"],
    ["Tipo documental", "Tipología de la TRD de la oficina 124000.", "Obligatorio"],
    ["Título", "Nombre descriptivo del documento.", "Obligatorio"],
    ["Fecha del documento", "Fecha de producción (AAAA-MM-DD).", "Obligatorio"],
    ["Dependencia o autor", "Quien produce el documento.", "Obligatorio"],
    ["Nombre del archivo", "Lo propone el renombrador según la nomenclatura de la BIC.", "Automático"],
    ["Nivel de acceso", "Interno, restringido o reservado.", "Obligatorio"],
    ["Tiempo de retención", "Años en archivo de gestión y central, según la TRD.", "Obligatorio"],
    ["Disposición final", "Conservación total, eliminación, selección o digitalización.", "Obligatorio"],
    ["Palabras clave", "Términos para la búsqueda.", "Opcional"],
    ["Versión", "Número de versión del documento.", "Automático"],
    ["Suma de comprobación", "Huella SHA-256 que demuestra que el archivo no cambió.", "Automático"],
    ["Cargado por y fecha de carga", "Usuario institucional y fecha y hora del registro.", "Automático"]
  ],

  roles: [
    { id: "admin", nombre: "Administrador", desc: "Gestiona usuarios, roles, cuadro de clasificación y configuración.",
      permisos: { ver: true, buscar: true, cargar: true, bitacora: true, reportes: true, administrar: true } },
    { id: "editor", nombre: "Editor por serie", desc: "Carga y actualiza documentos en las series que tiene asignadas.",
      permisos: { ver: true, buscar: true, cargar: true, bitacora: false, reportes: false, administrar: false } },
    { id: "lector", nombre: "Lector BIC", desc: "Consulta y descarga documentos de nivel interno.",
      permisos: { ver: true, buscar: true, cargar: false, bitacora: false, reportes: false, administrar: false } },
    { id: "auditor", nombre: "Consulta para auditoría", desc: "Solo lectura de documentos, bitácora y reportes.",
      permisos: { ver: true, buscar: true, cargar: false, bitacora: true, reportes: true, administrar: false } }
  ],

  permisosEtiquetas: [
    ["ver", "Explorar y ver"], ["buscar", "Buscar"], ["cargar", "Cargar documentos"],
    ["bitacora", "Ver bitácora"], ["reportes", "Generar reportes"], ["administrar", "Administrar"]
  ]
};

export type RegionKey = 'Todas' | 'Norte' | 'Occidente' | 'Centro' | 'Sur-Sureste';

export interface StateRecord {
  code: string;
  name: string;
  region: Exclude<RegionKey, 'Todas'>;
  gridX: number;
  gridY: number;
  // Illustrative demonstration index only (scale 1-5) representing relative public record volume categories.
  // NOT official RNPDNO live counts; UI explicitly directs users to versionpublicarnpdno.segob.gob.mx.
  referenceTier: 1 | 2 | 3 | 4 | 5;
  referenceIndex: number;
  pilotStatus: 'Piloto inicial' | 'Expansión prevista' | 'Consulta pública';
  localCommissionName: string;
  commissionNote: string;
  keyFocus: string;
}

export interface FaroComponent {
  id: string;
  number: string;
  code: string;
  title: string;
  functionSummary: string;
  description: string;
  safeguard: string;
  dataScope: 'Público' | 'Mixto (revisión humana)' | 'Protegido';
}

export interface AiEngine {
  id: string;
  number: string;
  name: string;
  capability: string;
  humanRole: string;
  limitation: string;
  availableHere?: boolean;
  targetSection?: 'assistant' | 'document' | 'duplicates';
}

export interface OfficialSource {
  id: string;
  title: string;
  agency: string;
  url: string;
  description: string;
  category: 'Registro oficial' | 'Satélite' | 'Código abierto';
}

export interface SentinelBand {
  band: string;
  name: string;
  resolution: '10 m' | '20 m' | '60 m';
  wavelength: string;
  application: string;
}

export interface EvolutionLevel {
  level: number;
  title: string;
  summary: string;
}

export interface RoadmapStage {
  stage: number;
  title: string;
  deliverable: string;
  phase: 'Base' | 'Análisis' | 'Piloto Nuevo León' | 'Nacional';
}

export interface SyntheticPublicRecord {
  id: string;
  fullName: string;
  reportDate: string;
  state: string;
  municipality: string;
  ageRange: string;
  sourceLabel: string;
  notes: string;
}

export const IMAGE_ASSETS = {
  hero: '/src/assets/images/hero_faro_mexico_1797723833756.jpg',
  sentinelBefore: '/src/assets/images/sentinel_before_1797723835059.jpg',
  sentinelAfter: '/src/assets/images/sentinel_after_1797723835099.jpg',
  familiesWorkshop: '/src/assets/images/families_workshop_1797723838108.jpg',
  editorialArchive: '/src/assets/images/editorial_archive_1797723835777.jpg',
} as const;

export const OFFICIAL_SOURCES: OfficialSource[] = [
  {
    id: 'rnpdno-consulta',
    title: 'Consulta Pública RNPDNO',
    agency: 'Comisión Nacional de Búsqueda (SEGOB)',
    url: 'https://consultapublicarnpdno.segob.gob.mx/',
    description: 'Consulta pública de registros y fichas de personas desaparecidas y no localizadas con filtros geográficos.',
    category: 'Registro oficial',
  },
  {
    id: 'rnpdno-estadistica',
    title: 'Versión Estadística RNPDNO',
    agency: 'Comisión Nacional de Búsqueda (SEGOB)',
    url: 'https://versionpublicarnpdno.segob.gob.mx/',
    description: 'Información estadística oficial disociada por variables territoriales, periodo y perfil demográfico.',
    category: 'Registro oficial',
  },
  {
    id: 'cnb-reporte',
    title: 'Reporte Inicial CNB',
    agency: 'Comisión Nacional de Búsqueda (SEGOB)',
    url: 'https://cnbreporteinicial.segob.gob.mx/',
    description: 'Mecanismo federal oficial para iniciar un reporte de desaparición o no localización.',
    category: 'Registro oficial',
  },
  {
    id: 'copernicus-s2',
    title: 'Copernicus Sentinel-2',
    agency: 'Unión Europea / ESA',
    url: 'https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2',
    description: 'Imágenes multiespectrales gratuitas con resoluciones de 10, 20 y 60 metros para estudiar cobertura terrestre.',
    category: 'Satélite',
  },
  {
    id: 'gee-s2',
    title: 'Google Earth Engine — Colección Sentinel-2',
    agency: 'Google Earth Engine',
    url: 'https://developers.google.com/earth-engine/datasets/catalog/sentinel-2?hl=es-419',
    description: 'Series temporales armonizadas de Sentinel-2 para análisis territorial reproducible a escala regional y nacional.',
    category: 'Satélite',
  },
  {
    id: 'repo-vigil',
    title: 'Vigil (Plataforma humanitaria)',
    agency: 'Atenaxproject / GitHub',
    url: 'https://github.com/Atenaxproject/vigil',
    description: 'Proyecto abierto de respuesta humanitaria con componentes de personas desaparecidas y mapas de crisis.',
    category: 'Código abierto',
  },
  {
    id: 'repo-toolkit',
    title: 'Humanitarian IM Toolkit',
    agency: 'GitHub (Código abierto)',
    url: 'https://github.com/khalilurrrahmanridoykhan/humanitarian-im-toolkit',
    description: 'Referencia para gestión de información humanitaria, levantamiento de datos y cartografía rápida.',
    category: 'Código abierto',
  },
  {
    id: 'repo-reliefmap',
    title: 'ReliefMap Humanitarian IM',
    agency: 'GitHub (Código abierto)',
    url: 'https://github.com/Ishan-Kanishka/reliefmap-humanitarian-im',
    description: 'Flujo demostrativo con KoboToolbox, Python, PostgreSQL/PostGIS y QGIS para gestión interna de reportes.',
    category: 'Código abierto',
  },
];

// Geographic tile-grid cartogram representing all 32 federal entities of Mexico
// arranged accurately from NW (Baja California) to SE (Quintana Roo).
export const MEXICO_STATES: StateRecord[] = [
  { code: 'BC', name: 'Baja California', region: 'Norte', gridX: 0, gridY: 0, referenceTier: 4, referenceIndex: 74, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Local de Búsqueda BC', commissionNote: 'Consulta estatal y coordinación con Fiscalía regional.', keyFocus: 'Normalización de registros fronterizos y corredores carreteros.' },
  { code: 'SO', name: 'Sonora', region: 'Norte', gridX: 1, gridY: 0, referenceTier: 4, referenceIndex: 69, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión de Búsqueda de Sonora', commissionNote: 'Vínculo con colectivos locales y registros públicos.', keyFocus: 'Seguimiento documental en zonas áridas y costeras.' },
  { code: 'CH', name: 'Chihuahua', region: 'Norte', gridX: 2, gridY: 0, referenceTier: 3, referenceIndex: 58, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Local de Búsqueda Chihuahua', commissionNote: 'Enlace institucional para actualización de fichas.', keyFocus: 'Consolidación interinstitucional de variantes ortográficas.' },
  { code: 'CO', name: 'Coahuila', region: 'Norte', gridX: 3, gridY: 0, referenceTier: 3, referenceIndex: 54, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión de Búsqueda Coahuila', commissionNote: 'Corredor noreste en segunda fase de colaboración.', keyFocus: 'Intercambio metodológico con la fase piloto de Nuevo León.' },
  { code: 'NL', name: 'Nuevo León', region: 'Norte', gridX: 4, gridY: 0, referenceTier: 4, referenceIndex: 76, pilotStatus: 'Piloto inicial', localCommissionName: 'Comisión Local de Búsqueda Nuevo León', commissionNote: 'Entidad propuesta para iniciar el piloto técnico y acompañamiento con colectivos.', keyFocus: 'Validación de normalización, calidad documental, acompañamiento a familias y cartografía agregada.' },
  { code: 'TM', name: 'Tamaulipas', region: 'Norte', gridX: 5, gridY: 0, referenceTier: 5, referenceIndex: 88, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión Estatal de Búsqueda Tamaulipas', commissionNote: 'Alta prioridad de coordinación regional noreste.', keyFocus: 'Integración estadística agregada y detección de duplicados.' },

  { code: 'BS', name: 'Baja California Sur', region: 'Norte', gridX: 0, gridY: 1, referenceTier: 2, referenceIndex: 31, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda BCS', commissionNote: 'Canales de orientación municipal y estatal.', keyFocus: 'Acceso rápido a guías de reporte inicial.' },
  { code: 'SI', name: 'Sinaloa', region: 'Norte', gridX: 1, gridY: 1, referenceTier: 4, referenceIndex: 71, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Sinaloa', commissionNote: 'Atención a familiares y verificación documental.', keyFocus: 'Homologación de fechas y municipios en archivos.' },
  { code: 'DU', name: 'Durango', region: 'Norte', gridX: 2, gridY: 1, referenceTier: 2, referenceIndex: 36, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Durango', commissionNote: 'Coordinación regional con entidades vecinas.', keyFocus: 'Actualización de fichas públicas y cruce regional.' },
  { code: 'ZA', name: 'Zacatecas', region: 'Norte', gridX: 3, gridY: 1, referenceTier: 4, referenceIndex: 67, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión Local de Búsqueda Zacatecas', commissionNote: 'Referencia metodológica para corredores carreteros.', keyFocus: 'Tendencias agregadas por municipio y periodo.' },
  { code: 'SL', name: 'San Luis Potosí', region: 'Centro', gridX: 4, gridY: 1, referenceTier: 2, referenceIndex: 39, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda SLP', commissionNote: 'Acceso a guías de reporte y documentación.', keyFocus: 'Cobertura informativa para familias en tránsito.' },

  { code: 'NA', name: 'Nayarit', region: 'Occidente', gridX: 1, gridY: 2, referenceTier: 3, referenceIndex: 49, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Nayarit', commissionNote: 'Coordinación de registros públicos occidentales.', keyFocus: 'Revisión de consistencia documental.' },
  { code: 'AG', name: 'Aguascalientes', region: 'Occidente', gridX: 2, gridY: 2, referenceTier: 2, referenceIndex: 28, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Aguascalientes', commissionNote: 'Orientación ciudadana y canalización federal.', keyFocus: 'Estandarización de formatos de ficha.' },
  { code: 'GJ', name: 'Guanajuato', region: 'Occidente', gridX: 3, gridY: 2, referenceTier: 4, referenceIndex: 72, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión Estatal de Búsqueda Guanajuato', commissionNote: 'Coordinación técnica prevista en fase de ampliación.', keyFocus: 'Análisis agregado por corredores industriales y municipales.' },
  { code: 'QE', name: 'Querétaro', region: 'Centro', gridX: 4, gridY: 2, referenceTier: 1, referenceIndex: 22, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Local de Búsqueda Querétaro', commissionNote: 'Difusión de protocolos de reporte inmediato.', keyFocus: 'Orientación clara sobre documentación inicial.' },
  { code: 'HG', name: 'Hidalgo', region: 'Centro', gridX: 5, gridY: 2, referenceTier: 2, referenceIndex: 35, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión de Búsqueda de Hidalgo', commissionNote: 'Vinculación con redes metropolitanas del centro.', keyFocus: 'Actualización de fichas interinstitucionales.' },
  { code: 'VE', name: 'Veracruz', region: 'Sur-Sureste', gridX: 6, gridY: 2, referenceTier: 5, referenceIndex: 82, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión Estatal de Búsqueda Veracruz', commissionNote: 'Extensa geografía y alto volumen histórico en registros.', keyFocus: 'Organización documental de archivos históricos extensos.' },

  { code: 'JA', name: 'Jalisco', region: 'Occidente', gridX: 1, gridY: 3, referenceTier: 5, referenceIndex: 94, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión de Búsqueda de Jalisco', commissionNote: 'Referente prioritario para escalar herramientas de calidad de datos.', keyFocus: 'Detección asistida de duplicados y acompañamiento documental.' },
  { code: 'MI', name: 'Michoacán', region: 'Occidente', gridX: 2, gridY: 3, referenceTier: 4, referenceIndex: 73, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Michoacán', commissionNote: 'Enlace con canales oficiales de búsqueda.', keyFocus: 'Consolidación regional de estadísticas disociadas.' },
  { code: 'EM', name: 'Estado de México', region: 'Centro', gridX: 3, gridY: 3, referenceTier: 5, referenceIndex: 91, pilotStatus: 'Expansión prevista', localCommissionName: 'Comisión de Búsqueda de Edomex', commissionNote: 'Alta densidad metropolitana compartida con CDMX.', keyFocus: 'Conciliación de registros inter-metropolitanos.' },
  { code: 'CM', name: 'Ciudad de México', region: 'Centro', gridX: 4, gridY: 3, referenceTier: 4, referenceIndex: 70, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión de Búsqueda CDMX', commissionNote: 'Articulación con CNB y servicios de apoyo jurídico.', keyFocus: 'Atención a familias que reportan desde otras entidades.' },
  { code: 'TL', name: 'Tlaxcala', region: 'Centro', gridX: 5, gridY: 3, referenceTier: 1, referenceIndex: 16, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Tlaxcala', commissionNote: 'Canales de denuncia y orientación básica.', keyFocus: 'Difusión de protocolos federales.' },
  { code: 'PB', name: 'Puebla', region: 'Centro', gridX: 6, gridY: 3, referenceTier: 3, referenceIndex: 52, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión de Búsqueda de Puebla', commissionNote: 'Seguimiento estadístico agregado estatal.', keyFocus: 'Acceso accesible para búsqueda en dispositivos móviles.' },

  { code: 'CL', name: 'Colima', region: 'Occidente', gridX: 1, gridY: 4, referenceTier: 3, referenceIndex: 47, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Colima', commissionNote: 'Atención a fichas de búsqueda estatales.', keyFocus: 'Alineación de formatos de reporte.' },
  { code: 'GR', name: 'Guerrero', region: 'Sur-Sureste', gridX: 2, gridY: 4, referenceTier: 4, referenceIndex: 66, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Guerrero', commissionNote: 'Articulación comunitaria y resguardo de seguridad.', keyFocus: 'Protocolos reforzados de privacidad y protección.' },
  { code: 'MO', name: 'Morelos', region: 'Centro', gridX: 3, gridY: 4, referenceTier: 3, referenceIndex: 45, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión de Búsqueda Morelos', commissionNote: 'Cruce metropolitano centro-sur.', keyFocus: 'Actualización oportuna de estatus públicos.' },
  { code: 'OX', name: 'Oaxaca', region: 'Sur-Sureste', gridX: 4, gridY: 4, referenceTier: 2, referenceIndex: 34, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Oaxaca', commissionNote: 'Enfoque multilingüe e intercultural.', keyFocus: 'Claridad en orientación para comunidades rurales.' },
  { code: 'TB', name: 'Tabasco', region: 'Sur-Sureste', gridX: 5, gridY: 4, referenceTier: 2, referenceIndex: 29, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Tabasco', commissionNote: 'Orientación oficial estatal.', keyFocus: 'Cruce territorial con rutas de tránsito.' },
  { code: 'CP', name: 'Chiapas', region: 'Sur-Sureste', gridX: 6, gridY: 4, referenceTier: 3, referenceIndex: 43, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Chiapas', commissionNote: 'Atención con enfoque de movilidad humana.', keyFocus: 'Canalización segura para personas migrantes y familias.' },

  { code: 'CA', name: 'Campeche', region: 'Sur-Sureste', gridX: 7, gridY: 3, referenceTier: 1, referenceIndex: 18, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Campeche', commissionNote: 'Seguimiento a consultas públicas.', keyFocus: 'Integración con información regional peninsular.' },
  { code: 'YU', name: 'Yucatán', region: 'Sur-Sureste', gridX: 8, gridY: 2, referenceTier: 1, referenceIndex: 14, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión Estatal de Búsqueda Yucatán', commissionNote: 'Difusión de canales oficiales preventivos.', keyFocus: 'Orientación y consulta estadística básica.' },
  { code: 'QR', name: 'Quintana Roo', region: 'Sur-Sureste', gridX: 8, gridY: 3, referenceTier: 2, referenceIndex: 37, pilotStatus: 'Consulta pública', localCommissionName: 'Comisión de Búsqueda Quintana Roo', commissionNote: 'Coordinación turística y de movilidad regional.', keyFocus: 'Soporte para reportes de personas en tránsito.' },
];

export const FARO_COMPONENTS: FaroComponent[] = [
  {
    id: 'identidad',
    number: '01',
    code: 'FARO-IDENTIDAD',
    title: 'Organización de fichas públicas',
    functionSummary: 'Estandarizar nombres, fechas, entidades y referencias oficiales.',
    description: 'Estructura la información pública autorizada de personas desaparecidas para evitar dispersión, detectar variantes ortográficas y mantener trazabilidad documental hacia su fuente original.',
    safeguard: 'Solo utiliza fichas públicas autorizadas y nunca sustituye el expediente oficial de la fiscalía o comisión.',
    dataScope: 'Público',
  },
  {
    id: 'sat',
    number: '02',
    code: 'FARO-SAT',
    title: 'Análisis satelital del paisaje',
    functionSummary: 'Observar cambios generales en vegetación y cobertura terrestre.',
    description: 'Emplea series temporales abiertas de Copernicus Sentinel-2 (10, 20 y 60 m) procesables en Google Earth Engine para documentar transformaciones estacionales o de uso de suelo.',
    safeguard: 'Sentinel-2 no permite confirmar fosas clandestinas. Cualquier cambio tiene múltiples explicaciones naturales o agrícolas.',
    dataScope: 'Mixto (revisión humana)',
  },
  {
    id: 'geo',
    number: '03',
    code: 'FARO-GEO',
    title: 'Visualización geográfica responsable',
    functionSummary: 'Mostrar estadísticas agregadas por estado, municipio y periodo.',
    description: 'Ofrece mapas claros de tendencias públicas y cobertura institucional sin exponer coordenadas precisas de puntos sensibles ni poner en riesgo a personas buscadoras.',
    safeguard: 'Separación estricta entre el mapa público agregado y cualquier revisión cartográfica protegida.',
    dataScope: 'Público',
  },
  {
    id: 'ia',
    number: '04',
    code: 'FARO-IA',
    title: 'Relación de información e inconsistencias',
    functionSummary: 'Asistir la revisión humana de archivos y registros cruzados.',
    description: 'Integra cinco motores: detección de duplicados, análisis documental, tendencias agregadas, apoyo visual de paisaje y asistente conversacional para familiares.',
    safeguard: 'Ninguna salida automatizada publica acusaciones ni asigna probabilidades públicas de enterramientos.',
    dataScope: 'Mixto (revisión humana)',
  },
  {
    id: 'alerta',
    number: '05',
    code: 'FARO-ALERTA',
    title: 'Recepción segura de información',
    functionSummary: 'Orientar la canalización responsable hacia instancias competentes.',
    description: 'Provee guías claras sobre qué hacer, cómo proteger la identidad de informantes y cómo preparar una ficha o reporte para entregarlo en canales oficiales protegidos.',
    safeguard: 'Nunca recibe ni publica identidades de testigos ni ubicaciones exactas de posibles hallazgos en el sitio web público.',
    dataScope: 'Protegido',
  },
  {
    id: 'familias',
    number: '06',
    code: 'FARO-FAMILIAS',
    title: 'Herramientas para familiares y colectivos',
    functionSummary: 'Acompañamiento práctico para ordenar documentos y procedimientos.',
    description: 'Reúne listas de verificación, enlaces verificados al RNPDNO y asistencia clara en lenguaje cotidiano para comprender cada paso del proceso de búsqueda.',
    safeguard: 'Diseño cocreado con colectivos para priorizar seguridad digital, claridad y dignidad en el trato.',
    dataScope: 'Público',
  },
  {
    id: 'forense',
    number: '07',
    code: 'FARO-FORENSE',
    title: 'Coordinación con instituciones especializadas',
    functionSummary: 'Respaldar el trabajo técnico de comisiones y especialistas.',
    description: 'Documenta protocolos de entrega de información verificada para evitar intervenciones no autorizadas que alteren indicios o expongan a equipos en campo.',
    safeguard: 'Reservado exclusivamente para equipos autorizados conforme a protocolos legales y de cadena de custodia.',
    dataScope: 'Protegido',
  },
];

export const AI_ENGINES: AiEngine[] = [
  {
    id: 'engine-1',
    number: 'Motor 1',
    name: 'Identificación de registros relacionados',
    capability: 'Analiza variantes ortográficas en nombres, fechas de desaparición, entidades y municipios para señalar posibles duplicados.',
    humanRole: 'Una persona capacitada revisa y confirma si dos registros corresponden a la misma persona.',
    limitation: 'No fusiona ni elimina registros de forma automática.',
    availableHere: true,
    targetSection: 'duplicates',
  },
  {
    id: 'engine-2',
    number: 'Motor 2',
    name: 'Análisis documental',
    capability: 'Extrae campos estructurados desde textos o comunicados públicos, identifica referencias cruzadas y detecta vacíos o contradicciones.',
    humanRole: 'Facilita búsquedas en archivos extensos para que equipos y familias verifiquen datos clave.',
    limitation: 'Requiere contrastar siempre contra la fuente oficial original.',
    availableHere: true,
    targetSection: 'document',
  },
  {
    id: 'engine-3',
    number: 'Motor 3',
    name: 'Análisis geoespacial agregado',
    capability: 'Estudia tendencias agregadas por entidad, municipio y periodo temporal.',
    humanRole: 'Apoya la planeación institucional y de campañas de búsqueda verificadas.',
    limitation: 'No divulga coordenadas confidenciales ni señala predios particulares.',
  },
  {
    id: 'engine-4',
    number: 'Motor 4',
    name: 'Análisis satelital de cobertura',
    capability: 'Compara transformaciones generales del paisaje y cambios de vegetación en series temporales abiertas.',
    humanRole: 'Complementa información geográfica ya verificada junto con especialistas.',
    limitation: 'No declara la existencia de fosas ni asigna probabilidades públicas de enterramientos.',
  },
  {
    id: 'engine-5',
    number: 'Motor 5',
    name: 'Asistente para familiares',
    capability: 'Orienta sobre canales oficiales, procedimientos de búsqueda, organización de documentación y preguntas frecuentes.',
    humanRole: 'Acompaña con respuestas claras y remite siempre a comisiones y fiscalías.',
    limitation: 'No tiene acceso a expedientes privados ni realiza búsquedas de personas en vivo.',
    availableHere: true,
    targetSection: 'assistant',
  },
];

export const SENTINEL_BANDS: SentinelBand[] = [
  { band: 'B2 · B3 · B4', name: 'Azul, Verde, Rojo (RGB)', resolution: '10 m', wavelength: '490–665 nm', application: 'Visualización en color real para reconocer caminos, parcelas y cambios visibles en la superficie.' },
  { band: 'B8', name: 'Infrarrojo cercano (NIR)', resolution: '10 m', wavelength: '842 nm', application: 'Base del índice NDVI para observar vigor y cambios estacionales en la vegetación.' },
  { band: 'B5 · B6 · B7 · B8A', name: 'Borde rojo (Red Edge)', resolution: '20 m', wavelength: '705–865 nm', application: 'Monitoreo fino de estrés vegetal y transición entre vegetación nativa y suelo desnudo.' },
  { band: 'B11 · B12', name: 'Infrarrojo de onda corta (SWIR)', resolution: '20 m', wavelength: '1610–2190 nm', application: 'Diferenciación entre humedad del suelo, roca expuesta, quemas agrícolas y cobertura seca.' },
  { band: 'B1 · B9 · B10', name: 'Aerosoles y vapor de agua', resolution: '60 m', wavelength: '443–1375 nm', application: 'Corrección atmosférica para comparar imágenes de fechas distintas con consistencia.' },
];

export const EVOLUTION_LEVELS: EvolutionLevel[] = [
  { level: 1, title: 'Integración', summary: 'Reunir información pública y autorizada con procedencia registrada.' },
  { level: 2, title: 'Normalización', summary: 'Unificar formatos, detectar posibles duplicados y depurar inconsistencias.' },
  { level: 3, title: 'Análisis', summary: 'Identificar relaciones documentales y tendencias territoriales agregadas.' },
  { level: 4, title: 'Verificación', summary: 'Revisar hallazgos mediante personas capacitadas y fuentes independientes.' },
  { level: 5, title: 'Aprendizaje', summary: 'Evaluar errores, corregir modelos y reforzar controles de calidad.' },
  { level: 6, title: 'Colaboración', summary: 'Sumar a colectivos, especialistas e instituciones con permisos diferenciados.' },
  { level: 7, title: 'Transparencia', summary: 'Publicar indicadores de calidad y utilidad sin comprometer la seguridad.' },
];

export const ROADMAP_STAGES: RoadmapStage[] = [
  { stage: 1, title: 'Portal informativo funcional', deliverable: 'Acceso unificado a fuentes oficiales, orientación y metodología.', phase: 'Base' },
  { stage: 2, title: 'Buscador de registros públicos', deliverable: 'Organización normalizada de fichas públicas autorizadas.', phase: 'Base' },
  { stage: 3, title: 'Mapas nacionales agregados', deliverable: 'Visualización estatal y municipal disociada sin datos sensibles.', phase: 'Análisis' },
  { stage: 4, title: 'Asistente de IA documental', deliverable: 'Soporte para familiares y análisis estructurado de documentos.', phase: 'Análisis' },
  { stage: 5, title: 'Módulo de análisis satelital', deliverable: 'Series temporales Sentinel-2 para cobertura y cambios de paisaje.', phase: 'Análisis' },
  { stage: 6, title: 'Sistema privado de revisión', deliverable: 'Espacio aislado con control de acceso para equipos autorizados.', phase: 'Piloto Nuevo León' },
  { stage: 7, title: 'Piloto en Nuevo León', deliverable: 'Evaluación directa con colectivos, especialistas e instituciones locales.', phase: 'Piloto Nuevo León' },
  { stage: 8, title: 'Evaluación y ampliación nacional', deliverable: 'Escalamiento gradual a las demás entidades federativas según resultados.', phase: 'Nacional' },
];

export const PILOT_METRICS = [
  'Exactitud de la información presentada',
  'Registros duplicados corregidos con revisión humana',
  'Actualización oportuna de fichas públicas',
  'Satisfacción de familiares participantes',
  'Seguridad digital y confidencialidad',
  'Utilidad comprobada de los reportes revisados',
];

// Synthetic fictional demonstration dataset ONLY for demonstrating Motor 1 fuzzy duplicate matching.
// Clearly labeled as fictional sample data in the UI.
export const SYNTHETIC_RECORDS: SyntheticPublicRecord[] = [
  {
    id: 'DEMO-NL-014',
    fullName: 'María Elena Garza Morales',
    reportDate: '2025-03-14',
    state: 'Nuevo León',
    municipality: 'Monterrey',
    ageRange: '30–35 años',
    sourceLabel: 'Registro sintético A (demostración)',
    notes: 'Ejemplo ficticio para probar normalización de acentos y abreviaturas.',
  },
  {
    id: 'DEMO-NL-082',
    fullName: 'Ma. Elena Garcia Morales',
    reportDate: '2025-03-15',
    state: 'Nuevo León',
    municipality: 'Monterrey',
    ageRange: '30–35 años',
    sourceLabel: 'Registro sintético B (demostración)',
    notes: 'Variante ortográfica intencional para revisión humana.',
  },
  {
    id: 'DEMO-NL-109',
    fullName: 'José Antonio Treviño López',
    reportDate: '2024-11-02',
    state: 'Nuevo León',
    municipality: 'Guadalupe',
    ageRange: '40–45 años',
    sourceLabel: 'Registro sintético A (demostración)',
    notes: 'Ejemplo ficticio en área metropolitana de Monterrey.',
  },
  {
    id: 'DEMO-CO-031',
    fullName: 'Jose A. Trevino Lopez',
    reportDate: '2024-11-04',
    state: 'Coahuila',
    municipality: 'Saltillo',
    ageRange: '40–45 años',
    sourceLabel: 'Registro sintético B (demostración)',
    notes: 'Ejemplo ficticio con entidad vecina para ilustrar cruces regionales.',
  },
  {
    id: 'DEMO-JA-047',
    fullName: 'Lucía Fernanda Ramírez Soto',
    reportDate: '2025-01-22',
    state: 'Jalisco',
    municipality: 'Zapopan',
    ageRange: '20–25 años',
    sourceLabel: 'Registro sintético A (demostración)',
    notes: 'Ejemplo ficticio de demostración en occidente.',
  },
  {
    id: 'DEMO-TM-063',
    fullName: 'Carlos Eduardo Mendoza Ruiz',
    reportDate: '2024-08-19',
    state: 'Tamaulipas',
    municipality: 'Reynosa',
    ageRange: '25–30 años',
    sourceLabel: 'Registro sintético A (demostración)',
    notes: 'Ejemplo ficticio de demostración en noreste.',
  },
];

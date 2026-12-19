import { MEXICO_STATES } from '../data/faroData';
import {
  detectSensitiveDataWarnings,
  normalizeText,
  stringSimilarity,
  type DuplicateCandidate,
} from './faroLogic';

export interface LocalDocumentAnalysis {
  resumen: string;
  nombreReferencia: string;
  fechaReferencia: string;
  entidadMunicipio: string;
  fuenteOCanal: string;
  datosFaltantes: string[];
  inconsistencias: string[];
  alertasPrivacidad: string[];
  accionesSugeridas: string[];
  engineLabel: string;
}

interface KnowledgeEntry {
  id: string;
  title: string;
  keywords: string[];
  answer: string;
  links?: string[];
}

const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'documentos-reporte',
    title: 'Documentos útiles para iniciar un reporte oficial',
    keywords: [
      'documento',
      'documentos',
      'papel',
      'papeles',
      'carpeta',
      'foto',
      'fotografia',
      'curp',
      'identificacion',
      'acta',
      'requisito',
      'requisitos',
      'reunir',
      'llevar',
      'preparar',
      'iniciar',
      'reporte',
    ],
    answer:
      'Para iniciar un reporte oficial no necesitas tener toda la carpeta completa ni esperar 72 horas. Conviene reunir lo que tengas a mano:\n\n• Fotografía reciente y clara de la persona (o varias de distintos ángulos).\n• Datos básicos: nombre completo, edad, estatura aproximada, vestimenta y señas particulares.\n• Fecha, hora y municipio o referencia aproximada del último lugar donde se le vio.\n• Identificación oficial o CURP (consérvala contigo y compártela únicamente con autoridades).\n• Al concluir el trámite, anota el número de folio y el nombre de la instancia receptora.',
    links: ['https://cnbreporteinicial.segob.gob.mx/'],
  },
  {
    id: '72-horas',
    title: 'No es necesario esperar 72 horas',
    keywords: ['72', 'horas', 'esperar', 'tiempo', 'cuando', 'inmediato', 'urgente', 'pronto', 'desaparecio', 'acaba'],
    answer:
      'No debes esperar 72 horas ni 48 horas para reportar una desaparición o no localización. En México, las autoridades tienen la obligación de recibir el reporte de forma inmediata en cuanto una familia advierte la ausencia.\n\nPuedes comenzar de inmediato llamando al 911, iniciando el Reporte Inicial en línea ante la Comisión Nacional de Búsqueda (CNB) o acudiendo a la comisión local o fiscalía de tu entidad.',
    links: ['https://cnbreporteinicial.segob.gob.mx/'],
  },
  {
    id: 'diferencia-canales',
    title: 'Diferencia entre 911, 089, CNB y fiscalía',
    keywords: ['diferencia', '911', '089', 'cnb', 'fiscalia', 'comision', 'rnpdno', 'segob', 'quien', 'institucion', 'canal', 'llamar'],
    answer:
      'Cada canal cumple una función complementaria:\n\n• 911: emergencias inmediatas y situaciones de riesgo activo.\n• 089: denuncia anónima de información que no quieres asociar a tu identidad.\n• CNB (Comisión Nacional de Búsqueda) y Comisiones Locales: coordinan acciones de búsqueda en vida y en campo con enfoque humanitario; administran el RNPDNO.\n• Fiscalía estatal o federal: abre la carpeta de investigación penal y realiza diligencias ministeriales y periciales.',
    links: ['https://consultapublicarnpdno.segob.gob.mx/'],
  },
  {
    id: 'seguridad-digital',
    title: 'Cómo proteger la seguridad de tu familia',
    keywords: ['seguridad', 'proteger', 'peligro', 'riesgo', 'privacidad', 'redes', 'facebook', 'whatsapp', 'telefono', 'extorsion', 'anonimo', 'testigo', 'familia', 'cuidar'],
    answer:
      'Al buscar información en internet o redes sociales, sigue medidas básicas de autoprotección:\n\n• No publiques tu domicilio, teléfonos personales ni datos bancarios en fichas abiertas.\n• Evita difundir coordenadas exactas de posibles hallazgos o identidades de informantes.\n• Desconfía de llamadas que pidan dinero a cambio de supuesta información: puedes reportar intentos de extorsión al 089.\n• Usa siempre la sección privada o borradores locales para tus notas y comparte datos sensibles únicamente ante autoridades competentes.',
  },
  {
    id: 'sentinel-satelite',
    title: 'Qué puede y qué no puede hacer Sentinel-2',
    keywords: ['satelite', 'satelital', 'sentinel', 'imagen', 'imagenes', 'fosa', 'fosas', 'clandestina', 'earth', 'engine', 'ndvi', 'swir', 'mapa', 'cobertura', 'vegetacion'],
    answer:
      'Las imágenes gratuitas de Copernicus Sentinel-2 tienen resoluciones de 10, 20 y 60 metros por píxel. Son útiles para:\n\n• Comparar cambios generales del paisaje y la vegetación entre distintas fechas.\n• Observar transformaciones agrícolas, caminos o deforestación como contexto territorial.\n\nLímite fundamental: no permiten confirmar la existencia de una fosa clandestina ni distinguir objetos pequeños. Toda interpretación requiere especialistas y nunca debe publicarse como acusación.',
  },
  {
    id: 'hallazgos-campo',
    title: 'Protocolo ante posibles hallazgos',
    keywords: ['hallazgo', 'sitio', 'terreno', 'predio', 'excavar', 'ir', 'encontre', 'pista', 'indicio', 'coordenada', 'coordenadas', 'ubicacion'],
    answer:
      'Si recibes o conoces información sobre un posible sitio de interés:\n\n• No acudas sin acompañamiento oficial ni manipules el terreno: podrías exponerte a riesgos y alterar indicios valiosos para la identificación.\n• No publiques coordenadas exactas ni fotografías en redes sociales.\n• Canaliza el indicio mediante el 089 (denuncia anónima), el 911 o la comisión local de búsqueda / fiscalía especializada.',
  },
  {
    id: 'nuevo-leon',
    title: 'Programa piloto propuesto en Nuevo León',
    keywords: ['nuevo leon', 'monterrey', 'nl', 'piloto', 'guadalupe', 'apodaca', 'noreste', 'clb'],
    answer:
      'FARO México propone iniciar su programa piloto en Nuevo León para validar la metodología junto con colectivos, especialistas forenses y equipos de seguridad digital.\n\nEl enfoque del piloto se centra en la exactitud de datos públicos, la corrección de duplicados con revisión humana, la actualización de fichas públicas y la utilidad real para las familias antes de escalar a otras entidades.',
  },
  {
    id: 'duplicados',
    title: 'Cómo se manejan posibles duplicados',
    keywords: ['duplicado', 'duplicados', 'repetido', 'nombre', 'ortografia', 'acento', 'error', 'variante', 'normalizacion', 'registro', 'rnpdno'],
    answer:
      'Cuando una misma persona aparece con pequeñas variantes (por ejemplo «Ma.» vs. «María», falta de acentos o un día de diferencia en el reporte), el Motor 1 local de FARO compara similitud ortográfica, entidad y cercanía temporal.\n\nNingún registro se fusiona ni elimina en automático: el sistema únicamente señala coincidencias sugeridas para que una persona capacitada las coteje con la fuente oficial.',
  },
  {
    id: 'consulta-rnpdno',
    title: 'Consultar registros y estadísticas oficiales',
    keywords: ['consultar', 'buscar', 'estadistica', 'estadisticas', 'cifra', 'cifras', 'numero', 'numeros', 'ficha', 'fichas', 'rnpdno', 'oficial'],
    answer:
      'El Registro Nacional de Personas Desaparecidas y No Localizadas (RNPDNO) ofrece dos portales públicos oficiales:\n\n• Consulta pública: para revisar fichas autorizadas con filtros geográficos.\n• Versión estadística: para analizar tendencias agregadas disociadas por estado, municipio, sexo y periodo.',
    links: [
      'https://consultapublicarnpdno.segob.gob.mx/',
      'https://versionpublicarnpdno.segob.gob.mx/',
    ],
  },
  {
    id: 'migrantes-transito',
    title: 'Desaparición en otro estado o en tránsito',
    keywords: ['otro estado', 'estado', 'migrante', 'migracion', 'transito', 'viaje', 'carretera', 'frontera', 'fuera', 'pais'],
    answer:
      'Si la desaparición ocurrió en una entidad distinta a donde vives o involucra a una persona en tránsito o migración, no es obligatorio trasladarse de inmediato para reportar.\n\nPuedes iniciar el Reporte Inicial en línea ante la CNB federal y solicitar apoyo de tu comisión estatal para coordinar acciones con la entidad correspondiente.',
    links: ['https://cnbreporteinicial.segob.gob.mx/'],
  },
  {
    id: 'faro-gratis',
    title: 'Cómo funciona el modo local gratuito de FARO',
    keywords: ['gratis', 'gratuito', 'credito', 'creditos', 'local', 'caridad', 'donacion', 'offline', 'sin internet', 'costo', 'precio', 'faro'],
    answer:
      'El modo local gratuito de FARO México funciona completamente dentro de tu navegador sin consumir créditos, sin cuotas y sin enviar tus notas a servicios externos.\n\nIncluye: orientación interactiva para familias (Motor 5), extracción y revisión de inconsistencias documentales (Motor 2), detección de posibles duplicados por similitud ortográfica (Motor 1), detector automático de datos sensibles y organizador de carpetas.',
  },
  {
    id: 'derechos-acompanamiento',
    title: 'Acompañamiento, colectivos y derechos',
    keywords: ['derecho', 'derechos', 'abogado', 'legal', 'psicologico', 'apoyo', 'colectivo', 'colectivos', 'acompanamiento', 'ayuda', 'madres', 'buscadoras'],
    answer:
      'Las familias tienen derecho a recibir un trato digno, acceso a información sobre avances de búsqueda, copias de los reportes y acompañamiento sin discriminación ni revictimización.\n\nAcercarse a colectivos de búsqueda verificados de tu entidad también suele ofrecer orientación práctica, apoyo solidario y experiencia sobre trámites locales.',
  },
];

const SPANISH_MONTHS =
  'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre';

const MUNICIPALITY_LIST = [
  'Monterrey',
  'Guadalupe',
  'Apodaca',
  'San Nicolás',
  'San Pedro Garza García',
  'General Escobedo',
  'Santa Catarina',
  'García',
  'Juárez',
  'Saltillo',
  'Torreón',
  'Reynosa',
  'Matamoros',
  'Nuevo Laredo',
  'Tampico',
  'Guadalajara',
  'Zapopan',
  'Tlaquepaque',
  'Tonalá',
  'Tijuana',
  'Mexicali',
  'Ensenada',
  'Ciudad Juárez',
  'Chihuahua',
  'Hermosillo',
  'Culiacán',
  'Mazatlán',
  'Durango',
  'Zacatecas',
  'Fresnillo',
  'León',
  'Irapuato',
  'Celaya',
  'Salamanca',
  'Querétaro',
  'Morelia',
  'Uruapan',
  'Toluca',
  'Ecatepec',
  'Naucalpan',
  'Nezahualcóyotl',
  'Puebla',
  'Veracruz',
  'Xalapa',
  'Coatzacoalcos',
  'Oaxaca',
  'Acapulco',
  'Chilpancingo',
  'Cuernavaca',
  'Mérida',
  'Cancún',
  'Villahermosa',
  'Tuxtla Gutiérrez',
  'Tapachula',
  'Aguascalientes',
  'San Luis Potosí',
  'Pachuca',
  'Tlaxcala',
  'Colima',
  'Tepic',
  'La Paz',
  'Campeche',
];

const NON_NAME_WORDS = new Set([
  'ficha',
  'informativa',
  'ejemplo',
  'texto',
  'ficticio',
  'demostracion',
  'comision',
  'nacional',
  'busqueda',
  'fiscalia',
  'general',
  'estado',
  'mexico',
  'nuevo',
  'leon',
  'jalisco',
  'coahuila',
  'tamaulipas',
  'monterrey',
  'guadalajara',
  'zapopan',
  'registro',
  'reporte',
  'inicial',
  'nota',
  'posterior',
  'se',
  'el',
  'la',
  'los',
  'las',
  'dia',
  'mes',
  'ano',
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]);

export function answerFamilyQuestionLocal(question: string): {
  reply: string;
  matchedTopic: string;
  links: string[];
} {
  const normQ = normalizeText(question);
  const tokens = normQ.split(' ').filter((t) => t.length >= 2);
  const privacyWarnings = detectSensitiveDataWarnings(question);

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      const normKw = normalizeText(kw);
      if (normKw.includes(' ')) {
        if (normQ.includes(normKw)) score += 6;
      } else if (tokens.includes(normKw)) {
        score += 4;
      } else {
        for (const t of tokens) {
          if (t.length >= 4 && Math.abs(t.length - normKw.length) <= 2 && stringSimilarity(t, normKw) >= 0.78) {
            score += 2.2;
            break;
          }
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  let reply: string;
  let matchedTopic: string;
  let links: string[] = [];

  if (bestEntry && bestScore >= 2.2) {
    reply = bestEntry.answer;
    matchedTopic = bestEntry.title;
    links = bestEntry.links ?? [];
  } else {
    matchedTopic = 'Orientación general';
    reply =
      'Puedo ayudarte en modo local gratuito con estos temas clave:\n\n• Qué documentos reunir y cómo iniciar un reporte sin esperar 72 horas.\n• Diferencia entre 911, 089, CNB/RNPDNO y fiscalía.\n• Seguridad digital y resguardo de identidad.\n• Alcances reales y límites de las imágenes satelitales Sentinel-2.\n• Detección de duplicados y el piloto propuesto en Nuevo León.\n\nPrueba elegir una de las consultas sugeridas o reformula tu duda con palabras clave como «documentos», «72 horas», «seguridad» o «Sentinel-2».';
    links = ['https://cnbreporteinicial.segob.gob.mx/'];
  }

  if (privacyWarnings.length > 0) {
    reply = `⚠️ Aviso de privacidad local: ${privacyWarnings[0]}\n\n${reply}`;
  }

  return { reply, matchedTopic, links };
}

function extractDates(text: string): string[] {
  const found = new Set<string>();
  const isoRegex = /\b(20\d{2}-\d{2}-\d{2})\b/g;
  const slashRegex = /\b(\d{1,2}[/-]\d{1,2}[/-]20\d{2})\b/g;
  const naturalRegex = new RegExp(
    `\\b(\\d{1,2}\\s+de\\s+(?:${SPANISH_MONTHS})\\s+(?:de|del)\\s+20\\d{2})\\b`,
    'gi'
  );

  for (const m of text.matchAll(isoRegex)) found.add(m[1]);
  for (const m of text.matchAll(slashRegex)) found.add(m[1]);
  for (const m of text.matchAll(naturalRegex)) found.add(m[1].trim());
  return Array.from(found);
}

function extractNameCandidates(text: string): string[] {
  const candidates: string[] = [];

  // Look after explicit Spanish label markers first
  const cueRegex =
    /(?:no localizaci[oó]n de|desaparici[oó]n de|persona(?:\s+desaparecida)?[:\s]+|nombre[:\s]+|ficha de)\s+((?:Ma\.|J\.|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)(?:\s+(?:Ma\.|J\.|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)){1,4})/g;
  for (const m of text.matchAll(cueRegex)) {
    const clean = m[1].trim();
    if (clean.length >= 5) candidates.push(clean);
  }

  // Fallback scan for capitalized multi-word names
  const generalRegex =
    /\b((?:Ma\.|J\.|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})(?:\s+(?:Ma\.|J\.|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})){2,4})\b/g;
  for (const m of text.matchAll(generalRegex)) {
    const phrase = m[1].trim();
    const parts = normalizeText(phrase).split(' ');
    const isNoise = parts.every((p) => NON_NAME_WORDS.has(p)) || parts.some((p) => ['comision', 'fiscalia', 'municipio', 'ficha'].includes(p));
    if (!isNoise && !candidates.some((c) => normalizeText(c) === normalizeText(phrase))) {
      candidates.push(phrase);
    }
  }

  return candidates.slice(0, 4);
}

function extractLocation(text: string): {
  states: string[];
  municipalities: string[];
} {
  const norm = normalizeText(text);
  const states: string[] = [];
  const municipalities: string[] = [];

  for (const st of MEXICO_STATES) {
    const ns = normalizeText(st.name);
    if (ns.length >= 4 && new RegExp(`\\b${ns}\\b`).test(norm)) {
      states.push(st.name);
    }
  }

  for (const mun of MUNICIPALITY_LIST) {
    const nm = normalizeText(mun);
    if (new RegExp(`\\b${nm}\\b`).test(norm) && !states.some((s) => normalizeText(s) === nm)) {
      municipalities.push(mun);
    }
  }

  return { states, municipalities };
}

function extractSources(text: string): string[] {
  const found: string[] = [];
  const upper = text.toUpperCase();
  if (upper.includes('RNPDNO')) found.push('RNPDNO');
  if (upper.includes('CNB') || upper.includes('COMISIÓN NACIONAL DE BÚSQUEDA') || upper.includes('COMISION NACIONAL DE BUSQUEDA')) {
    found.push('Comisión Nacional de Búsqueda (CNB)');
  }
  if (upper.includes('SEGOB')) found.push('SEGOB');
  if (upper.includes('FISCALÍA') || upper.includes('FISCALIA') || upper.includes('FGJ')) {
    found.push('Fiscalía estatal');
  }
  const folioMatches = text.match(/\b(?:FOLIO|EXP|DEMO|BORR)[A-Z0-9_-]{3,20}\b/gi);
  if (folioMatches) {
    for (const f of folioMatches.slice(0, 2)) {
      found.push(`Ref. ${f}`);
    }
  }
  return Array.from(new Set(found));
}

export function analyzeDocumentLocal(text: string): LocalDocumentAnalysis {
  const clean = text.trim();
  const dates = extractDates(clean);
  const names = extractNameCandidates(clean);
  const { states, municipalities } = extractLocation(clean);
  const sources = extractSources(clean);
  const privacyWarnings = detectSensitiveDataWarnings(clean);

  // Additional CURP detection
  if (/\b[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d\b/i.test(clean)) {
    privacyWarnings.push(
      'Se detectó un posible formato de CURP. Resguárdala en privado y no la publiques en portales abiertos.'
    );
  }

  const inconsistencias: string[] = [];
  if (dates.length >= 2) {
    inconsistencias.push(
      `Se mencionan ${dates.length} fechas distintas (${dates.join(' / ')}). Verifica cuál corresponde al hecho y cuál a una actualización.`
    );
  }
  if (names.length >= 2) {
    const sim = stringSimilarity(names[0], names[1]);
    if (sim >= 0.6 && sim < 1) {
      inconsistencias.push(
        `Posible variante ortográfica entre «${names[0]}» y «${names[1]}» (similitud aproximada ${Math.round(sim * 100)}%). Conviene confirmar si se trata de la misma persona.`
      );
    }
  }
  if (states.length >= 2) {
    inconsistencias.push(
      `Se citan varias entidades (${states.join(', ')}). Aclara cuál es la entidad de reporte y cuál la de posible traslado.`
    );
  }

  const datosFaltantes: string[] = [];
  if (names.length === 0) datosFaltantes.push('Nombre o referencia clara de la persona.');
  if (dates.length === 0) datosFaltantes.push('Fecha aproximada o periodo de referencia.');
  if (states.length === 0) datosFaltantes.push('Entidad federativa del reporte.');
  if (municipalities.length === 0) datosFaltantes.push('Municipio o alcaldía.');
  if (sources.length === 0) datosFaltantes.push('Número de folio oficial o institución receptora (CNB / fiscalía).');

  const entidadMunicipio =
    municipalities.length > 0 && states.length > 0
      ? `${municipalities[0]}, ${states[0]}`
      : states[0] ?? municipalities[0] ?? 'No especificado';

  const nombreReferencia = names.length > 0 ? names[0] : 'No especificado';
  const fechaReferencia = dates.length > 0 ? dates.join(' · ') : 'No especificado';
  const fuenteOCanal = sources.length > 0 ? sources.join(' · ') : 'No especificado';

  const resumenParts = [
    `Revisión local de ${clean.split(/\s+/).length} palabras.`,
    nombreReferencia !== 'No especificado' ? `Referencia detectada: ${nombreReferencia}.` : 'Sin nombre detectado.',
    entidadMunicipio !== 'No especificado' ? `Ubicación general: ${entidadMunicipio}.` : 'Sin entidad especificada.',
    inconsistencias.length > 0
      ? `Se identificaron ${inconsistencias.length} posible(s) inconsistencia(s) para revisión humana.`
      : 'Sin contradicciones evidentes detectadas automáticamente.',
  ];

  const accionesSugeridas: string[] = [
    'Cotejar cada fecha, nombre y municipio directamente contra la ficha oficial del RNPDNO o el comprobante de reporte.',
  ];
  if (datosFaltantes.some((d) => d.includes('folio'))) {
    accionesSugeridas.push('Solicitar o registrar el número de folio oficial y el nombre de la comisión o fiscalía receptora.');
  }
  if (inconsistencias.length > 0) {
    accionesSugeridas.push('Aclarar variantes ortográficas o diferencias de fecha antes de compartir la ficha públicamente.');
  }
  if (privacyWarnings.length > 0) {
    accionesSugeridas.push('Eliminar teléfonos, correos, CURP o coordenadas antes de distribuir este texto.');
  }

  return {
    resumen: resumenParts.join(' '),
    nombreReferencia,
    fechaReferencia,
    entidadMunicipio,
    fuenteOCanal,
    datosFaltantes,
    inconsistencias,
    alertasPrivacidad: privacyWarnings,
    accionesSugeridas,
    engineLabel: 'Motor local gratuito (sin créditos · ejecutado en tu navegador)',
  };
}

export function formatAnalysisAsPlainText(analysis: LocalDocumentAnalysis): string {
  const lines = [
    'FARO México — Resumen documental para revisión humana',
    `Motor: ${analysis.engineLabel}`,
    '',
    `Resumen: ${analysis.resumen}`,
    `Nombre / referencia: ${analysis.nombreReferencia}`,
    `Fecha(s): ${analysis.fechaReferencia}`,
    `Entidad / municipio: ${analysis.entidadMunicipio}`,
    `Fuente / canal: ${analysis.fuenteOCanal}`,
  ];
  if (analysis.inconsistencias.length > 0) {
    lines.push('', 'Posibles inconsistencias:', ...analysis.inconsistencias.map((i) => `- ${i}`));
  }
  if (analysis.datosFaltantes.length > 0) {
    lines.push('', 'Datos faltantes:', ...analysis.datosFaltantes.map((i) => `- ${i}`));
  }
  if (analysis.alertasPrivacidad.length > 0) {
    lines.push('', 'Alertas de privacidad:', ...analysis.alertasPrivacidad.map((i) => `- ${i}`));
  }
  if (analysis.accionesSugeridas.length > 0) {
    lines.push('', 'Acciones sugeridas:', ...analysis.accionesSugeridas.map((i) => `- ${i}`));
  }
  return lines.join('\n');
}

export function parseCsvRecordsLocal(rawCsv: string): Array<{
  id: string;
  fullName: string;
  reportDate: string;
  state: string;
  municipality: string;
  ageRange: string;
  sourceLabel: string;
  notes: string;
}> {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const out: Array<{
    id: string;
    fullName: string;
    reportDate: string;
    state: string;
    municipality: string;
    ageRange: string;
    sourceLabel: string;
    notes: string;
  }> = [];

  lines.forEach((line, idx) => {
    const cols = line.split(',').map((c) => c.trim());
    if (cols.length < 1 || !cols[0]) return;
    // skip header row if it says nombre
    if (idx === 0 && normalizeText(cols[0]) === 'nombre') return;
    out.push({
      id: `LOCAL-${String(idx + 1).padStart(3, '0')}`,
      fullName: cols[0].slice(0, 120),
      reportDate: cols[1] && /^\d{4}-\d{2}-\d{2}$/.test(cols[1]) ? cols[1] : '',
      state: cols[2] || 'No especificado',
      municipality: cols[3] || 'No especificado',
      ageRange: cols[4] || 'Sin dato',
      sourceLabel: 'Carga local en memoria (sin subir)',
      notes: 'Registro procesado únicamente en el navegador.',
    });
  });

  return out;
}

export function summarizeDuplicatesText(matches: DuplicateCandidate[]): string {
  if (matches.length === 0) return 'Sin coincidencias relevantes en el conjunto actual.';
  return matches
    .slice(0, 5)
    .map((m) => `- ${m.record.id}: ${m.record.fullName} (${m.score}%, ${m.record.state})`)
    .join('\n');
}

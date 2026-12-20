import { useState, useMemo } from 'react';
import { ArrowUpRight, Compass, ShieldCheck, Search, Megaphone, MapPin, Users, Heart } from 'lucide-react';
import {
  IMAGE_ASSETS,
  MEXICO_STATES,
  OFFICIAL_SOURCES,
  type RegionKey,
  type StateRecord,
} from '../data/faroData';
import { computeAggregateSummary } from '../utils/faroLogic';
import type { ViewId } from './TopNav';

interface HeroPanoramaProps {
  onNavigate: (view: ViewId) => void;
}

const REGIONS: RegionKey[] = ['Todas', 'Norte', 'Occidente', 'Centro', 'Sur-Sureste'];

const TIER_CLASSES: Record<StateRecord['referenceTier'], string> = {
  1: 'bg-[#EBF0F5] text-[#1B3B5F] border-[#C9D6E4] hover:bg-[#DDE6F0]',
  2: 'bg-[#CFDCE9] text-[#132B47] border-[#B2C5D8] hover:bg-[#C0D1E2]',
  3: 'bg-[#8FAAC5] text-[#112238] border-[#7795B3] hover:bg-[#7F9DBA]',
  4: 'bg-[#466C92] text-white border-[#385B7E] hover:bg-[#3A5E82]',
  5: 'bg-[#1B3B5F] text-white border-[#132B47] hover:bg-[#132B47]',
};

export function HeroPanorama({ onNavigate }: HeroPanoramaProps) {
  const [regionFilter, setRegionFilter] = useState<RegionKey>('Todas');
  const [selectedCode, setSelectedCode] = useState<string>('NL');
  const [heroImgError, setHeroImgError] = useState(false);

  const summary = useMemo(
    () => computeAggregateSummary(MEXICO_STATES, regionFilter),
    [regionFilter]
  );

  const handleRegionChange = (nextRegion: RegionKey) => {
    setRegionFilter(nextRegion);
    if (nextRegion !== 'Todas') {
      const current = MEXICO_STATES.find((s) => s.code === selectedCode);
      if (!current || current.region !== nextRegion) {
        const firstInRegion = MEXICO_STATES.find((s) => s.region === nextRegion);
        if (firstInRegion) setSelectedCode(firstInRegion.code);
      }
    }
  };

  const selectedState = useMemo(
    () => MEXICO_STATES.find((s) => s.code === selectedCode) ?? MEXICO_STATES[4],
    [selectedCode]
  );

  const gridMatrix = useMemo(() => {
    const cells: Array<{ x: number; y: number; state?: StateRecord }> = [];
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 9; x++) {
        const match = MEXICO_STATES.find((s) => s.gridX === x && s.gridY === y);
        cells.push({ x, y, state: match });
      }
    }
    return cells;
  }, []);

  const registrySources = OFFICIAL_SOURCES.filter((s) => s.category === 'Registro oficial');
  const techSources = OFFICIAL_SOURCES.filter((s) => s.category !== 'Registro oficial');

  return (
    <div className="bg-[#FAF8F4]">
      {/* SOSmx redesigned citizen-first landing */}
      <section className="relative isolate overflow-hidden bg-[#10283f] text-white">
        <div className="absolute inset-0 -z-10 opacity-30">
          <img src={IMAGE_ASSETS.hero} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0d2237] via-[#10283f]/95 to-[#10283f]/65" />
        </div>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-[.14em] text-white/90">
              <span className="h-2 w-2 rounded-full bg-[#e35a68]" /> RED CIUDADANA INDEPENDIENTE · MÉXICO
            </div>
            <div className="mt-7 text-[clamp(3.2rem,7vw,5.8rem)] font-black leading-none tracking-[-.075em]">SOS<span className="text-[#f06472]">mx</span></div>
            <p className="mt-4 text-xs font-bold tracking-[.22em] text-[#b9c9d8]">BUSCA · CONECTA · COLABORA</p>
            <h1 className="mt-7 max-w-xl text-[clamp(2.25rem,4.6vw,4.1rem)] font-semibold leading-[1.04] tracking-[-.045em]">La búsqueda también se construye <span className="text-[#ff7884]">en comunidad.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#d5e0e9] sm:text-lg">Un espacio independiente para consultar fichas, compartir información útil y conectar a familias, ciudadanos y colectivos.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => onNavigate('identidad')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#d63d50] px-6 text-sm font-bold text-white shadow-lg shadow-black/20 hover:bg-[#bd3043]"><Search className="h-4 w-4" /> Consultar fichas</button>
              <button type="button" onClick={() => onNavigate('reportar')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 text-sm font-bold text-white hover:bg-white/15"><Megaphone className="h-4 w-4" /> Compartir información</button>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#c4d2df]">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#9fd1b8]" /> Independiente de instituciones</span>
              <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-[#9fd1b8]" /> Colaboración ciudadana</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-[#9eb7cc]/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.8rem] border border-white/15 bg-[#f8fafc] p-4 text-[#172b40] shadow-[0_30px_90px_rgba(0,0,0,.32)] sm:p-5">
              <div className="flex items-center justify-between border-b border-[#e2e8ef] pb-4">
                <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#607286]">Centro de colaboración</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">¿Cómo puedes ayudar?</h2></div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173653] text-white"><Heart className="h-5 w-5" /></span>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#536477]">Elige una acción. Cada módulo abre su espacio correspondiente dentro de SOSmx.</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => onNavigate('identidad')} className="group flex min-h-[132px] flex-col items-start rounded-2xl border border-[#dce4ec] bg-white p-4 text-left hover:border-[#8ea8c0] hover:shadow-md"><Search className="h-6 w-6 text-[#173f69]" /><span className="mt-4 text-sm font-extrabold">Buscar personas</span><span className="mt-1 text-xs leading-5 text-[#647487]">Consultar fichas disponibles</span></button>
                <button type="button" onClick={() => onNavigate('reportar')} className="group flex min-h-[132px] flex-col items-start rounded-2xl border border-[#dce4ec] bg-white p-4 text-left hover:border-[#d99aa2] hover:shadow-md"><Megaphone className="h-6 w-6 text-[#c52d3d]" /><span className="mt-4 text-sm font-extrabold">Crear reporte</span><span className="mt-1 text-xs leading-5 text-[#647487]">Registrar información</span></button>
                <button type="button" onClick={() => onNavigate('comunidad')} className="group flex min-h-[132px] flex-col items-start rounded-2xl border border-[#dce4ec] bg-white p-4 text-left hover:border-[#9abca9] hover:shadow-md"><Users className="h-6 w-6 text-[#28765d]" /><span className="mt-4 text-sm font-extrabold">Red ciudadana</span><span className="mt-1 text-xs leading-5 text-[#647487]">Aportar pistas y colaborar</span></button>
                <button type="button" onClick={() => onNavigate('ia')} className="group flex min-h-[132px] flex-col items-start rounded-2xl border border-[#dce4ec] bg-white p-4 text-left hover:border-[#8ea8c0] hover:shadow-md"><Compass className="h-6 w-6 text-[#173f69]" /><span className="mt-4 text-sm font-extrabold">Herramientas IA</span><span className="mt-1 text-xs leading-5 text-[#647487]">Análisis y organización</span></button>
              </div>
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-[#eaf1ed] p-3 text-[#24513f]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
                <p className="text-xs leading-5"><strong>Información responsable.</strong> No publicamos datos privados ni presentamos coincidencias automáticas como identificaciones confirmadas.</p>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 bg-[#0b1d30]/75">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 md:grid-cols-4 lg:px-8">
            <div className="flex items-center gap-3"><Search className="h-5 w-5 text-[#ff9aa3]" /><span className="text-xs font-semibold">Consulta de fichas</span></div>
            <div className="flex items-center gap-3"><Megaphone className="h-5 w-5 text-[#ff9aa3]" /><span className="text-xs font-semibold">Reportes ciudadanos</span></div>
            <div className="flex items-center gap-3"><Users className="h-5 w-5 text-[#a9d6bd]" /><span className="text-xs font-semibold">Red de colaboración</span></div>
            <div className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-[#a9d6bd]" /><span className="text-xs font-semibold">Privacidad y cuidado</span></div>
          </div>
        </div>
      </section>

        {/* Operational Utility Ribbon */}
        <div className="mt-10 grid grid-cols-1 gap-6 border-y border-[#DED9CE] py-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-[#5C5A55]">Emergencias y reporte inmediato</p>
            <p className="mt-1 font-mono text-lg font-medium tabular-nums text-[#1B1E23]">911 · 089 anónimo</p>
            <p className="mt-0.5 text-xs text-[#5C5A55]">Atención nacional las 24 horas</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5A55]">Registro oficial federal</p>
            <a
              href="https://consultapublicarnpdno.segob.gob.mx/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#1B3B5F] hover:underline"
            >
              Consulta Pública RNPDNO
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
            <p className="mt-0.5 text-xs text-[#5C5A55]">Comisión Nacional de Búsqueda</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5A55]">Fuente estadística abierta</p>
            <a
              href="https://versionpublicarnpdno.segob.gob.mx/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#1B3B5F] hover:underline"
            >
              Versión Estadística CNB
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
            <p className="mt-0.5 text-xs text-[#5C5A55]">Variables territoriales disociadas</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#5C5A55]">Iniciar un reporte oficial</p>
            <a
              href="https://cnbreporteinicial.segob.gob.mx/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#9A3F20] hover:underline"
            >
              Reporte Inicial en línea
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </a>
            <p className="mt-0.5 text-xs text-[#5C5A55]">Portal oficial SEGOB</p>
          </div>
        </div>

      {/* Interactive National Reference Map (32 Entities) */}
      <section className="border-t border-[#DED9CE] bg-[#EFECE6]/55 py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#5C5A55]">
                SOSmx · MAPA NACIONAL · Espacio público agregado (sin coordenadas confidenciales)
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1B1E23]">
                Panorama territorial por entidad federativa
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#43423E]">
                Este mapa muestra únicamente la estructura agregada de las 32 entidades federativas. Los tonos representan un <strong className="font-semibold text-[#1B1E23]">índice referencial ilustrativo</strong> para demostración del prototipo; para cifras oficiales actualizadas consulta la Versión Estadística RNPDNO.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filtrar entidades por región"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E4DFD5] p-1"
            >
              {REGIONS.map((region) => {
                const active = regionFilter === region;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => handleRegionChange(region)}
                    aria-pressed={active}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#1B1E23] shadow-sm'
                        : 'text-[#43423E] hover:text-[#1B1E23]'
                    }`}
                  >
                    {region}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Tile-Grid Cartogram */}
            <div className="rounded-lg border border-[#DED9CE] bg-white p-5 sm:p-6 lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#5C5A55]">
                  Selecciona una entidad para inspeccionar su estado en la propuesta ({summary.count}{' '}
                  {summary.count === 1 ? 'entidad' : 'entidades'} en filtro)
                </p>
                <div className="flex items-center gap-2 text-xs text-[#5C5A55]">
                  <span>Menor ref.</span>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="h-3 w-4 rounded-sm border border-[#C9D6E4] bg-[#EBF0F5]" />
                    <span className="h-3 w-4 rounded-sm border border-[#B2C5D8] bg-[#CFDCE9]" />
                    <span className="h-3 w-4 rounded-sm border border-[#7795B3] bg-[#8FAAC5]" />
                    <span className="h-3 w-4 rounded-sm border border-[#385B7E] bg-[#466C92]" />
                    <span className="h-3 w-4 rounded-sm border border-[#132B47] bg-[#1B3B5F]" />
                  </div>
                  <span>Mayor ref.</span>
                </div>
              </div>

              <div className="overflow-x-auto pb-2">
                <div
                  className="grid min-w-[540px] grid-cols-9 gap-2"
                  role="grid"
                  aria-label="Mapa cartogramático de las 32 entidades federativas de México"
                >
                  {gridMatrix.map((cell) => {
                    if (!cell.state) {
                      return (
                        <div
                          key={`empty-${cell.x}-${cell.y}`}
                          aria-hidden="true"
                          className="aspect-square"
                        />
                      );
                    }
                    const st = cell.state;
                    const inRegion = regionFilter === 'Todas' || st.region === regionFilter;
                    const isSelected = st.code === selectedState.code;
                    return (
                      <button
                        key={st.code}
                        type="button"
                        onClick={() => setSelectedCode(st.code)}
                        aria-label={`${st.name}, región ${st.region}, índice ilustrativo ${st.referenceIndex}, ${st.pilotStatus}`}
                        aria-pressed={isSelected}
                        className={`relative flex aspect-square flex-col items-center justify-center rounded-md border text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A3F20] focus-visible:ring-offset-1 ${
                          TIER_CLASSES[st.referenceTier]
                        } ${!inRegion ? 'opacity-25' : 'opacity-100'} ${
                          isSelected
                            ? 'ring-2 ring-[#9A3F20] ring-offset-2 ring-offset-white'
                            : ''
                        }`}
                      >
                        <span className="font-mono text-xs font-semibold leading-none">
                          {st.code}
                        </span>
                        <span className="mt-1 font-mono text-[10px] tabular-nums opacity-85">
                          {st.referenceIndex}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#EAE5DC] pt-4 text-xs text-[#5C5A55]">
                <span>
                  Nota metodológica: el cartograma evita superposiciones y omite cualquier ubicación puntual.
                </span>
                <span className="font-mono tabular-nums">
                  Promedio ref. región: <strong className="text-[#1B1E23]">{summary.averageIndex}</strong>/100
                </span>
              </div>
            </div>

            {/* Selected State Detail Panel */}
            <aside
              aria-live="polite"
              className="flex flex-col justify-between rounded-lg border border-[#DED9CE] bg-white p-6 lg:col-span-4"
            >
              <div>
                <p className="text-xs font-medium text-[#5C5A55]">
                  {selectedState.region} · {selectedState.pilotStatus}
                </p>
                <h3 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
                  {selectedState.name}
                </h3>

                <dl className="mt-5 divide-y divide-[#EAE5DC] border-y border-[#EAE5DC] text-sm">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-[#5C5A55]">Índice ref. ilustrativo</dt>
                    <dd className="font-mono font-medium tabular-nums text-[#1B1E23]">
                      {selectedState.referenceIndex} / 100
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs text-[#5C5A55]">Enlace institucional local</dt>
                    <dd className="mt-1 font-medium text-[#1B1E23]">
                      {selectedState.localCommissionName}
                    </dd>
                  </div>
                  <div className="py-3">
                    <dt className="text-xs text-[#5C5A55]">Enfoque prioritario propuesto</dt>
                    <dd className="mt-1 leading-relaxed text-[#43423E]">
                      {selectedState.keyFocus}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 text-xs leading-relaxed text-[#5C5A55]">
                  {selectedState.commissionNote}
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <a
                  href="https://versionpublicarnpdno.segob.gob.mx/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-md bg-[#1B3B5F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#132B47]"
                >
                  Consultar cifras oficiales RNPDNO
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('reportar')}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-md border border-[#DED9CE] bg-[#FAF8F4] px-4 py-2 text-sm font-medium text-[#1B1E23] transition-colors hover:bg-[#EFECE6] cursor-pointer"
                >
                  Preparar carpeta documental
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Editorial Mission & Human Verification */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <figure>
              <div className="overflow-hidden rounded-lg border border-[#DED9CE] bg-[#EFECE6]">
                <img
                  src={IMAGE_ASSETS.familiesWorkshop}
                  alt="Mesa de trabajo comunitaria con mapas impresos y cuadernos de investigación"
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <figcaption className="mt-2.5 font-serif text-xs italic text-[#5C5A55]">
                Fig. 2 — La metodología prioriza el diseño participativo con colectivos, especialistas forenses y expertos en seguridad digital.
              </figcaption>
            </figure>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[#5C5A55]">Principio rector</p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1B1E23]">
              La tecnología acompaña; la verificación es siempre humana
            </h2>
            <p className="editorial-dropcap mt-5 text-base leading-relaxed text-[#43423E]">
              Combinar inteligencia artificial, imágenes satelitales abiertas y cartografía ayuda a ordenar archivos dispersos y reducir duplicidades. Sin embargo, ningún algoritmo puede confirmar la existencia de una fosa clandestina ni sustituir el trabajo forense e institucional.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#43423E]">
              El valor de SOSmx se mide por su exactitud, la tranquilidad que ofrece a las familias y el respeto estricto a la seguridad de quienes buscan—no por la cantidad de ubicaciones que señale.
            </p>

            <div className="mt-7 flex items-start gap-3 rounded-lg border border-[#DED9CE] bg-[#EFECE6]/60 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2F523E]" />
              <p className="text-sm leading-relaxed text-[#1B1E23]">
                <strong>Separación absoluta de espacios:</strong> el portal público muestra únicamente estadísticas agregadas y recursos de apoyo. Cualquier indicio sensible corresponde a sistemas privados autorizados bajo protocolos institucionales.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Official Databases & Open-Source Repositories */}
      <section className="border-t border-[#DED9CE] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-[#5C5A55]">Bases de datos oficiales</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
                Fuentes verificadas de la Comisión Nacional de Búsqueda
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5C5A55]">
                La fuente primaria del sistema es el Registro Nacional de Personas Desaparecidas y No Localizadas (RNPDNO). Toda integración futura requerirá revisar sus condiciones de reutilización y mecanismos oficiales de acceso.
              </p>

              <ul className="mt-6 divide-y divide-[#EAE5DC] border-y border-[#EAE5DC]">
                {registrySources.map((src) => (
                  <li key={src.id} className="py-4">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-4"
                    >
                      <div>
                        <p className="font-medium text-[#1B3B5F] group-hover:underline">
                          {src.title}
                        </p>
                        <p className="mt-1 text-xs text-[#5C5A55]">{src.description}</p>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#5C5A55] group-hover:text-[#1B3B5F]" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-[#5C5A55]">Observación terrestre y código abierto</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
                Infraestructura satelital y repositorios de referencia
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5C5A55]">
                Referencias abiertas evaluadas como base tecnológica para cartografía humanitaria, gestión interna de reportes y series temporales de Sentinel-2.
              </p>

              <div className="mt-6 divide-y divide-[#EAE5DC] border-y border-[#EAE5DC]">
                {techSources.map((src) => (
                  <div key={src.id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-start sm:gap-6">
                    <div>
                      <p className="text-xs text-[#5C5A55]">
                        {src.category} · {src.agency}
                      </p>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 font-medium text-[#1B1E23] hover:text-[#1B3B5F] hover:underline"
                      >
                        {src.title}
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </a>
                      <p className="mt-1 text-xs leading-relaxed text-[#5C5A55]">
                        {src.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

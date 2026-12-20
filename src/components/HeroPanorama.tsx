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
      {/* SOSmx citizen-first landing hero */}
      <section className="relative isolate overflow-hidden bg-[#f8f7f4]">
        <div className="absolute inset-0 -z-10 opacity-45">
          <img src={IMAGE_ASSETS.hero} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f8f7f4] via-[#f8f7f4]/95 to-[#f8f7f4]/65" />
        </div>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 pt-10 sm:px-6 lg:grid-cols-[1.02fr_.98fr] lg:items-center lg:px-8 lg:pb-20 lg:pt-16">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d9e1e8] bg-white/85 px-3 py-1.5 text-[11px] font-bold tracking-[.12em] text-[#173653] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#b52c3b]" /> RED CIUDADANA · MÉXICO
            </div>
            <div className="mt-5 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#173653] text-white shadow-lg"><MapPin className="h-7 w-7" /></span>
              <div className="text-[clamp(2.4rem,5vw,4.4rem)] font-black leading-none tracking-[-.07em] text-[#142b43]">SOS<span className="text-[#c52d3d]">mx</span></div>
            </div>
            <p className="mt-3 text-sm font-semibold tracking-wide text-[#43556a]">BUSCA · CONECTA · ENCUENTRA</p>
            <h1 className="mt-7 max-w-xl font-serif text-[clamp(2.45rem,4.8vw,4.25rem)] font-semibold leading-[1.04] tracking-[-.045em] text-[#172b40]">
              Porque en México, nadie debería <span className="text-[#c52d3d]">desaparecer.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-[#425064] sm:text-lg">
              Un espacio ciudadano para consultar información, compartir pistas y acompañar a las familias con herramientas claras y accesibles.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => onNavigate('identidad')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#c52d3d] px-6 text-sm font-bold text-white shadow-[0_12px_28px_rgba(197,45,61,.22)] hover:bg-[#a92131]">
                <Search className="h-4 w-4" /> Buscar a alguien
              </button>
              <button type="button" onClick={() => onNavigate('reportar')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#cbd5df] bg-white/90 px-6 text-sm font-bold text-[#173653] shadow-sm hover:bg-white">
                <Megaphone className="h-4 w-4" /> Necesito reportar
              </button>
            </div>
            <div className="mt-7 flex items-center gap-2 text-xs font-medium text-[#526174]">
              <ShieldCheck className="h-4 w-4 text-[#2f7258]" /> Tu información se trata con cuidado y respeto.
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[480px]">
            <div className="absolute -inset-5 rounded-[2.8rem] bg-gradient-to-br from-[#dbe5ed] via-white to-[#f2dfe0] blur-xl" />
            <div className="relative rounded-[2.3rem] border-[7px] border-[#172b40] bg-[#172b40] p-2 shadow-[0_30px_80px_rgba(20,43,67,.28)]">
              <div className="overflow-hidden rounded-[1.65rem] bg-[#f8f9fb]">
                <div className="flex items-center justify-between bg-white px-5 py-4">
                  <div className="flex items-center gap-2 text-xl font-black tracking-tight text-[#172b40]">📍 SOS<span className="text-[#c52d3d]">mx</span></div>
                  <span className="text-xs font-semibold text-[#536174]">Ayuda ciudadana</span>
                </div>
                <div className="bg-gradient-to-br from-[#173653] to-[#244d70] px-5 pb-6 pt-5 text-white">
                  <p className="text-xs font-semibold uppercase tracking-[.16em] text-white/70">Estamos contigo</p>
                  <h2 className="mt-2 text-2xl font-bold leading-tight">¿Buscas a alguien?</h2>
                  <p className="mt-1 text-sm text-white/80">Comienza con su nombre o dónde fue visto.</p>
                  <button type="button" onClick={() => onNavigate('identidad')} className="mt-4 flex min-h-12 w-full items-center justify-between rounded-xl bg-white px-4 text-left text-sm text-[#657184] shadow-lg">
                    <span>Nombre, edad o municipio…</span><span className="rounded-lg bg-[#c52d3d] p-2 text-white"><Search className="h-4 w-4" /></span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 p-4">
                  {[
                    {label:'Buscar personas',icon:Search,view:'identidad' as ViewId,color:'text-[#173f69]'},
                    {label:'Reportar desaparición',icon:Megaphone,view:'reportar' as ViewId,color:'text-[#c52d3d]'},
                    {label:'Compartir información',icon:Users,view:'comunidad' as ViewId,color:'text-[#27765d]'},
                    {label:'Mapa nacional',icon:MapPin,view:'satelite' as ViewId,color:'text-[#c52d3d]'}
                  ].map(item => <button key={item.label} type="button" onClick={() => onNavigate(item.view)} className="flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#e0e5eb] bg-white p-3 text-center shadow-[0_4px_16px_rgba(23,43,64,.05)] hover:border-[#9db0c3]"><item.icon className={`h-7 w-7 ${item.color}`} /><span className="text-xs font-bold leading-tight text-[#24384e]">{item.label}</span></button>)}
                </div>
                <div className="mx-4 mb-4 flex items-center gap-3 rounded-xl bg-[#eaf1ed] p-3 text-[#24513f]">
                  <ShieldCheck className="h-6 w-6 shrink-0" />
                  <div><p className="text-xs font-bold">Apoyo con tecnología inteligente</p><p className="mt-0.5 text-[10px] leading-4">Organiza datos y ayuda a encontrar coincidencias para revisión.</p></div>
                </div>
                <div className="px-4 pb-4">
                  <p className="mb-3 text-xs font-bold text-[#25384d]">¿Qué necesitas hacer?</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => onNavigate("identidad")} className="rounded-xl border border-[#e0e5eb] bg-white p-3 text-left"><Search className="h-5 w-5 text-[#173653]" /><span className="mt-2 block text-[11px] font-bold text-[#24384e]">Consultar fichas</span><span className="mt-1 block text-[9px] leading-4 text-[#657184]">Buscar información disponible</span></button>
                    <button type="button" onClick={() => onNavigate("reportar")} className="rounded-xl border border-[#e0e5eb] bg-white p-3 text-left"><Megaphone className="h-5 w-5 text-[#c52d3d]" /><span className="mt-2 block text-[11px] font-bold text-[#24384e]">Crear un reporte</span><span className="mt-1 block text-[9px] leading-4 text-[#657184]">Compartir información</span></button>
                    <button type="button" onClick={() => onNavigate("comunidad")} className="rounded-xl border border-[#e0e5eb] bg-white p-3 text-left"><Users className="h-5 w-5 text-[#27765d]" /><span className="mt-2 block text-[11px] font-bold text-[#24384e]">Comunidad</span><span className="mt-1 block text-[9px] leading-4 text-[#657184]">Aportar una pista</span></button>
                    <button type="button" onClick={() => onNavigate("ia")} className="rounded-xl border border-[#e0e5eb] bg-white p-3 text-left"><Heart className="h-5 w-5 text-[#c52d3d]" /><span className="mt-2 block text-[11px] font-bold text-[#24384e]">Asistente</span><span className="mt-1 block text-[9px] leading-4 text-[#657184]">Orientación y apoyo</span></button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="border-y border-[#e0e5eb] bg-[#142b43] text-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 py-6 sm:px-6 md:grid-cols-4 lg:px-8">
            <div className="flex items-center gap-3"><Search className="h-6 w-6 text-[#f0b9bd]" /><span className="text-xs font-semibold leading-4">Búsqueda de personas</span></div>
            <div className="flex items-center gap-3"><ShieldCheck className="h-6 w-6 text-[#b9d8c8]" /><span className="text-xs font-semibold leading-4">Información protegida</span></div>
            <div className="flex items-center gap-3"><MapPin className="h-6 w-6 text-[#f0b9bd]" /><span className="text-xs font-semibold leading-4">Cobertura nacional</span></div>
            <div className="flex items-center gap-3"><Users className="h-6 w-6 text-[#b9d8c8]" /><span className="text-xs font-semibold leading-4">Apoyo ciudadano</span></div>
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

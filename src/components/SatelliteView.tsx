import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, Columns2, SlidersHorizontal } from 'lucide-react';
import { IMAGE_ASSETS, SENTINEL_BANDS } from '../data/faroData';

type LensMode = 'rgb' | 'ndvi' | 'swir';

const LENS_META: Record<
  LensMode,
  { label: string; description: string; beforeFilter: string; afterFilter: string }
> = {
  rgb: {
    label: 'Color real (RGB · 10 m)',
    description: 'Bandas B2, B3 y B4: muestra caminos rurales, parcelas y diferencias generales de vegetación.',
    beforeFilter: 'none',
    afterFilter: 'none',
  },
  ndvi: {
    label: 'Vigor vegetal (simulación NDVI)',
    description: 'Representación educativa de cómo el infrarrojo cercano (B8) destaca cambios estacionales en vegetación y arroyos.',
    beforeFilter: 'saturate(1.6) hue-rotate(-35deg) contrast(1.08)',
    afterFilter: 'saturate(1.9) hue-rotate(15deg) contrast(1.12)',
  },
  swir: {
    label: 'Humedad y suelo (simulación SWIR)',
    description: 'Representación educativa inspirada en bandas B11/B12 para distinguir humedad superficial, roca y suelo desnudo.',
    beforeFilter: 'sepia(0.55) contrast(1.15) hue-rotate(165deg) saturate(1.2)',
    afterFilter: 'sepia(0.45) contrast(1.18) hue-rotate(175deg) saturate(1.35)',
  },
};

export function SatelliteView() {
  const [sliderValue, setSliderValue] = useState<number>(50);
  const [viewMode, setViewMode] = useState<'slider' | 'side-by-side'>('slider');
  const [lens, setLens] = useState<LensMode>('rgb');

  const activeLens = LENS_META[lens];

  return (
    <div className="bg-[#FAF8F4] pb-20">
      <section className="border-b border-[#DED9CE] bg-white py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#5C5A55]">
            FARO-SAT · Copernicus Sentinel-2 y Google Earth Engine
          </p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-medium leading-tight tracking-tight text-[#1B1E23]">
            Observación responsable de cambios en el paisaje
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#43423E]">
            Los satélites abiertos de la misión Copernicus Sentinel-2 permiten comparar transformaciones estacionales y de cobertura terrestre a escala regional. Son una herramienta de contexto territorial—nunca una prueba directa de enterramientos.
          </p>

          {/* Fundamental Limitation Notice */}
          <div className="mt-7 flex max-w-4xl items-start gap-3 rounded-lg border border-[#D9B6A8] bg-[#F7ECE8] p-4 sm:p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A3F20]" />
            <div>
              <p className="text-sm font-semibold text-[#7A2F16]">
                Limitación científica fundamental
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#5C2B1A]">
                Las imágenes de Sentinel-2 (resolución de 10, 20 y 60 m) <strong>no permiten confirmar la existencia de una fosa clandestina</strong>. Las alteraciones del terreno pueden responder a lluvias, agricultura, construcción, sequía o erosión. Toda interpretación corresponde a especialistas y nunca debe publicarse como acusación.
              </p>
            </div>
          </div>
          <div className="mt-7 max-w-4xl rounded-lg border border-[#C9D6E4] bg-[#EBF0F5] p-4 sm:p-5">
            <p className="text-sm font-semibold text-[#1B3B5F]">¿Tienes información sobre un posible sitio?</p>
            <p className="mt-1 text-sm leading-relaxed text-[#43423E]">No necesitas interpretar imágenes ni investigar por tu cuenta. No ingreses al predio, no excaves ni muevas objetos. Conserva la distancia, evita compartir coordenadas públicamente y comunica la información a personal especializado.</p>
            <a href="https://www.gob.mx/cnb" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#1B3B5F] hover:underline">Consultar a la Comisión Nacional de Búsqueda <ArrowUpRight className="h-4 w-4"/></a>
          </div>
        </div>
      </section>

      {/* Interactive Seasonal Comparison */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#1B1E23]">
              Demostración educativa de cambio estacional
            </h2>
            <p className="mt-1 text-sm text-[#5C5A55]">
              Ejemplo ilustrativo generado para explicar cómo varía el color y la cobertura en matorral semiárido (temporada seca frente a post-lluvias). No corresponde a una escena satelital real ni a un predio bajo investigación.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#E4DFD5] p-1">
              <button
                type="button"
                onClick={() => setViewMode('slider')}
                aria-pressed={viewMode === 'slider'}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'slider' ? 'bg-white text-[#1B1E23] shadow-sm' : 'text-[#43423E]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Deslizador
              </button>
              <button
                type="button"
                onClick={() => setViewMode('side-by-side')}
                aria-pressed={viewMode === 'side-by-side'}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  viewMode === 'side-by-side' ? 'bg-white text-[#1B1E23] shadow-sm' : 'text-[#43423E]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Lado a lado
              </button>
            </div>
          </div>
        </div>

        {/* Spectral Lens Toggle */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-y border-[#DED9CE] py-3">
          <span className="mr-2 text-xs font-medium text-[#5C5A55]">Vista espectral ilustrativa:</span>
          {(Object.keys(LENS_META) as LensMode[]).map((key) => {
            const active = lens === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setLens(key)}
                aria-pressed={active}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1B3B5F] text-white'
                    : 'border border-[#DED9CE] bg-white text-[#43423E] hover:bg-[#EFECE6]'
                }`}
              >
                {LENS_META[key].label}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-xs text-[#5C5A55]">{activeLens.description}</p>

        {/* Viewer */}
        <div className="mt-6">
          {viewMode === 'slider' ? (
            <div className="overflow-hidden rounded-lg border border-[#DED9CE] bg-[#1B1E23]">
              <div className="relative aspect-[16/9] w-full max-h-[540px] select-none overflow-hidden">
                <img
                  src={IMAGE_ASSETS.sentinelAfter}
                  alt="Escena ilustrativa de matorral semiárido después de lluvias"
                  referrerPolicy="no-referrer"
                  style={{ filter: activeLens.afterFilter }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderValue}% 0 0)` }}
                >
                  <img
                    src={IMAGE_ASSETS.sentinelBefore}
                    alt="Escena ilustrativa de matorral semiárido en temporada seca"
                    referrerPolicy="no-referrer"
                    style={{ filter: activeLens.beforeFilter }}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Vertical Split Rule */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow"
                  style={{ left: `${sliderValue}%` }}
                />

                {/* Measured scrim labels */}
                <div className="pointer-events-none absolute top-4 left-4 rounded bg-[#1B1E23]/80 px-2.5 py-1 text-xs font-medium text-white">
                  Referencia seca
                </div>
                <div className="pointer-events-none absolute top-4 right-4 rounded bg-[#1B1E23]/80 px-2.5 py-1 text-xs font-medium text-white">
                  Referencia post-lluvias
                </div>
              </div>

              <div className="flex flex-col gap-3 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <label
                  htmlFor="sentinel-compare-slider"
                  className="text-xs font-medium text-[#1B1E23] whitespace-nowrap"
                >
                  Posición de comparación ({sliderValue}%)
                </label>
                <input
                  id="sentinel-compare-slider"
                  type="range"
                  min={5}
                  max={95}
                  value={sliderValue}
                  onChange={(e) => setSliderValue(Number(e.target.value))}
                  className="w-full max-w-md accent-[#1B3B5F] cursor-pointer"
                />
                <span className="text-xs text-[#5C5A55]">
                  Visualización educativa simulada
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <figure className="overflow-hidden rounded-lg border border-[#DED9CE] bg-white">
                <img
                  src={IMAGE_ASSETS.sentinelBefore}
                  alt="Escena ilustrativa de matorral semiárido en temporada seca"
                  referrerPolicy="no-referrer"
                  style={{ filter: activeLens.beforeFilter }}
                  className="aspect-[16/9] w-full object-cover"
                />
                <figcaption className="p-3 text-xs text-[#5C5A55]">
                  <strong className="text-[#1B1E23]">Referencia A — Temporada seca.</strong> Mayor exposición de suelo claro y menor biomasa en cauces.
                </figcaption>
              </figure>
              <figure className="overflow-hidden rounded-lg border border-[#DED9CE] bg-white">
                <img
                  src={IMAGE_ASSETS.sentinelAfter}
                  alt="Escena ilustrativa de matorral semiárido después de lluvias"
                  referrerPolicy="no-referrer"
                  style={{ filter: activeLens.afterFilter }}
                  className="aspect-[16/9] w-full object-cover"
                />
                <figcaption className="p-3 text-xs text-[#5C5A55]">
                  <strong className="text-[#1B1E23]">Referencia B — Post-lluvias.</strong> Incremento visible de vegetación natural y cambios agrícolas cotidianos.
                </figcaption>
              </figure>
            </div>
          )}
        </div>
      </section>

      {/* Band Resolution Table + External Links */}
      <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-2xl font-medium text-[#1B1E23]">
              Resoluciones espectrales de Copernicus Sentinel-2
            </h2>
            <p className="mt-1.5 text-sm text-[#5C5A55]">
              Cada píxel de 10 m cubre un área de 100 metros cuadrados; los objetos pequeños no son distinguibles individualmente.
            </p>
            <div className="mt-5 overflow-x-auto rounded-lg border border-[#DED9CE] bg-white">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-[#DED9CE] bg-[#EFECE6]/70 text-xs font-medium text-[#5C5A55]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Bandas</th>
                    <th className="px-4 py-3 font-medium">Nombre</th>
                    <th className="px-4 py-3 font-medium">Resolución</th>
                    <th className="px-4 py-3 font-medium">Uso propuesto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5DC]">
                  {SENTINEL_BANDS.map((b) => (
                    <tr key={b.band}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1B3B5F] whitespace-nowrap">
                        {b.band}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#1B1E23]">{b.name}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#43423E] whitespace-nowrap">
                        {b.resolution}
                      </td>
                      <td className="px-4 py-3 text-xs leading-relaxed text-[#5C5A55]">
                        {b.application}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
              Colecciones oficiales
            </h2>
            <div className="mt-5 divide-y divide-[#EAE5DC] border-y border-[#EAE5DC]">
              <div className="py-4">
                <a
                  href="https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B3B5F] hover:underline"
                >
                  Copernicus Data Space (Sentinel-2)
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5A55]">
                  Acceso gratuito oficial a productos multiespectrales de observación terrestre.
                </p>
              </div>
              <div className="py-4">
                <a
                  href="https://developers.google.com/earth-engine/datasets/catalog/sentinel-2?hl=es-419"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B3B5F] hover:underline"
                >
                  Google Earth Engine (Sentinel-2)
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <p className="mt-1 text-xs leading-relaxed text-[#5C5A55]">
                  Catálogo armonizado para construir series temporales territoriales reproducibles.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

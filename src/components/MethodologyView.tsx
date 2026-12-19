import { useState } from 'react';
import { ArrowRight, Lock, Globe, Shield } from 'lucide-react';
import {
  AI_ENGINES,
  EVOLUTION_LEVELS,
  FARO_COMPONENTS,
  IMAGE_ASSETS,
  PILOT_METRICS,
  ROADMAP_STAGES,
} from '../data/faroData';
import type { ViewId } from './TopNav';

interface MethodologyViewProps {
  onNavigate: (view: ViewId, iaTab?: 'assistant' | 'document' | 'duplicates') => void;
}

export function MethodologyView({ onNavigate }: MethodologyViewProps) {
  const [selectedCompId, setSelectedCompId] = useState<string>(FARO_COMPONENTS[0].id);
  const [spaceMode, setSpaceMode] = useState<'public' | 'private'>('public');

  const selectedComp =
    FARO_COMPONENTS.find((c) => c.id === selectedCompId) ?? FARO_COMPONENTS[0];

  return (
    <div className="bg-[#FAF8F4] pb-20">
      {/* Header */}
      <section className="border-b border-[#DED9CE] bg-white py-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#5C5A55]">
              Metodología FARO-360 · Arquitectura abierta y evolutiva
            </p>
            <h1 className="mt-3 font-serif text-4xl font-medium leading-tight tracking-tight text-[#1B1E23]">
              Siete componentes articulados bajo verificación humana
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#43423E]">
              FARO-360 integra organización documental, observación satelital, cartografía responsable y herramientas de apoyo para familiares dentro de una arquitectura modular que separa estrictamente lo público de lo protegido.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#DED9CE] bg-[#EFECE6]">
              <img
                src={IMAGE_ASSETS.editorialArchive}
                alt="Carpetas de archivo organizadas, mapa topográfico y brújula sobre mesa de piedra"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 7-Component Explorer */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-serif text-2xl font-medium text-[#1B1E23]">
          Componentes de FARO-360
        </h2>
        <p className="mt-1.5 text-sm text-[#5C5A55]">
          Selecciona cualquiera de los siete módulos para conocer su alcance y salvaguarda principal.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div
            role="tablist"
            aria-label="Componentes FARO-360"
            className="flex flex-col divide-y divide-[#DED9CE] border-y border-[#DED9CE] lg:col-span-5"
          >
            {FARO_COMPONENTS.map((comp) => {
              const active = comp.id === selectedComp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCompId(comp.id)}
                  className={`flex items-start justify-between gap-4 px-3 py-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EBF0F5] text-[#1B3B5F]'
                      : 'hover:bg-[#EFECE6]/70 text-[#1B1E23]'
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs text-[#5C5A55]">
                      {comp.number} · {comp.code}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold">{comp.title}</p>
                  </div>
                  <span className="shrink-0 text-xs text-[#5C5A55]">{comp.dataScope.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            className="rounded-lg border border-[#DED9CE] bg-white p-6 sm:p-8 lg:col-span-7"
          >
            <p className="font-mono text-xs text-[#5C5A55]">
              {selectedComp.number} · {selectedComp.code} · Ámbito: {selectedComp.dataScope}
            </p>
            <h3 className="mt-2 font-serif text-3xl font-medium text-[#1B1E23]">
              {selectedComp.title}
            </h3>
            <p className="mt-2 text-sm font-medium text-[#1B3B5F]">
              {selectedComp.functionSummary}
            </p>
            <p className="mt-5 text-base leading-relaxed text-[#43423E]">
              {selectedComp.description}
            </p>

            <div className="mt-7 rounded-md border border-[#DED9CE] bg-[#FAF8F4] p-4">
              <div className="flex items-start gap-2.5">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#9A3F20]" />
                <div>
                  <p className="text-xs font-semibold text-[#9A3F20]">
                    Salvaguarda obligatoria
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#43423E]">
                    {selectedComp.safeguard}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public vs. Private Architecture Separation */}
      <section className="border-y border-[#DED9CE] bg-[#EFECE6]/55 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#5C5A55]">Arquitectura de protección</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
                Dos espacios completamente separados
              </h2>
              <p className="mt-2 text-sm text-[#43423E]">
                ¿Cómo presentar información sobre posibles fosas clandestinas sin poner en peligro a familias ni alterar evidencias? Mediante aislamiento estricto.
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#E4DFD5] p-1 self-start">
              <button
                type="button"
                onClick={() => setSpaceMode('public')}
                aria-pressed={spaceMode === 'public'}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  spaceMode === 'public'
                    ? 'bg-white text-[#1B3B5F] shadow-sm'
                    : 'text-[#43423E] hover:text-[#1B1E23]'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Mapa público
              </button>
              <button
                type="button"
                onClick={() => setSpaceMode('private')}
                aria-pressed={spaceMode === 'private'}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  spaceMode === 'private'
                    ? 'bg-white text-[#9A3F20] shadow-sm'
                    : 'text-[#43423E] hover:text-[#1B1E23]'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Sistema privado
              </button>
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-[#DED9CE] bg-white p-6 sm:p-8">
            {spaceMode === 'public' ? (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-[#1B3B5F]">
                    Visible en la web abierta
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#1B1E23]">
                    <li>· Estadísticas agregadas de desapariciones por entidad y periodo.</li>
                    <li>· Información territorial oficial disociada.</li>
                    <li>· Fichas públicas autorizadas con enlace al RNPDNO.</li>
                    <li>· Recursos de apoyo, listas de verificación y campañas verificadas.</li>
                  </ul>
                </div>
                <div className="border-t border-[#EAE5DC] pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8">
                  <p className="text-xs font-semibold text-[#9A3F20]">
                    Excluido estrictamente del portal público
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#43423E]">
                    <li>· Coordenadas precisas de posibles fosas o predios sensibles.</li>
                    <li>· Identidades de informantes, testigos o familiares vulnerables.</li>
                    <li>· Probabilidades automatizadas o acusaciones sin verificación forense.</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-[#9A3F20]">
                    Reservado para equipos autorizados
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm text-[#1B1E23]">
                    <li>· Gestión controlada conforme a protocolos institucionales.</li>
                    <li>· Revisión técnica con especialistas en QGIS, PostGIS y forense.</li>
                    <li>· Registro de procedencia y bitácora de validación humana.</li>
                    <li>· Canalización directa hacia comisiones de búsqueda y fiscalías.</li>
                  </ul>
                </div>
                <div className="border-t border-[#EAE5DC] pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8">
                  <p className="text-xs font-semibold text-[#1B3B5F]">
                    Arquitectura tecnológica propuesta
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#43423E]">
                    Base prevista sobre componentes abiertos: Python para normalización, PostgreSQL/PostGIS para resguardo geoespacial, Google Earth Engine para series Sentinel-2, PyTorch para apoyo de revisión y QGIS para validación cartográfica.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5 AI Engines */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-medium text-[#5C5A55]">FARO-IA</p>
        <h2 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
          Cinco motores de inteligencia artificial humanitaria
        </h2>

        <div className="mt-8 divide-y divide-[#DED9CE] border-y border-[#DED9CE]">
          {AI_ENGINES.map((engine) => (
            <div
              key={engine.id}
              className="grid grid-cols-1 gap-4 py-6 lg:grid-cols-12 lg:items-start lg:gap-8"
            >
              <div className="lg:col-span-3">
                <p className="font-mono text-xs text-[#5C5A55]">{engine.number}</p>
                <h3 className="mt-1 font-serif text-lg font-medium text-[#1B1E23]">
                  {engine.name}
                </h3>
              </div>
              <div className="lg:col-span-4">
                <p className="text-sm leading-relaxed text-[#43423E]">{engine.capability}</p>
              </div>
              <div className="lg:col-span-3">
                <p className="text-xs text-[#5C5A55]">Revisión humana y límite</p>
                <p className="mt-1 text-xs leading-relaxed text-[#43423E]">
                  {engine.humanRole} {engine.limitation}
                </p>
              </div>
              <div className="flex lg:col-span-2 lg:justify-end">
                {engine.availableHere && engine.targetSection ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('ia', engine.targetSection)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#1B3B5F] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Probar módulo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="text-xs text-[#5C5A55]">Fase institucional</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Evolution & National Roadmap (Nuevo León Pilot) */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#5C5A55]">Metodología evolutiva</p>
            <h2 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
              Siete niveles de madurez y calidad
            </h2>
            <ol className="mt-6 space-y-4">
              {EVOLUTION_LEVELS.map((item) => (
                <li key={item.level} className="flex gap-4 border-b border-[#EAE5DC] pb-3.5">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1B3B5F] pt-0.5">
                    0{item.level}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#1B1E23]">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5C5A55]">{item.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#5C5A55]">Plan nacional · 8 etapas</p>
            <h2 className="mt-2 font-serif text-2xl font-medium text-[#1B1E23]">
              Inicio propuesto en Nuevo León y expansión responsable
            </h2>
            <div className="mt-6 overflow-x-auto rounded-lg border border-[#DED9CE] bg-white">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="border-b border-[#DED9CE] bg-[#EFECE6]/70 text-xs font-medium text-[#5C5A55]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Etapa</th>
                    <th className="px-4 py-3 font-medium">Entregable</th>
                    <th className="px-4 py-3 font-medium">Fase</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE5DC]">
                  {ROADMAP_STAGES.map((stage) => {
                    const isPilot = stage.phase === 'Piloto Nuevo León';
                    return (
                      <tr key={stage.stage} className={isPilot ? 'bg-[#EBF0F5]/60' : ''}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-[#1B3B5F]">
                          {stage.stage}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#1B1E23]">{stage.title}</p>
                          <p className="text-xs text-[#5C5A55]">{stage.deliverable}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#43423E] whitespace-nowrap">
                          {stage.phase}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-6">
              <p className="text-xs font-semibold text-[#1B1E23]">
                Indicadores principales de evaluación del piloto
              </p>
              <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs text-[#43423E] sm:grid-cols-2">
                {PILOT_METRICS.map((metric) => (
                  <p key={metric}>· {metric}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

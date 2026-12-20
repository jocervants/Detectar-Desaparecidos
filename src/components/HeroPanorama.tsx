import { ArrowUpRight, Compass, Heart, MapPin, Megaphone, Search, ShieldCheck, Users } from 'lucide-react';
import type { ViewId } from './TopNav';

interface HeroPanoramaProps {
  onNavigate: (view: ViewId) => void;
}

const actions: Array<{ title: string; description: string; view: ViewId; icon: typeof Search; tone: string }> = [
  { title: 'Buscar personas', description: 'Consultar las fichas publicadas en SOSmx.', view: 'identidad', icon: Search, tone: 'text-[#173f69] bg-[#e9f0f6]' },
  { title: 'Compartir información', description: 'Enviar un reporte o una pista para revisión.', view: 'reportar', icon: Megaphone, tone: 'text-[#bd3043] bg-[#faeaed]' },
  { title: 'Red ciudadana', description: 'Conocer el espacio de colaboración comunitaria.', view: 'comunidad', icon: Users, tone: 'text-[#28765d] bg-[#eaf3ee]' },
  { title: 'Asistente de apoyo', description: 'Acceder a las herramientas de orientación disponibles.', view: 'ia', icon: Compass, tone: 'text-[#173f69] bg-[#e9f0f6]' },
];

export function HeroPanorama({ onNavigate }: HeroPanoramaProps) {
  return (
    <div className="bg-[#f5f7fa]">
      <section className="relative isolate overflow-hidden bg-[#10283f] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-24 -top-32 h-[34rem] w-[34rem] rounded-full bg-[#285577]/40 blur-3xl" />
          <div className="absolute -bottom-48 left-[-8rem] h-[30rem] w-[30rem] rounded-full bg-[#9d3445]/25 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(9,27,44,.92),rgba(16,40,63,.96))]" />
        </div>
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold tracking-[.14em] text-white/90">
              <span className="h-2 w-2 rounded-full bg-[#ef6878]" /> RED CIUDADANA INDEPENDIENTE · MÉXICO
            </div>
            <div className="mt-7 text-[clamp(3.2rem,7vw,5.8rem)] font-black leading-none tracking-[-.075em]">SOS<span className="text-[#f06472]">mx</span></div>
            <p className="mt-4 text-xs font-bold tracking-[.22em] text-[#b9c9d8]">BUSCA · CONECTA · COLABORA</p>
            <h1 className="mt-7 max-w-xl text-[clamp(2.25rem,4.6vw,4.1rem)] font-semibold leading-[1.04] tracking-[-.045em]">La búsqueda también se construye <span className="text-[#ff7884]">en comunidad.</span></h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#d5e0e9] sm:text-lg">Un espacio independiente para consultar información disponible, compartir pistas y conectar a familias, ciudadanos y colectivos.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => onNavigate('identidad')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#d63d50] px-6 text-sm font-bold text-white shadow-lg shadow-black/20 transition hover:bg-[#bd3043]"><Search className="h-4 w-4" /> Consultar fichas</button>
              <button type="button" onClick={() => onNavigate('reportar')} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 text-sm font-bold text-white transition hover:bg-white/15"><Megaphone className="h-4 w-4" /> Compartir información</button>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#c4d2df]">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#9fd1b8]" /> Independiente de instituciones</span>
              <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-[#9fd1b8]" /> Colaboración ciudadana</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="relative overflow-hidden rounded-[1.8rem] border border-white/15 bg-[#f8fafc] p-4 text-[#172b40] shadow-[0_30px_90px_rgba(0,0,0,.32)] sm:p-5">
              <div className="flex items-center justify-between border-b border-[#e2e8ef] pb-4">
                <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#607286]">SOSmx · Accesos directos</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">¿Qué necesitas hacer?</h2></div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173653] text-white"><Heart className="h-5 w-5" /></span>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#536477]">Entra directamente a una sección de la plataforma. La disponibilidad de cada servicio se muestra dentro de su propio módulo.</p>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {actions.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button key={item.view} type="button" onClick={() => onNavigate(item.view)} className="group flex min-h-[132px] flex-col items-start rounded-2xl border border-[#dce4ec] bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-[#8ea8c0] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315d80]">
                      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}><Icon className="h-5 w-5" /></span>
                      <span className="mt-3 text-sm font-extrabold">{item.title}</span>
                      <span className="mt-1 text-xs leading-5 text-[#647487]">{item.description}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-[#eaf1ed] p-3 text-[#24513f]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
                <p className="text-xs leading-5"><strong>Información responsable.</strong> Una pista o coincidencia requiere revisión; no equivale por sí sola a una identificación confirmada.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <button type="button" onClick={() => onNavigate('satelite')} className="flex items-center gap-4 rounded-2xl border border-[#dce4ec] bg-white p-5 text-left shadow-sm transition hover:border-[#9bb0c3] hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e9f0f6] text-[#173f69]"><MapPin className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><strong className="block text-sm text-[#172b40]">Explorar mapa</strong><span className="mt-1 block text-xs leading-5 text-[#647487]">Abrir la vista territorial disponible.</span></span>
            <ArrowUpRight className="h-4 w-4 text-[#647487]" />
          </button>
          <button type="button" onClick={() => onNavigate('metodologia')} className="flex items-center gap-4 rounded-2xl border border-[#dce4ec] bg-white p-5 text-left shadow-sm transition hover:border-[#9bb0c3] hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf3ee] text-[#28765d]"><ShieldCheck className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><strong className="block text-sm text-[#172b40]">Cómo trabajamos</strong><span className="mt-1 block text-xs leading-5 text-[#647487]">Conocer criterios, límites y cuidados.</span></span>
            <ArrowUpRight className="h-4 w-4 text-[#647487]" />
          </button>
          <a href="https://www.gob.mx/911" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border border-[#dce4ec] bg-white p-5 text-left shadow-sm transition hover:border-[#9bb0c3] hover:shadow-md sm:col-span-2 lg:col-span-1">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#faeaed] text-[#bd3043]"><Heart className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><strong className="block text-sm text-[#172b40]">Peligro inmediato</strong><span className="mt-1 block text-xs leading-5 text-[#647487]">Si hay riesgo inmediato, llama al 911.</span></span>
            <ArrowUpRight className="h-4 w-4 text-[#647487]" />
          </a>
        </div>
        <p className="mx-auto mt-8 max-w-3xl text-center text-xs leading-5 text-[#6b7785]">SOSmx es una iniciativa independiente de colaboración ciudadana. No representa a una autoridad ni sustituye los mecanismos de emergencia. No se muestran cifras territoriales ni fichas de ejemplo como si fueran casos reales.</p>
      </section>
    </div>
  );
}

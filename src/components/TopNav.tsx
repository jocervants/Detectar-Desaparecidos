import { useState } from 'react';
import { Menu, X, ShieldCheck, ArrowUpRight } from 'lucide-react';

export type ViewId = 'panorama' | 'identidad' | 'metodologia' | 'satelite' | 'ia' | 'reportar' | 'comunidad';

interface TopNavProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
}

const NAV_ITEMS: Array<{ id: ViewId; label: string }> = [
  { id: 'panorama', label: 'Inicio' },
  { id: 'identidad', label: 'Identidad' },
  { id: 'satelite', label: 'Territorio' },
  { id: 'ia', label: 'Inteligencia IA' },
  { id: 'reportar', label: 'Reportar' },
  { id: 'comunidad', label: 'Comunidad' },
];

export function TopNav({ activeView, onNavigate }: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSelect = (view: ViewId) => {
    onNavigate(view);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9E0E7] bg-[#FAF8F4]/90 shadow-[0_4px_24px_rgba(19,43,71,0.045)] backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleSelect('panorama')}
          aria-label="SOSMX, ir al inicio"
          className="group flex shrink-0 items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B5F]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173653] text-white shadow-[0_5px_14px_rgba(23,54,83,.2)] transition-transform group-hover:scale-105">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.1} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-sans text-[19px] font-extrabold tracking-[-.055em] text-[#172B40]">SOS<span className="text-[#c52d3d]">MX</span></span>
            <span className="mt-1.5 text-[9px] font-semibold tracking-[.19em] text-[#66717D]">BUSCA · CONECTA · ENCUENTRA</span>
          </span>
        </button>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#E9EFF4] text-[#173653]'
                    : 'text-[#596675] hover:bg-[#F0EEE9] hover:text-[#172B40]'
                }`}
              >
                {item.label}
                {isActive && <span aria-hidden="true" className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-[#c52d3d]" />}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSelect('reportar')}
            className="hidden min-h-[42px] items-center gap-2 rounded-xl bg-[#c52d3d] px-4 text-[13px] font-bold text-white shadow-[0_5px_14px_rgba(197,45,61,.16)] transition-all hover:-translate-y-0.5 hover:bg-[#a92131] hover:shadow-[0_8px_18px_rgba(197,45,61,.22)] sm:inline-flex"
          >
            Necesito ayuda
            <ArrowUpRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9E0E7] bg-white/80 text-[#173653] transition-colors hover:bg-[#E9EFF4] lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Navegación móvil"
          className="border-t border-[#D9E0E7] bg-[#FAF8F4] px-4 pb-4 pt-3 shadow-lg lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[46px] items-center rounded-xl px-4 text-left text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#E9EFF4] text-[#173653]'
                      : 'text-[#263849] hover:bg-[#F0EEE9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('reportar')}
              className="mt-2 flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#c52d3d] px-4 text-sm font-bold text-white shadow-sm"
            >
              Necesito ayuda
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

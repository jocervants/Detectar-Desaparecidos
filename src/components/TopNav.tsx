import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type ViewId = 'panorama' | 'identidad' | 'metodologia' | 'satelite' | 'ia' | 'reportar' | 'comunidad';

interface TopNavProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
}

const NAV_ITEMS: Array<{ id: ViewId; label: string }> = [
  { id: 'panorama', label: 'Panorama' },
  { id: 'identidad', label: 'Identidad' },
  { id: 'satelite', label: 'Satélite' },
  { id: 'ia', label: 'Asistente IA' },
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
    <header className="sticky top-0 z-40 border-b border-[#DED9CE] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleSelect('panorama')}
          className="font-serif text-xl font-semibold tracking-tight text-[#1B1E23] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B5F] rounded-sm"
        >
          FARO México
        </button>

        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B5F] rounded-sm ${
                  isActive
                    ? 'text-[#1B3B5F]'
                    : 'text-[#5C5A55] hover:text-[#1B1E23]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#1B3B5F]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('reportar')}
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#1B3B5F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#132B47] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B3B5F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F4]"
          >
            Orientación urgente
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DED9CE] text-[#1B1E23] md:hidden cursor-pointer hover:bg-[#EFECE6]"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Navegación móvil"
          className="border-t border-[#DED9CE] bg-[#FAF8F4] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center rounded-md px-3 text-left text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EBF0F5] text-[#1B3B5F]'
                      : 'text-[#1B1E23] hover:bg-[#EFECE6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelect('reportar')}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-md bg-[#1B3B5F] px-4 text-sm font-medium text-white"
            >
              Orientación urgente
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

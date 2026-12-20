import { ArrowUpRight } from 'lucide-react';
import type { ViewId } from './TopNav';

interface FooterProps {
  onNavigate: (view: ViewId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const go = (view: ViewId) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#DED9CE] bg-[#EFECE6]/60">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-serif text-lg font-semibold text-[#1B1E23]">SOSmx</p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#5C5A55]">
              Plataforma ciudadana de apoyo a la búsqueda y organización responsable de información. La tecnología ayuda a encontrar coincidencias y ordenar pistas; los datos de demostración se identifican como tales y los reportes oficiales deben canalizarse por las vías correspondientes.
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-[#1B1E23]">Secciones</p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#5C5A55]">
              <li>
                <button type="button" onClick={() => go('panorama')} className="hover:text-[#1B3B5F] cursor-pointer">
                  Panorama nacional
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('identidad')} className="hover:text-[#1B3B5F] cursor-pointer">
                  FARO-IDENTIDAD (registros)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('metodologia')} className="hover:text-[#1B3B5F] cursor-pointer">
                  Metodología FARO-360
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('satelite')} className="hover:text-[#1B3B5F] cursor-pointer">
                  Análisis satelital Sentinel-2
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('ia')} className="hover:text-[#1B3B5F] cursor-pointer">
                  Asistente e IA documental
                </button>
              </li>
              <li>
                <button type="button" onClick={() => go('reportar')} className="hover:text-[#1B3B5F] cursor-pointer">
                  Orientación y reporte seguro
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-[#1B1E23]">Canales oficiales SEGOB</p>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#5C5A55]">
              <li>
                <a
                  href="https://consultapublicarnpdno.segob.gob.mx/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#1B3B5F]"
                >
                  Consulta Pública RNPDNO
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://versionpublicarnpdno.segob.gob.mx/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#1B3B5F]"
                >
                  Versión Estadística RNPDNO
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </li>
              <li>
                <a
                  href="https://cnbreporteinicial.segob.gob.mx/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#1B3B5F]"
                >
                  Reporte Inicial CNB
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-[#DED9CE] pt-5 text-xs text-[#5C5A55]">
          <p className="mb-3 font-semibold text-[#1B1E23]">Proyecto universitario · SOSmx</p>
          <p className="mb-3">Diseño y desarrollo conceptual: <span className="font-semibold text-[#1B1E23]">Josué Cervantes Alvarado</span></p>
          Emergencias: <span className="font-mono font-medium text-[#1B1E23]">911</span> · Denuncia anónima:{' '}
          <span className="font-mono font-medium text-[#1B1E23]">089</span>
        </div>
      </div>
    </footer>
  );
}

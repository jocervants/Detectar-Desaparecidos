import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4] px-4">
          <div className="max-w-md rounded-lg border border-[#D9B6A8] bg-white p-6 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-[#9A3F20]" />
            <h1 className="mt-3 font-serif text-xl font-medium text-[#1B1E23]">
              Algo interrumpió esta vista
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5C5A55]">
              No se pudo completar la operación solicitada. Tus enlaces oficiales de búsqueda siguen disponibles y puedes recargar la página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-md bg-[#1B3B5F] px-5 py-2 text-sm font-medium text-white hover:bg-[#132B47] cursor-pointer"
            >
              Recargar FARO México
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

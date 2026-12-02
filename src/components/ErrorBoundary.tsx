import React from 'react';
import { HeartHandshake, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Ocurrió un error inesperado.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF8FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-rose-100 shadow-lg text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
              <HeartHandshake className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-[#32172E]">Algo salió mal en Cuppi</h2>
            <p className="text-sm text-[#6E4968] break-words">
              {this.state.message.startsWith('{')
                ? 'Hubo un problema de permisos o conexión con tu espacio.'
                : this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white font-semibold text-sm shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar Cuppi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { ASSETS } from '../data/cuppiContent';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'pill' | 'row' | 'welcome';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'pill' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'row' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FFF8FB] transition-colors cursor-pointer text-left"
        >
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-[#FF4D8D]" />
            <div>
              <span className="text-sm font-bold text-[#32172E] block">
                Descargar App en Android o iPhone
              </span>
              <span className="text-xs text-[#6E4968]">
                Gratis · Sin Play Store ni App Store
              </span>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white text-xs font-bold shrink-0">
            Instalar
          </span>
        </button>
      ) : variant === 'welcome' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-2.5 px-4 rounded-2xl bg-[#FFF5F9] border border-rose-200 text-[#4A1942] font-bold text-xs hover:bg-rose-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4 text-[#FF4D8D]" />
          Descargar gratis en Android o iPhone
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-2.5 px-3 rounded-xl bg-white border border-rose-200 text-[#4A1942] font-bold text-xs hover:bg-rose-50 transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-[#FF4D8D]" />
          Instalar en celular
        </button>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-5 shadow-2xl border border-rose-100 text-left">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={ASSETS.appIcon}
                  alt="Cuppi"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl object-cover border border-rose-100"
                />
                <div>
                  <h3 className="text-base font-extrabold text-[#32172E]">
                    Instala Cuppi gratis en tu celular
                  </h3>
                  <p className="text-xs text-[#6E4968]">Se instala con su icono en tu pantalla</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#6E4968] hover:bg-rose-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isInstallable && (
              <button
                type="button"
                onClick={install}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Instalar ahora en un toque
              </button>
            )}

            <div className="space-y-3">
              <div
                className={`p-4 rounded-2xl border ${
                  !isIOS ? 'bg-emerald-50/70 border-emerald-200' : 'bg-[#FFF8FB] border-rose-100'
                }`}
              >
                <p className="text-xs font-extrabold text-emerald-900 mb-1.5">
                  Android (Google Chrome)
                </p>
                <ol className="text-xs text-[#4A1942] space-y-1 list-decimal list-inside">
                  <li>Abre el enlace de Cuppi en <strong>Google Chrome</strong>.</li>
                  <li>Toca el menú <strong>⋮</strong> (arriba a la derecha).</li>
                  <li>Elige <strong>“Instalar aplicación”</strong> o <strong>“Agregar a pantalla principal”</strong>.</li>
                </ol>
              </div>

              <div
                className={`p-4 rounded-2xl border ${
                  isIOS ? 'bg-sky-50/80 border-sky-200' : 'bg-[#FFF8FB] border-rose-100'
                }`}
              >
                <p className="text-xs font-extrabold text-sky-900 mb-1.5 flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5" />
                  iPhone / iPad (Safari)
                </p>
                <ol className="text-xs text-[#4A1942] space-y-1 list-decimal list-inside">
                  <li>Abre el enlace de Cuppi en <strong>Safari</strong> (no dentro de WhatsApp).</li>
                  <li>Toca el botón <strong>Compartir</strong> (cuadro con flecha hacia arriba).</li>
                  <li>Baja y toca <strong>“Agregar a inicio”</strong> y luego <strong>Agregar</strong>.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#32172E] text-white text-sm font-bold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-lg">
      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
      Sin conexión — Usando datos guardados
    </div>
  );
};

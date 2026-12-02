import React, { useState } from 'react';
import { Globe2, Heart, RefreshCw, Sparkles } from 'lucide-react';
import { ASSETS, TOGETHER_ACTIVITIES } from '../data/cuppiContent';
import { updateSpaceMode } from '../services/cuppiService';
import { AppTab, CuppiSpace, UserPrivate } from '../types';
import { playSuccess, playTap } from '../utils/sound';

interface TogetherModeViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  onNavigate: (tab: AppTab) => void;
}

export const TogetherModeView: React.FC<TogetherModeViewProps> = ({
  user,
  space,
  onNavigate,
}) => {
  const [activityIdx, setActivityIdx] = useState(0);
  const currentActivity = TOGETHER_ACTIVITIES[activityIdx];

  const handleToggleMode = async () => {
    playSuccess(user.soundEnabled);
    const next = space.mode === 'juntos' ? 'distancia' : 'juntos';
    await updateSpaceMode(space.id, next);
  };

  const handleSpinActivity = () => {
    playTap(user.soundEnabled);
    setActivityIdx((prev) => (prev + 1) % TOGETHER_ACTIVITIES.length);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <div className="bg-white rounded-[2rem] border border-rose-100 shadow-sm p-6 sm:p-10 text-center space-y-6">
        <div className="max-w-sm mx-auto aspect-[4/3] rounded-3xl overflow-hidden border-4 border-rose-50 shadow-sm">
          <img
            src={ASSETS.togetherMode}
            alt="Hora de compartir en Cuppi"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="space-y-2 max-w-md mx-auto">
          <p className="text-xs font-bold text-[#FF4D8D]">
            Estado actual: {space.mode === 'juntos' ? 'Modo Juntos activo' : 'Modo A distancia activo'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">
            ¡Hora de compartir!
          </h1>
          <p className="text-sm text-[#6E4968] leading-relaxed">
            Activa el modo Juntos y recibe juegos, retos o actividades pensadas para hacer en el
            mismo lugar.
          </p>
        </div>

        <div className="max-w-sm mx-auto space-y-3">
          <button
            type="button"
            onClick={handleToggleMode}
            className={`w-full py-3.5 px-6 rounded-2xl font-bold text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 ${
              space.mode === 'juntos'
                ? 'bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white'
                : 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white'
            }`}
          >
            {space.mode === 'juntos' ? (
              <>
                <Heart className="w-4 h-4 fill-current" />
                Modo Juntos activado (Cambiar a distancia)
              </>
            ) : (
              <>
                <Globe2 className="w-4 h-4" />
                Activar modo Juntos
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('juegos')}
            className="w-full py-3 px-6 rounded-2xl bg-white border border-rose-200 text-[#4A1942] font-bold text-sm hover:bg-rose-50 transition-colors cursor-pointer"
          >
            Ver juegos y sugerencias
          </button>
        </div>
      </div>

      {/* Interactive Activity Suggestion Card */}
      <div className="bg-gradient-to-br from-[#FFF2F7] via-[#F5EEFF] to-[#EEF8FF] rounded-3xl border border-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#FF4D8D] inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Actividad sugerida para ahora · {currentActivity.badge} · {currentActivity.duration}
          </span>
          <button
            type="button"
            onClick={handleSpinActivity}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#32172E] hover:bg-rose-50 cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Otra idea
          </button>
        </div>
        <h2 className="text-xl font-extrabold text-[#32172E]">{currentActivity.title}</h2>
        <p className="text-sm text-[#5E3A58] leading-relaxed">{currentActivity.detail}</p>
      </div>
    </div>
  );
};

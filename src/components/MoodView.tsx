import React, { useEffect, useState } from 'react';
import { HeartHandshake, MessageCircleHeart, RefreshCw, Sparkles, Wind } from 'lucide-react';
import { ASSETS, EMOTIONAL_PROMPTS, MOOD_DEFINITIONS, NEED_TAGS } from '../data/cuppiContent';
import { createMoodEntry, sendMessage, sendMoodSupport } from '../services/cuppiService';
import { CuppiSpace, MoodEntry, MoodKey, UserPrivate } from '../types';
import { playSuccess, playTap } from '../utils/sound';

interface MoodViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  moods: MoodEntry[];
}

export const MoodView: React.FC<MoodViewProps> = ({ user, space, moods }) => {
  const [selectedMood, setSelectedMood] = useState<MoodKey>('feliz');
  const [energy, setEnergy] = useState(4);
  const [needTag, setNeedTag] = useState<string>(NEED_TAGS[0]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inhala suave' | 'Mantén' | 'Exhala lento'>('Inhala suave');
  const [breathSeconds, setBreathSeconds] = useState(60);
  const [promptIdx, setPromptIdx] = useState(0);

  useEffect(() => {
    if (!breathingActive) return;
    const timer = setInterval(() => {
      setBreathSeconds((prev) => {
        if (prev <= 1) {
          setBreathingActive(false);
          playSuccess(user.soundEnabled);
          return 60;
        }
        const cycle = (60 - prev) % 12;
        if (cycle < 4) setBreathPhase('Inhala suave');
        else if (cycle < 7) setBreathPhase('Mantén');
        else setBreathPhase('Exhala lento');
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [breathingActive, user.soundEnabled]);

  const handleSaveMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await createMoodEntry({
        spaceId: space.id,
        uid: user.uid,
        userName: user.displayName,
        mood: selectedMood,
        energy,
        needTag,
        note,
      });
      playSuccess(user.soundEnabled);
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  const activeMoodDef = MOOD_DEFINITIONS.find((m) => m.key === selectedMood);

  return (
    <div className="space-y-6 pb-8">
      <div className="rounded-3xl bg-gradient-to-r from-[#E6FAEE] via-[#EFF6FF] to-[#FFF1F6] p-5 sm:p-7 border border-white shadow-xs grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        <div className="lg:col-span-2 space-y-2">
          <p className="text-xs font-bold text-emerald-700">Bienestar compartido</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">
            Control Emocional
          </h1>
          <p className="text-sm text-[#5E3A58] max-w-xl">
            Expresa cómo te sientes hoy, qué nivel de energía tienes y qué apoyo necesitas de tu
            pareja o mejores amigos.
          </p>
        </div>
        <div className="aspect-[4/3] max-h-40 w-full rounded-2xl overflow-hidden border-2 border-white shadow-sm">
          <img
            src={ASSETS.emotionalCalm}
            alt="Armonía emocional Cuppi"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Check-in Form */}
        <form
          onSubmit={handleSaveMood}
          className="lg:col-span-3 bg-white rounded-3xl border border-rose-100 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div>
            <h2 className="font-bold text-base text-[#32172E] mb-3">¿Cómo te sientes ahora?</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MOOD_DEFINITIONS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    playTap(user.soundEnabled);
                    setSelectedMood(m.key);
                  }}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    selectedMood === m.key
                      ? `${m.bgClass} ${m.borderClass} ring-2 ring-[#FF4D8D]/40 shadow-xs`
                      : 'bg-[#FFFBFD] border-rose-100 hover:border-rose-200'
                  }`}
                >
                  <span className="text-2xl block">{m.emoji}</span>
                  <span className="text-xs font-bold text-[#32172E] mt-1 block">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {activeMoodDef && (
            <div className={`p-3.5 rounded-2xl ${activeMoodDef.bgClass} border ${activeMoodDef.borderClass} text-xs font-medium ${activeMoodDef.textClass}`}>
              Consejo Cuppi: {activeMoodDef.careTip}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-[#32172E]">Nivel de energía</label>
              <span className="text-xs font-bold text-[#FF4D8D] tabular-nums">{energy} / 5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={energy}
              onChange={(e) => setEnergy(Number(e.target.value))}
              className="w-full accent-[#FF4D8D] cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#32172E] mb-2">
              ¿Qué necesitas hoy?
            </label>
            <div className="flex flex-wrap gap-2">
              {NEED_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setNeedTag(tag)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    needTag === tag
                      ? 'bg-[#32172E] text-white'
                      : 'bg-[#FFF5F9] text-[#6E4968] hover:bg-rose-100'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#32172E] mb-1.5">
              Nota breve (opcional)
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Tuve una mañana intensa, me vendría genial charlar un ratito..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#10B981] to-[#0EA5E9] text-white font-bold text-sm shadow-sm hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {saving ? 'Compartiendo...' : 'Compartir mi estado emocional'}
          </button>
        </form>

        {/* Breathing Guide + Shared Timeline */}
        <div className="lg:col-span-2 space-y-5">
          {/* 1-Minute Guided Breathing */}
          <div className="bg-white rounded-3xl border border-sky-100 p-5 shadow-xs text-center space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-700 flex items-center gap-1.5">
                <Wind className="w-4 h-4" />
                Pausa de calma (1 min)
              </span>
              <span className="text-xs font-bold text-[#6E4968] tabular-nums">
                {breathSeconds}s
              </span>
            </div>

            <div
              className={`w-28 h-28 mx-auto rounded-full bg-gradient-to-br from-sky-200 via-emerald-200 to-violet-200 flex items-center justify-center transition-transform duration-1000 ${
                breathingActive && breathPhase === 'Inhala suave'
                  ? 'scale-110'
                  : breathingActive && breathPhase === 'Exhala lento'
                    ? 'scale-90'
                    : 'scale-100'
              }`}
            >
              <div className="w-20 h-20 rounded-full bg-white/90 flex items-center justify-center px-2">
                <span className="text-xs font-bold text-[#32172E]">
                  {breathingActive ? breathPhase : 'Respira'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playTap(user.soundEnabled);
                if (breathingActive) {
                  setBreathingActive(false);
                  setBreathSeconds(60);
                } else {
                  setBreathSeconds(60);
                  setBreathPhase('Inhala suave');
                  setBreathingActive(true);
                }
              }}
              className="w-full py-2.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold text-xs cursor-pointer"
            >
              {breathingActive ? 'Detener ejercicio' : 'Iniciar respiración guiada'}
            </button>
          </div>

          {/* Emotional Conversation Card */}
          <div className="bg-gradient-to-br from-[#FFF1F6] to-[#F3EDFF] rounded-3xl border border-rose-100 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#FF4D8D]">Pregunta emocional del momento</span>
              <button
                type="button"
                onClick={() => setPromptIdx((i) => (i + 1) % EMOTIONAL_PROMPTS.length)}
                className="text-xs font-bold text-[#6E4968] hover:text-[#32172E] inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Otra
              </button>
            </div>
            <p className="text-sm font-bold text-[#32172E] leading-snug">
              {EMOTIONAL_PROMPTS[promptIdx]}
            </p>
            <button
              type="button"
              onClick={() => {
                playTap(user.soundEnabled);
                sendMessage({
                  spaceId: space.id,
                  senderId: user.uid,
                  senderName: user.displayName,
                  type: 'mood_pulse',
                  metaTitle: 'Conversación emocional',
                  text: EMOTIONAL_PROMPTS[promptIdx],
                });
              }}
              className="w-full py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#FF4D8D] hover:bg-rose-50 cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircleHeart className="w-3.5 h-3.5" />
              Enviar pregunta al chat
            </button>
          </div>

          {/* Shared Mood Timeline */}
          <div className="bg-white rounded-3xl border border-rose-100 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-sm text-[#32172E]">Historial compartido</h3>
            {moods.length === 0 ? (
              <p className="text-xs text-[#8A6784]">
                Aún no hay registros emocionales hoy. Sé el primero en compartir cómo te sientes.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {moods.slice(0, 8).map((entry) => {
                  const def = MOOD_DEFINITIONS.find((m) => m.key === entry.mood);
                  return (
                    <div
                      key={entry.id}
                      className="p-3.5 rounded-2xl bg-[#FFFBFD] border border-rose-100 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{def?.emoji || '😊'}</span>
                          <div>
                            <p className="text-xs font-bold text-[#32172E]">
                              {entry.userName} · {def?.label || entry.mood}
                            </p>
                            <p className="text-[11px] text-[#8A6784] tabular-nums">
                              Energía {entry.energy}/5
                              {entry.needTag ? ` · ${entry.needTag}` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playTap(user.soundEnabled);
                            sendMoodSupport(space.id, entry.id);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-[#FF4D8D] text-[#FF4D8D] hover:text-white text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <HeartHandshake className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{entry.supportCount}</span>
                        </button>
                      </div>
                      {entry.note && (
                        <p className="text-xs text-[#5E3A58] leading-relaxed">{entry.note}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

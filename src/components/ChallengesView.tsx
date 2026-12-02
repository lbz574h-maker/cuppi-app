import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Camera, CheckCircle2, Clapperboard, Heart, Mail, Plus, Shuffle, Trophy, X } from 'lucide-react';
import { CHALLENGE_POOL } from '../data/cuppiContent';
import { completeChallenge, createChallenge } from '../services/cuppiService';
import { Challenge, ChallengeCategory, CuppiSpace, UserPrivate } from '../types';
import { playSuccess, playTap } from '../utils/sound';

interface ChallengesViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  challenges: Challenge[];
}

export const ChallengesView: React.FC<ChallengesViewProps> = ({ user, space, challenges }) => {
  const [filter, setFilter] = useState<'todos' | 'pareja' | 'diarios'>('todos');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [completingItem, setCompletingItem] = useState<Challenge | null>(null);
  const [completionNote, setCompletionNote] = useState('');

  // New challenge form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ChallengeCategory>('pareja');
  const [saving, setSaving] = useState(false);

  const filtered = challenges.filter((c) => {
    if (filter === 'todos') return true;
    if (filter === 'pareja') return c.category === 'pareja' || c.category === 'emocional';
    return c.category === 'diarios' || c.category === 'divertido';
  });

  const getIcon = (cat: ChallengeCategory) => {
    if (cat === 'pareja') return { Icon: Heart, cls: 'bg-rose-50 text-[#FF4D8D]' };
    if (cat === 'emocional') return { Icon: Mail, cls: 'bg-pink-50 text-pink-600' };
    if (cat === 'divertido') return { Icon: Clapperboard, cls: 'bg-violet-50 text-violet-600' };
    return { Icon: Camera, cls: 'bg-sky-50 text-sky-600' };
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingItem || saving) return;
    setSaving(true);
    try {
      await completeChallenge({
        spaceId: space.id,
        challengeId: completingItem.id,
        challengeTitle: completingItem.title,
        uid: user.uid,
        userName: user.displayName,
        completionNote,
      });
      playSuccess(user.soundEnabled);
      confetti({ particleCount: 75, spread: 60, origin: { y: 0.7 } });
      setCompletingItem(null);
      setCompletionNote('');
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || saving) return;
    setSaving(true);
    try {
      await createChallenge({
        spaceId: space.id,
        createdBy: user.uid,
        createdByName: user.displayName,
        title,
        description,
        category,
        points: 40,
      });
      playTap(user.soundEnabled);
      setTitle('');
      setDescription('');
      setShowCreateModal(false);
    } finally {
      setSaving(false);
    }
  };

  const completedCount = challenges.filter((c) => c.status === 'completed').length;

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">Retos</h1>
          <p className="text-sm text-[#6E4968] tabular-nums">
            {completedCount} de {challenges.length} retos completados juntos
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-rose-100">
            {(['todos', 'pareja', 'diarios'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === tab
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow-xs'
                    : 'text-[#6E4968] hover:text-[#32172E]'
                }`}
              >
                {tab === 'todos' ? 'Todos' : tab === 'pareja' ? 'En pareja' : 'Diarios'}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              const existingTitles = new Set(challenges.map((c) => c.title));
              const available = CHALLENGE_POOL.filter((c) => !existingTitles.has(c.title));
              const pool = available.length > 0 ? available : CHALLENGE_POOL;
              const pick = pool[Math.floor(Math.random() * pool.length)];
              setSaving(true);
              try {
                await createChallenge({
                  spaceId: space.id,
                  createdBy: user.uid,
                  createdByName: user.displayName,
                  title: pick.title,
                  description: pick.description,
                  category: pick.category,
                  points: pick.points,
                });
                playTap(user.soundEnabled);
              } finally {
                setSaving(false);
              }
            }}
            className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-[#4A1942] text-xs font-bold hover:bg-rose-50 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#FF4D8D]" />
            Reto sorpresa
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nuevo reto
          </button>
        </div>
      </div>

      {/* Challenge Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((ch) => {
          const { Icon, cls } = getIcon(ch.category);
          const isDone = ch.status === 'completed';
          return (
            <div
              key={ch.id}
              className={`p-5 rounded-3xl border transition-all flex flex-col justify-between gap-4 ${
                isDone
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : 'bg-white border-rose-100 shadow-xs hover:border-rose-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 rounded-2xl ${cls} flex items-center justify-center shrink-0`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-base text-[#32172E]">{ch.title}</h3>
                    <span className="text-xs font-bold text-amber-600 tabular-nums shrink-0">
                      +{ch.points} pts
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#6E4968] mt-1 leading-relaxed">
                    {ch.description}
                  </p>
                  {isDone && ch.completionNote && (
                    <p className="mt-2.5 text-xs text-emerald-800 bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                      “{ch.completionNote}”
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-rose-100/70">
                <span className="text-xs font-semibold text-[#8A6784] capitalize">
                  {ch.category} · {isDone ? 'Completado' : 'Pendiente'}
                </span>
                {isDone ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    Logrado
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playTap(user.soundEnabled);
                      setCompletingItem(ch);
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-[#FF4D8D] text-[#FF4D8D] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Completar reto
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Complete Modal */}
      {completingItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleComplete}
            className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl border border-rose-100"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#FF4D8D] font-bold text-sm">
                <Trophy className="w-5 h-5" />
                Completar reto
              </div>
              <button
                type="button"
                onClick={() => setCompletingItem(null)}
                className="p-1.5 rounded-lg text-[#6E4968] hover:bg-rose-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-lg font-extrabold text-[#32172E]">{completingItem.title}</h3>
            <p className="text-xs text-[#6E4968]">{completingItem.description}</p>
            <div>
              <label className="block text-xs font-bold text-[#32172E] mb-1.5">
                Cuéntale a tu persona favorita cómo les fue (opcional)
              </label>
              <textarea
                rows={3}
                maxLength={350}
                value={completionNote}
                onChange={(e) => setCompletionNote(e.target.value)}
                placeholder="Ej. Nos reímos muchísimo haciéndolo..."
                className="w-full p-3 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Marcar como cumplido 🎉'}
            </button>
          </form>
        </div>
      )}

      {/* Create Challenge Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl border border-rose-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#32172E]">Crear nuevo reto</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-[#6E4968] hover:bg-rose-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#32172E] mb-1">Título</label>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Noche de cocina juntos"
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#32172E] mb-1">Descripción</label>
              <textarea
                required
                rows={3}
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe el reto..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#32172E] mb-1">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ChallengeCategory)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
              >
                <option value="pareja">En pareja / amistad</option>
                <option value="diarios">Diario</option>
                <option value="emocional">Emocional</option>
                <option value="divertido">Divertido</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Creando...' : 'Publicar reto'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

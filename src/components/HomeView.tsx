import React from 'react';
import {
  Camera,
  ChevronRight,
  Gamepad2,
  Globe2,
  Heart,
  HeartHandshake,
  MessageCircleHeart,
  SmilePlus,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { MOOD_DEFINITIONS } from '../data/cuppiContent';
import { updateSpaceMode } from '../services/cuppiService';
import { AppTab, Challenge, CuppiSpace, SpaceMember, UserPrivate } from '../types';
import { playTap } from '../utils/sound';
import { Avatar } from './Avatar';

interface HomeViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  members: SpaceMember[];
  challenges: Challenge[];
  unreadCount: number;
  onNavigate: (tab: AppTab) => void;
  onOpenConnectModal: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  space,
  members,
  challenges,
  unreadCount,
  onNavigate,
  onOpenConnectModal,
}) => {
  const me = members.find((m) => m.uid === user.uid);
  const others = members.filter((m) => m.uid !== user.uid);
  const partner = others[0];
  const partnerMood = MOOD_DEFINITIONS.find((m) => m.key === partner?.currentMood);
  const myMood = MOOD_DEFINITIONS.find((m) => m.key === me?.currentMood);
  const pendingChallenge = challenges.find((c) => c.status === 'pending');

  const handleModeSelect = async (mode: 'juntos' | 'distancia') => {
    playTap(user.soundEnabled);
    if (space.mode !== mode) {
      await updateSpaceMode(space.id, mode);
    }
    if (mode === 'juntos') {
      onNavigate('juntos');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting Header Card */}
      <section className="rounded-3xl bg-gradient-to-r from-[#FFE3EE] via-[#F4E8FF] to-[#E6F4FF] p-5 sm:p-7 border border-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#7A4B73]">
              {space.name} · {space.relationshipType === 'pareja' ? 'Pareja' : 'Amigos'} · Racha{' '}
              <span className="tabular-nums">{space.streakDays}</span> día(s)
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">
              Hola, {user.displayName.split(' ')[0]} <span aria-hidden="true">💖</span>
            </h1>
            <p className="text-sm text-[#5E3A58]">¿Qué quieres hacer hoy?</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex -space-x-2.5">
              <Avatar
                name={user.displayName}
                src={user.avatarUrl}
                color={user.avatarColor}
                size="md"
              />
              {partner ? (
                <Avatar
                  name={partner.displayName}
                  src={partner.avatarUrl}
                  color={partner.avatarColor}
                  size="md"
                />
              ) : (
                <button
                  type="button"
                  onClick={onOpenConnectModal}
                  title="Conectar con pareja o amigo"
                  className="w-10 h-10 rounded-full bg-white/90 border-2 border-dashed border-[#FF4D8D] text-[#FF4D8D] flex items-center justify-center hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              )}
            </div>
            {!partner && (
              <button
                type="button"
                onClick={onOpenConnectModal}
                className="px-3.5 py-2 rounded-xl bg-white text-[#FF4D8D] font-bold text-xs shadow-sm border border-rose-100 hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Invitar ({space.inviteCode})
              </button>
            )}
          </div>
        </div>

        {/* Live Emotional Bar */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate('emocional');
            }}
            className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/85 hover:bg-white transition-colors border border-white text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-2xl shrink-0">{myMood?.emoji || '😊'}</span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#7A4B73]">Tu estado emocional</p>
                <p className="text-sm font-bold text-[#32172E] truncate">
                  {myMood?.label || 'Registrar cómo te sientes'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8A6784] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate(partner ? 'emocional' : 'perfil');
            }}
            className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/85 hover:bg-white transition-colors border border-white text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-2xl shrink-0">
                {partner ? partnerMood?.emoji || '💫' : '💌'}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#7A4B73]">
                  {partner ? partner.displayName : 'Esperando conexión'}
                </p>
                <p className="text-sm font-bold text-[#32172E] truncate">
                  {partner
                    ? partnerMood
                      ? `${partnerMood.label}${partner.currentMoodNote ? ` · ${partner.currentMoodNote}` : ''}`
                      : 'Conectado en tu espacio'
                    : 'Comparte tu código para jugar juntos'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#8A6784] shrink-0" />
          </button>
        </div>
      </section>

      {/* Quick Action 4+1 Colorful Tiles (Screen 3) */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate('chat');
            }}
            className="group p-4 rounded-2xl bg-gradient-to-br from-[#EFE9FF] to-[#E2D9FF] hover:shadow-md transition-all text-left cursor-pointer border border-violet-200/60"
          >
            <div className="w-11 h-11 rounded-xl bg-white text-violet-600 flex items-center justify-center shadow-sm mb-3 group-hover:scale-105 transition-transform">
              <MessageCircleHeart className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-[#32172E]">Chat</p>
            <p className="text-xs text-[#6E4968] mt-0.5">Mensajes en vivo</p>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate('juegos');
            }}
            className="group p-4 rounded-2xl bg-gradient-to-br from-[#FFE4EF] to-[#FFD2E5] hover:shadow-md transition-all text-left cursor-pointer border border-rose-200/60"
          >
            <div className="w-11 h-11 rounded-xl bg-white text-[#FF4D8D] flex items-center justify-center shadow-sm mb-3 group-hover:scale-105 transition-transform">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-[#32172E]">Juegos</p>
            <p className="text-xs text-[#6E4968] mt-0.5">18 online y coop</p>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate('retos');
            }}
            className="group p-4 rounded-2xl bg-gradient-to-br from-[#FFF3D6] to-[#FFE4AD] hover:shadow-md transition-all text-left cursor-pointer border border-amber-200/60"
          >
            <div className="w-11 h-11 rounded-xl bg-white text-amber-500 flex items-center justify-center shadow-sm mb-3 group-hover:scale-105 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-[#32172E]">Retos</p>
            <p className="text-xs text-[#6E4968] mt-0.5">Diarios y en pareja</p>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate('recuerdos');
            }}
            className="group p-4 rounded-2xl bg-gradient-to-br from-[#E2F3FF] to-[#CFEAFF] hover:shadow-md transition-all text-left cursor-pointer border border-sky-200/60"
          >
            <div className="w-11 h-11 rounded-xl bg-white text-sky-600 flex items-center justify-center shadow-sm mb-3 group-hover:scale-105 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-[#32172E]">Recuerdos</p>
            <p className="text-xs text-[#6E4968] mt-0.5">Fotos y notas</p>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(user.soundEnabled);
              onNavigate('emocional');
            }}
            className="col-span-2 sm:col-span-1 group p-4 rounded-2xl bg-gradient-to-br from-[#E0FAEE] to-[#C8F5E1] hover:shadow-md transition-all text-left cursor-pointer border border-emerald-200/60"
          >
            <div className="w-11 h-11 rounded-xl bg-white text-emerald-600 flex items-center justify-center shadow-sm mb-3 group-hover:scale-105 transition-transform">
              <SmilePlus className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-[#32172E]">Emocional</p>
            <p className="text-xs text-[#6E4968] mt-0.5">Check-in y calma</p>
          </button>
        </div>
      </section>

      {/* Modo Juntos vs Modo A distancia (Screen 3) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => handleModeSelect('juntos')}
          className={`p-5 rounded-3xl text-left transition-all cursor-pointer border flex items-center justify-between gap-4 ${
            space.mode === 'juntos'
              ? 'bg-gradient-to-r from-[#FFE5F0] to-[#F4E6FF] border-[#FF4D8D]/40 shadow-sm'
              : 'bg-white border-rose-100 hover:border-rose-200'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FF4D8D] to-[#E11D74] text-white flex items-center justify-center shadow-sm shrink-0">
              <Heart className="w-7 h-7 fill-current" />
            </div>
            <div>
              <p className="font-bold text-base text-[#32172E]">
                Modo Juntos {space.mode === 'juntos' ? '· Activo' : ''}
              </p>
              <p className="text-xs sm:text-sm text-[#6E4968] mt-0.5">
                Disfruta de actividades cuando estén en el mismo lugar.
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#8A6784] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => handleModeSelect('distancia')}
          className={`p-5 rounded-3xl text-left transition-all cursor-pointer border flex items-center justify-between gap-4 ${
            space.mode === 'distancia'
              ? 'bg-gradient-to-r from-[#E4F2FF] to-[#EBE6FF] border-sky-400/50 shadow-sm'
              : 'bg-white border-rose-100 hover:border-sky-200'
          }`}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Globe2 className="w-7 h-7" />
            </div>
            <div>
              <p className="font-bold text-base text-[#32172E]">
                Modo A distancia {space.mode === 'distancia' ? '· Activo' : ''}
              </p>
              <p className="text-xs sm:text-sm text-[#6E4968] mt-0.5">
                Mantén la conexión en vivo, sin importar los kilómetros.
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#8A6784] shrink-0" />
        </button>
      </section>

      {/* Sugerencias para ustedes (Screen 3) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#32172E]">Sugerencias para ustedes</h2>
          <button
            type="button"
            onClick={() => onNavigate('juegos')}
            className="text-xs font-semibold text-[#FF4D8D] hover:underline cursor-pointer"
          >
            Ver todo →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('retos')}
            className="p-4 rounded-2xl bg-white border border-rose-100 hover:border-rose-300 shadow-xs transition-all text-left flex items-center gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#FF4D8D] flex items-center justify-center shrink-0">
              <Heart className="w-6 h-6 fill-current" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm text-[#32172E] truncate">
                {pendingChallenge ? pendingChallenge.title : 'Reto de la semana'}
              </p>
              <p className="text-xs text-[#6E4968] line-clamp-2 mt-0.5">
                {pendingChallenge
                  ? pendingChallenge.description
                  : 'Díganse 3 cosas que admiran del otro'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('juegos')}
            className="p-4 rounded-2xl bg-white border border-rose-100 hover:border-violet-300 shadow-xs transition-all text-left flex items-center gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm text-[#32172E]">Juego en pareja</p>
              <p className="text-xs text-[#6E4968] line-clamp-2 mt-0.5">
                ¿Qué tan bien se conocen? Responde y compara con tu persona favorita.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('emocional')}
            className="p-4 rounded-2xl bg-white border border-rose-100 hover:border-emerald-300 shadow-xs transition-all text-left flex items-center gap-4 cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-sm text-[#32172E]">Control emocional</p>
              <p className="text-xs text-[#6E4968] line-clamp-2 mt-0.5">
                {unreadCount > 0
                  ? `Tienes ${unreadCount} novedades recientes para revisar juntos.`
                  : 'Registra tu energía de hoy o respiren 1 minuto juntos.'}
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};

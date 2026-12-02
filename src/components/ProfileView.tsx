import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import {
  Check,
  Copy,
  Heart,
  HelpCircle,
  KeyRound,
  LogOut,
  Plus,
  Share2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  createExtraSpace,
  joinSpaceByCode,
  switchActiveSpace,
  updateSoundSetting,
} from '../services/cuppiService';
import { CuppiSpace, RelationshipType, SpaceMember, UserPrivate } from '../types';
import { playSuccess, playTap } from '../utils/sound';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  user: UserPrivate;
  activeSpace: CuppiSpace;
  allSpaces: CuppiSpace[];
  members: SpaceMember[];
  totalMemories: number;
  totalChallengesDone: number;
  totalGamesWon: number;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  activeSpace,
  allSpaces,
  members,
  totalMemories,
  totalChallengesDone,
  totalGamesWon,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showNewSpaceModal, setShowNewSpaceModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  const [joinCode, setJoinCode] = useState('');
  const [newSpaceName, setNewSpaceName] = useState('');
  const [newRelType, setNewRelType] = useState<RelationshipType>('amigos');
  const [busy, setBusy] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');

  const partner = members.find((m) => m.uid !== user.uid);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(activeSpace.inviteCode);
    playTap(user.soundEnabled);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyInviteLink = () => {
    const url = `${window.location.origin}/?join=${activeSpace.inviteCode}`;
    navigator.clipboard?.writeText(url);
    playTap(user.soundEnabled);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim() || busy) return;
    setFeedbackError('');
    setBusy(true);
    try {
      await joinSpaceByCode({
        code: joinCode,
        uid: user.uid,
        displayName: user.displayName,
        handle: user.handle,
        avatarUrl: user.avatarUrl,
        avatarColor: user.avatarColor,
      });
      playSuccess(user.soundEnabled);
      setJoinCode('');
      setShowJoinModal(false);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'No se pudo unir al espacio.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSpaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpaceName.trim() || busy) return;
    setBusy(true);
    try {
      await createExtraSpace({
        uid: user.uid,
        displayName: user.displayName,
        handle: user.handle,
        avatarUrl: user.avatarUrl,
        avatarColor: user.avatarColor,
        name: newSpaceName,
        relationshipType: newRelType,
      });
      playSuccess(user.soundEnabled);
      setNewSpaceName('');
      setShowNewSpaceModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Profile Hero Card (Screen 9) */}
      <section className="bg-white rounded-3xl border border-rose-100 p-6 sm:p-8 shadow-xs text-center space-y-5">
        <div className="flex flex-col items-center">
          <Avatar
            name={user.displayName}
            src={user.avatarUrl}
            color={user.avatarColor}
            size="xl"
          />
          <h1 className="mt-4 text-2xl font-extrabold text-[#32172E]">
            {user.displayName} <span aria-hidden="true">💖</span>
          </h1>
          <p className="text-sm text-[#8A6784]">@{user.handle}</p>
        </div>

        {/* 3 Stats */}
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2 border-t border-rose-100">
          <div className="p-3 rounded-2xl bg-[#FFF8FB]">
            <p className="text-2xl font-extrabold text-[#32172E] tabular-nums">{totalMemories}</p>
            <p className="text-xs text-[#6E4968]">Recuerdos</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#FFF8FB]">
            <p className="text-2xl font-extrabold text-[#32172E] tabular-nums">
              {totalChallengesDone}
            </p>
            <p className="text-xs text-[#6E4968]">Retos listos</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#FFF8FB]">
            <p className="text-2xl font-extrabold text-[#32172E] tabular-nums">{totalGamesWon}</p>
            <p className="text-xs text-[#6E4968]">Juegos</p>
          </div>
        </div>
      </section>

      {/* Mi pareja / Mis conexiones & Invite Code */}
      <section className="bg-white rounded-3xl border border-rose-100 p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-[#32172E]">
              {activeSpace.relationshipType === 'pareja' ? 'Mi pareja y conexiones' : 'Mis amigos y conexiones'}
            </h2>
            <p className="text-xs text-[#6E4968]">
              Espacio activo: <span className="font-bold">{activeSpace.name}</span> ·{' '}
              {members.length} miembro(s)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowJoinModal(true)}
              className="px-3.5 py-2 rounded-xl bg-violet-50 text-violet-700 hover:bg-violet-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Unirme con código
            </button>
            <button
              type="button"
              onClick={() => setShowNewSpaceModal(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-50 text-[#FF4D8D] hover:bg-rose-100 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuevo espacio
            </button>
          </div>
        </div>

        {/* Members List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {members.map((m) => (
            <div
              key={m.uid}
              className="p-3.5 rounded-2xl bg-[#FFF8FB] border border-rose-100 flex items-center gap-3"
            >
              <Avatar name={m.displayName} src={m.avatarUrl} color={m.avatarColor} size="md" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-[#32172E] truncate">
                  {m.displayName} {m.uid === user.uid ? '(Tú)' : '💖'}
                </p>
                <p className="text-xs text-[#6E4968] truncate">
                  @{m.handle} · {m.currentMood ? `Ánimo: ${m.currentMood}` : 'Conectado'}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Invite Box */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFF0F6] to-[#F4EEFF] border border-rose-200/80 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#4A1942]">
              {partner
                ? 'Código privado de este espacio'
                : 'Invita a tu pareja o mejores amigos a este espacio'}
            </p>
            <p className="text-xl font-extrabold tracking-widest text-[#FF4D8D] mt-0.5 tabular-nums">
              {activeSpace.inviteCode}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#32172E] hover:bg-rose-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode ? 'Código copiado' : 'Copiar código'}
            </button>
            <button
              type="button"
              onClick={handleCopyInviteLink}
              className="px-3.5 py-2 rounded-xl bg-[#FF4D8D] text-white text-xs font-bold hover:opacity-95 cursor-pointer inline-flex items-center gap-1.5"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              {copiedLink ? 'Enlace copiado' : 'Compartir enlace'}
            </button>
          </div>
        </div>

        {/* Space Switcher if user belongs to multiple spaces */}
        {allSpaces.length > 1 && (
          <div className="space-y-2 pt-2 border-t border-rose-100">
            <p className="text-xs font-bold text-[#6E4968]">Cambiar entre tus espacios:</p>
            <div className="flex flex-wrap gap-2">
              {allSpaces.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => switchActiveSpace(user.uid, sp.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    sp.id === activeSpace.id
                      ? 'bg-[#32172E] text-white'
                      : 'bg-[#FFF8FB] text-[#6E4968] border border-rose-100 hover:border-rose-300'
                  }`}
                >
                  {sp.name} ({sp.relationshipType})
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Settings List (Screen 9) */}
      <section className="bg-white rounded-3xl border border-rose-100 divide-y divide-rose-100 shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => updateSoundSetting(user.uid, !user.soundEnabled)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FFF8FB] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            {user.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-[#FF4D8D]" />
            ) : (
              <VolumeX className="w-5 h-5 text-[#8A6784]" />
            )}
            <span className="text-sm font-bold text-[#32172E]">Sonidos interactivos</span>
          </div>
          <span className="text-xs font-bold text-[#6E4968]">
            {user.soundEnabled ? 'Activados' : 'Silenciados'}
          </span>
        </button>

        <PWAInstallButton variant="row" />

        <button
          type="button"
          onClick={() => setShowHelpModal(true)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#FFF8FB] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <HelpCircle className="w-5 h-5 text-violet-600" />
            <span className="text-sm font-bold text-[#32172E]">Ayuda y cómo conectar</span>
          </div>
          <span className="text-xs font-semibold text-[#8A6784]">Guía rápida</span>
        </button>

        <button
          type="button"
          onClick={() => signOut(auth)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-rose-50/60 transition-colors cursor-pointer text-rose-600"
        >
          <div className="flex items-center gap-3">
            <LogOut className="w-5 h-5" />
            <span className="text-sm font-bold">Cerrar sesión</span>
          </div>
        </button>
      </section>

      {/* Join Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 shadow-2xl border border-rose-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#32172E]">Unirme a un espacio</h3>
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="p-1.5 rounded-lg text-[#6E4968] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#6E4968]">
              Ingresa el código que te compartió tu pareja o amigo (ej. CUP-7B2K).
            </p>
            <input
              type="text"
              required
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="CUP-XXXX"
              className="w-full px-4 py-3 rounded-xl bg-[#FFF8FB] border border-rose-200 text-center font-extrabold tracking-widest uppercase"
            />
            {feedbackError && <p className="text-xs text-rose-600 font-semibold">{feedbackError}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Conectando...' : 'Conectar ahora'}
            </button>
          </form>
        </div>
      )}

      {/* New Space Modal */}
      {showNewSpaceModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSpaceSubmit}
            className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-4 shadow-2xl border border-rose-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#32172E]">Crear nuevo espacio</h3>
              <button
                type="button"
                onClick={() => setShowNewSpaceModal(false)}
                className="p-1.5 rounded-lg text-[#6E4968] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewRelType('pareja')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  newRelType === 'pareja'
                    ? 'bg-[#FF4D8D] text-white'
                    : 'bg-[#FFF8FB] text-[#6E4968] border border-rose-100'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                Pareja
              </button>
              <button
                type="button"
                onClick={() => setNewRelType('amigos')}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  newRelType === 'amigos'
                    ? 'bg-violet-600 text-white'
                    : 'bg-[#FFF8FB] text-[#6E4968] border border-rose-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Amigos
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={50}
              value={newSpaceName}
              onChange={(e) => setNewSpaceName(e.target.value)}
              placeholder="Nombre del espacio"
              className="w-full px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Creando...' : 'Crear espacio'}
            </button>
          </form>
        </div>
      )}

      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl border border-rose-100">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#32172E]">¿Cómo conectar en Cuppi?</h3>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="p-1.5 rounded-lg text-[#6E4968] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <ol className="text-sm text-[#5E3A58] space-y-2.5 list-decimal list-inside">
              <li>Copia tu código o enlace de invitación desde tu Perfil.</li>
              <li>Envíaselo a tu pareja o mejores amigos por WhatsApp o mensaje.</li>
              <li>Al iniciar sesión con Google, ingresan el código y quedan conectados en vivo.</li>
              <li>Pueden tener espacios separados para tu pareja y para tu grupo de amigos.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#32172E] text-white text-sm font-bold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

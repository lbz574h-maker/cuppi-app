import React, { useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowRight, Heart, KeyRound, Sparkles, Users } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { ASSETS, AVATAR_COLORS } from '../data/cuppiContent';
import { createAccountAndSpace } from '../services/cuppiService';
import { RelationshipType } from '../types';
import { playSuccess, playTap } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface WelcomeAuthViewProps {
  firebaseUser: User | null;
  needsOnboarding: boolean;
  initialJoinCode?: string;
  onOnboardingComplete: () => void;
}

export const WelcomeAuthView: React.FC<WelcomeAuthViewProps> = ({
  firebaseUser,
  needsOnboarding,
  initialJoinCode = '',
  onOnboardingComplete,
}) => {
  const [step, setStep] = useState<'welcome' | 'login'>(
    firebaseUser && needsOnboarding ? 'login' : 'welcome',
  );
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Onboarding profile state
  const [displayName, setDisplayName] = useState(
    firebaseUser?.displayName || '',
  );
  const [handle, setHandle] = useState(
    (firebaseUser?.email?.split('@')[0] || 'cuppi_user').replace(/[^a-zA-Z0-9_.]/g, ''),
  );
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);
  const [onboardingMode, setOnboardingMode] = useState<'create' | 'join'>(
    initialJoinCode ? 'join' : 'create',
  );
  const [relationshipType, setRelationshipType] = useState<RelationshipType>('pareja');
  const [spaceName, setSpaceName] = useState('Nuestro Lugar');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [saving, setSaving] = useState(false);

  const handleGoogleSignIn = async () => {
    playTap(true);
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user.displayName && !displayName) {
        setDisplayName(res.user.displayName);
      }
      if (res.user.email) {
        setHandle(
          res.user.email
            .split('@')[0]
            .toLowerCase()
            .replace(/[^a-z0-9_.]/g, ''),
        );
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? 'No pudimos completar el inicio de sesión. Intenta nuevamente.'
          : 'Error al iniciar sesión.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setAuthError('');
    setSaving(true);
    try {
      await createAccountAndSpace({
        uid: firebaseUser.uid,
        email: firebaseUser.email || 'usuario@cuppi.app',
        displayName: displayName || firebaseUser.displayName || 'Mi perfil',
        handle,
        avatarUrl: firebaseUser.photoURL,
        avatarColor,
        relationshipType,
        spaceName: spaceName || (relationshipType === 'pareja' ? 'Nuestro Lugar' : 'Nuestro Grupo'),
        joinCode: onboardingMode === 'join' ? joinCode : undefined,
      });
      playSuccess(true);
      onOnboardingComplete();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No pudimos crear tu cuenta.');
    } finally {
      setSaving(false);
    }
  };

  // Show Onboarding form if signed in with Google and profile doesn't exist yet
  if (firebaseUser && needsOnboarding) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF3F8] via-[#F7F3FF] to-[#EFF8FF] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl bg-white/95 backdrop-blur-md rounded-3xl shadow-xl shadow-rose-900/5 border border-rose-100 p-6 sm:p-10">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-rose-500">Paso final · Bienvenida</p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">
                Crea tu perfil en Cuppi
              </h1>
            </div>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="text-xs font-semibold text-[#6E4968] hover:text-rose-600 px-3 py-2 rounded-lg cursor-pointer"
            >
              Cambiar cuenta
            </button>
          </div>

          <form onSubmit={handleCreateProfile} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#32172E] mb-1.5">
                  Tu nombre o apodo
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej. Luana"
                  className="w-full px-4 py-3 rounded-xl bg-[#FFF8FB] border border-rose-200/80 text-sm text-[#32172E] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#32172E] mb-1.5">
                  Usuario (@handle)
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9_.]/g, ''))}
                  placeholder="luana.cuppi"
                  className="w-full px-4 py-3 rounded-xl bg-[#FFF8FB] border border-rose-200/80 text-sm text-[#32172E] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#32172E] mb-2">
                Elige tu color favorito
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                    className={`w-10 h-10 rounded-full transition-transform cursor-pointer ${
                      avatarColor === c ? 'ring-4 ring-offset-2 ring-[#32172E] scale-110' : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-rose-100">
              <label className="block text-sm font-semibold text-[#32172E] mb-3">
                ¿Cómo quieres empezar?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => setOnboardingMode('create')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    onboardingMode === 'create'
                      ? 'bg-gradient-to-br from-rose-50 to-pink-50 border-[#FF4D8D] shadow-sm'
                      : 'bg-white border-rose-100 hover:border-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-[#32172E] text-sm">
                    <Sparkles className="w-4 h-4 text-[#FF4D8D]" />
                    Crear nuevo espacio
                  </div>
                  <p className="text-xs text-[#6E4968] mt-1">
                    Recibe tu código único para invitar a tu pareja o amigos.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardingMode('join')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    onboardingMode === 'join'
                      ? 'bg-gradient-to-br from-violet-50 to-indigo-50 border-violet-500 shadow-sm'
                      : 'bg-white border-rose-100 hover:border-rose-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-[#32172E] text-sm">
                    <KeyRound className="w-4 h-4 text-violet-600" />
                    Tengo un código
                  </div>
                  <p className="text-xs text-[#6E4968] mt-1">
                    Conéctate ahora mismo al espacio de alguien especial.
                  </p>
                </button>
              </div>

              {onboardingMode === 'create' ? (
                <div className="space-y-4 bg-[#FFF8FB] p-4 rounded-2xl border border-rose-100">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRelationshipType('pareja');
                        if (spaceName === 'Nuestro Grupo') setSpaceName('Nuestro Lugar');
                      }}
                      className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        relationshipType === 'pareja'
                          ? 'bg-[#FF4D8D] text-white shadow-sm'
                          : 'bg-white text-[#6E4968] border border-rose-100'
                      }`}
                    >
                      <Heart className="w-4 h-4" />
                      Modo Pareja
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRelationshipType('amigos');
                        if (spaceName === 'Nuestro Lugar') setSpaceName('Nuestro Grupo');
                      }}
                      className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        relationshipType === 'amigos'
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'bg-white text-[#6E4968] border border-rose-100'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      Modo Amigos
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6E4968] mb-1">
                      Nombre de su espacio
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={spaceName}
                      onChange={(e) => setSpaceName(e.target.value)}
                      placeholder="Ej. Luana & Matías"
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-rose-200 text-sm text-[#32172E] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-violet-50/60 p-4 rounded-2xl border border-violet-200">
                  <label className="block text-xs font-semibold text-violet-900 mb-1.5">
                    Código de invitación (ej. CUP-4829)
                  </label>
                  <input
                    type="text"
                    required
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="CUP-XXXX"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-violet-200 text-base font-bold tracking-wider text-center uppercase text-[#32172E] focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
              )}
            </div>

            {authError && (
              <p className="text-sm text-rose-600 font-medium bg-rose-50 px-4 py-3 rounded-xl border border-rose-200">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#FF4D8D] via-[#EC4899] to-[#8B5CF6] text-white font-bold text-base shadow-lg shadow-rose-500/20 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Preparando tu lugar favorito...' : 'Entrar a Cuppi'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF1F6] via-[#F9F4FF] to-[#EEF7FF] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Soft colorful ambient blobs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 rounded-full bg-rose-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 w-96 h-96 rounded-full bg-violet-200/45 blur-3xl" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white/90 backdrop-blur-xl rounded-[2rem] shadow-2xl shadow-rose-900/10 border border-white overflow-hidden">
        {/* Left colorful artwork side */}
        <div className="bg-gradient-to-br from-[#FFE5F0] via-[#F4EAFF] to-[#E6F4FF] p-8 sm:p-12 flex flex-col items-center justify-center text-center">
          <div className="w-52 h-52 sm:w-60 sm:h-60 rounded-[2.25rem] overflow-hidden shadow-xl shadow-rose-500/20 mb-6 bg-white border-4 border-white">
            <img
              src={ASSETS.appIcon}
              alt="Icono oficial de Cuppi"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#4A1942]">
            Cuppi
          </h1>
          <p className="mt-3 text-base sm:text-lg font-medium text-[#6E4968] max-w-xs text-balance">
            Más que una app, es tu lugar favorito
          </p>
          <div className="mt-6 flex items-center gap-3 text-xs font-semibold text-[#7A4B73]">
            <span>Chat en vivo</span>
            <span aria-hidden="true">·</span>
            <span>Juegos y retos</span>
            <span aria-hidden="true">·</span>
            <span>Control emocional</span>
          </div>
        </div>

        {/* Right interactive Welcome / Auth side */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          {step === 'welcome' ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#32172E] text-balance">
                  Conecta, juega y comparte momentos juntos
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#6E4968] leading-relaxed">
                  Un espacio colorido y privado para parejas y mejores amigos: jueguen en vivo,
                  respondan preguntas profundas, guarden recuerdos y cuiden cómo se sienten cada día.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-left">
                <div className="p-3.5 rounded-2xl bg-rose-50/80 border border-rose-100">
                  <p className="font-bold text-sm text-rose-900">Juegos en vivo</p>
                  <p className="text-xs text-rose-700/80 mt-0.5">
                    Verdad o reto, Preguntas, Memoria y Tic Tac Toe
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-violet-50/80 border border-violet-100">
                  <p className="font-bold text-sm text-violet-900">Control emocional</p>
                  <p className="text-xs text-violet-700/80 mt-0.5">
                    Comparte tu ánimo, energía y qué necesitas hoy
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    playTap(true);
                    setStep('login');
                  }}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white font-bold text-base shadow-lg shadow-rose-500/25 hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
                >
                  Comenzar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap(true);
                    setStep('login');
                  }}
                  className="w-full py-3 px-6 rounded-2xl bg-white border border-rose-200 text-[#4A1942] font-semibold text-sm hover:bg-rose-50/60 transition-colors cursor-pointer"
                >
                  Iniciar sesión
                </button>
                <PWAInstallButton variant="welcome" />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <button
                  type="button"
                  onClick={() => setStep('welcome')}
                  className="text-xs font-semibold text-[#6E4968] hover:text-[#FF4D8D] mb-3 cursor-pointer"
                >
                  ← Volver
                </button>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">
                  Crea tu cuenta o inicia sesión
                </h2>
                <p className="mt-2 text-sm text-[#6E4968]">
                  Conecta con tu cuenta de Google para sincronizar tu chat, partidas y recuerdos en
                  tiempo real desde cualquier dispositivo.
                </p>
              </div>

              {initialJoinCode && (
                <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200 text-xs font-medium text-violet-900">
                  Tienes una invitación lista con el código{' '}
                  <span className="font-bold">{initialJoinCode}</span>. Inicia sesión para unirte.
                </div>
              )}

              {authError && (
                <p className="text-sm text-rose-600 font-medium bg-rose-50 px-4 py-3 rounded-xl border border-rose-200">
                  {authError}
                </p>
              )}

              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignIn}
                className="w-full py-3.5 px-6 rounded-2xl bg-white border-2 border-rose-200 hover:border-[#FF4D8D] text-[#32172E] font-bold text-sm shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.1-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.4 7.4 24 12 24z"
                  />
                </svg>
                {authLoading ? 'Conectando...' : 'Continuar con Google'}
              </button>

              <p className="text-xs text-center text-[#8A6784]">
                Al entrar podrás elegir modo Pareja o Amigos, personalizar tu perfil y compartir tu
                código privado.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

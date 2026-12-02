import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Camera,
  Check,
  Copy,
  Gamepad2,
  Heart,
  Home,
  MessageCircleHeart,
  Share2,
  SmilePlus,
  Sparkles,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Avatar } from './components/Avatar';
import { ASSETS } from './data/cuppiContent';
import { ChallengesView } from './components/ChallengesView';
import { ChatView } from './components/ChatView';
import { GamesView } from './components/GamesView';
import { HomeView } from './components/HomeView';
import { MemoriesView } from './components/MemoriesView';
import { MoodView } from './components/MoodView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { TogetherModeView } from './components/TogetherModeView';
import { WelcomeAuthView } from './components/WelcomeAuthView';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AppTab,
  Challenge,
  ChatMessage,
  CuppiNotification,
  CuppiSpace,
  GameSession,
  MemoryItem,
  MoodEntry,
  SpaceMember,
  UserPrivate,
} from './types';
import { playTap } from './utils/sound';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserPrivate | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);

  const [spaces, setSpaces] = useState<CuppiSpace[]>([]);
  const [members, setMembers] = useState<SpaceMember[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [games, setGames] = useState<GameSession[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [notifications, setNotifications] = useState<CuppiNotification[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('inicio');
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const initialJoinCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('join') || '').toUpperCase();
  }, []);

  // 1. Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (!u) {
        setUserProfile(null);
        setProfileChecked(false);
        setSpaces([]);
      }
    });
    return () => unsub();
  }, []);

  // 2. Private User Profile Listener
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', firebaseUser.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserPrivate);
        } else {
          setUserProfile(null);
        }
        setProfileChecked(true);
      },
      (err) => handleFirestoreError(err, OperationType.GET, path),
    );
    return () => unsub();
  }, [authReady, firebaseUser]);

  // 3. Spaces Listener (only spaces where user is a member)
  useEffect(() => {
    if (!authReady || !firebaseUser || !userProfile) return;
    const q = query(
      collection(db, 'spaces'),
      where('memberIds', 'array-contains', firebaseUser.uid),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: CuppiSpace[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CuppiSpace, 'id'>),
        }));
        setSpaces(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'spaces'),
    );
    return () => unsub();
  }, [authReady, firebaseUser, userProfile]);

  const activeSpace = useMemo(() => {
    if (spaces.length === 0) return null;
    if (userProfile?.activeSpaceId) {
      const found = spaces.find((s) => s.id === userProfile.activeSpaceId);
      if (found) return found;
    }
    return spaces[0];
  }, [spaces, userProfile?.activeSpaceId]);

  // 4. Space Subcollection Listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || !activeSpace) return;
    const sid = activeSpace.id;

    const unsubMembers = onSnapshot(
      collection(db, 'spaces', sid, 'members'),
      (snap) =>
        setMembers(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SpaceMember, 'id'>) })),
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/members`),
    );

    const unsubMessages = onSnapshot(
      query(collection(db, 'spaces', sid, 'messages'), orderBy('createdAt', 'asc'), limit(120)),
      (snap) =>
        setMessages(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })),
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/messages`),
    );

    const unsubGames = onSnapshot(
      query(collection(db, 'spaces', sid, 'games'), orderBy('updatedAt', 'desc'), limit(20)),
      (snap) =>
        setGames(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GameSession, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/games`),
    );

    const unsubChallenges = onSnapshot(
      query(collection(db, 'spaces', sid, 'challenges'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) =>
        setChallenges(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Challenge, 'id'>) })),
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/challenges`),
    );

    const unsubMemories = onSnapshot(
      query(collection(db, 'spaces', sid, 'memories'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) =>
        setMemories(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryItem, 'id'>) })),
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/memories`),
    );

    const unsubMoods = onSnapshot(
      query(collection(db, 'spaces', sid, 'moods'), orderBy('createdAt', 'desc'), limit(30)),
      (snap) =>
        setMoods(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MoodEntry, 'id'>) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/moods`),
    );

    const unsubNotifs = onSnapshot(
      query(
        collection(db, 'spaces', sid, 'notifications'),
        orderBy('createdAt', 'desc'),
        limit(30),
      ),
      (snap) =>
        setNotifications(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CuppiNotification, 'id'>) })),
        ),
      (err) => handleFirestoreError(err, OperationType.LIST, `spaces/${sid}/notifications`),
    );

    return () => {
      unsubMembers();
      unsubMessages();
      unsubGames();
      unsubChallenges();
      unsubMemories();
      unsubMoods();
      unsubNotifs();
    };
  }, [authReady, firebaseUser, activeSpace?.id]);

  // Loading state
  if (!authReady || (firebaseUser && !profileChecked)) {
    return (
      <div className="min-h-screen bg-[#FFF8FB] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img
            src={ASSETS.appIcon}
            alt="Cuppi"
            referrerPolicy="no-referrer"
            className="w-16 h-16 mx-auto rounded-2xl object-cover shadow-lg border-2 border-white"
          />
          <p className="font-display font-bold text-lg text-[#4A1942]">Cargando Cuppi...</p>
        </div>
      </div>
    );
  }

  // Welcome / Login / Onboarding
  if (!firebaseUser || !userProfile || !activeSpace) {
    return (
      <WelcomeAuthView
        firebaseUser={firebaseUser}
        needsOnboarding={Boolean(firebaseUser && profileChecked && !userProfile)}
        initialJoinCode={initialJoinCode}
        onOnboardingComplete={() => setActiveTab('inicio')}
      />
    );
  }

  const unreadCount = notifications.filter(
    (n) => !n.readByUids?.includes(userProfile.uid),
  ).length;

  const partner = members.find((m) => m.uid !== userProfile.uid);
  const completedChallengesCount = challenges.filter((c) => c.status === 'completed').length;
  const totalGamesWon = members.reduce((sum, m) => sum + (m.statsGamesWon || 0), 0);

  const navigate = (tab: AppTab) => {
    playTap(userProfile.soundEnabled);
    setActiveTab(tab);
  };

  const navItems: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'inicio', label: 'Inicio', icon: Home },
    { id: 'chat', label: 'Chat', icon: MessageCircleHeart },
    { id: 'juegos', label: 'Juegos', icon: Gamepad2 },
    { id: 'retos', label: 'Retos', icon: Trophy },
    { id: 'recuerdos', label: 'Recuerdos', icon: Camera },
    { id: 'emocional', label: 'Control emocional', icon: SmilePlus },
    { id: 'juntos', label: 'Modo Juntos', icon: Sparkles },
    { id: 'notificaciones', label: 'Notificaciones', icon: Bell },
    { id: 'perfil', label: 'Perfil', icon: UserIcon },
  ];

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(activeSpace.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/?join=${activeSpace.inviteCode}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF8FB] via-[#FCF9FF] to-[#FFF8FB] text-[#32172E]">
      {/* Top Bar (3-zone contract on desktop, compact <= 56px on mobile) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/85 backdrop-blur-md border-b border-rose-100/80 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="text-xl sm:text-2xl font-display font-extrabold tracking-tight text-[#4A1942] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2.5"
          >
            <img
              src={ASSETS.appIcon}
              alt="Cuppi"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover shadow-xs border border-rose-100"
            />
            Cuppi
          </button>

          {/* Zone 2: 5 concise single-line nav links on desktop */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#6E4968]">
            {(['inicio', 'chat', 'juegos', 'retos', 'recuerdos'] as AppTab[]).map((tabId) => {
              const label =
                tabId === 'inicio'
                  ? 'Inicio'
                  : tabId === 'chat'
                    ? 'Chat'
                    : tabId === 'juegos'
                      ? 'Juegos'
                      : tabId === 'retos'
                        ? 'Retos'
                        : 'Recuerdos';
              const active = activeTab === tabId;
              return (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => navigate(tabId)}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#FF4D8D] underline decoration-2 underline-offset-8'
                      : 'hover:text-[#32172E]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('notificaciones')}
              aria-label="Notificaciones"
              className="relative md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#4A1942] hover:bg-rose-50 cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 text-[10px] font-extrabold text-white bg-[#FF4D8D] rounded-full px-1.5 leading-4 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('emocional')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#E11D74] text-white text-xs font-bold shadow-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Control emocional
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-5 sm:pt-7 pb-24 md:pb-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar Navigation Rail */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4 sticky top-24">
          <div className="bg-white rounded-3xl border border-rose-100 p-4 shadow-xs space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between text-sm font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FFE6F0] to-[#F3ECFF] text-[#4A1942]'
                      : 'text-[#6E4968] hover:bg-[#FFF8FB] hover:text-[#32172E]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${isActive ? 'text-[#FF4D8D]' : 'text-[#8A6784]'}`}
                    />
                    {item.label}
                  </span>
                  {item.id === 'notificaciones' && unreadCount > 0 && (
                    <span className="text-xs font-extrabold text-[#FF4D8D] tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Connected Partner / Invite Card */}
          <div className="bg-gradient-to-br from-[#FFEAF3] to-[#EFE8FF] rounded-3xl border border-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <Avatar
                name={partner ? partner.displayName : userProfile.displayName}
                src={partner ? partner.avatarUrl : userProfile.avatarUrl}
                color={partner ? partner.avatarColor : userProfile.avatarColor}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#7A4B73] truncate">{activeSpace.name}</p>
                <p className="text-sm font-extrabold text-[#32172E] truncate">
                  {partner ? `Con ${partner.displayName}` : 'Invita a conectar'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowConnectModal(true)}
              className="w-full py-2.5 px-3 rounded-xl bg-white text-[#FF4D8D] font-bold text-xs shadow-xs hover:bg-rose-50 transition-colors cursor-pointer"
            >
              Código: {activeSpace.inviteCode}
            </button>
            <PWAInstallButton variant="pill" />
          </div>
        </aside>

        {/* Active View Stage */}
        <main className="lg:col-span-9 min-w-0">
          {activeTab === 'inicio' && (
            <HomeView
              user={userProfile}
              space={activeSpace}
              members={members}
              challenges={challenges}
              unreadCount={unreadCount}
              onNavigate={navigate}
              onOpenConnectModal={() => setShowConnectModal(true)}
            />
          )}
          {activeTab === 'chat' && (
            <ChatView
              user={userProfile}
              space={activeSpace}
              members={members}
              messages={messages}
              onNavigate={navigate}
            />
          )}
          {activeTab === 'juegos' && (
            <GamesView
              user={userProfile}
              space={activeSpace}
              members={members}
              games={games}
            />
          )}
          {activeTab === 'retos' && (
            <ChallengesView user={userProfile} space={activeSpace} challenges={challenges} />
          )}
          {activeTab === 'recuerdos' && (
            <MemoriesView user={userProfile} space={activeSpace} memories={memories} />
          )}
          {activeTab === 'emocional' && (
            <MoodView user={userProfile} space={activeSpace} moods={moods} />
          )}
          {activeTab === 'juntos' && (
            <TogetherModeView user={userProfile} space={activeSpace} onNavigate={navigate} />
          )}
          {activeTab === 'notificaciones' && (
            <NotificationsView
              user={userProfile}
              space={activeSpace}
              notifications={notifications}
              onNavigate={navigate}
            />
          )}
          {activeTab === 'perfil' && (
            <ProfileView
              user={userProfile}
              activeSpace={activeSpace}
              allSpaces={spaces}
              members={members}
              totalMemories={memories.length}
              totalChallengesDone={completedChallengesCount}
              totalGamesWon={totalGamesWon}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Tab Bar (Screen 3–9: Inicio, Chat, Juegos, Perfil <= 15% sticky height cap) */}
      <nav
        aria-label="Navegación principal"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-rose-100 grid grid-cols-4 items-center px-2"
      >
        {(
          [
            { id: 'inicio' as AppTab, label: 'Inicio', Icon: Home },
            { id: 'chat' as AppTab, label: 'Chat', Icon: MessageCircleHeart },
            { id: 'juegos' as AppTab, label: 'Juegos', Icon: Gamepad2 },
            { id: 'perfil' as AppTab, label: 'Perfil', Icon: UserIcon },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active ? 'text-[#FF4D8D]' : 'text-[#8A6784]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-bold">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Connect / Invite Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 space-y-5 shadow-2xl border border-rose-100 text-center">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#32172E]">Conecta en Cuppi</h3>
              <button
                type="button"
                onClick={() => setShowConnectModal(false)}
                className="p-1.5 rounded-lg text-[#6E4968] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#6E4968]">
              Comparte este código o enlace con tu pareja o mejores amigos para que entren a{' '}
              <span className="font-bold">{activeSpace.name}</span>.
            </p>
            <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFF0F6] to-[#F3EDFF] border border-rose-200">
              <p className="text-2xl font-extrabold tracking-widest text-[#FF4D8D] tabular-nums">
                {activeSpace.inviteCode}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyCode}
                className="py-2.5 px-3 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#32172E] hover:bg-rose-50 cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copiedCode ? 'Copiado' : 'Copiar código'}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white text-xs font-bold hover:opacity-95 cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                {copiedLink ? 'Copiado' : 'Enviar enlace'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowConnectModal(false);
                navigate('perfil');
              }}
              className="text-xs font-bold text-violet-600 hover:underline cursor-pointer"
            >
              ¿Ya tienes un código de otra persona? Ingrésalo en Perfil →
            </button>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}

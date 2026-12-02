import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { ASSETS, AVATAR_COLORS, STARTER_CHALLENGES } from '../data/cuppiContent';
import {
  ChallengeCategory,
  GameType,
  LIMITS,
  MemoryType,
  MoodKey,
  NotificationType,
  RelationshipType,
  SpaceMode,
} from '../types';

function clampStr(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function sanitizeHandle(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, LIMITS.HANDLE_MAX);
  return cleaned.length >= 2 ? cleaned : `cuppi_${Math.floor(100 + Math.random() * 899)}`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CUP-${suffix}`;
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 760;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No canvas context'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        if (dataUrl.length > LIMITS.IMAGE_DATA_MAX) {
          resolve(canvas.toDataURL('image/jpeg', 0.5));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => reject(new Error('No se pudo cargar la imagen'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

async function addNotification(
  spaceId: string,
  actorUid: string,
  actorName: string,
  type: NotificationType,
  title: string,
  body: string,
) {
  const notifRef = doc(collection(db, 'spaces', spaceId, 'notifications'));
  try {
    await writeBatch(db)
      .set(notifRef, {
        spaceId,
        actorUid,
        actorName: clampStr(actorName, LIMITS.DISPLAY_NAME_MAX),
        type,
        title: clampStr(title, 100),
        body: clampStr(body, 240),
        readByUids: [actorUid],
        createdAt: serverTimestamp(),
      })
      .commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `spaces/${spaceId}/notifications`);
  }
}

export async function createAccountAndSpace(params: {
  uid: string;
  email: string;
  displayName: string;
  handle: string;
  avatarUrl?: string | null;
  avatarColor?: string;
  relationshipType: RelationshipType;
  spaceName: string;
  joinCode?: string;
}): Promise<string> {
  const displayName = clampStr(params.displayName || 'Mi perfil', LIMITS.DISPLAY_NAME_MAX);
  const handle = sanitizeHandle(params.handle || displayName);
  const avatarColor = params.avatarColor || AVATAR_COLORS[0];
  const avatarUrl =
    params.avatarUrl && params.avatarUrl.length <= LIMITS.AVATAR_URL_MAX ? params.avatarUrl : '';
  const myInviteCode = generateInviteCode();

  // If user chose to join an existing space right on onboarding
  if (params.joinCode && params.joinCode.trim().length >= 4) {
    const cleanCode = params.joinCode.trim().toUpperCase();
    const codeSnap = await getDoc(doc(db, 'inviteCodes', cleanCode)).catch((err) =>
      handleFirestoreError(err, OperationType.GET, `inviteCodes/${cleanCode}`),
    );
    if (!codeSnap.exists()) {
      throw new Error('Código de invitación no encontrado. Revisa el código o crea tu propio espacio.');
    }
    const targetSpaceId = codeSnap.data().spaceId as string;

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', params.uid), {
      uid: params.uid,
      email: clampStr(params.email, 160),
      displayName,
      handle,
      avatarUrl,
      avatarColor,
      activeSpaceId: targetSpaceId,
      myInviteCode,
      soundEnabled: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'spaces', targetSpaceId), {
      memberIds: arrayUnion(params.uid),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'spaces', targetSpaceId, 'members', params.uid), {
      uid: params.uid,
      spaceId: targetSpaceId,
      displayName,
      handle,
      avatarUrl,
      avatarColor,
      currentMood: 'feliz',
      currentMoodNote: 'Recién llegado a Cuppi',
      statsMemories: 0,
      statsChallenges: 0,
      statsGamesWon: 0,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'spaces', targetSpaceId, 'messages')), {
      spaceId: targetSpaceId,
      senderId: params.uid,
      senderName: displayName,
      type: 'text',
      text: `¡Hola! Ya me uní a nuestro espacio en Cuppi ✨`,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(collection(db, 'spaces', targetSpaceId, 'notifications')), {
      spaceId: targetSpaceId,
      actorUid: params.uid,
      actorName: displayName,
      type: 'message',
      title: `${displayName} se unió al espacio`,
      body: 'Ya pueden chatear, jugar y guardar recuerdos juntos.',
      readByUids: [params.uid],
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      return targetSpaceId;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `spaces/${targetSpaceId}`);
    }
  }

  // Otherwise create account + brand new space + starter content atomically
  const spaceRef = doc(collection(db, 'spaces'));
  const spaceId = spaceRef.id;
  const inviteCode = myInviteCode;
  const safeSpaceName = clampStr(
    params.spaceName || (params.relationshipType === 'pareja' ? 'Nuestro Lugar' : 'Nuestro Grupo'),
    LIMITS.SPACE_NAME_MAX,
  );

  const batch = writeBatch(db);

  batch.set(doc(db, 'users', params.uid), {
    uid: params.uid,
    email: clampStr(params.email, 160),
    displayName,
    handle,
    avatarUrl,
    avatarColor,
    activeSpaceId: spaceId,
    myInviteCode,
    soundEnabled: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(spaceRef, {
    name: safeSpaceName,
    ownerId: params.uid,
    relationshipType: params.relationshipType,
    mode: 'juntos' as SpaceMode,
    inviteCode,
    memberIds: [params.uid],
    streakDays: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'inviteCodes', inviteCode), {
    code: inviteCode,
    spaceId,
    ownerId: params.uid,
    ownerName: displayName,
    relationshipType: params.relationshipType,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'spaces', spaceId, 'members', params.uid), {
    uid: params.uid,
    spaceId,
    displayName,
    handle,
    avatarUrl,
    avatarColor,
    currentMood: 'feliz',
    currentMoodNote: 'Listo para conectar y jugar',
    statsMemories: 2,
    statsChallenges: 0,
    statsGamesWon: 0,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const ch of STARTER_CHALLENGES) {
    batch.set(doc(collection(db, 'spaces', spaceId, 'challenges')), {
      spaceId,
      title: ch.title,
      description: ch.description,
      category: ch.category,
      status: 'pending',
      createdBy: params.uid,
      points: ch.points,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(doc(collection(db, 'spaces', spaceId, 'memories')), {
    spaceId,
    title: 'Nuestro primer capítulo',
    description: 'Un lugar guardado solo para nosotros.',
    memoryType: 'foto',
    imageUrl: ASSETS.memorySunset,
    dateLabel: 'Hoy',
    authorId: params.uid,
    authorName: displayName,
    heartByUids: [params.uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(collection(db, 'spaces', spaceId, 'memories')), {
    spaceId,
    title: 'Nota especial',
    memoryType: 'nota',
    noteText: 'Gracias por estar siempre. Aquí guardaremos nuestros mejores momentos.',
    dateLabel: 'Hoy',
    authorId: params.uid,
    authorName: displayName,
    heartByUids: [params.uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(collection(db, 'spaces', spaceId, 'messages')), {
    spaceId,
    senderId: params.uid,
    senderName: displayName,
    type: 'text',
    text: `¡Bienvenidos a ${safeSpaceName}! Comparte el código ${inviteCode} para conectar en vivo.`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return spaceId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `spaces/${spaceId}`);
  }
}

export async function joinSpaceByCode(params: {
  code: string;
  uid: string;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  avatarColor: string;
}): Promise<string> {
  const cleanCode = params.code.trim().toUpperCase();
  if (!cleanCode) throw new Error('Ingresa un código de invitación válido.');

  const codeSnap = await getDoc(doc(db, 'inviteCodes', cleanCode)).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `inviteCodes/${cleanCode}`),
  );
  if (!codeSnap.exists()) {
    throw new Error('Ese código no existe. Verifica que esté bien escrito.');
  }

  const spaceId = codeSnap.data().spaceId as string;
  const batch = writeBatch(db);
  batch.update(doc(db, 'spaces', spaceId), {
    memberIds: arrayUnion(params.uid),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'spaces', spaceId, 'members', params.uid), {
    uid: params.uid,
    spaceId,
    displayName: clampStr(params.displayName, LIMITS.DISPLAY_NAME_MAX),
    handle: sanitizeHandle(params.handle),
    avatarUrl: params.avatarUrl || '',
    avatarColor: params.avatarColor,
    currentMood: 'emocionado',
    currentMoodNote: '¡Conectado en Cuppi!',
    statsMemories: 0,
    statsChallenges: 0,
    statsGamesWon: 0,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', params.uid), {
    activeSpaceId: spaceId,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'spaces', spaceId, 'messages')), {
    spaceId,
    senderId: params.uid,
    senderName: clampStr(params.displayName, LIMITS.DISPLAY_NAME_MAX),
    type: 'text',
    text: `¡Me acabo de conectar! ¿Jugamos algo o charlamos?`,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(collection(db, 'spaces', spaceId, 'notifications')), {
    spaceId,
    actorUid: params.uid,
    actorName: clampStr(params.displayName, LIMITS.DISPLAY_NAME_MAX),
    type: 'message',
    title: `${params.displayName} se conectó`,
    body: 'Ya son parte del mismo espacio en Cuppi.',
    readByUids: [params.uid],
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return spaceId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `spaces/${spaceId}`);
  }
}

export async function createExtraSpace(params: {
  uid: string;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  avatarColor: string;
  name: string;
  relationshipType: RelationshipType;
}): Promise<string> {
  const spaceRef = doc(collection(db, 'spaces'));
  const spaceId = spaceRef.id;
  const inviteCode = generateInviteCode();
  const safeName = clampStr(params.name, LIMITS.SPACE_NAME_MAX);

  const batch = writeBatch(db);
  batch.set(spaceRef, {
    name: safeName,
    ownerId: params.uid,
    relationshipType: params.relationshipType,
    mode: 'juntos',
    inviteCode,
    memberIds: [params.uid],
    streakDays: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'inviteCodes', inviteCode), {
    code: inviteCode,
    spaceId,
    ownerId: params.uid,
    ownerName: clampStr(params.displayName, LIMITS.DISPLAY_NAME_MAX),
    relationshipType: params.relationshipType,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'spaces', spaceId, 'members', params.uid), {
    uid: params.uid,
    spaceId,
    displayName: clampStr(params.displayName, LIMITS.DISPLAY_NAME_MAX),
    handle: sanitizeHandle(params.handle),
    avatarUrl: params.avatarUrl || '',
    avatarColor: params.avatarColor,
    currentMood: 'feliz',
    currentMoodNote: 'Nuevo espacio creado',
    statsMemories: 0,
    statsChallenges: 0,
    statsGamesWon: 0,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', params.uid), {
    activeSpaceId: spaceId,
    updatedAt: serverTimestamp(),
  });
  for (const ch of STARTER_CHALLENGES.slice(0, 3)) {
    batch.set(doc(collection(db, 'spaces', spaceId, 'challenges')), {
      spaceId,
      title: ch.title,
      description: ch.description,
      category: ch.category,
      status: 'pending',
      createdBy: params.uid,
      points: ch.points,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return spaceId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `spaces/${spaceId}`);
  }
}

export async function switchActiveSpace(uid: string, spaceId: string) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeSpaceId: spaceId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateSpaceMode(spaceId: string, mode: SpaceMode) {
  try {
    await updateDoc(doc(db, 'spaces', spaceId), {
      mode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `spaces/${spaceId}`);
  }
}

export async function sendMessage(params: {
  spaceId: string;
  senderId: string;
  senderName: string;
  text: string;
  type?: 'text' | 'game_invite' | 'mood_pulse' | 'challenge_share';
  metaTitle?: string;
  metaRefId?: string;
}) {
  const safeText = clampStr(params.text, LIMITS.MESSAGE_MAX);
  if (!safeText) return;
  const msgRef = doc(collection(db, 'spaces', params.spaceId, 'messages'));
  const payload: Record<string, unknown> = {
    spaceId: params.spaceId,
    senderId: params.senderId,
    senderName: clampStr(params.senderName, LIMITS.DISPLAY_NAME_MAX),
    type: params.type || 'text',
    text: safeText,
    createdAt: serverTimestamp(),
  };
  if (params.metaTitle) payload.metaTitle = clampStr(params.metaTitle, 120);
  if (params.metaRefId) payload.metaRefId = clampStr(params.metaRefId, 128);

  try {
    await writeBatch(db).set(msgRef, payload).commit();
    await addNotification(
      params.spaceId,
      params.senderId,
      params.senderName,
      'message',
      `${params.senderName} te envió un mensaje`,
      safeText.slice(0, 120),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `spaces/${params.spaceId}/messages`);
  }
}

const GAME_TITLES: Record<GameType, string> = {
  tictactoe: 'Tic Tac Toe',
  connect4: 'Conecta 4',
  rps: 'Piedra, Papel o Tijera',
  would_you_rather: '¿Qué prefieres?',
  compatibility: 'Duelo de Compatibilidad',
  never_have_i: 'Yo nunca nunca',
  finish_sentence: 'Completa la frase',
  two_truths: '2 Verdades y 1 Mentira',
  truth_or_dare: 'Verdad o Reto',
  questions: 'Preguntas',
  memory: 'Memoria',
  most_likely: '¿Quién es más probable?',
  futbolin: 'Futbolín Digital',
  battleship: 'Batalla Naval',
  hangman: 'Ahorcado Cooperativo',
  uno_lite: 'Ocho Loco (Cartas)',
  coop_bomb: 'Bomba Cooperativa',
  coop_simon: 'Simón Cooperativo',
};

export async function createGameSession(params: {
  spaceId: string;
  gameType: GameType;
  mode: SpaceMode;
  createdBy: string;
  createdByName: string;
  partnerUid?: string;
  partnerName?: string;
  promptText?: string;
  promptCategory?: string;
  optionA?: string;
  optionB?: string;
  board?: string[];
  secretIndex?: number;
  player1Answer?: string;
  player2Answer?: string;
  currentTurnUid?: string;
}): Promise<string> {
  const gameRef = doc(collection(db, 'spaces', params.spaceId, 'games'));
  const payload: Record<string, unknown> = {
    spaceId: params.spaceId,
    gameType: params.gameType,
    status: 'active',
    mode: params.mode,
    createdBy: params.createdBy,
    round: 1,
    scoreP1: 0,
    scoreP2: 0,
    player1Uid: params.createdBy,
    player1Name: clampStr(params.createdByName, LIMITS.DISPLAY_NAME_MAX),
    player2Uid: params.partnerUid || 'local_partner',
    player2Name: clampStr(params.partnerName || 'Invitado', LIMITS.DISPLAY_NAME_MAX),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.gameType === 'tictactoe') {
    payload.board = params.board || ['', '', '', '', '', '', '', '', ''];
    payload.xPlayerUid = params.createdBy;
    payload.oPlayerUid = params.partnerUid || 'local_partner';
    payload.currentTurnUid = params.createdBy;
    payload.winnerUid = '';
  } else if (params.gameType === 'connect4') {
    payload.board = params.board || Array(42).fill('');
    payload.xPlayerUid = params.createdBy;
    payload.oPlayerUid = params.partnerUid || 'local_partner';
    payload.currentTurnUid = params.createdBy;
    payload.winnerUid = '';
  } else if (params.board && params.board.length > 0) {
    payload.board = params.board;
  }

  if (params.currentTurnUid) {
    payload.currentTurnUid = params.currentTurnUid;
  }
  if (params.promptText) {
    payload.promptText = clampStr(params.promptText, LIMITS.PROMPT_MAX);
  }
  if (params.promptCategory) {
    payload.promptCategory = clampStr(params.promptCategory, 40);
  }
  if (params.optionA) {
    payload.optionA = clampStr(params.optionA, 200);
  }
  if (params.optionB) {
    payload.optionB = clampStr(params.optionB, 200);
  }
  if (typeof params.secretIndex === 'number') {
    payload.secretIndex = params.secretIndex;
  }
  if (params.player1Answer) {
    payload.player1Answer = clampStr(params.player1Answer, LIMITS.PROMPT_MAX);
  }
  if (params.player2Answer) {
    payload.player2Answer = clampStr(params.player2Answer, LIMITS.PROMPT_MAX);
  }

  try {
    await writeBatch(db).set(gameRef, payload).commit();
    await addNotification(
      params.spaceId,
      params.createdBy,
      params.createdByName,
      'game',
      'Nueva partida en vivo',
      `${params.createdByName} inició una partida de ${GAME_TITLES[params.gameType]}`,
    );
    return gameRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `spaces/${params.spaceId}/games`);
  }
}

export async function updateGameSession(
  spaceId: string,
  gameId: string,
  patch: Record<string, unknown>,
  winnerMemberUid?: string,
) {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'spaces', spaceId, 'games', gameId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    if (
      winnerMemberUid &&
      auth.currentUser?.uid &&
      winnerMemberUid === auth.currentUser.uid
    ) {
      batch.update(doc(db, 'spaces', spaceId, 'members', winnerMemberUid), {
        statsGamesWon: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `spaces/${spaceId}/games/${gameId}`);
  }
}

export async function createChallenge(params: {
  spaceId: string;
  createdBy: string;
  createdByName: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  points?: number;
}) {
  const ref = doc(collection(db, 'spaces', params.spaceId, 'challenges'));
  try {
    await writeBatch(db)
      .set(ref, {
        spaceId: params.spaceId,
        title: clampStr(params.title, LIMITS.CHALLENGE_TITLE_MAX),
        description: clampStr(params.description, LIMITS.CHALLENGE_DESC_MAX),
        category: params.category,
        status: 'pending',
        createdBy: params.createdBy,
        points: Math.min(500, Math.max(5, params.points || 40)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      .commit();
    await addNotification(
      params.spaceId,
      params.createdBy,
      params.createdByName,
      'challenge',
      'Nuevo reto creado',
      clampStr(params.title, LIMITS.CHALLENGE_TITLE_MAX),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `spaces/${params.spaceId}/challenges`);
  }
}

export async function completeChallenge(params: {
  spaceId: string;
  challengeId: string;
  challengeTitle: string;
  uid: string;
  userName: string;
  completionNote: string;
}) {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'spaces', params.spaceId, 'challenges', params.challengeId), {
      status: 'completed',
      completedBy: params.uid,
      completionNote: clampStr(params.completionNote || '¡Reto cumplido juntos!', 400),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'spaces', params.spaceId, 'members', params.uid), {
      statsChallenges: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await addNotification(
      params.spaceId,
      params.uid,
      params.userName,
      'challenge',
      'Completaron un reto juntos',
      params.challengeTitle,
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `spaces/${params.spaceId}/challenges/${params.challengeId}`);
  }
}

export async function createMemory(params: {
  spaceId: string;
  authorId: string;
  authorName: string;
  title: string;
  description?: string;
  memoryType: MemoryType;
  imageUrl?: string;
  noteText?: string;
  dateLabel: string;
}) {
  const ref = doc(collection(db, 'spaces', params.spaceId, 'memories'));
  const payload: Record<string, unknown> = {
    spaceId: params.spaceId,
    title: clampStr(params.title, LIMITS.MEMORY_TITLE_MAX),
    memoryType: params.memoryType,
    dateLabel: clampStr(params.dateLabel || 'Hoy', 40),
    authorId: params.authorId,
    authorName: clampStr(params.authorName, LIMITS.DISPLAY_NAME_MAX),
    heartByUids: [params.authorId],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.description) {
    payload.description = clampStr(params.description, LIMITS.MEMORY_DESC_MAX);
  }
  if (params.imageUrl) {
    payload.imageUrl = params.imageUrl.slice(0, LIMITS.IMAGE_DATA_MAX);
  }
  if (params.noteText) {
    payload.noteText = clampStr(params.noteText, LIMITS.MEMORY_NOTE_MAX);
  }

  try {
    const batch = writeBatch(db);
    batch.set(ref, payload);
    batch.update(doc(db, 'spaces', params.spaceId, 'members', params.authorId), {
      statsMemories: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await addNotification(
      params.spaceId,
      params.authorId,
      params.authorName,
      'memory',
      'Nuevo recuerdo guardado',
      clampStr(params.title, LIMITS.MEMORY_TITLE_MAX),
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `spaces/${params.spaceId}/memories`);
  }
}

export async function toggleMemoryHeart(params: {
  spaceId: string;
  memoryId: string;
  memoryTitle: string;
  uid: string;
  userName: string;
  currentlyHearted: boolean;
}) {
  try {
    await updateDoc(doc(db, 'spaces', params.spaceId, 'memories', params.memoryId), {
      heartByUids: params.currentlyHearted ? arrayRemove(params.uid) : arrayUnion(params.uid),
      updatedAt: serverTimestamp(),
    });
    if (!params.currentlyHearted) {
      await addNotification(
        params.spaceId,
        params.uid,
        params.userName,
        'memory',
        `${params.userName} reaccionó a un recuerdo`,
        params.memoryTitle,
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `spaces/${params.spaceId}/memories/${params.memoryId}`);
  }
}

export async function createMoodEntry(params: {
  spaceId: string;
  uid: string;
  userName: string;
  mood: MoodKey;
  energy: number;
  note?: string;
  needTag?: string;
}) {
  const ref = doc(collection(db, 'spaces', params.spaceId, 'moods'));
  const safeNote = params.note ? clampStr(params.note, LIMITS.MOOD_NOTE_MAX) : '';
  const safeTag = params.needTag ? clampStr(params.needTag, LIMITS.NEED_TAG_MAX) : '';
  try {
    const batch = writeBatch(db);
    batch.set(ref, {
      spaceId: params.spaceId,
      uid: params.uid,
      userName: clampStr(params.userName, LIMITS.DISPLAY_NAME_MAX),
      mood: params.mood,
      energy: Math.min(5, Math.max(1, Math.round(params.energy))),
      note: safeNote,
      needTag: safeTag,
      supportCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'spaces', params.spaceId, 'members', params.uid), {
      currentMood: params.mood,
      currentMoodNote: safeNote.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    await addNotification(
      params.spaceId,
      params.uid,
      params.userName,
      'mood',
      `Control emocional de ${params.userName}`,
      safeTag ? `Se siente ${params.mood} · Necesita: ${safeTag}` : `Se siente ${params.mood}`,
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `spaces/${params.spaceId}/moods`);
  }
}

export async function sendMoodSupport(spaceId: string, moodId: string) {
  try {
    await updateDoc(doc(db, 'spaces', spaceId, 'moods', moodId), {
      supportCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `spaces/${spaceId}/moods/${moodId}`);
  }
}

export async function markNotificationsRead(spaceId: string, uid: string, notifIds: string[]) {
  if (notifIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of notifIds.slice(0, 20)) {
      batch.update(doc(db, 'spaces', spaceId, 'notifications', id), {
        readByUids: arrayUnion(uid),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `spaces/${spaceId}/notifications`);
  }
}

export async function updateSoundSetting(uid: string, soundEnabled: boolean) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      soundEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

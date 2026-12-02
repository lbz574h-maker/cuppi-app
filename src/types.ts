import { Timestamp } from 'firebase/firestore';

export type RelationshipType = 'pareja' | 'amigos';
export type SpaceMode = 'juntos' | 'distancia';
export type MoodKey =
  | 'feliz'
  | 'enamorado'
  | 'tranquilo'
  | 'emocionado'
  | 'cansado'
  | 'estresado'
  | 'triste';

export type GameType =
  | 'tictactoe'
  | 'truth_or_dare'
  | 'questions'
  | 'memory'
  | 'most_likely'
  | 'connect4'
  | 'rps'
  | 'would_you_rather'
  | 'compatibility'
  | 'never_have_i'
  | 'finish_sentence'
  | 'two_truths'
  | 'futbolin'
  | 'battleship'
  | 'hangman'
  | 'uno_lite'
  | 'coop_bomb'
  | 'coop_simon';

export type ChallengeCategory = 'pareja' | 'diarios' | 'emocional' | 'divertido';
export type MemoryType = 'foto' | 'nota' | 'video';
export type NotificationType = 'message' | 'challenge' | 'game' | 'memory' | 'mood';

export const LIMITS = {
  DISPLAY_NAME_MAX: 60,
  HANDLE_MAX: 36,
  SPACE_NAME_MAX: 60,
  MESSAGE_MAX: 1000,
  PROMPT_MAX: 400,
  CHALLENGE_TITLE_MAX: 120,
  CHALLENGE_DESC_MAX: 300,
  MEMORY_TITLE_MAX: 100,
  MEMORY_DESC_MAX: 300,
  MEMORY_NOTE_MAX: 500,
  MOOD_NOTE_MAX: 300,
  NEED_TAG_MAX: 60,
  AVATAR_URL_MAX: 500,
  IMAGE_DATA_MAX: 350000,
} as const;

export interface UserPrivate {
  uid: string;
  email: string;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  avatarColor: string;
  activeSpaceId?: string;
  myInviteCode: string;
  soundEnabled: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface InviteCodeDoc {
  code: string;
  spaceId: string;
  ownerId: string;
  ownerName: string;
  relationshipType: RelationshipType;
  createdAt: Timestamp;
}

export interface CuppiSpace {
  id: string;
  name: string;
  ownerId: string;
  relationshipType: RelationshipType;
  mode: SpaceMode;
  inviteCode: string;
  memberIds: string[];
  streakDays: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SpaceMember {
  id: string;
  uid: string;
  spaceId: string;
  displayName: string;
  handle: string;
  avatarUrl?: string;
  avatarColor: string;
  currentMood?: string;
  currentMoodNote?: string;
  statsMemories: number;
  statsChallenges: number;
  statsGamesWon: number;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ChatMessage {
  id: string;
  spaceId: string;
  senderId: string;
  senderName: string;
  type: 'text' | 'game_invite' | 'mood_pulse' | 'challenge_share';
  text: string;
  metaTitle?: string;
  metaRefId?: string;
  createdAt: Timestamp;
}

export interface GameSession {
  id: string;
  spaceId: string;
  gameType: GameType;
  status: 'active' | 'finished';
  mode: SpaceMode;
  createdBy: string;
  currentTurnUid?: string;
  board?: string[];
  xPlayerUid?: string;
  oPlayerUid?: string;
  winnerUid?: string;
  promptText?: string;
  promptCategory?: string;
  optionA?: string;
  optionB?: string;
  secretIndex?: number;
  player1Uid?: string;
  player1Name?: string;
  player1Answer?: string;
  player2Uid?: string;
  player2Name?: string;
  player2Answer?: string;
  scoreP1?: number;
  scoreP2?: number;
  round: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Challenge {
  id: string;
  spaceId: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  status: 'pending' | 'completed';
  createdBy: string;
  completedBy?: string;
  completionNote?: string;
  points: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MemoryItem {
  id: string;
  spaceId: string;
  title: string;
  description?: string;
  memoryType: MemoryType;
  imageUrl?: string;
  noteText?: string;
  dateLabel: string;
  authorId: string;
  authorName: string;
  heartByUids: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MoodEntry {
  id: string;
  spaceId: string;
  uid: string;
  userName: string;
  mood: MoodKey;
  energy: number;
  note?: string;
  needTag?: string;
  supportCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CuppiNotification {
  id: string;
  spaceId: string;
  actorUid: string;
  actorName: string;
  type: NotificationType;
  title: string;
  body: string;
  readByUids: string[];
  createdAt: Timestamp;
}

export type AppTab =
  | 'inicio'
  | 'chat'
  | 'juegos'
  | 'retos'
  | 'recuerdos'
  | 'emocional'
  | 'juntos'
  | 'perfil'
  | 'notificaciones';

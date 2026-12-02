import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Anchor,
  ArrowLeft,
  Bomb,
  Brain,
  ChevronRight,
  CircleDot,
  Flame,
  Gamepad2,
  Grid3X3,
  Hand,
  Heart,
  HelpCircle,
  Layers,
  MessageSquarePlus,
  Music2,
  PenLine,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  Type,
  Users,
} from 'lucide-react';
import {
  COMPATIBILITY_PROMPTS,
  FINISH_SENTENCE_PROMPTS,
  HANGMAN_WORDS,
  MEMORY_CARD_PAIRS,
  MOST_LIKELY_PROMPTS,
  NEVER_HAVE_I_PROMPTS,
  PAIR_QUESTIONS,
  TRUTH_OR_DARE_CARDS,
  WOULD_YOU_RATHER_PROMPTS,
} from '../data/cuppiContent';
import { createGameSession, sendMessage, updateGameSession } from '../services/cuppiService';
import { CuppiSpace, GameSession, GameType, SpaceMember, UserPrivate } from '../types';
import { playSuccess, playTap, playTurn } from '../utils/sound';
import { FutbolinGame } from './games/FutbolinGame';
import {
  BattleshipGame,
  CoopBombGame,
  CoopSimonGame,
  dealUnoHand,
  generateFleetMask6x6,
  HangmanCoopGame,
  randomUnoCard,
  UnoLiteGame,
} from './games/PlatoGamesPack';

interface GamesViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  members: SpaceMember[];
  games: GameSession[];
}

const WIN_LINES_3X3 = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner3x3(board: string[]): 'X' | 'O' | 'draw' | null {
  for (const [a, b, c] of WIN_LINES_3X3) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a] as 'X' | 'O';
    }
  }
  if (board.every((cell) => cell !== '')) return 'draw';
  return null;
}

const C4_ROWS = 6;
const C4_COLS = 7;

function checkWinnerConnect4(board: string[]): 'X' | 'O' | 'draw' | null {
  const at = (r: number, c: number) => board[r * C4_COLS + c];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      const val = at(r, c);
      if (!val) continue;
      if (c + 3 < C4_COLS && val === at(r, c + 1) && val === at(r, c + 2) && val === at(r, c + 3))
        return val as 'X' | 'O';
      if (r + 3 < C4_ROWS && val === at(r + 1, c) && val === at(r + 2, c) && val === at(r + 3, c))
        return val as 'X' | 'O';
      if (
        r + 3 < C4_ROWS &&
        c + 3 < C4_COLS &&
        val === at(r + 1, c + 1) &&
        val === at(r + 2, c + 2) &&
        val === at(r + 3, c + 3)
      )
        return val as 'X' | 'O';
      if (
        r + 3 < C4_ROWS &&
        c - 3 >= 0 &&
        val === at(r + 1, c - 1) &&
        val === at(r + 2, c - 2) &&
        val === at(r + 3, c - 3)
      )
        return val as 'X' | 'O';
    }
  }
  if (board.every((cell) => cell !== '')) return 'draw';
  return null;
}

function dropRowInCol(board: string[], col: number): number {
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (board[r * C4_COLS + col] === '') return r;
  }
  return -1;
}

type RpsChoice = 'Piedra' | 'Papel' | 'Tijera';

function rpsWinner(a: RpsChoice, b: RpsChoice): 'p1' | 'p2' | 'draw' {
  if (a === b) return 'draw';
  if (
    (a === 'Piedra' && b === 'Tijera') ||
    (a === 'Papel' && b === 'Piedra') ||
    (a === 'Tijera' && b === 'Papel')
  ) {
    return 'p1';
  }
  return 'p2';
}

const GAME_LABELS: Record<GameType, string> = {
  futbolin: 'Futbolín Digital',
  battleship: 'Batalla Naval',
  uno_lite: 'Ocho Loco (Cartas)',
  coop_bomb: 'Bomba Cooperativa',
  coop_simon: 'Simón Cooperativo',
  hangman: 'Ahorcado Cooperativo',
  connect4: 'Conecta 4',
  rps: 'Piedra, Papel o Tijera',
  would_you_rather: '¿Qué prefieres?',
  compatibility: 'Duelo de Compatibilidad',
  never_have_i: 'Yo nunca nunca',
  finish_sentence: 'Completa la frase',
  two_truths: '2 Verdades y 1 Mentira',
  truth_or_dare: 'Verdad o Reto',
  questions: 'Preguntas de pareja',
  memory: 'Memoria Cuppi',
  tictactoe: 'Tic Tac Toe',
  most_likely: '¿Quién es más probable?',
};

export const GamesView: React.FC<GamesViewProps> = ({ user, space, members, games }) => {
  const [filter, setFilter] = useState<'todos' | 'arcade' | 'coop' | 'preguntas' | 'fiesta'>('todos');
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [localSoloMode, setLocalSoloMode] = useState<'online' | 'juntos' | 'bot'>(
    space.mode === 'juntos' ? 'juntos' : 'online',
  );
  const [answerDraft, setAnswerDraft] = useState('');
  const [partnerDraft, setPartnerDraft] = useState('');
  const [starting, setStarting] = useState<GameType | null>(null);
  const [todMoodFilter, setTodMoodFilter] = useState<'todos' | 'divertido' | 'romantico' | 'profundo'>('todos');

  // 2 Verdades y 1 Mentira creator state
  const [truth0, setTruth0] = useState('');
  const [truth1, setTruth1] = useState('');
  const [truth2, setTruth2] = useState('');
  const [lieIdx, setLieIdx] = useState<number>(2);

  // Memory Match state
  const [memoryGameActive, setMemoryGameActive] = useState(false);
  const [memoryLevel, setMemoryLevel] = useState<'classic' | 'expert'>('classic');
  const [memoryCards, setMemoryCards] = useState<
    { uid: number; pairId: string; icon: string; label: string; color: string; matched: boolean }[]
  >([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memorySeconds, setMemorySeconds] = useState(0);
  const [memoryWon, setMemoryWon] = useState(false);

  const partner = members.find((m) => m.uid !== user.uid);
  const activeGame = useMemo(
    () => games.find((g) => g.id === activeGameId) || null,
    [games, activeGameId],
  );

  useEffect(() => {
    if (!memoryGameActive || memoryWon) return;
    const id = setInterval(() => setMemorySeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [memoryGameActive, memoryWon]);

  const startMemoryGame = (level: 'classic' | 'expert' = memoryLevel) => {
    playTap(user.soundEnabled);
    setMemoryLevel(level);
    const pairSlice = level === 'classic' ? MEMORY_CARD_PAIRS.slice(0, 8) : MEMORY_CARD_PAIRS.slice(0, 10);
    const deck = [...pairSlice, ...pairSlice]
      .sort(() => Math.random() - 0.5)
      .map((item, idx) => ({
        uid: idx,
        pairId: item.id,
        icon: item.icon,
        label: item.label,
        color: item.color,
        matched: false,
      }));
    setMemoryCards(deck);
    setFlippedIndices([]);
    setMemoryMoves(0);
    setMemorySeconds(0);
    setMemoryWon(false);
    setMemoryGameActive(true);
    setActiveGameId(null);
  };

  const handleFlipMemory = (index: number) => {
    if (flippedIndices.length >= 2) return;
    if (flippedIndices.includes(index) || memoryCards[index]?.matched) return;
    playTap(user.soundEnabled);

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryMoves((m) => m + 1);
      const [firstIdx, secondIdx] = nextFlipped;
      if (memoryCards[firstIdx].pairId === memoryCards[secondIdx].pairId) {
        setTimeout(() => {
          playTurn(user.soundEnabled);
          setMemoryCards((prev) => {
            const updated = prev.map((c, idx) =>
              idx === firstIdx || idx === secondIdx ? { ...c, matched: true } : c,
            );
            if (updated.every((c) => c.matched)) {
              setMemoryWon(true);
              playSuccess(user.soundEnabled);
              confetti({ particleCount: 80, spread: 65, origin: { y: 0.7 } });
              createGameSession({
                spaceId: space.id,
                gameType: 'memory',
                mode: space.mode,
                createdBy: user.uid,
                createdByName: user.displayName,
                partnerUid: partner?.uid,
                partnerName: partner?.displayName,
                promptText: `Memoria (${memoryLevel}) completada en ${memoryMoves + 1} movimientos`,
              }).then((gId) => {
                updateGameSession(
                  space.id,
                  gId,
                  { status: 'finished', winnerUid: user.uid, scoreP1: memoryMoves + 1 },
                  user.uid,
                );
              });
            }
            return updated;
          });
          setFlippedIndices([]);
        }, 350);
      } else {
        setTimeout(() => setFlippedIndices([]), 700);
      }
    }
  };

  const handleStartGame = async (gameType: GameType) => {
    if (gameType === 'memory') {
      startMemoryGame('classic');
      return;
    }

    playTap(user.soundEnabled);
    setStarting(gameType);
    try {
      let promptText = '';
      let promptCategory = '';
      let optionA = '';
      let optionB = '';
      let board: string[] | undefined;
      let player1Answer = '';
      let player2Answer = '';
      let currentTurnUid = '';

      if (gameType === 'truth_or_dare') {
        const card = TRUTH_OR_DARE_CARDS[Math.floor(Math.random() * TRUTH_OR_DARE_CARDS.length)];
        promptText = card.text;
        promptCategory = card.type;
      } else if (gameType === 'questions') {
        const q = PAIR_QUESTIONS[Math.floor(Math.random() * PAIR_QUESTIONS.length)];
        promptText = q.text;
        promptCategory = q.category;
      } else if (gameType === 'most_likely') {
        promptText = MOST_LIKELY_PROMPTS[Math.floor(Math.random() * MOST_LIKELY_PROMPTS.length)];
        promptCategory = 'Votación';
      } else if (gameType === 'would_you_rather') {
        const item = WOULD_YOU_RATHER_PROMPTS[Math.floor(Math.random() * WOULD_YOU_RATHER_PROMPTS.length)];
        promptText = item.question;
        promptCategory = item.category;
        optionA = item.optionA;
        optionB = item.optionB;
      } else if (gameType === 'compatibility') {
        const item = COMPATIBILITY_PROMPTS[Math.floor(Math.random() * COMPATIBILITY_PROMPTS.length)];
        promptText = item.question;
        promptCategory = item.category;
        optionA = item.optionA;
        optionB = item.optionB;
      } else if (gameType === 'never_have_i') {
        promptText = NEVER_HAVE_I_PROMPTS[Math.floor(Math.random() * NEVER_HAVE_I_PROMPTS.length)];
        promptCategory = 'Confesión';
      } else if (gameType === 'finish_sentence') {
        promptText = FINISH_SENTENCE_PROMPTS[Math.floor(Math.random() * FINISH_SENTENCE_PROMPTS.length)];
        promptCategory = 'Creativo';
      } else if (gameType === 'rps') {
        promptText = 'Elige Piedra, Papel o Tijera en secreto';
        promptCategory = 'Duelo';
      } else if (gameType === 'two_truths') {
        promptText = 'Escribe 2 verdades y 1 mentira para que adivinen';
        promptCategory = 'Misterio';
      } else if (gameType === 'futbolin') {
        board = ['50', '50', '50', '88', '30', '68', '70', '68', '50', '12', '30', '32', '70', '32'];
        currentTurnUid = user.uid;
        promptCategory = 'Arcade';
      } else if (gameType === 'battleship') {
        optionA = generateFleetMask6x6();
        optionB = generateFleetMask6x6();
        player1Answer = '.'.repeat(36);
        player2Answer = '.'.repeat(36);
        currentTurnUid = user.uid;
        promptCategory = 'Estrategia';
      } else if (gameType === 'hangman') {
        const picked = HANGMAN_WORDS[Math.floor(Math.random() * HANGMAN_WORDS.length)];
        promptText = picked.word;
        promptCategory = picked.hint;
      } else if (gameType === 'uno_lite') {
        let startTop = randomUnoCard();
        while (startTop === 'W' || startTop.endsWith('+2')) {
          startTop = randomUnoCard();
        }
        optionA = startTop;
        optionB = startTop[0];
        player1Answer = dealUnoHand(6);
        player2Answer = dealUnoHand(6);
        currentTurnUid = user.uid;
        promptCategory = 'Cartas';
      } else if (gameType === 'coop_bomb') {
        promptText = 'Desactiven los 6 módulos antes de que explote';
        promptCategory = 'Cooperativo';
      } else if (gameType === 'coop_simon') {
        board = [String(Math.floor(Math.random() * 4))];
        currentTurnUid = user.uid;
        promptCategory = 'Cooperativo';
      }

      const newId = await createGameSession({
        spaceId: space.id,
        gameType,
        mode: space.mode,
        createdBy: user.uid,
        createdByName: user.displayName,
        partnerUid: partner?.uid,
        partnerName: partner?.displayName,
        promptText: promptText || undefined,
        promptCategory: promptCategory || undefined,
        optionA: optionA || undefined,
        optionB: optionB || undefined,
        board,
        player1Answer: player1Answer || undefined,
        player2Answer: player2Answer || undefined,
        currentTurnUid: currentTurnUid || undefined,
      });
      setActiveGameId(newId);
      setAnswerDraft('');
      setPartnerDraft('');
      setTruth0('');
      setTruth1('');
      setTruth2('');
    } finally {
      setStarting(null);
    }
  };

  // =========================================================================
  // Tic Tac Toe Move
  // =========================================================================
  const handleTicTacToeMove = async (cellIndex: number) => {
    if (!activeGame || activeGame.gameType !== 'tictactoe' || activeGame.status === 'finished') return;
    const board = [...(activeGame.board || Array(9).fill(''))];
    if (board[cellIndex] !== '') return;

    const xCount = board.filter((c) => c === 'X').length;
    const oCount = board.filter((c) => c === 'O').length;
    const isXTurn = xCount <= oCount;
    const currentMark = isXTurn ? 'X' : 'O';

    if (localSoloMode === 'online' && partner) {
      const expectedUid = isXTurn ? activeGame.xPlayerUid : activeGame.oPlayerUid;
      if (expectedUid && expectedUid !== user.uid) return;
    }

    board[cellIndex] = currentMark;
    playTurn(user.soundEnabled);
    let result = checkWinner3x3(board);

    if (!result && localSoloMode === 'bot' && currentMark === 'X') {
      const empty = board.map((v, i) => (v === '' ? i : -1)).filter((i) => i !== -1);
      if (empty.length > 0) {
        board[empty[Math.floor(Math.random() * empty.length)]] = 'O';
        result = checkWinner3x3(board);
      }
    }

    let winnerUid = '';
    if (result === 'X') winnerUid = activeGame.xPlayerUid || user.uid;
    if (result === 'O') winnerUid = localSoloMode === 'bot' ? 'cuppi_bot' : activeGame.oPlayerUid || 'local_partner';
    if (result === 'draw') winnerUid = 'draw';

    const nextTurnUid =
      localSoloMode === 'online' && partner ? (isXTurn ? partner.uid : activeGame.xPlayerUid) : user.uid;

    if (result) {
      playSuccess(user.soundEnabled);
      if (result !== 'draw') confetti({ particleCount: 70, spread: 55, origin: { y: 0.7 } });
    }

    await updateGameSession(
      space.id,
      activeGame.id,
      {
        board,
        currentTurnUid: nextTurnUid,
        status: result ? 'finished' : 'active',
        winnerUid,
      },
      result && result !== 'draw' ? winnerUid : undefined,
    );
  };

  // =========================================================================
  // Connect 4 Move
  // =========================================================================
  const handleConnect4Move = async (col: number) => {
    if (!activeGame || activeGame.gameType !== 'connect4' || activeGame.status === 'finished') return;
    const board = [...(activeGame.board || Array(42).fill(''))];
    const row = dropRowInCol(board, col);
    if (row === -1) return;

    const xCount = board.filter((c) => c === 'X').length;
    const oCount = board.filter((c) => c === 'O').length;
    const isXTurn = xCount <= oCount;
    const currentMark = isXTurn ? 'X' : 'O';

    if (localSoloMode === 'online' && partner) {
      const expectedUid = isXTurn ? activeGame.xPlayerUid : activeGame.oPlayerUid;
      if (expectedUid && expectedUid !== user.uid) return;
    }

    board[row * C4_COLS + col] = currentMark;
    playTurn(user.soundEnabled);
    let result = checkWinnerConnect4(board);

    if (!result && localSoloMode === 'bot' && currentMark === 'X') {
      const validCols = Array.from({ length: C4_COLS }, (_, c) => c).filter(
        (c) => dropRowInCol(board, c) !== -1,
      );
      if (validCols.length > 0) {
        const chosenCol = validCols[Math.floor(Math.random() * validCols.length)];
        const botRow = dropRowInCol(board, chosenCol);
        board[botRow * C4_COLS + chosenCol] = 'O';
        result = checkWinnerConnect4(board);
      }
    }

    let winnerUid = '';
    if (result === 'X') winnerUid = activeGame.xPlayerUid || user.uid;
    if (result === 'O') winnerUid = localSoloMode === 'bot' ? 'cuppi_bot' : activeGame.oPlayerUid || 'local_partner';
    if (result === 'draw') winnerUid = 'draw';

    const nextTurnUid =
      localSoloMode === 'online' && partner ? (isXTurn ? partner.uid : activeGame.xPlayerUid) : user.uid;

    if (result) {
      playSuccess(user.soundEnabled);
      if (result !== 'draw') confetti({ particleCount: 85, spread: 70, origin: { y: 0.7 } });
    }

    await updateGameSession(
      space.id,
      activeGame.id,
      {
        board,
        currentTurnUid: nextTurnUid,
        status: result ? 'finished' : 'active',
        winnerUid,
      },
      result && result !== 'draw' ? winnerUid : undefined,
    );
  };

  // =========================================================================
  // Rock Paper Scissors Move
  // =========================================================================
  const handleRpsPick = async (choice: RpsChoice, asBot = false) => {
    if (!activeGame) return;
    playTap(user.soundEnabled);
    const isP1 = activeGame.player1Uid === user.uid || !activeGame.player1Uid;

    if (asBot || localSoloMode === 'bot') {
      const botChoices: RpsChoice[] = ['Piedra', 'Papel', 'Tijera'];
      const botPick = botChoices[Math.floor(Math.random() * 3)];
      const outcome = rpsWinner(choice, botPick);
      const nextP1 = (activeGame.scoreP1 || 0) + (outcome === 'p1' ? 1 : 0);
      const nextP2 = (activeGame.scoreP2 || 0) + (outcome === 'p2' ? 1 : 0);
      if (outcome === 'p1') playSuccess(user.soundEnabled);
      await updateGameSession(space.id, activeGame.id, {
        player1Answer: choice,
        player2Name: 'Cuppi Bot',
        player2Answer: botPick,
        scoreP1: nextP1,
        scoreP2: nextP2,
      });
      return;
    }

    const patch: Record<string, unknown> = isP1
      ? { player1Uid: user.uid, player1Name: user.displayName, player1Answer: choice }
      : { player2Uid: user.uid, player2Name: user.displayName, player2Answer: choice };

    const otherAnswer = (isP1 ? activeGame.player2Answer : activeGame.player1Answer) as RpsChoice | undefined;
    if (otherAnswer) {
      const p1Choice = isP1 ? choice : otherAnswer;
      const p2Choice = isP1 ? otherAnswer : choice;
      const outcome = rpsWinner(p1Choice, p2Choice);
      patch.scoreP1 = (activeGame.scoreP1 || 0) + (outcome === 'p1' ? 1 : 0);
      patch.scoreP2 = (activeGame.scoreP2 || 0) + (outcome === 'p2' ? 1 : 0);
      playSuccess(user.soundEnabled);
    }
    await updateGameSession(space.id, activeGame.id, patch);
  };

  const handleRpsNextRound = async () => {
    if (!activeGame) return;
    playTap(user.soundEnabled);
    await updateGameSession(space.id, activeGame.id, {
      player1Answer: '',
      player2Answer: '',
      round: (activeGame.round || 1) + 1,
    });
  };

  // =========================================================================
  // Shared Dual-Vote / Dual-Answer Helpers
  // =========================================================================
  const handleDualVote = async (val: string, forceLocalPartner = false) => {
    if (!activeGame) return;
    playTurn(user.soundEnabled);
    const isP1 = !forceLocalPartner && (activeGame.player1Uid === user.uid || !activeGame.player1Uid);
    const patch: Record<string, unknown> = isP1
      ? { player1Uid: user.uid, player1Name: user.displayName, player1Answer: val }
      : {
          player2Uid: forceLocalPartner ? 'local_partner' : user.uid,
          player2Name: forceLocalPartner ? partner?.displayName || 'Persona favorita' : user.displayName,
          player2Answer: val,
        };

    const p1Val = isP1 ? val : activeGame.player1Answer;
    const p2Val = !isP1 ? val : activeGame.player2Answer;
    if (p1Val && p2Val) {
      if (activeGame.gameType === 'compatibility' && p1Val === p2Val) {
        patch.scoreP1 = (activeGame.scoreP1 || 0) + 1;
        confetti({ particleCount: 55, spread: 55, origin: { y: 0.7 } });
      }
      playSuccess(user.soundEnabled);
    }
    await updateGameSession(space.id, activeGame.id, patch);
  };

  const handleNextDualRound = async () => {
    if (!activeGame) return;
    playTap(user.soundEnabled);
    let patch: Record<string, unknown> = {
      player1Answer: '',
      player2Answer: '',
      round: (activeGame.round || 1) + 1,
    };

    if (activeGame.gameType === 'would_you_rather') {
      const item = WOULD_YOU_RATHER_PROMPTS[Math.floor(Math.random() * WOULD_YOU_RATHER_PROMPTS.length)];
      patch = { ...patch, promptText: item.question, promptCategory: item.category, optionA: item.optionA, optionB: item.optionB };
    } else if (activeGame.gameType === 'compatibility') {
      const item = COMPATIBILITY_PROMPTS[Math.floor(Math.random() * COMPATIBILITY_PROMPTS.length)];
      patch = { ...patch, promptText: item.question, promptCategory: item.category, optionA: item.optionA, optionB: item.optionB };
    } else if (activeGame.gameType === 'never_have_i') {
      patch = { ...patch, promptText: NEVER_HAVE_I_PROMPTS[Math.floor(Math.random() * NEVER_HAVE_I_PROMPTS.length)] };
    } else if (activeGame.gameType === 'finish_sentence') {
      patch = { ...patch, promptText: FINISH_SENTENCE_PROMPTS[Math.floor(Math.random() * FINISH_SENTENCE_PROMPTS.length)] };
    } else if (activeGame.gameType === 'questions') {
      const q = PAIR_QUESTIONS[Math.floor(Math.random() * PAIR_QUESTIONS.length)];
      patch = { ...patch, promptText: q.text, promptCategory: q.category };
    } else if (activeGame.gameType === 'most_likely') {
      patch = { ...patch, promptText: MOST_LIKELY_PROMPTS[Math.floor(Math.random() * MOST_LIKELY_PROMPTS.length)] };
    }

    await updateGameSession(space.id, activeGame.id, patch);
  };

  const handleDrawTruthOrDare = async (choice: 'Verdad' | 'Reto') => {
    if (!activeGame) return;
    playTap(user.soundEnabled);
    const pool = TRUTH_OR_DARE_CARDS.filter(
      (c) => c.type === choice && (todMoodFilter === 'todos' || c.mood === todMoodFilter),
    );
    const fallbackPool = TRUTH_OR_DARE_CARDS.filter((c) => c.type === choice);
    const list = pool.length > 0 ? pool : fallbackPool;
    const card = list[Math.floor(Math.random() * list.length)];
    await updateGameSession(space.id, activeGame.id, {
      promptText: card.text,
      promptCategory: choice,
      round: (activeGame.round || 1) + 1,
    });
  };

  const handleSubmitTextAnswer = async (isPartnerLocal = false) => {
    if (!activeGame) return;
    const textVal = isPartnerLocal ? partnerDraft.trim() : answerDraft.trim();
    if (!textVal) return;
    await handleDualVote(textVal, isPartnerLocal);
    if (isPartnerLocal) setPartnerDraft('');
    else setAnswerDraft('');
  };

  const handlePublishTwoTruths = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGame || !truth0.trim() || !truth1.trim() || !truth2.trim()) return;
    playTurn(user.soundEnabled);
    await updateGameSession(space.id, activeGame.id, {
      board: [truth0.trim(), truth1.trim(), truth2.trim()],
      secretIndex: lieIdx,
      player1Uid: user.uid,
      player1Name: user.displayName,
      player2Answer: '',
    });
  };

  // =========================================================================
  // Catalog of all 18 games (Plato-inspired Arcade + Coop + Party + Couple)
  // =========================================================================
  const gameCatalog = [
    {
      type: 'futbolin' as GameType,
      title: 'Futbolín Digital',
      subtitle: 'Estilo Plato: tiro por turnos con físicas o Arcade en vivo a 5 goles',
      category: 'arcade',
      icon: Trophy,
      iconBg: 'bg-emerald-50 text-emerald-600',
      accent: 'hover:border-emerald-300',
    },
    {
      type: 'battleship' as GameType,
      title: 'Batalla Naval',
      subtitle: 'Hunde los 3 barcos del radar rival online o contra Cuppi Bot',
      category: 'arcade',
      icon: Anchor,
      iconBg: 'bg-sky-50 text-sky-600',
      accent: 'hover:border-sky-300',
    },
    {
      type: 'uno_lite' as GameType,
      title: 'Ocho Loco (Cartas)',
      subtitle: 'Combina colores, lanza +2 y comodines hasta quedarte sin cartas',
      category: 'arcade',
      icon: Layers,
      iconBg: 'bg-amber-50 text-amber-600',
      accent: 'hover:border-amber-300',
    },
    {
      type: 'coop_bomb' as GameType,
      title: 'Bomba Cooperativa',
      subtitle: 'Corten los cables correctos en equipo por 6 módulos contra reloj',
      category: 'coop',
      icon: Bomb,
      iconBg: 'bg-rose-50 text-[#FF4D8D]',
      accent: 'hover:border-rose-300',
    },
    {
      type: 'coop_simon' as GameType,
      title: 'Simón Cooperativo',
      subtitle: 'Construyan juntos una melodía de 10 colores y sonidos sin fallar',
      category: 'coop',
      icon: Music2,
      iconBg: 'bg-violet-50 text-violet-600',
      accent: 'hover:border-violet-300',
    },
    {
      type: 'hangman' as GameType,
      title: 'Ahorcado Cooperativo',
      subtitle: 'Adivinen la palabra secreta juntos o reta con tu propia palabra',
      category: 'coop',
      icon: Type,
      iconBg: 'bg-teal-50 text-teal-600',
      accent: 'hover:border-teal-300',
    },
    {
      type: 'connect4' as GameType,
      title: 'Conecta 4 Online',
      subtitle: 'Estrategia en vivo por turnos o contra Cuppi Bot',
      category: 'arcade',
      icon: CircleDot,
      iconBg: 'bg-rose-50 text-[#FF4D8D]',
      accent: 'hover:border-rose-300',
    },
    {
      type: 'would_you_rather' as GameType,
      title: '¿Qué prefieres?',
      subtitle: 'Dilemas locos y románticos para votar y comparar',
      category: 'preguntas',
      icon: Scale,
      iconBg: 'bg-violet-50 text-violet-600',
      accent: 'hover:border-violet-300',
    },
    {
      type: 'compatibility' as GameType,
      title: 'Duelo de Compatibilidad',
      subtitle: 'Elijan sin ponerse de acuerdo y midan su telepatía',
      category: 'preguntas',
      icon: Sparkles,
      iconBg: 'bg-amber-50 text-amber-500',
      accent: 'hover:border-amber-300',
    },
    {
      type: 'rps' as GameType,
      title: 'Piedra, Papel o Tijera',
      subtitle: 'Duelo secreto en tiempo real con marcador de rondas',
      category: 'arcade',
      icon: Swords,
      iconBg: 'bg-sky-50 text-sky-600',
      accent: 'hover:border-sky-300',
    },
    {
      type: 'never_have_i' as GameType,
      title: 'Yo nunca nunca',
      subtitle: 'Confesiones divertidas entre pareja o mejores amigos',
      category: 'fiesta',
      icon: ShieldAlert,
      iconBg: 'bg-pink-50 text-pink-600',
      accent: 'hover:border-pink-300',
    },
    {
      type: 'finish_sentence' as GameType,
      title: 'Completa la frase',
      subtitle: 'Respuestas creativas reveladas al mismo tiempo',
      category: 'fiesta',
      icon: PenLine,
      iconBg: 'bg-emerald-50 text-emerald-600',
      accent: 'hover:border-emerald-300',
    },
    {
      type: 'two_truths' as GameType,
      title: '2 Verdades y 1 Mentira',
      subtitle: 'Escribe 3 frases y reta a tu amigo o pareja a adivinar',
      category: 'fiesta',
      icon: MessageSquarePlus,
      iconBg: 'bg-indigo-50 text-indigo-600',
      accent: 'hover:border-indigo-300',
    },
    {
      type: 'truth_or_dare' as GameType,
      title: 'Verdad o reto',
      subtitle: 'Más de 28 cartas entre divertido, romántico y profundo',
      category: 'fiesta',
      icon: HelpCircle,
      iconBg: 'bg-orange-50 text-orange-500',
      accent: 'hover:border-orange-300',
    },
    {
      type: 'questions' as GameType,
      title: 'Preguntas de pareja y amigos',
      subtitle: 'Descubran sus gustos y sueños respondiendo a la vez',
      category: 'preguntas',
      icon: Heart,
      iconBg: 'bg-rose-50 text-rose-500',
      accent: 'hover:border-rose-300',
    },
    {
      type: 'most_likely' as GameType,
      title: '¿Quién es más probable?',
      subtitle: 'Votaciones rápidas y risas aseguradas',
      category: 'fiesta',
      icon: Hand,
      iconBg: 'bg-teal-50 text-teal-600',
      accent: 'hover:border-teal-300',
    },
    {
      type: 'tictactoe' as GameType,
      title: 'Tic Tac Toe',
      subtitle: 'El clásico 3 en raya con corazones y estrellas',
      category: 'arcade',
      icon: Grid3X3,
      iconBg: 'bg-cyan-50 text-cyan-600',
      accent: 'hover:border-cyan-300',
    },
    {
      type: 'memory' as GameType,
      title: 'Memoria Cuppi',
      subtitle: 'Clásico (8 pares) o Experto (10 pares) contra reloj',
      category: 'coop',
      icon: Brain,
      iconBg: 'bg-purple-50 text-purple-600',
      accent: 'hover:border-purple-300',
    },
  ];

  const filteredCatalog = gameCatalog.filter(
    (g) => filter === 'todos' || g.category === filter,
  );

  // =========================================================================
  // Memory View
  // =========================================================================
  if (memoryGameActive) {
    return (
      <div className="bg-white rounded-3xl border border-rose-100 shadow-sm p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMemoryGameActive(false)}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#6E4968] hover:text-[#FF4D8D] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a Juegos
          </button>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
              <button
                type="button"
                onClick={() => startMemoryGame('classic')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  memoryLevel === 'classic' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                }`}
              >
                Clásico (8)
              </button>
              <button
                type="button"
                onClick={() => startMemoryGame('expert')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  memoryLevel === 'expert' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                }`}
              >
                Experto (10)
              </button>
            </div>
            <span className="text-xs sm:text-sm font-bold text-[#32172E] tabular-nums ml-2">
              {memoryMoves} mov · {memorySeconds}s
            </span>
          </div>
        </div>

        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-[#32172E]">Memoria Cuppi</h2>
          <p className="text-sm text-[#6E4968] mt-1">Encuentra todos los pares en el menor tiempo</p>
        </div>

        <div className={`mx-auto grid gap-3 ${memoryLevel === 'expert' ? 'max-w-lg grid-cols-5' : 'max-w-md grid-cols-4'}`}>
          {memoryCards.map((card, idx) => {
            const isRevealed = flippedIndices.includes(idx) || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlipMemory(idx)}
                className={`aspect-square rounded-2xl font-bold text-2xl sm:text-3xl transition-all duration-200 flex flex-col items-center justify-center cursor-pointer border ${
                  isRevealed
                    ? `bg-gradient-to-br ${card.color} text-white border-transparent shadow-md scale-[1.02]`
                    : 'bg-[#FFF5F9] hover:bg-rose-100/70 border-rose-200 text-rose-300'
                }`}
              >
                {isRevealed ? (
                  <>
                    <span>{card.icon}</span>
                    <span className="text-[10px] font-semibold mt-0.5">{card.label}</span>
                  </>
                ) : (
                  <Heart className="w-6 h-6" />
                )}
              </button>
            );
          })}
        </div>

        {memoryWon && (
          <div className="max-w-md mx-auto p-5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-center space-y-3">
            <p className="text-lg font-extrabold text-emerald-900">
              ¡Lo lograron en {memoryMoves} movimientos ({memorySeconds}s)! 🎉
            </p>
            <button
              type="button"
              onClick={() => startMemoryGame(memoryLevel)}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 cursor-pointer inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Jugar otra vez
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // Active Firestore-Synced Game View
  // =========================================================================
  if (activeGame) {
    const board3 = activeGame.board || Array(9).fill('');
    const board42 = activeGame.board && activeGame.board.length === 42 ? activeGame.board : Array(42).fill('');
    const activeBoard = activeGame.gameType === 'connect4' ? board42 : board3;
    const xCount = activeBoard.filter((c) => c === 'X').length;
    const oCount = activeBoard.filter((c) => c === 'O').length;
    const isXTurn = xCount <= oCount;
    const bothAnswered = Boolean(activeGame.player1Answer && activeGame.player2Answer);

    return (
      <div className="bg-white rounded-3xl border border-rose-100 shadow-sm p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveGameId(null)}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#6E4968] hover:text-[#FF4D8D] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a Juegos
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#7A4B73] tabular-nums">
              Ronda {activeGame.round} · {activeGame.mode === 'juntos' ? 'Modo Juntos' : 'A distancia'}
            </span>
            <button
              type="button"
              onClick={() =>
                sendMessage({
                  spaceId: space.id,
                  senderId: user.uid,
                  senderName: user.displayName,
                  type: 'game_invite',
                  metaTitle: `Invitación a ${GAME_LABELS[activeGame.gameType]}`,
                  metaRefId: activeGame.id,
                  text: `¡Únete a nuestra partida de ${GAME_LABELS[activeGame.gameType]} en vivo!`,
                })
              }
              className="px-3 py-1.5 rounded-xl bg-rose-50 text-[#FF4D8D] text-xs font-bold hover:bg-rose-100 cursor-pointer"
            >
              Invitar en chat
            </button>
          </div>
        </div>

        {/* 1. CONECTA 4 */}
        {activeGame.gameType === 'connect4' && (
          <div className="max-w-lg mx-auto space-y-5 text-center">
            <div>
              <h2 className="text-2xl font-extrabold text-[#32172E]">Conecta 4 Cuppi</h2>
              <p className="text-xs text-[#6E4968] mt-1">
                🔴 {activeGame.player1Name || 'Jugador 1'} vs 🟡{' '}
                {localSoloMode === 'bot' ? 'Cuppi Bot' : activeGame.player2Name || 'Jugador 2'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
              {(['online', 'juntos', 'bot'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLocalSoloMode(m)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    localSoloMode === m ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                  }`}
                >
                  {m === 'online' ? 'En línea' : m === 'juntos' ? 'Mismo teléfono' : 'vs Cuppi Bot'}
                </button>
              ))}
            </div>

            <div className="text-sm font-bold text-[#4A1942]">
              {activeGame.status === 'finished' ? (
                activeGame.winnerUid === 'draw' ? (
                  '¡Empate en el tablero! 🤝'
                ) : activeGame.winnerUid === user.uid ? (
                  '¡Conectaste 4 y ganaste! 🎉'
                ) : activeGame.winnerUid === 'cuppi_bot' ? (
                  'Ganó Cuppi Bot 🤖'
                ) : (
                  '¡Partida terminada! ✨'
                )
              ) : (
                <span>Turno: {isXTurn ? '🔴 Ficha Rosa' : '🟡 Ficha Dorada'}</span>
              )}
            </div>

            {/* 7x6 Board */}
            <div className="p-3 sm:p-4 rounded-3xl bg-gradient-to-b from-[#6366F1] to-[#4F46E5] shadow-lg inline-block w-full max-w-md">
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {board42.map((cell, idx) => {
                  const col = idx % C4_COLS;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={activeGame.status === 'finished'}
                      onClick={() => handleConnect4Move(col)}
                      aria-label={`Columna ${col + 1}`}
                      className={`aspect-square rounded-full transition-transform active:scale-95 cursor-pointer border-2 border-indigo-700/30 ${
                        cell === 'X'
                          ? 'bg-gradient-to-br from-[#FF4D8D] to-[#E11D74] shadow-inner'
                          : cell === 'O'
                            ? 'bg-gradient-to-br from-amber-300 to-amber-500 shadow-inner'
                            : 'bg-[#FFF8FB] hover:bg-rose-50'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {activeGame.status === 'finished' && (
              <div>
                <button
                  type="button"
                  onClick={() => handleStartGame('connect4')}
                  className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Jugar revancha
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2. PIEDRA, PAPEL O TIJERA */}
        {activeGame.gameType === 'rps' && (
          <div className="max-w-lg mx-auto space-y-6 text-center">
            <div>
              <h2 className="text-2xl font-extrabold text-[#32172E]">Piedra, Papel o Tijera</h2>
              <p className="text-sm font-bold text-[#FF4D8D] mt-1 tabular-nums">
                {activeGame.player1Name || user.displayName}: {activeGame.scoreP1 || 0} —{' '}
                {localSoloMode === 'bot' ? 'Cuppi Bot' : activeGame.player2Name || 'Oponente'}:{' '}
                {activeGame.scoreP2 || 0}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100 max-w-xs mx-auto">
              <button
                type="button"
                onClick={() => setLocalSoloMode('online')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  localSoloMode !== 'bot' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                }`}
              >
                Online con amigos
              </button>
              <button
                type="button"
                onClick={() => setLocalSoloMode('bot')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                  localSoloMode === 'bot' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                }`}
              >
                vs Cuppi Bot
              </button>
            </div>

            {bothAnswered ? (
              <div className="space-y-4 p-6 rounded-3xl bg-gradient-to-br from-[#FFF1F6] to-[#F3EDFF] border border-rose-200">
                <div className="grid grid-cols-2 gap-4 items-center">
                  <div className="p-4 rounded-2xl bg-white">
                    <p className="text-xs font-bold text-[#6E4968]">{activeGame.player1Name}</p>
                    <p className="text-3xl mt-1">
                      {activeGame.player1Answer === 'Piedra'
                        ? '🪨'
                        : activeGame.player1Answer === 'Papel'
                          ? '📄'
                          : '✂️'}
                    </p>
                    <p className="text-sm font-bold text-[#32172E] mt-1">{activeGame.player1Answer}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-white">
                    <p className="text-xs font-bold text-[#6E4968]">
                      {localSoloMode === 'bot' ? 'Cuppi Bot' : activeGame.player2Name}
                    </p>
                    <p className="text-3xl mt-1">
                      {activeGame.player2Answer === 'Piedra'
                        ? '🪨'
                        : activeGame.player2Answer === 'Papel'
                          ? '📄'
                          : '✂️'}
                    </p>
                    <p className="text-sm font-bold text-[#32172E] mt-1">{activeGame.player2Answer}</p>
                  </div>
                </div>
                <p className="text-base font-extrabold text-[#4A1942]">
                  {(() => {
                    const res = rpsWinner(
                      activeGame.player1Answer as RpsChoice,
                      activeGame.player2Answer as RpsChoice,
                    );
                    if (res === 'draw') return '¡Empate en esta ronda! 🤝';
                    if (res === 'p1') return `¡Punto para ${activeGame.player1Name}! 🎉`;
                    return `¡Punto para ${localSoloMode === 'bot' ? 'Cuppi Bot' : activeGame.player2Name}! 🎉`;
                  })()}
                </p>
                <button
                  type="button"
                  onClick={handleRpsNextRound}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Siguiente ronda
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[#6E4968]">Elige tu jugada secreta:</p>
                <div className="grid grid-cols-3 gap-3">
                  {(['Piedra', 'Papel', 'Tijera'] as RpsChoice[]).map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => handleRpsPick(choice, localSoloMode === 'bot')}
                      className="p-5 rounded-3xl bg-[#FFF8FB] border-2 border-rose-100 hover:border-[#FF4D8D] hover:bg-rose-50 transition-all cursor-pointer space-y-1"
                    >
                      <span className="text-4xl block">
                        {choice === 'Piedra' ? '🪨' : choice === 'Papel' ? '📄' : '✂️'}
                      </span>
                      <span className="text-sm font-bold text-[#32172E]">{choice}</span>
                    </button>
                  ))}
                </div>
                {(activeGame.player1Answer || activeGame.player2Answer) && (
                  <p className="text-xs font-bold text-violet-700">
                    ¡Jugada registrada 🔒! Esperando a que el otro jugador elija.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. ¿QUÉ PREFIERES? & 4. DUELO DE COMPATIBILIDAD */}
        {(activeGame.gameType === 'would_you_rather' || activeGame.gameType === 'compatibility') && (
          <div className="max-w-xl mx-auto space-y-6 text-center">
            <div>
              <p className="text-xs font-bold text-[#FF4D8D]">
                {activeGame.gameType === 'would_you_rather' ? '¿Qué prefieres?' : 'Duelo de Compatibilidad'} ·{' '}
                {activeGame.promptCategory}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#32172E] mt-1">
                {activeGame.promptText}
              </h2>
              {activeGame.gameType === 'compatibility' && (
                <p className="text-xs font-bold text-emerald-700 mt-1 tabular-nums">
                  Coincidencias: {activeGame.scoreP1 || 0} de {activeGame.round} rondas
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[activeGame.optionA || 'Opción A', activeGame.optionB || 'Opción B'].map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleDualVote(opt)}
                  className={`p-6 rounded-3xl border-2 text-left transition-all cursor-pointer ${
                    idx === 0
                      ? 'bg-gradient-to-br from-rose-50 to-pink-50 border-rose-200 hover:border-[#FF4D8D]'
                      : 'bg-gradient-to-br from-violet-50 to-indigo-50 border-violet-200 hover:border-violet-500'
                  }`}
                >
                  <span className="text-xs font-extrabold text-[#7A4B73] block mb-1">
                    {idx === 0 ? 'Opción A' : 'Opción B'}
                  </span>
                  <span className="text-base font-bold text-[#32172E]">{opt}</span>
                </button>
              ))}
            </div>

            {/* Pass-and-play helper if playing solo/together on same phone */}
            {!activeGame.player2Answer && activeGame.player1Answer && !partner && (
              <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-200 space-y-2">
                <p className="text-xs font-bold text-violet-900">
                  ¿Jugando en el mismo teléfono? Elige el voto de tu acompañante:
                </p>
                <div className="flex gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => handleDualVote(activeGame.optionA || 'Opción A', true)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-violet-200 text-xs font-bold cursor-pointer"
                  >
                    Eligió A
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDualVote(activeGame.optionB || 'Opción B', true)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-violet-200 text-xs font-bold cursor-pointer"
                  >
                    Eligió B
                  </button>
                </div>
              </div>
            )}

            {bothAnswered ? (
              <div className="p-5 rounded-3xl bg-[#FFF8FB] border border-rose-200 space-y-2">
                <p className="text-base font-extrabold text-[#4A1942]">
                  {activeGame.player1Answer === activeGame.player2Answer
                    ? '¡Mente conectada! Eligieron lo mismo 💖'
                    : '¡Cada uno eligió distinto! Momento de debatir 😄'}
                </p>
                <p className="text-xs text-[#5E3A58]">
                  {activeGame.player1Name}: <span className="font-bold">{activeGame.player1Answer}</span> ·{' '}
                  {activeGame.player2Name}: <span className="font-bold">{activeGame.player2Answer}</span>
                </p>
              </div>
            ) : (
              (activeGame.player1Answer || activeGame.player2Answer) && (
                <p className="text-xs font-bold text-[#FF4D8D]">
                  Voto guardado 🔒 — Se revelará cuando ambos elijan.
                </p>
              )
            )}

            <button
              type="button"
              onClick={handleNextDualRound}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Siguiente dilema
            </button>
          </div>
        )}

        {/* 5. YO NUNCA NUNCA */}
        {activeGame.gameType === 'never_have_i' && (
          <div className="max-w-lg mx-auto space-y-6 text-center">
            <h2 className="text-2xl font-extrabold text-[#32172E]">Yo nunca nunca</h2>
            <div className="p-7 rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50 to-amber-50 border border-rose-200">
              <p className="text-xl font-bold text-[#32172E] leading-snug">{activeGame.promptText}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDualVote('Sí lo hice 🙈')}
                className="py-4 px-4 rounded-2xl bg-rose-50 border border-rose-200 hover:border-[#FF4D8D] font-bold text-sm text-[#32172E] cursor-pointer"
              >
                Sí lo hice 🙈
              </button>
              <button
                type="button"
                onClick={() => handleDualVote('Nunca 😇')}
                className="py-4 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 hover:border-emerald-500 font-bold text-sm text-[#32172E] cursor-pointer"
              >
                Nunca 😇
              </button>
            </div>

            {bothAnswered && (
              <div className="p-4 rounded-2xl bg-[#FFF8FB] border border-rose-100 text-sm space-y-1">
                <p>
                  <span className="font-bold">{activeGame.player1Name}:</span> {activeGame.player1Answer}
                </p>
                <p>
                  <span className="font-bold">{activeGame.player2Name}:</span> {activeGame.player2Answer}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleNextDualRound}
              className="px-5 py-2.5 rounded-xl bg-[#32172E] text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Siguiente frase
            </button>
          </div>
        )}

        {/* 6. COMPLETA LA FRASE & 9. PREGUNTAS DE PAREJA */}
        {(activeGame.gameType === 'questions' || activeGame.gameType === 'finish_sentence') && (
          <div className="max-w-xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <p className="text-xs font-bold text-[#FF4D8D]">
                {activeGame.gameType === 'finish_sentence' ? 'Completa la frase' : activeGame.promptCategory} · Ronda{' '}
                {activeGame.round}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#32172E] text-balance">
                {activeGame.promptText}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3">
                <p className="text-xs font-bold text-rose-900">
                  {activeGame.player1Name || user.displayName}
                </p>
                {activeGame.player1Answer ? (
                  bothAnswered || activeGame.player1Uid === user.uid ? (
                    <p className="text-sm text-[#32172E] bg-white p-3 rounded-xl border border-rose-100">
                      {activeGame.player1Answer}
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-rose-700 bg-white/80 p-3 rounded-xl">
                      Respuesta guardada 🔒 (Se revela cuando ambos respondan)
                    </p>
                  )
                ) : (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={answerDraft}
                      onChange={(e) => setAnswerDraft(e.target.value)}
                      placeholder="Escribe tu respuesta..."
                      className="w-full p-3 rounded-xl bg-white border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
                    />
                    <button
                      type="button"
                      onClick={() => handleSubmitTextAnswer(false)}
                      className="w-full py-2 rounded-xl bg-[#FF4D8D] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Guardar respuesta
                    </button>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-200 space-y-3">
                <p className="text-xs font-bold text-violet-900">
                  {partner?.displayName || activeGame.player2Name || 'Tu persona favorita'}
                </p>
                {activeGame.player2Answer ? (
                  bothAnswered || activeGame.player2Uid === user.uid ? (
                    <p className="text-sm text-[#32172E] bg-white p-3 rounded-xl border border-violet-100">
                      {activeGame.player2Answer}
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-violet-700 bg-white/80 p-3 rounded-xl">
                      Ya respondió 🔒 (Responde tú para revelar)
                    </p>
                  )
                ) : partner && activeGame.mode === 'distancia' ? (
                  <p className="text-xs text-violet-800 bg-white/70 p-3 rounded-xl">
                    Esperando a que {partner.displayName} escriba su respuesta desde su dispositivo...
                  </p>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={partner ? answerDraft : partnerDraft}
                      onChange={(e) =>
                        partner ? setAnswerDraft(e.target.value) : setPartnerDraft(e.target.value)
                      }
                      placeholder={
                        partner && activeGame.player1Uid !== user.uid
                          ? 'Escribe tu respuesta...'
                          : 'Respuesta en el mismo teléfono...'
                      }
                      className="w-full p-3 rounded-xl bg-white border border-violet-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleSubmitTextAnswer(!partner || activeGame.player1Uid === user.uid)
                      }
                      className="w-full py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Guardar respuesta
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={handleNextDualRound}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Siguiente ronda
              </button>
            </div>
          </div>
        )}

        {/* 7. 2 VERDADES Y 1 MENTIRA */}
        {activeGame.gameType === 'two_truths' && (
          <div className="max-w-lg mx-auto space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-[#32172E]">2 Verdades y 1 Mentira</h2>
              <p className="text-xs text-[#6E4968] mt-1">
                {!activeGame.board
                  ? 'Escribe 3 afirmaciones sobre ti y marca cuál es la mentira.'
                  : `¿Cuál de las 3 frases de ${activeGame.player1Name} es la mentira?`}
              </p>
            </div>

            {!activeGame.board ? (
              <form onSubmit={handlePublishTwoTruths} className="space-y-3">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="lieIdx"
                      checked={lieIdx === idx}
                      onChange={() => setLieIdx(idx)}
                      aria-label={`Frase ${idx + 1} es la mentira`}
                      className="accent-[#FF4D8D] w-4 h-4 cursor-pointer"
                    />
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={idx === 0 ? truth0 : idx === 1 ? truth1 : truth2}
                      onChange={(e) =>
                        idx === 0
                          ? setTruth0(e.target.value)
                          : idx === 1
                            ? setTruth1(e.target.value)
                            : setTruth2(e.target.value)
                      }
                      placeholder={`Afirmación ${idx + 1}${lieIdx === idx ? ' (Esta es la mentira)' : ''}`}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[#FFF8FB] border border-rose-200 text-sm"
                    />
                  </div>
                ))}
                <p className="text-[11px] text-[#8A6784]">
                  Marca el círculo junto a la afirmación que sea MENTIRA.
                </p>
                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer"
                >
                  Enviar reto para adivinar
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                {activeGame.board.map((stmt, idx) => {
                  const chosen = activeGame.player2Answer === String(idx);
                  const isLie = activeGame.secretIndex === idx;
                  const revealed = Boolean(activeGame.player2Answer);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={revealed}
                      onClick={() => {
                        playSuccess(user.soundEnabled);
                        if (isLie) confetti({ particleCount: 55, spread: 50, origin: { y: 0.7 } });
                        updateGameSession(space.id, activeGame.id, {
                          player2Answer: String(idx),
                          player2Name: user.displayName,
                        });
                      }}
                      className={`w-full p-4 rounded-2xl border text-left text-sm font-semibold transition-all cursor-pointer ${
                        revealed
                          ? isLie
                            ? 'bg-rose-50 border-[#FF4D8D] text-rose-900'
                            : chosen
                              ? 'bg-amber-50 border-amber-300 text-amber-900'
                              : 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                          : 'bg-[#FFF8FB] border-rose-200 hover:border-[#FF4D8D]'
                      }`}
                    >
                      <span className="font-bold mr-2">{idx + 1}.</span>
                      {stmt}
                      {revealed && (
                        <span className="block text-xs mt-1 font-bold">
                          {isLie ? '❌ ¡Esta era la mentira!' : '✅ Verdad'}
                        </span>
                      )}
                    </button>
                  );
                })}
                {activeGame.player2Answer && (
                  <button
                    type="button"
                    onClick={() => handleStartGame('two_truths')}
                    className="w-full py-2.5 rounded-xl bg-[#32172E] text-white text-xs font-bold cursor-pointer"
                  >
                    Jugar otra ronda
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* 8. VERDAD O RETO */}
        {activeGame.gameType === 'truth_or_dare' && (
          <div className="max-w-lg mx-auto space-y-5 text-center">
            <h2 className="text-2xl font-extrabold text-[#32172E]">Verdad o Reto</h2>

            <div className="flex flex-wrap items-center justify-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
              {(['todos', 'divertido', 'romantico', 'profundo'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTodMoodFilter(m)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer capitalize ${
                    todMoodFilter === m ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                  }`}
                >
                  {m === 'romantico' ? 'Romántico' : m}
                </button>
              ))}
            </div>

            <div
              className={`p-7 rounded-3xl border shadow-sm space-y-3 ${
                activeGame.promptCategory === 'Reto'
                  ? 'bg-gradient-to-br from-rose-50 to-orange-50 border-rose-200'
                  : 'bg-gradient-to-br from-violet-50 to-sky-50 border-violet-200'
              }`}
            >
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF4D8D]">
                {activeGame.promptCategory || 'Verdad'}
              </p>
              <p className="text-xl font-bold text-[#32172E] leading-snug">
                {activeGame.promptText}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDrawTruthOrDare('Verdad')}
                className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-violet-500 to-indigo-500 text-white font-bold text-sm shadow-sm hover:opacity-95 cursor-pointer"
              >
                Otra Verdad
              </button>
              <button
                type="button"
                onClick={() => handleDrawTruthOrDare('Reto')}
                className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-orange-500 text-white font-bold text-sm shadow-sm hover:opacity-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Flame className="w-4 h-4" />
                Otro Reto
              </button>
            </div>
          </div>
        )}

        {/* 10. ¿QUIÉN ES MÁS PROBABLE? */}
        {activeGame.gameType === 'most_likely' && (
          <div className="max-w-lg mx-auto space-y-6 text-center">
            <h2 className="text-2xl font-extrabold text-[#32172E]">¿Quién es más probable?</h2>
            <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 to-sky-50 border border-emerald-200">
              <p className="text-xl font-bold text-[#32172E]">{activeGame.promptText}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDualVote(activeGame.player1Name || user.displayName)}
                className="p-4 rounded-2xl bg-rose-50 border border-rose-200 hover:border-[#FF4D8D] font-bold text-sm text-[#32172E] cursor-pointer"
              >
                Votar por {activeGame.player1Name || user.displayName}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleDualVote(partner?.displayName || activeGame.player2Name || 'Mi pareja/amigo')
                }
                className="p-4 rounded-2xl bg-violet-50 border border-violet-200 hover:border-violet-500 font-bold text-sm text-[#32172E] cursor-pointer"
              >
                Votar por {partner?.displayName || 'Mi persona favorita'}
              </button>
            </div>

            {(activeGame.player1Answer || activeGame.player2Answer) && (
              <div className="p-4 rounded-2xl bg-[#FFF8FB] border border-rose-100 text-sm text-[#32172E] space-y-1">
                {activeGame.player1Answer && (
                  <p>
                    <span className="font-bold">{activeGame.player1Name}:</span> votó por{' '}
                    <span className="font-bold text-[#FF4D8D]">{activeGame.player1Answer}</span>
                  </p>
                )}
                {activeGame.player2Answer && (
                  <p>
                    <span className="font-bold">{activeGame.player2Name}:</span> votó por{' '}
                    <span className="font-bold text-violet-600">{activeGame.player2Answer}</span>
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleNextDualRound}
              className="px-5 py-2.5 rounded-xl bg-[#32172E] text-white text-sm font-bold cursor-pointer inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Siguiente frase
            </button>
          </div>
        )}

        {/* 11. TIC TAC TOE */}
        {activeGame.gameType === 'tictactoe' && (
          <div className="max-w-md mx-auto space-y-5 text-center">
            <div>
              <h2 className="text-2xl font-extrabold text-[#32172E]">Tic Tac Toe Cuppi</h2>
              <p className="text-xs text-[#6E4968] mt-1">
                💖 {activeGame.player1Name || 'Jugador 1'} vs ⭐{' '}
                {localSoloMode === 'bot' ? 'Cuppi Bot' : activeGame.player2Name || 'Jugador 2'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
              {(['online', 'juntos', 'bot'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLocalSoloMode(m)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                    localSoloMode === m ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
                  }`}
                >
                  {m === 'online' ? 'En línea' : m === 'juntos' ? 'Mismo teléfono' : 'vs Cuppi Bot'}
                </button>
              ))}
            </div>

            <div className="text-sm font-bold text-[#4A1942]">
              {activeGame.status === 'finished' ? (
                activeGame.winnerUid === 'draw' ? (
                  '¡Empate perfecto! 🤝'
                ) : activeGame.winnerUid === user.uid ? (
                  '¡Ganaste esta partida! 🎉'
                ) : activeGame.winnerUid === 'cuppi_bot' ? (
                  'Ganó Cuppi Bot 🤖'
                ) : (
                  '¡Partida terminada! ✨'
                )
              ) : (
                <span>Turno actual: {isXTurn ? '💖 (X)' : '⭐ (O)'}</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-[300px] mx-auto">
              {board3.map((cell, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={activeGame.status === 'finished' || cell !== ''}
                  onClick={() => handleTicTacToeMove(idx)}
                  className={`aspect-square rounded-2xl text-3xl font-extrabold flex items-center justify-center border-2 transition-all cursor-pointer ${
                    cell === 'X'
                      ? 'bg-rose-50 border-[#FF4D8D]/40 text-[#FF4D8D]'
                      : cell === 'O'
                        ? 'bg-violet-50 border-violet-300 text-violet-600'
                        : 'bg-[#FFFBFD] border-rose-100 hover:border-rose-300'
                  }`}
                >
                  {cell === 'X' ? '💖' : cell === 'O' ? '⭐' : ''}
                </button>
              ))}
            </div>

            {activeGame.status === 'finished' && (
              <button
                type="button"
                onClick={() => handleStartGame('tictactoe')}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Jugar otra vez
              </button>
            )}
          </div>
        )}

        {/* 12. FUTBOLÍN DIGITAL */}
        {activeGame.gameType === 'futbolin' && (
          <FutbolinGame
            user={user}
            space={space}
            partner={partner}
            game={activeGame}
            onRematch={() => handleStartGame('futbolin')}
          />
        )}

        {/* 13. BATALLA NAVAL */}
        {activeGame.gameType === 'battleship' && (
          <BattleshipGame
            user={user}
            space={space}
            partner={partner}
            game={activeGame}
            onRematch={() => handleStartGame('battleship')}
          />
        )}

        {/* 14. AHORCADO COOPERATIVO */}
        {activeGame.gameType === 'hangman' && (
          <HangmanCoopGame
            user={user}
            space={space}
            partner={partner}
            game={activeGame}
            onRematch={() => handleStartGame('hangman')}
          />
        )}

        {/* 15. OCHO LOCO */}
        {activeGame.gameType === 'uno_lite' && (
          <UnoLiteGame
            user={user}
            space={space}
            partner={partner}
            game={activeGame}
            onRematch={() => handleStartGame('uno_lite')}
          />
        )}

        {/* 16. BOMBA COOPERATIVA */}
        {activeGame.gameType === 'coop_bomb' && (
          <CoopBombGame
            user={user}
            space={space}
            partner={partner}
            game={activeGame}
            onRematch={() => handleStartGame('coop_bomb')}
          />
        )}

        {/* 17. SIMÓN COOPERATIVO */}
        {activeGame.gameType === 'coop_simon' && (
          <CoopSimonGame
            user={user}
            space={space}
            partner={partner}
            game={activeGame}
            onRematch={() => handleStartGame('coop_simon')}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // Games Hub (18 Games Grid)
  // =========================================================================
  const activeSessions = games.filter((g) => g.status === 'active');

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">
            Juegos ({gameCatalog.length})
          </h1>
          <p className="text-sm text-[#6E4968]">
            18 juegos online, arcade y cooperativos para divertirse juntos o a distancia
          </p>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl border border-rose-100">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'arcade', label: 'Arcade y Tablero' },
              { id: 'coop', label: 'Cooperativos' },
              { id: 'preguntas', label: 'Preguntas' },
              { id: 'fiesta', label: 'Fiesta' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white shadow-xs'
                  : 'text-[#6E4968] hover:text-[#32172E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Active Sessions Banner */}
      {activeSessions.length > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFE5F0] to-[#F1EAFF] border border-rose-200 space-y-2.5">
          <p className="text-xs font-extrabold text-[#FF4D8D] flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            Partidas en curso en tu espacio ({activeSessions.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {activeSessions.slice(0, 6).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGameId(g.id)}
                className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#32172E] hover:border-[#FF4D8D] cursor-pointer shadow-xs"
              >
                Continuar {GAME_LABELS[g.gameType]} →
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 12 Game Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCatalog.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.type}
              type="button"
              disabled={starting === item.type}
              onClick={() => handleStartGame(item.type)}
              className={`p-5 rounded-3xl bg-white border border-rose-100 ${item.accent} shadow-xs hover:shadow-md transition-all text-left flex items-center justify-between gap-3 cursor-pointer`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-12 h-12 rounded-2xl ${item.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm sm:text-base text-[#32172E] truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#6E4968] mt-0.5 line-clamp-2">{item.subtitle}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8A6784] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

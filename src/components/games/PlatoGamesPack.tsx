import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Anchor,
  Bomb,
  CheckCircle2,
  Music2,
  RefreshCw,
  Shield,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { COOP_BOMB_PUZZLES, HANGMAN_WORDS } from '../../data/cuppiContent';
import { updateGameSession } from '../../services/cuppiService';
import { CuppiSpace, GameSession, SpaceMember, UserPrivate } from '../../types';
import { playMessage, playSuccess, playTap, playTurn } from '../../utils/sound';

interface SharedGameProps {
  user: UserPrivate;
  space: CuppiSpace;
  partner?: SpaceMember;
  game: GameSession;
  onRematch: () => void;
}

// ============================================================================
// Helper: Generate valid 6x6 Battleship board (3 ships: size 3, 2, 2 = 7 cells)
// ============================================================================
export function generateFleetMask6x6(): string {
  const grid = Array(36).fill('0');
  const ships = [3, 2, 2];
  for (const len of ships) {
    let placed = false;
    for (let attempt = 0; attempt < 80 && !placed; attempt++) {
      const horiz = Math.random() > 0.5;
      const r = Math.floor(Math.random() * (horiz ? 6 : 6 - len + 1));
      const c = Math.floor(Math.random() * (horiz ? 6 - len + 1 : 6));
      const cells: number[] = [];
      let ok = true;
      for (let i = 0; i < len; i++) {
        const idx = horiz ? r * 6 + (c + i) : (r + i) * 6 + c;
        if (grid[idx] === '1') {
          ok = false;
          break;
        }
        cells.push(idx);
      }
      if (ok) {
        for (const idx of cells) grid[idx] = '1';
        placed = true;
      }
    }
  }
  return grid.join('');
}

// ============================================================================
// 1. BATALLA NAVAL (Plato Sea Battle 6x6)
// ============================================================================
export const BattleshipGame: React.FC<SharedGameProps> = ({
  user,
  space,
  partner,
  game,
  onRematch,
}) => {
  const [mode, setMode] = useState<'online' | 'juntos' | 'bot'>(partner ? 'online' : 'bot');

  const p1Uid = game.player1Uid || game.createdBy;
  const p2Uid = game.player2Uid || partner?.uid || 'local_partner';
  const amIP1 = user.uid === p1Uid || mode !== 'online';

  const p1Fleet = game.optionA && game.optionA.length === 36 ? game.optionA : generateFleetMask6x6();
  const p2Fleet = game.optionB && game.optionB.length === 36 ? game.optionB : generateFleetMask6x6();
  const p1Shots = game.player1Answer && game.player1Answer.length === 36 ? game.player1Answer : '.'.repeat(36);
  const p2Shots = game.player2Answer && game.player2Answer.length === 36 ? game.player2Answer : '.'.repeat(36);

  const myFleet = amIP1 ? p1Fleet : p2Fleet;
  const enemyFleet = amIP1 ? p2Fleet : p1Fleet;
  const myShots = amIP1 ? p1Shots : p2Shots;
  const enemyShotsOnMe = amIP1 ? p2Shots : p1Shots;

  const p1Hits = p1Shots.split('').filter((c) => c === 'H').length;
  const p2Hits = p2Shots.split('').filter((c) => c === 'H').length;
  const p1TotalShips = p2Fleet.split('').filter((c) => c === '1').length || 7;
  const p2TotalShips = p1Fleet.split('').filter((c) => c === '1').length || 7;

  const isP1Turn = !game.currentTurnUid || game.currentTurnUid === p1Uid;
  const isMyTurn =
    game.status !== 'finished' &&
    (mode !== 'online' || (isP1Turn && user.uid === p1Uid) || (!isP1Turn && user.uid !== p1Uid));

  const noShotsYet = !p1Shots.includes('H') && !p1Shots.includes('M') && !p2Shots.includes('H') && !p2Shots.includes('M');

  const handleRandomizeMyFleet = async () => {
    if (!noShotsYet || game.status === 'finished') return;
    playTap(user.soundEnabled);
    await updateGameSession(space.id, game.id, {
      [amIP1 ? 'optionA' : 'optionB']: generateFleetMask6x6(),
    });
  };

  const handleFire = async (cellIdx: number) => {
    if (game.status === 'finished' || !isMyTurn) return;

    const shooterIsP1 = mode === 'juntos' ? isP1Turn : amIP1;
    const targetFleet = shooterIsP1 ? p2Fleet : p1Fleet;
    const currentShots = (shooterIsP1 ? p1Shots : p2Shots).split('');
    if (currentShots[cellIdx] !== '.') return;

    const hit = targetFleet[cellIdx] === '1';
    currentShots[cellIdx] = hit ? 'H' : 'M';
    if (hit) playTurn(user.soundEnabled);
    else playTap(user.soundEnabled);

    let nextP1Shots = shooterIsP1 ? currentShots.join('') : p1Shots;
    let nextP2Shots = shooterIsP1 ? p2Shots : currentShots.join('');

    const nextP1Hits = nextP1Shots.split('').filter((c) => c === 'H').length;
    let nextP2Hits = nextP2Shots.split('').filter((c) => c === 'H').length;

    let winnerUid = '';
    if (nextP1Hits >= p1TotalShips) {
      winnerUid = p1Uid;
    } else if (nextP2Hits >= p2TotalShips) {
      winnerUid = mode === 'bot' ? 'cuppi_bot' : p2Uid;
    }

    // Bot counter-shot if game continues
    if (!winnerUid && mode === 'bot' && shooterIsP1) {
      const p2Arr = nextP2Shots.split('');
      const unshot = p2Arr.map((v, i) => (v === '.' ? i : -1)).filter((i) => i !== -1);
      if (unshot.length > 0) {
        // Smart targeting near previous hits
        const hitIndices = p2Arr.map((v, i) => (v === 'H' ? i : -1)).filter((i) => i !== -1);
        const candidates: number[] = [];
        for (const h of hitIndices) {
          const r = Math.floor(h / 6);
          const c = h % 6;
          if (r > 0 && p2Arr[(r - 1) * 6 + c] === '.') candidates.push((r - 1) * 6 + c);
          if (r < 5 && p2Arr[(r + 1) * 6 + c] === '.') candidates.push((r + 1) * 6 + c);
          if (c > 0 && p2Arr[r * 6 + c - 1] === '.') candidates.push(r * 6 + c - 1);
          if (c < 5 && p2Arr[r * 6 + c + 1] === '.') candidates.push(r * 6 + c + 1);
        }
        const pick =
          candidates.length > 0
            ? candidates[Math.floor(Math.random() * candidates.length)]
            : unshot[Math.floor(Math.random() * unshot.length)];
        p2Arr[pick] = p1Fleet[pick] === '1' ? 'H' : 'M';
        nextP2Shots = p2Arr.join('');
        nextP2Hits = nextP2Shots.split('').filter((c) => c === 'H').length;
        if (nextP2Hits >= p2TotalShips) {
          winnerUid = 'cuppi_bot';
        }
      }
    }

    if (winnerUid) {
      playSuccess(user.soundEnabled);
      if (winnerUid === user.uid) {
        confetti({ particleCount: 80, spread: 65, origin: { y: 0.7 } });
      }
    }

    await updateGameSession(
      space.id,
      game.id,
      {
        player1Answer: nextP1Shots,
        player2Answer: nextP2Shots,
        scoreP1: nextP1Hits,
        scoreP2: nextP2Hits,
        currentTurnUid: mode === 'bot' ? p1Uid : shooterIsP1 ? p2Uid : p1Uid,
        status: winnerUid ? 'finished' : 'active',
        winnerUid,
      },
      winnerUid === user.uid ? user.uid : undefined,
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 text-center">
      <div>
        <h2 className="text-2xl font-extrabold text-[#32172E]">Batalla Naval Cuppi</h2>
        <p className="text-xs text-[#6E4968] mt-1">
          Flota de 3 barcos (7 casillas) · Impactos:{' '}
          <span className="font-bold text-[#FF4D8D] tabular-nums">{p1Hits}</span> vs{' '}
          <span className="font-bold text-violet-600 tabular-nums">{p2Hits}</span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
          {(['online', 'juntos', 'bot'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                mode === m ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
              }`}
            >
              {m === 'online' ? 'Online' : m === 'juntos' ? '2 en 1 cel' : 'vs Cuppi Bot'}
            </button>
          ))}
        </div>

        {noShotsYet && game.status !== 'finished' && (
          <button
            type="button"
            onClick={handleRandomizeMyFleet}
            className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold hover:bg-sky-100 cursor-pointer inline-flex items-center gap-1.5"
          >
            <Anchor className="w-3.5 h-3.5" />
            Reubicar flota
          </button>
        )}
      </div>

      <p className="text-sm font-bold text-[#4A1942]">
        {game.status === 'finished'
          ? game.winnerUid === user.uid
            ? '¡Hundiste toda la flota enemiga! 🎉⚓'
            : game.winnerUid === 'cuppi_bot'
              ? 'Cuppi Bot hundió tu flota 🤖'
              : '¡Batalla finalizada! ⚓'
          : isMyTurn
            ? 'Tu turno: toca el radar enemigo para disparar 🎯'
            : `Esperando disparo de ${partner?.displayName || 'tu rival'}...`}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Enemy Grid */}
        <div className="p-4 rounded-3xl bg-gradient-to-br from-sky-50 to-indigo-50 border border-sky-200 space-y-3">
          <p className="text-xs font-extrabold text-sky-900">Radar Enemigo (Dispara aquí)</p>
          <div className="grid grid-cols-6 gap-1.5 max-w-[270px] mx-auto">
            {Array.from({ length: 36 }).map((_, idx) => {
              const shot = (mode === 'juntos' ? (isP1Turn ? p1Shots : p2Shots) : myShots)[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!isMyTurn || shot !== '.' || game.status === 'finished'}
                  onClick={() => handleFire(idx)}
                  className={`aspect-square rounded-xl text-sm font-extrabold flex items-center justify-center border transition-all cursor-pointer ${
                    shot === 'H'
                      ? 'bg-[#FF4D8D] text-white border-rose-600 shadow-xs'
                      : shot === 'M'
                        ? 'bg-sky-200/80 text-sky-700 border-sky-300'
                        : 'bg-white border-sky-200 hover:border-[#FF4D8D] hover:bg-rose-50'
                  }`}
                >
                  {shot === 'H' ? '💥' : shot === 'M' ? '•' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Own Fleet Grid */}
        <div className="p-4 rounded-3xl bg-[#FFF8FB] border border-rose-100 space-y-3">
          <p className="text-xs font-extrabold text-[#4A1942]">Tu Flota (Defensa)</p>
          <div className="grid grid-cols-6 gap-1.5 max-w-[270px] mx-auto">
            {Array.from({ length: 36 }).map((_, idx) => {
              const hasShip = (mode === 'juntos' ? (isP1Turn ? p1Fleet : p2Fleet) : myFleet)[idx] === '1';
              const incoming = (mode === 'juntos' ? (isP1Turn ? p2Shots : p1Shots) : enemyShotsOnMe)[idx];
              return (
                <div
                  key={idx}
                  className={`aspect-square rounded-xl text-sm font-extrabold flex items-center justify-center border ${
                    incoming === 'H'
                      ? 'bg-rose-500 text-white border-rose-600'
                      : hasShip
                        ? 'bg-violet-500 text-white border-violet-600'
                        : incoming === 'M'
                          ? 'bg-sky-100 text-sky-500 border-sky-200'
                          : 'bg-white border-rose-100'
                  }`}
                >
                  {incoming === 'H' ? '🔥' : hasShip ? '🚢' : incoming === 'M' ? '•' : ''}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {game.status === 'finished' && (
        <button
          type="button"
          onClick={onRematch}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Nueva Batalla Naval
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 2. AHORCADO COOPERATIVO
// ============================================================================
const ALPHABET = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');

export const HangmanCoopGame: React.FC<SharedGameProps> = ({ user, space, game, onRematch }) => {
  const [customMode, setCustomMode] = useState(false);
  const [customWord, setCustomWord] = useState('');
  const [customHint, setCustomHint] = useState('');

  const secretWord = (game.promptText || 'COMPLICIDAD').toUpperCase();
  const hint = game.promptCategory || 'Entenderse con solo una mirada';
  const guessed = (game.player1Answer || '')
    .split(',')
    .map((l) => l.trim())
    .filter(Boolean);
  const misses = game.scoreP2 || 0;
  const maxMisses = 6;
  const livesLeft = Math.max(0, maxMisses - misses);

  const uniqueWordLetters = Array.from(new Set(secretWord.replace(/[^A-ZÑ]/g, '').split('')));
  const isSolved = uniqueWordLetters.every((l) => guessed.includes(l));
  const isLost = misses >= maxMisses && !isSolved;

  const handleGuess = async (letter: string) => {
    if (game.status === 'finished' || isSolved || isLost || guessed.includes(letter)) return;
    const nextGuessed = [...guessed, letter];
    const isHit = secretWord.includes(letter);
    const nextMisses = isHit ? misses : misses + 1;

    if (isHit) playTurn(user.soundEnabled);
    else playTap(user.soundEnabled);

    const nextSolved = uniqueWordLetters.every((l) => nextGuessed.includes(l));
    const nextLost = nextMisses >= maxMisses && !nextSolved;

    if (nextSolved) {
      playSuccess(user.soundEnabled);
      confetti({ particleCount: 75, spread: 60, origin: { y: 0.7 } });
    }

    await updateGameSession(
      space.id,
      game.id,
      {
        player1Answer: nextGuessed.join(','),
        scoreP2: nextMisses,
        player2Name: user.displayName,
        status: nextSolved || nextLost ? 'finished' : 'active',
        winnerUid: nextSolved ? user.uid : nextLost ? 'lost' : '',
      },
      nextSolved ? user.uid : undefined,
    );
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customWord
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-ZÑ]/g, '')
      .slice(0, 18);
    if (cleaned.length < 3) return;
    playTurn(user.soundEnabled);
    await updateGameSession(space.id, game.id, {
      promptText: cleaned,
      promptCategory: customHint.trim().slice(0, 40) || 'Palabra secreta',
      player1Answer: '',
      scoreP2: 0,
      round: (game.round || 1) + 1,
    });
    setCustomMode(false);
    setCustomWord('');
    setCustomHint('');
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 text-center">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-left">
          <h2 className="text-2xl font-extrabold text-[#32172E]">Ahorcado Cooperativo</h2>
          <p className="text-xs text-[#6E4968]">Adivinen juntos la palabra antes de perder los 6 corazones</p>
        </div>
        {game.status !== 'finished' && (
          <button
            type="button"
            onClick={() => setCustomMode((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold cursor-pointer"
          >
            {customMode ? 'Cancelar' : 'Poner palabra propia'}
          </button>
        )}
      </div>

      {customMode && (
        <form
          onSubmit={handleCustomSubmit}
          className="p-4 rounded-2xl bg-[#FFF8FB] border border-rose-200 space-y-2.5 text-left"
        >
          <input
            type="text"
            required
            maxLength={18}
            value={customWord}
            onChange={(e) => setCustomWord(e.target.value)}
            placeholder="Palabra secreta (solo letras, min 3)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-rose-200 text-sm uppercase font-bold"
          />
          <input
            type="text"
            maxLength={40}
            value={customHint}
            onChange={(e) => setCustomHint(e.target.value)}
            placeholder="Pista corta (opcional)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-rose-200 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#FF4D8D] text-white text-xs font-bold cursor-pointer"
          >
            Retar con esta palabra
          </button>
        </form>
      )}

      {/* Lives & Hint */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-[#FFF1F6] to-[#F3EDFF] border border-rose-200 space-y-3">
        <div className="flex items-center justify-center gap-1.5">
          {Array.from({ length: maxMisses }).map((_, i) => (
            <span key={i} className={`text-xl transition-transform ${i < livesLeft ? '' : 'opacity-25 grayscale'}`}>
              ❤️
            </span>
          ))}
        </div>
        <p className="text-xs font-bold text-[#7A4B73]">Pista: {hint}</p>

        {/* Word Slots */}
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          {secretWord.split('').map((ch, idx) => {
            const revealed = ch === ' ' || guessed.includes(ch) || isLost;
            return (
              <div
                key={idx}
                className={`w-9 h-11 sm:w-10 sm:h-12 rounded-xl border-b-4 flex items-center justify-center text-lg sm:text-xl font-extrabold ${
                  revealed
                    ? isLost && !guessed.includes(ch)
                      ? 'bg-rose-100 border-rose-400 text-rose-700'
                      : 'bg-white border-[#FF4D8D] text-[#32172E] shadow-xs'
                    : 'bg-white/60 border-rose-200 text-transparent'
                }`}
              >
                {revealed ? ch : '_'}
              </div>
            );
          })}
        </div>
      </div>

      {/* Keyboard */}
      {!isSolved && !isLost ? (
        <div className="flex flex-wrap justify-center gap-1.5">
          {ALPHABET.map((letter) => {
            const used = guessed.includes(letter);
            const hit = used && secretWord.includes(letter);
            return (
              <button
                key={letter}
                type="button"
                disabled={used}
                onClick={() => handleGuess(letter)}
                className={`w-9 h-10 sm:w-10 sm:h-11 rounded-xl text-sm font-extrabold border transition-all cursor-pointer ${
                  used
                    ? hit
                      ? 'bg-emerald-500 text-white border-emerald-600'
                      : 'bg-rose-50 text-rose-300 border-rose-100'
                    : 'bg-white text-[#32172E] border-rose-200 hover:border-[#FF4D8D] hover:bg-rose-50'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-5 rounded-3xl border space-y-3 ${
            isSolved ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
          }`}
        >
          <p className="text-lg font-extrabold text-[#32172E]">
            {isSolved
              ? `¡Palabra descifrada en equipo! (${HANGMAN_WORDS.length}+ palabras disponibles) 🎉`
              : `Se acabaron los corazones 😅 La palabra era ${secretWord}`}
          </p>
          <button
            type="button"
            onClick={onRematch}
            className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Otra palabra
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. OCHO LOCO (Plato Ocho / Color Cards)
// ============================================================================
type UnoColor = 'R' | 'V' | 'A' | 'M';

const UNO_COLORS: Record<UnoColor, { label: string; bg: string; ring: string }> = {
  R: { label: 'Rosa', bg: 'from-[#FF4D8D] to-[#E11D74]', ring: 'border-rose-300' },
  V: { label: 'Violeta', bg: 'from-[#8B5CF6] to-[#6D28D9]', ring: 'border-violet-300' },
  A: { label: 'Ámbar', bg: 'from-[#F59E0B] to-[#D97706]', ring: 'border-amber-300' },
  M: { label: 'Menta', bg: 'from-[#10B981] to-[#059669]', ring: 'border-emerald-300' },
};

export function randomUnoCard(): string {
  const colors: UnoColor[] = ['R', 'V', 'A', 'M'];
  const r = Math.random();
  if (r < 0.12) return 'W';
  const c = colors[Math.floor(Math.random() * 4)];
  if (r < 0.24) return `${c}+2`;
  const val = Math.floor(Math.random() * 9) + 1;
  return `${c}${val}`;
}

export function dealUnoHand(count = 6): string {
  return Array.from({ length: count }, () => randomUnoCard()).join(',');
}

function canPlayUnoCard(card: string, topCard: string, activeColor: UnoColor): boolean {
  if (card === 'W') return true;
  const c = card[0] as UnoColor;
  const val = card.slice(1);
  const topVal = topCard === 'W' ? 'W' : topCard.slice(1);
  return c === activeColor || val === topVal;
}

export const UnoLiteGame: React.FC<SharedGameProps> = ({
  user,
  space,
  partner,
  game,
  onRematch,
}) => {
  const [mode, setMode] = useState<'online' | 'bot'>(partner ? 'online' : 'bot');
  const [pendingWildIdx, setPendingWildIdx] = useState<number | null>(null);

  const p1Uid = game.player1Uid || game.createdBy;
  const p2Uid = game.player2Uid || partner?.uid || 'local_partner';
  const amIP1 = mode === 'bot' ? true : user.uid === p1Uid;

  const p1Hand = (game.player1Answer || '').split(',').filter(Boolean);
  const p2Hand = (game.player2Answer || '').split(',').filter(Boolean);
  const topCard = game.optionA || 'R5';
  const activeColor = (game.optionB as UnoColor) || 'R';

  const myHand = amIP1 ? p1Hand : p2Hand;
  const oppCount = amIP1 ? p2Hand.length : p1Hand.length;
  const isP1Turn = !game.currentTurnUid || game.currentTurnUid === p1Uid;
  const isMyTurn = game.status !== 'finished' && (mode === 'bot' ? isP1Turn : amIP1 === isP1Turn);

  const runBotMove = async (
    nextP1: string[],
    nextP2: string[],
    nextTop: string,
    nextColor: UnoColor,
  ) => {
    const playableIdx = nextP2.findIndex((c) => canPlayUnoCard(c, nextTop, nextColor));
    let botHand = [...nextP2];
    let outTop = nextTop;
    let outColor = nextColor;
    let outP1 = [...nextP1];

    if (playableIdx !== -1) {
      const card = botHand.splice(playableIdx, 1)[0];
      outTop = card;
      if (card === 'W') {
        const counts: Record<UnoColor, number> = { R: 0, V: 0, A: 0, M: 0 };
        botHand.forEach((c) => {
          if (c !== 'W') counts[c[0] as UnoColor] += 1;
        });
        outColor = (Object.keys(counts) as UnoColor[]).sort((a, b) => counts[b] - counts[a])[0];
      } else {
        outColor = card[0] as UnoColor;
        if (card.endsWith('+2')) {
          outP1 = [...outP1, randomUnoCard(), randomUnoCard()];
        }
      }
    } else {
      botHand.push(randomUnoCard());
    }

    const botWon = botHand.length === 0;
    if (botWon) playSuccess(user.soundEnabled);
    else playMessage(user.soundEnabled);

    await updateGameSession(space.id, game.id, {
      player1Answer: outP1.join(','),
      player2Answer: botHand.join(','),
      optionA: outTop,
      optionB: outColor,
      currentTurnUid: p1Uid,
      status: botWon ? 'finished' : 'active',
      winnerUid: botWon ? 'cuppi_bot' : '',
    });
  };

  // Trigger bot turn automatically if it's bot's turn
  useEffect(() => {
    if (mode !== 'bot' || isP1Turn || game.status === 'finished') return;
    const t = setTimeout(() => {
      runBotMove(p1Hand, p2Hand, topCard, activeColor);
    }, 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, isP1Turn, game.status, game.player2Answer]);

  const handlePlayCard = async (cardIdx: number, chosenWildColor?: UnoColor) => {
    if (!isMyTurn || game.status === 'finished') return;
    const card = myHand[cardIdx];
    if (!card || !canPlayUnoCard(card, topCard, activeColor)) return;

    if (card === 'W' && !chosenWildColor) {
      setPendingWildIdx(cardIdx);
      return;
    }

    setPendingWildIdx(null);
    playTurn(user.soundEnabled);

    const nextMyHand = [...myHand];
    nextMyHand.splice(cardIdx, 1);
    let nextOppHand = amIP1 ? [...p2Hand] : [...p1Hand];
    if (card.endsWith('+2')) {
      nextOppHand = [...nextOppHand, randomUnoCard(), randomUnoCard()];
    }

    const nextColor: UnoColor = card === 'W' ? chosenWildColor || 'R' : (card[0] as UnoColor);
    const won = nextMyHand.length === 0;
    if (won) {
      playSuccess(user.soundEnabled);
      confetti({ particleCount: 85, spread: 70, origin: { y: 0.7 } });
    }

    const nextP1 = amIP1 ? nextMyHand : nextOppHand;
    const nextP2 = amIP1 ? nextOppHand : nextMyHand;

    await updateGameSession(
      space.id,
      game.id,
      {
        player1Answer: nextP1.join(','),
        player2Answer: nextP2.join(','),
        optionA: card,
        optionB: nextColor,
        currentTurnUid: amIP1 ? (mode === 'bot' ? 'bot_turn' : p2Uid) : p1Uid,
        status: won ? 'finished' : 'active',
        winnerUid: won ? user.uid : '',
      },
      won ? user.uid : undefined,
    );
  };

  const handleDrawCard = async () => {
    if (!isMyTurn || game.status === 'finished') return;
    playTap(user.soundEnabled);
    const nextMyHand = [...myHand, randomUnoCard()];
    const nextP1 = amIP1 ? nextMyHand : p1Hand;
    const nextP2 = amIP1 ? p2Hand : nextMyHand;

    await updateGameSession(space.id, game.id, {
      player1Answer: nextP1.join(','),
      player2Answer: nextP2.join(','),
      currentTurnUid: amIP1 ? (mode === 'bot' ? 'bot_turn' : p2Uid) : p1Uid,
    });
  };

  const renderCardLabel = (card: string) => (card === 'W' ? '🌈' : card.slice(1));

  return (
    <div className="max-w-xl mx-auto space-y-5 text-center">
      <div>
        <h2 className="text-2xl font-extrabold text-[#32172E]">Ocho Loco Cuppi</h2>
        <p className="text-xs text-[#6E4968] mt-1">
          Combina color o número · El primero en quedarse sin cartas gana
        </p>
      </div>

      <div className="flex items-center justify-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100 max-w-xs mx-auto">
        <button
          type="button"
          onClick={() => setMode('online')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
            mode === 'online' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
          }`}
        >
          Online amigos
        </button>
        <button
          type="button"
          onClick={() => setMode('bot')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
            mode === 'bot' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
          }`}
        >
          vs Cuppi Bot
        </button>
      </div>

      {/* Opponent bar & Discard Pile */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-[#FFF1F6] to-[#F3EDFF] border border-rose-200 space-y-4">
        <p className="text-xs font-bold text-[#6E4968]">
          {mode === 'bot' ? 'Cuppi Bot' : partner?.displayName || game.player2Name || 'Rival'} tiene{' '}
          <span className="font-extrabold text-[#32172E] tabular-nums">{oppCount}</span> carta(s)
        </p>

        <div className="flex items-center justify-center gap-5">
          {/* Top Card */}
          <div
            className={`w-24 h-34 rounded-2xl bg-gradient-to-br ${UNO_COLORS[activeColor].bg} text-white shadow-lg border-4 border-white flex flex-col items-center justify-center`}
          >
            <span className="text-3xl font-extrabold">{renderCardLabel(topCard)}</span>
            <span className="text-[11px] font-bold mt-1">{UNO_COLORS[activeColor].label}</span>
          </div>

          {/* Draw Pile */}
          <button
            type="button"
            disabled={!isMyTurn || game.status === 'finished'}
            onClick={handleDrawCard}
            className="w-24 h-34 rounded-2xl bg-[#32172E] text-white shadow-md border-4 border-white/90 hover:scale-[1.03] disabled:opacity-45 transition-transform flex flex-col items-center justify-center cursor-pointer p-2"
          >
            <span className="text-2xl">🃏</span>
            <span className="text-xs font-bold mt-1">Robar 1</span>
          </button>
        </div>

        <p className="text-xs font-extrabold text-[#4A1942]">
          {game.status === 'finished'
            ? game.winnerUid === user.uid
              ? '¡CUPPI! Te quedaste sin cartas y ganaste 🎉'
              : '¡Partida terminada! 🃏'
            : isMyTurn
              ? 'Tu turno: juega una carta compatible o roba 1'
              : 'Turno del oponente...'}
        </p>
      </div>

      {/* Wild color picker */}
      {pendingWildIdx !== null && (
        <div className="p-4 rounded-2xl bg-white border-2 border-[#FF4D8D] space-y-2">
          <p className="text-xs font-extrabold text-[#32172E]">Elige el nuevo color activo:</p>
          <div className="grid grid-cols-4 gap-2">
            {(['R', 'V', 'A', 'M'] as UnoColor[]).map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => handlePlayCard(pendingWildIdx, col)}
                className={`py-2.5 rounded-xl bg-gradient-to-r ${UNO_COLORS[col].bg} text-white text-xs font-extrabold cursor-pointer`}
              >
                {UNO_COLORS[col].label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Player Hand */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#6E4968]">Tus cartas ({myHand.length})</p>
        <div className="flex flex-wrap justify-center gap-2.5">
          {myHand.map((card, idx) => {
            const playable = isMyTurn && canPlayUnoCard(card, topCard, activeColor);
            const col = (card === 'W' ? 'V' : card[0]) as UnoColor;
            return (
              <button
                key={`${card}-${idx}`}
                type="button"
                disabled={!playable || game.status === 'finished'}
                onClick={() => handlePlayCard(idx)}
                className={`w-16 h-24 rounded-2xl bg-gradient-to-br ${
                  card === 'W' ? 'from-rose-500 via-violet-500 to-amber-500' : UNO_COLORS[col].bg
                } text-white font-extrabold border-2 border-white shadow-sm flex flex-col items-center justify-center transition-all cursor-pointer ${
                  playable
                    ? 'hover:-translate-y-1.5 ring-2 ring-[#32172E]/20'
                    : 'opacity-45 cursor-not-allowed'
                }`}
              >
                <span className="text-xl">{renderCardLabel(card)}</span>
                <span className="text-[10px] opacity-90">
                  {card === 'W' ? 'Color' : UNO_COLORS[col].label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {game.status === 'finished' && (
        <button
          type="button"
          onClick={onRematch}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Jugar otra mano
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 4. BOMBA COOPERATIVA (Defuse 6 Stages Together)
// ============================================================================
export const CoopBombGame: React.FC<SharedGameProps> = ({ user, space, game, onRematch }) => {
  const [secondsLeft, setSecondsLeft] = useState(45);

  const currentStage = Math.min(COOP_BOMB_PUZZLES.length, game.round || 1);
  const puzzle = COOP_BOMB_PUZZLES[currentStage - 1];
  const mistakes = game.scoreP2 || 0;
  const shieldsLeft = Math.max(0, 3 - mistakes);
  const isVictory = game.status === 'finished' && game.winnerUid !== 'boom';
  const isBoom = game.status === 'finished' && game.winnerUid === 'boom';

  useEffect(() => {
    setSecondsLeft(45);
  }, [currentStage]);

  useEffect(() => {
    if (game.status === 'finished') return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(id);
          updateGameSession(space.id, game.id, {
            status: 'finished',
            winnerUid: 'boom',
          });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [game.id, game.status, space.id]);

  const handleCutWire = async (option: string) => {
    if (game.status === 'finished') return;
    const isCorrect = option === puzzle.answer;

    if (isCorrect) {
      const nextStage = currentStage + 1;
      const doneAll = nextStage > COOP_BOMB_PUZZLES.length;
      if (doneAll) {
        playSuccess(user.soundEnabled);
        confetti({ particleCount: 95, spread: 75, origin: { y: 0.65 } });
      } else {
        playTurn(user.soundEnabled);
      }

      await updateGameSession(
        space.id,
        game.id,
        {
          round: doneAll ? COOP_BOMB_PUZZLES.length : nextStage,
          scoreP1: currentStage,
          player2Name: user.displayName,
          status: doneAll ? 'finished' : 'active',
          winnerUid: doneAll ? user.uid : '',
        },
        doneAll ? user.uid : undefined,
      );
    } else {
      playTap(user.soundEnabled);
      const nextMistakes = mistakes + 1;
      const exploded = nextMistakes >= 3;
      await updateGameSession(space.id, game.id, {
        scoreP2: nextMistakes,
        status: exploded ? 'finished' : 'active',
        winnerUid: exploded ? 'boom' : '',
      });
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 text-center">
      <div>
        <h2 className="text-2xl font-extrabold text-[#32172E]">Bomba Cooperativa</h2>
        <p className="text-xs text-[#6E4968] mt-1">
          Trabajen en equipo para superar los {COOP_BOMB_PUZZLES.length} módulos antes de que explote
        </p>
      </div>

      {/* Status Bar */}
      <div className="grid grid-cols-3 gap-2 p-3.5 rounded-2xl bg-[#FFF8FB] border border-rose-100">
        <div>
          <p className="text-[11px] font-bold text-[#7A4B73]">Módulo</p>
          <p className="text-lg font-extrabold text-[#32172E] tabular-nums">
            {currentStage} / {COOP_BOMB_PUZZLES.length}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold text-[#7A4B73]">Tiempo</p>
          <p
            className={`text-lg font-extrabold tabular-nums ${
              secondsLeft <= 10 ? 'text-rose-600 animate-pulse' : 'text-[#32172E]'
            }`}
          >
            {secondsLeft}s
          </p>
        </div>
        <div>
          <p className="text-[11px] font-bold text-[#7A4B73]">Escudos</p>
          <p className="text-lg font-extrabold text-emerald-600 flex items-center justify-center gap-1 tabular-nums">
            <Shield className="w-4 h-4" />
            {shieldsLeft}
          </p>
        </div>
      </div>

      {!isVictory && !isBoom ? (
        <div className="p-6 rounded-3xl bg-gradient-to-br from-[#32172E] to-[#4A1942] text-white space-y-5 shadow-lg">
          <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
            <Bomb className="w-4 h-4" />
            {puzzle.title}
          </div>
          <p className="text-lg sm:text-xl font-bold leading-snug">{puzzle.clue}</p>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {puzzle.options.map((opt, idx) => {
              const wireColors = [
                'from-rose-500 to-pink-600',
                'from-sky-500 to-indigo-600',
                'from-amber-500 to-orange-600',
                'from-emerald-500 to-teal-600',
              ];
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleCutWire(opt)}
                  className={`py-3.5 px-4 rounded-2xl bg-gradient-to-r ${wireColors[idx % 4]} text-white font-extrabold text-sm shadow-md hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer`}
                >
                  ✂️ {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          className={`p-6 rounded-3xl border space-y-3 ${
            isVictory ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
          }`}
        >
          <p className="text-xl font-extrabold text-[#32172E] flex items-center justify-center gap-2">
            {isVictory ? (
              <>
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                ¡Bomba desactivada en equipo! 🎉
              </>
            ) : (
              <>💥 ¡Boom! Se agotaron los escudos o el tiempo</>
            )}
          </p>
          <button
            type="button"
            onClick={onRematch}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Jugar de nuevo
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. SIMÓN COOPERATIVO (Musical Color Sequence)
// ============================================================================
const SIMON_PADS = [
  { id: '0', label: 'Rosa', freq: 523.25, idle: 'from-rose-400 to-pink-500', lit: 'ring-4 ring-rose-300 scale-105 brightness-125' },
  { id: '1', label: 'Violeta', freq: 659.25, idle: 'from-violet-500 to-indigo-600', lit: 'ring-4 ring-violet-300 scale-105 brightness-125' },
  { id: '2', label: 'Ámbar', freq: 783.99, idle: 'from-amber-400 to-orange-500', lit: 'ring-4 ring-amber-300 scale-105 brightness-125' },
  { id: '3', label: 'Menta', freq: 1046.5, idle: 'from-emerald-400 to-teal-500', lit: 'ring-4 ring-emerald-300 scale-105 brightness-125' },
] as const;

export const CoopSimonGame: React.FC<SharedGameProps> = ({
  user,
  space,
  partner,
  game,
  onRematch,
}) => {
  const [litPad, setLitPad] = useState<string | null>(null);
  const [playingSeq, setPlayingSeq] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [mode, setMode] = useState<'online' | 'bot'>(partner ? 'online' : 'bot');

  const sequence = game.board && game.board.length > 0 ? game.board : ['0'];
  const p1Uid = game.player1Uid || game.createdBy;
  const p2Uid = game.player2Uid || partner?.uid || 'local_partner';
  const isP1Turn = !game.currentTurnUid || game.currentTurnUid === p1Uid;
  const isMyTurn = game.status !== 'finished' && (mode === 'bot' ? isP1Turn : (user.uid === p1Uid) === isP1Turn);
  const needAddNew = stepIdx >= sequence.length;

  const flashPad = (padId: string) => {
    setLitPad(padId);
    if (padId === '0' || padId === '1') playTap(user.soundEnabled);
    else playTurn(user.soundEnabled);
    setTimeout(() => setLitPad((curr) => (curr === padId ? null : curr)), 280);
  };

  const playSequence = () => {
    if (playingSeq) return;
    setPlayingSeq(true);
    setStepIdx(0);
    sequence.forEach((id, idx) => {
      setTimeout(() => {
        flashPad(id);
        if (idx === sequence.length - 1) {
          setTimeout(() => setPlayingSeq(false), 350);
        }
      }, idx * 480);
    });
  };

  // Bot extends sequence when mode === 'bot' and it's bot turn
  useEffect(() => {
    if (mode !== 'bot' || isP1Turn || game.status === 'finished') return;
    const timer = setTimeout(async () => {
      const nextColor = String(Math.floor(Math.random() * 4));
      const nextSeq = [...sequence, nextColor].slice(0, 42);
      flashPad(nextColor);
      await updateGameSession(space.id, game.id, {
        board: nextSeq,
        currentTurnUid: p1Uid,
        round: Math.min(1000, nextSeq.length),
      });
      setStepIdx(0);
    }, 650);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, isP1Turn, game.status, game.board]);

  const handlePadTap = async (padId: string) => {
    if (playingSeq || game.status === 'finished' || !isMyTurn) return;
    flashPad(padId);

    if (!needAddNew) {
      // Repeating current sequence
      if (sequence[stepIdx] === padId) {
        setStepIdx((s) => s + 1);
      } else {
        // Missed!
        setStepIdx(0);
        await updateGameSession(space.id, game.id, {
          status: 'finished',
          winnerUid: 'missed',
        });
      }
      return;
    }

    // Adding new note to extend melody!
    const nextSeq = [...sequence, padId].slice(0, 42);
    const reachedGoal = nextSeq.length >= 10;
    if (reachedGoal) {
      playSuccess(user.soundEnabled);
      confetti({ particleCount: 85, spread: 70, origin: { y: 0.7 } });
    }
    setStepIdx(0);
    await updateGameSession(
      space.id,
      game.id,
      {
        board: nextSeq,
        scoreP1: nextSeq.length,
        currentTurnUid: mode === 'bot' ? 'bot_turn' : isP1Turn ? p2Uid : p1Uid,
        round: Math.min(1000, nextSeq.length),
        status: reachedGoal ? 'finished' : 'active',
        winnerUid: reachedGoal ? user.uid : '',
      },
      reachedGoal ? user.uid : undefined,
    );
  };

  return (
    <div className="max-w-lg mx-auto space-y-5 text-center">
      <div>
        <h2 className="text-2xl font-extrabold text-[#32172E]">Simón Cooperativo</h2>
        <p className="text-xs text-[#6E4968] mt-1">
          Repitan la melodía de colores y agreguen 1 nota nueva por turno · Meta: 10 notas
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
          <button
            type="button"
            onClick={() => setMode('online')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              mode === 'online' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
            }`}
          >
            Cooperativo Online
          </button>
          <button
            type="button"
            onClick={() => setMode('bot')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
              mode === 'bot' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
            }`}
          >
            con Cuppi Bot
          </button>
        </div>

        <button
          type="button"
          disabled={playingSeq}
          onClick={playSequence}
          className="px-3.5 py-1.5 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 text-xs font-bold hover:bg-violet-100 cursor-pointer inline-flex items-center gap-1.5"
        >
          <Volume2 className="w-3.5 h-3.5" />
          Escuchar ({sequence.length})
        </button>
      </div>

      <div className="p-3 rounded-2xl bg-[#FFF8FB] border border-rose-100 text-xs font-bold text-[#4A1942] flex items-center justify-center gap-2">
        <Music2 className="w-4 h-4 text-[#FF4D8D]" />
        {game.status === 'finished' ? (
          game.winnerUid === 'missed' ? (
            `¡Casi! Llegaron a una racha de ${sequence.length} nota(s)`
          ) : (
            '¡Completaron la melodía cooperativa de 10 notas! 🎉'
          )
        ) : !isMyTurn ? (
          'Turno de tu compañero o Cuppi Bot...'
        ) : needAddNew ? (
          <span className="text-emerald-700 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            ¡Bien! Ahora toca 1 color nuevo para agregarlo a la melodía
          </span>
        ) : (
          `Repite la secuencia: paso ${stepIdx + 1} de ${sequence.length}`
        )}
      </div>

      <div className="grid grid-cols-2 gap-3.5 max-w-xs mx-auto">
        {SIMON_PADS.map((pad) => {
          const isLit = litPad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              disabled={playingSeq || !isMyTurn || game.status === 'finished'}
              onClick={() => handlePadTap(pad.id)}
              className={`aspect-square rounded-3xl bg-gradient-to-br ${pad.idle} text-white font-extrabold text-base shadow-md transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                isLit ? pad.lit : 'hover:brightness-110 active:scale-95'
              }`}
            >
              <span>{pad.label}</span>
            </button>
          );
        })}
      </div>

      {game.status === 'finished' && (
        <button
          type="button"
          onClick={onRematch}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm cursor-pointer inline-flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Nueva melodía
        </button>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { RefreshCw, Sparkles, Target, Users, Zap } from 'lucide-react';
import { updateGameSession } from '../../services/cuppiService';
import { CuppiSpace, GameSession, SpaceMember, UserPrivate } from '../../types';
import { playSuccess, playTap, playTurn } from '../../utils/sound';

interface FutbolinGameProps {
  user: UserPrivate;
  space: CuppiSpace;
  partner?: SpaceMember;
  game: GameSession;
  onRematch: () => void;
}

interface Disc {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  team: 'p1' | 'p2' | 'ball';
}

const W = 340;
const H = 500;
const GOAL_W = 128;
const GOAL_LEFT = (W - GOAL_W) / 2;
const GOAL_RIGHT = (W + GOAL_W) / 2;
const TARGET_GOALS = 5;

const DEFAULT_BOARD = [
  '50', '50', // ball
  '50', '88', // p1 GK
  '30', '68', // p1 Left
  '70', '68', // p1 Right
  '50', '12', // p2 GK
  '30', '32', // p2 Left
  '70', '32', // p2 Right
];

function parseBoardToDiscs(board?: string[]): Disc[] {
  const b = board && board.length === 14 ? board : DEFAULT_BOARD;
  const n = (idx: number) => {
    const parsed = parseFloat(b[idx]);
    return Number.isFinite(parsed) ? parsed : parseFloat(DEFAULT_BOARD[idx]);
  };
  return [
    { x: (n(0) / 100) * W, y: (n(1) / 100) * H, vx: 0, vy: 0, r: 12, team: 'ball' },
    { x: (n(2) / 100) * W, y: (n(3) / 100) * H, vx: 0, vy: 0, r: 18, team: 'p1' },
    { x: (n(4) / 100) * W, y: (n(5) / 100) * H, vx: 0, vy: 0, r: 18, team: 'p1' },
    { x: (n(6) / 100) * W, y: (n(7) / 100) * H, vx: 0, vy: 0, r: 18, team: 'p1' },
    { x: (n(8) / 100) * W, y: (n(9) / 100) * H, vx: 0, vy: 0, r: 18, team: 'p2' },
    { x: (n(10) / 100) * W, y: (n(11) / 100) * H, vx: 0, vy: 0, r: 18, team: 'p2' },
    { x: (n(12) / 100) * W, y: (n(13) / 100) * H, vx: 0, vy: 0, r: 18, team: 'p2' },
  ];
}

function serializeDiscs(discs: Disc[]): string[] {
  const out: string[] = [];
  for (const d of discs) {
    out.push(((d.x / W) * 100).toFixed(1));
    out.push(((d.y / H) * 100).toFixed(1));
  }
  return out;
}

function resetFormation(): Disc[] {
  return parseBoardToDiscs(DEFAULT_BOARD);
}

export const FutbolinGame: React.FC<FutbolinGameProps> = ({
  user,
  space,
  partner,
  game,
  onRematch,
}) => {
  const [playStyle, setPlayStyle] = useState<'turnos' | 'arcade'>('turnos');
  const [opponentMode, setOpponentMode] = useState<'online' | 'juntos' | 'bot'>(
    partner ? 'online' : 'bot',
  );
  const [goalFlash, setGoalFlash] = useState<string | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const discsRef = useRef<Disc[]>(parseBoardToDiscs(game.board));
  const dragRef = useRef<{
    discIdx: number;
    startX: number;
    startY: number;
    currX: number;
    currY: number;
  } | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const arcadeP1Ref = useRef<{ x: number; y: number }>({ x: W / 2, y: H - 70 });
  const arcadeP2Ref = useRef<{ x: number; y: number }>({ x: W / 2, y: 70 });
  const arcadeBallRef = useRef<{ x: number; y: number; vx: number; vy: number }>({
    x: W / 2,
    y: H / 2,
    vx: 2.5,
    vy: 3.2,
  });
  const arcadeScoreLockRef = useRef(false);

  const isFinished = game.status === 'finished';
  const p1Uid = game.player1Uid || game.createdBy;
  const p2Uid = game.player2Uid || partner?.uid || 'local_partner';
  const currentTurnTeam: 'p1' | 'p2' =
    game.currentTurnUid === p2Uid && opponentMode === 'online'
      ? 'p2'
      : game.currentTurnUid === 'p2_turn'
        ? 'p2'
        : 'p1';

  const canInteractTurn =
    !isFinished &&
    !isAnimating &&
    (opponentMode === 'juntos' ||
      (opponentMode === 'bot' && currentTurnTeam === 'p1') ||
      (opponentMode === 'online' &&
        ((currentTurnTeam === 'p1' && user.uid === p1Uid) ||
          (currentTurnTeam === 'p2' && user.uid !== p1Uid))));

  // Sync external Firestore board updates when idle
  useEffect(() => {
    if (!isAnimating && playStyle === 'turnos') {
      discsRef.current = parseBoardToDiscs(game.board);
    }
  }, [game.board, isAnimating, playStyle]);

  const drawPitch = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.clearRect(0, 0, W, H);

      // Emerald striped turf
      const stripeCount = 10;
      const stripeH = H / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#10B981' : '#059669';
        ctx.fillRect(0, i * stripeH, W, stripeH);
      }

      // Outer border
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, W - 16, H - 16);

      // Center line & circle
      ctx.beginPath();
      ctx.moveTo(8, H / 2);
      ctx.lineTo(W - 8, H / 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Penalty boxes
      ctx.strokeRect(W / 2 - 86, 8, 172, 68);
      ctx.strokeRect(W / 2 - 86, H - 76, 172, 68);

      // Goals (Top P2, Bottom P1)
      ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
      ctx.fillRect(GOAL_LEFT, 0, GOAL_W, 14);
      ctx.strokeStyle = '#DDD6FE';
      ctx.lineWidth = 3;
      ctx.strokeRect(GOAL_LEFT, 2, GOAL_W, 12);

      ctx.fillStyle = 'rgba(255, 77, 141, 0.35)';
      ctx.fillRect(GOAL_LEFT, H - 14, GOAL_W, 14);
      ctx.strokeStyle = '#FBCFE8';
      ctx.strokeRect(GOAL_LEFT, H - 14, GOAL_W, 12);

      // Goalposts
      const posts = [
        [GOAL_LEFT, 10],
        [GOAL_RIGHT, 10],
        [GOAL_LEFT, H - 10],
        [GOAL_RIGHT, H - 10],
      ];
      for (const [px, py] of posts) {
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#32172E';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (playStyle === 'turnos') {
        const discs = discsRef.current;

        // Slingshot aim line
        if (dragRef.current) {
          const d = discs[dragRef.current.discIdx];
          const dx = d.x - dragRef.current.currX;
          const dy = d.y - dragRef.current.currY;
          const dist = Math.min(95, Math.hypot(dx, dy));
          const angle = Math.atan2(dy, dx);
          const aimX = d.x + Math.cos(angle) * dist * 1.15;
          const aimY = d.y + Math.sin(angle) * dist * 1.15;

          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([6, 5]);
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(aimX, aimY);
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r + 7, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Draw discs
        discs.forEach((d) => {
          ctx.save();
          // Shadow
          ctx.beginPath();
          ctx.arc(d.x, d.y + 3, d.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          if (d.team === 'ball') {
            const grad = ctx.createRadialGradient(d.x - 4, d.y - 4, 2, d.x, d.y, d.r);
            grad.addColorStop(0, '#FFFFFF');
            grad.addColorStop(1, '#E2E8F0');
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            // Pentagon dot
            ctx.beginPath();
            ctx.arc(d.x, d.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#1E293B';
            ctx.fill();
          } else {
            const isP1 = d.team === 'p1';
            const grad = ctx.createRadialGradient(d.x - 5, d.y - 5, 3, d.x, d.y, d.r);
            grad.addColorStop(0, isP1 ? '#FF85B3' : '#A78BFA');
            grad.addColorStop(1, isP1 ? '#E11D74' : '#6D28D9');
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.stroke();

            // Active turn highlight ring
            if (!isAnimating && !isFinished && d.team === currentTurnTeam && canInteractTurn) {
              ctx.beginPath();
              ctx.arc(d.x, d.y, d.r + 4, 0, Math.PI * 2);
              ctx.strokeStyle = 'rgba(255,255,255,0.5)';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isP1 ? '♥' : '★', d.x, d.y + 0.5);
          }
          ctx.restore();
        });
      } else {
        // Arcade mode rendering
        const p1 = arcadeP1Ref.current;
        const p2 = arcadeP2Ref.current;
        const ball = arcadeBallRef.current;

        // P2 striker
        ctx.beginPath();
        ctx.arc(p2.x, p2.y, 24, 0, Math.PI * 2);
        ctx.fillStyle = '#7C3AED';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.stroke();

        // P1 striker
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 24, 0, Math.PI * 2);
        ctx.fillStyle = '#FF4D8D';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Ball
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 13, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    },
    [canInteractTurn, currentTurnTeam, isAnimating, isFinished, playStyle],
  );

  // Redraw loop for Turn-based static + active shots
  useEffect(() => {
    if (playStyle !== 'turnos') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawPitch(ctx);
  }, [drawPitch, playStyle, game.board, game.scoreP1, game.scoreP2, isAnimating]);

  const commitShotResult = useCallback(
    async (goalTeam: 'p1' | 'p2' | null, teamJustShot: 'p1' | 'p2') => {
      let s1 = game.scoreP1 || 0;
      let s2 = game.scoreP2 || 0;
      let nextDiscs = discsRef.current;

      if (goalTeam === 'p1') {
        s1 += 1;
        setGoalFlash('¡GOL ROSA! ⚽💖');
        playSuccess(user.soundEnabled);
        confetti({ particleCount: 75, spread: 65, origin: { y: 0.65 } });
        nextDiscs = resetFormation();
        discsRef.current = nextDiscs;
      } else if (goalTeam === 'p2') {
        s2 += 1;
        setGoalFlash(`¡GOL ${opponentMode === 'bot' ? 'BOT' : 'VIOLETA'}! ⚽⭐`);
        playSuccess(user.soundEnabled);
        nextDiscs = resetFormation();
        discsRef.current = nextDiscs;
      }

      if (goalTeam) {
        setTimeout(() => setGoalFlash(null), 1600);
      }

      const finished = s1 >= TARGET_GOALS || s2 >= TARGET_GOALS;
      let winnerUid = '';
      if (finished) {
        if (s1 >= TARGET_GOALS) winnerUid = p1Uid;
        else winnerUid = opponentMode === 'bot' ? 'cuppi_bot' : p2Uid;
      }

      const nextTurn =
        teamJustShot === 'p1'
          ? opponentMode === 'online'
            ? p2Uid
            : 'p2_turn'
          : opponentMode === 'online'
            ? p1Uid
            : p1Uid;

      await updateGameSession(
        space.id,
        game.id,
        {
          board: serializeDiscs(nextDiscs),
          scoreP1: s1,
          scoreP2: s2,
          currentTurnUid: nextTurn,
          round: Math.min(1000, (game.round || 1) + 1),
          status: finished ? 'finished' : 'active',
          winnerUid,
        },
        finished && winnerUid === user.uid ? user.uid : undefined,
      );
    },
    [
      game.id,
      game.round,
      game.scoreP1,
      game.scoreP2,
      opponentMode,
      p1Uid,
      p2Uid,
      space.id,
      user.soundEnabled,
      user.uid,
    ],
  );

  const runTurnPhysics = useCallback(
    (teamJustShot: 'p1' | 'p2') => {
      setIsAnimating(true);
      const discs = discsRef.current;

      const step = () => {
        let moving = false;
        let scored: 'p1' | 'p2' | null = null;

        for (let iter = 0; iter < 2; iter++) {
          for (const d of discs) {
            d.x += d.vx * 0.5;
            d.y += d.vy * 0.5;
            const friction = d.team === 'ball' ? 0.986 : 0.968;
            d.vx *= friction;
            d.vy *= friction;

            if (Math.hypot(d.vx, d.vy) < 0.06) {
              d.vx = 0;
              d.vy = 0;
            } else {
              moving = true;
            }

            // Check goal for ball
            if (d.team === 'ball') {
              if (d.y - d.r <= 12 && d.x > GOAL_LEFT + 6 && d.x < GOAL_RIGHT - 6) {
                scored = 'p1'; // P1 shoots upward into top goal
              } else if (d.y + d.r >= H - 12 && d.x > GOAL_LEFT + 6 && d.x < GOAL_RIGHT - 6) {
                scored = 'p2'; // P2 scores into bottom goal
              }
            }

            // Walls
            if (d.x - d.r < 8) {
              d.x = 8 + d.r;
              d.vx = Math.abs(d.vx) * 0.85;
            } else if (d.x + d.r > W - 8) {
              d.x = W - 8 - d.r;
              d.vx = -Math.abs(d.vx) * 0.85;
            }

            const inGoalMouth = d.x > GOAL_LEFT + 6 && d.x < GOAL_RIGHT - 6;
            if (!inGoalMouth || d.team !== 'ball') {
              if (d.y - d.r < 8) {
                d.y = 8 + d.r;
                d.vy = Math.abs(d.vy) * 0.85;
              } else if (d.y + d.r > H - 8) {
                d.y = H - 8 - d.r;
                d.vy = -Math.abs(d.vy) * 0.85;
              }
            }
          }

          // Disc-to-disc elastic collisions
          for (let i = 0; i < discs.length; i++) {
            for (let j = i + 1; j < discs.length; j++) {
              const a = discs[i];
              const b = discs[j];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minDist = a.r + b.r;
              if (dist > 0 && dist < minDist) {
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = minDist - dist;
                a.x -= nx * (overlap * 0.5);
                a.y -= ny * (overlap * 0.5);
                b.x += nx * (overlap * 0.5);
                b.y += ny * (overlap * 0.5);

                const dvx = a.vx - b.vx;
                const dvy = a.vy - b.vy;
                const relVel = dvx * nx + dvy * ny;
                if (relVel > 0) {
                  const massA = a.team === 'ball' ? 0.65 : 1.3;
                  const massB = b.team === 'ball' ? 0.65 : 1.3;
                  const impulse = (1.85 * relVel) / (massA + massB);
                  a.vx -= impulse * massB * nx;
                  a.vy -= impulse * massB * ny;
                  b.vx += impulse * massA * nx;
                  b.vy += impulse * massA * ny;
                  moving = true;
                }
              }
            }
          }
        }

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx) drawPitch(ctx);

        if (scored) {
          setIsAnimating(false);
          commitShotResult(scored, teamJustShot);
          return;
        }

        if (moving) {
          animFrameRef.current = requestAnimationFrame(step);
        } else {
          setIsAnimating(false);
          commitShotResult(null, teamJustShot);
        }
      };

      animFrameRef.current = requestAnimationFrame(step);
    },
    [commitShotResult, drawPitch],
  );

  // Bot automatic turn in Turn-Based mode
  useEffect(() => {
    if (
      playStyle !== 'turnos' ||
      opponentMode !== 'bot' ||
      currentTurnTeam !== 'p2' ||
      isAnimating ||
      isFinished
    ) {
      return;
    }

    const timer = setTimeout(() => {
      const discs = discsRef.current;
      const ball = discs[0];
      // Pick closest P2 disc to the ball
      let bestIdx = 4;
      let bestDist = Infinity;
      for (let i = 4; i <= 6; i++) {
        const d = Math.hypot(discs[i].x - ball.x, discs[i].y - ball.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const striker = discs[bestIdx];
      // Aim slightly toward a point behind the ball relative to bottom goal
      const targetX = ball.x + (Math.random() - 0.5) * 14;
      const targetY = ball.y;
      const angle = Math.atan2(targetY - striker.y, targetX - striker.x);
      const power = 13 + Math.random() * 4;
      striker.vx = Math.cos(angle) * power;
      striker.vy = Math.sin(angle) * power;
      playTurn(user.soundEnabled);
      runTurnPhysics('p2');
    }, 650);

    return () => clearTimeout(timer);
  }, [currentTurnTeam, isAnimating, isFinished, opponentMode, playStyle, runTurnPhysics, user.soundEnabled]);

  // Arcade 60fps loop
  useEffect(() => {
    if (playStyle !== 'arcade' || isFinished) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    let alive = true;

    const loop = () => {
      if (!alive) return;
      const ball = arcadeBallRef.current;
      const p1 = arcadeP1Ref.current;
      const p2 = arcadeP2Ref.current;

      // Bot AI for top striker
      const targetX = ball.y < H * 0.6 ? ball.x : W / 2;
      const targetY = ball.y < H / 2 - 20 ? Math.max(36, ball.y - 26) : 64;
      p2.x += Math.max(-4.5, Math.min(4.5, (targetX - p2.x) * 0.14));
      p2.y += Math.max(-4.0, Math.min(4.0, (targetY - p2.y) * 0.14));
      p2.x = Math.max(32, Math.min(W - 32, p2.x));
      p2.y = Math.max(32, Math.min(H / 2 - 28, p2.y));

      ball.x += ball.vx;
      ball.y += ball.vy;
      ball.vx *= 0.996;
      ball.vy *= 0.996;

      // Side walls
      if (ball.x - 13 < 8) {
        ball.x = 21;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + 13 > W - 8) {
        ball.x = W - 21;
        ball.vx = -Math.abs(ball.vx);
      }

      // Goal check
      const inMouth = ball.x > GOAL_LEFT + 8 && ball.x < GOAL_RIGHT - 8;
      if (!arcadeScoreLockRef.current && inMouth && ball.y < 14) {
        arcadeScoreLockRef.current = true;
        ball.x = W / 2;
        ball.y = H / 2;
        ball.vx = (Math.random() - 0.5) * 3;
        ball.vy = 2.8;
        commitShotResult('p1', 'p1').finally(() => {
          arcadeScoreLockRef.current = false;
        });
      } else if (!arcadeScoreLockRef.current && inMouth && ball.y > H - 14) {
        arcadeScoreLockRef.current = true;
        ball.x = W / 2;
        ball.y = H / 2;
        ball.vx = (Math.random() - 0.5) * 3;
        ball.vy = -2.8;
        commitShotResult('p2', 'p2').finally(() => {
          arcadeScoreLockRef.current = false;
        });
      } else if (!inMouth) {
        if (ball.y - 13 < 8) {
          ball.y = 21;
          ball.vy = Math.abs(ball.vy);
        } else if (ball.y + 13 > H - 8) {
          ball.y = H - 21;
          ball.vy = -Math.abs(ball.vy);
        }
      }

      // Striker collisions
      for (const striker of [p1, p2]) {
        const dx = ball.x - striker.x;
        const dy = ball.y - striker.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 37) {
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = striker.x + nx * 38;
          ball.y = striker.y + ny * 38;
          const speed = Math.min(11, Math.max(6.2, Math.hypot(ball.vx, ball.vy) * 1.15));
          ball.vx = nx * speed;
          ball.vy = ny * speed;
          playTap(user.soundEnabled);
        }
      }

      drawPitch(ctx);
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      alive = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [commitShotResult, drawPitch, isFinished, playStyle, user.soundEnabled]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isFinished) return;
    const pt = getCanvasPoint(e);

    if (playStyle === 'arcade') {
      arcadeP1Ref.current = {
        x: Math.max(30, Math.min(W - 30, pt.x)),
        y: Math.max(H / 2 + 24, Math.min(H - 30, pt.y)),
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (!canInteractTurn) return;
    const discs = discsRef.current;
    const allowedIndices = currentTurnTeam === 'p1' ? [1, 2, 3] : [4, 5, 6];
    for (const idx of allowedIndices) {
      const d = discs[idx];
      if (Math.hypot(pt.x - d.x, pt.y - d.y) <= d.r + 14) {
        dragRef.current = {
          discIdx: idx,
          startX: d.x,
          startY: d.y,
          currX: pt.x,
          currY: pt.y,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) drawPitch(ctx);
        break;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (playStyle === 'arcade') {
      if (e.buttons > 0 || e.pointerType === 'touch') {
        arcadeP1Ref.current = {
          x: Math.max(30, Math.min(W - 30, pt.x)),
          y: Math.max(H / 2 + 24, Math.min(H - 30, pt.y)),
        };
      }
      return;
    }

    if (!dragRef.current) return;
    dragRef.current.currX = pt.x;
    dragRef.current.currY = pt.y;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawPitch(ctx);
  };

  const handlePointerUp = () => {
    if (playStyle !== 'turnos' || !dragRef.current) return;
    const { discIdx, currX } = dragRef.current;
    const d = discsRef.current[discIdx];
    const dx = d.x - currX;
    const dy = d.y - dragRef.current.currY;
    const dist = Math.hypot(dx, dy);
    dragRef.current = null;

    if (dist > 10) {
      const clampedPower = Math.min(18, dist * 0.22);
      const angle = Math.atan2(dy, dx);
      d.vx = Math.cos(angle) * clampedPower;
      d.vy = Math.sin(angle) * clampedPower;
      playTurn(user.soundEnabled);
      runTurnPhysics(currentTurnTeam);
    } else {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawPitch(ctx);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5 text-center">
      <div>
        <h2 className="text-2xl font-extrabold text-[#32172E]">Futbolín Digital Cuppi</h2>
        <p className="text-xs text-[#6E4968] mt-1">
          Inspirado en Plato · Primero en anotar {TARGET_GOALS} goles gana
        </p>
      </div>

      {/* Mode Switchers */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-1 p-1 bg-[#FFF3F8] rounded-xl border border-rose-100">
          <button
            type="button"
            onClick={() => setPlayStyle('turnos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              playStyle === 'turnos' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            Tiro por Turnos
          </button>
          <button
            type="button"
            onClick={() => setPlayStyle('arcade')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              playStyle === 'arcade' ? 'bg-white text-[#FF4D8D] shadow-xs' : 'text-[#6E4968]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Arcade en Vivo
          </button>
        </div>

        {playStyle === 'turnos' && (
          <div className="flex items-center gap-1 p-1 bg-[#F5F0FF] rounded-xl border border-violet-100">
            {(['online', 'juntos', 'bot'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setOpponentMode(m)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  opponentMode === m ? 'bg-white text-violet-700 shadow-xs' : 'text-[#6E4968]'
                }`}
              >
                {m === 'online' ? 'Online' : m === 'juntos' ? '2 en 1 cel' : 'vs Bot'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scoreboard */}
      <div className="grid grid-cols-3 items-center gap-2 max-w-sm mx-auto p-3.5 rounded-2xl bg-gradient-to-r from-rose-50 via-white to-violet-50 border border-rose-100">
        <div>
          <p className="text-[11px] font-bold text-[#FF4D8D] truncate">
            ♥ {game.player1Name || 'Equipo Rosa'}
          </p>
          <p className="text-2xl font-extrabold text-[#32172E] tabular-nums">{game.scoreP1 || 0}</p>
        </div>
        <div className="text-xs font-bold text-[#6E4968]">
          {isFinished ? (
            <span className="text-emerald-700 font-extrabold">Final</span>
          ) : playStyle === 'arcade' ? (
            <span className="text-amber-600 font-extrabold">En vivo ⚡</span>
          ) : (
            <span>
              Turno:{' '}
              <span className={currentTurnTeam === 'p1' ? 'text-[#FF4D8D]' : 'text-violet-600'}>
                {currentTurnTeam === 'p1' ? 'Rosa ♥' : opponentMode === 'bot' ? 'Bot 🤖' : 'Violeta ★'}
              </span>
            </span>
          )}
        </div>
        <div>
          <p className="text-[11px] font-bold text-violet-600 truncate">
            ★ {opponentMode === 'bot' || playStyle === 'arcade' ? 'Cuppi Bot' : game.player2Name || 'Equipo Violeta'}
          </p>
          <p className="text-2xl font-extrabold text-[#32172E] tabular-nums">{game.scoreP2 || 0}</p>
        </div>
      </div>

      {/* Pitch Canvas */}
      <div className="relative mx-auto w-full max-w-[340px] rounded-3xl overflow-hidden shadow-lg border-4 border-white bg-emerald-600">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-auto block touch-none cursor-grab active:cursor-grabbing"
        />

        {goalFlash && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#32172E]/55 backdrop-blur-[2px] pointer-events-none">
            <div className="px-6 py-3 rounded-2xl bg-white text-[#32172E] font-extrabold text-xl shadow-xl animate-bounce">
              {goalFlash}
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-[#6E4968] flex items-center justify-center gap-1.5">
        {playStyle === 'turnos' ? (
          <>
            <Sparkles className="w-3.5 h-3.5 text-[#FF4D8D]" />
            Arrastra hacia atrás cualquier ficha de tu color para apuntar y disparar el balón.
          </>
        ) : (
          <>
            <Users className="w-3.5 h-3.5 text-violet-600" />
            Desliza tu ficha rosa en tu mitad de la cancha para defender y anotar en tiempo real.
          </>
        )}
      </p>

      {isFinished && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 space-y-3">
          <p className="text-lg font-extrabold text-emerald-900">
            {(game.scoreP1 || 0) >= TARGET_GOALS
              ? `¡${game.player1Name || 'Equipo Rosa'} ganó el partido!`
              : `¡Ganó ${opponentMode === 'bot' ? 'Cuppi Bot' : game.player2Name || 'Equipo Violeta'}!`}
          </p>
          <button
            type="button"
            onClick={onRematch}
            className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white font-bold text-sm shadow-md cursor-pointer inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Jugar revancha
          </button>
        </div>
      )}
    </div>
  );
};

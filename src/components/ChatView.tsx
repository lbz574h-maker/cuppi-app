import React, { useEffect, useRef, useState } from 'react';
import { Bomb, Gamepad2, Heart, Plus, Scale, Send, SmilePlus, Sparkles, Trophy, X } from 'lucide-react';
import { PAIR_QUESTIONS, QUICK_COMPLIMENTS, WOULD_YOU_RATHER_PROMPTS } from '../data/cuppiContent';
import { createGameSession, sendMessage } from '../services/cuppiService';
import { AppTab, ChatMessage, CuppiSpace, SpaceMember, UserPrivate } from '../types';
import { playMessage, playTap } from '../utils/sound';
import { Avatar } from './Avatar';

interface ChatViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  members: SpaceMember[];
  messages: ChatMessage[];
  onNavigate: (tab: AppTab) => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  user,
  space,
  members,
  messages,
  onNavigate,
}) => {
  const [text, setText] = useState('');
  const [showActions, setShowActions] = useState(false);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const partner = members.find((m) => m.uid !== user.uid);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    const msg = text.trim();
    setText('');
    setSending(true);
    playMessage(user.soundEnabled);
    try {
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        text: msg,
        type: 'text',
      });
    } finally {
      setSending(false);
    }
  };

  const handleQuickAction = async (
    kind: 'question' | 'connect4' | 'futbolin' | 'coop_bomb' | 'dilemma' | 'compliment' | 'hug' | 'challenge',
  ) => {
    playTap(user.soundEnabled);
    setShowActions(false);
    if (kind === 'question') {
      const q = PAIR_QUESTIONS[Math.floor(Math.random() * PAIR_QUESTIONS.length)];
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'game_invite',
        metaTitle: 'Pregunta rápida en Cuppi',
        text: q.text,
      });
    } else if (kind === 'dilemma') {
      const d = WOULD_YOU_RATHER_PROMPTS[Math.floor(Math.random() * WOULD_YOU_RATHER_PROMPTS.length)];
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'game_invite',
        metaTitle: 'Dilema ¿Qué prefieres?',
        text: `${d.question}\nA) ${d.optionA}\nB) ${d.optionB}`,
      });
    } else if (kind === 'connect4') {
      const gameId = await createGameSession({
        spaceId: space.id,
        gameType: 'connect4',
        mode: space.mode,
        createdBy: user.uid,
        createdByName: user.displayName,
        partnerUid: partner?.uid,
        partnerName: partner?.displayName,
      });
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'game_invite',
        metaTitle: 'Invitación a Conecta 4',
        metaRefId: gameId,
        text: '¡Te reto a una partida en vivo de Conecta 4!',
      });
    } else if (kind === 'futbolin') {
      const gameId = await createGameSession({
        spaceId: space.id,
        gameType: 'futbolin',
        mode: space.mode,
        createdBy: user.uid,
        createdByName: user.displayName,
        partnerUid: partner?.uid,
        partnerName: partner?.displayName,
        board: ['50', '50', '50', '88', '30', '68', '70', '68', '50', '12', '30', '32', '70', '32'],
        currentTurnUid: user.uid,
        promptCategory: 'Arcade',
      });
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'game_invite',
        metaTitle: 'Partido de Futbolín Digital ⚽',
        metaRefId: gameId,
        text: '¡Armemos un partido de Futbolín Digital a 5 goles!',
      });
    } else if (kind === 'coop_bomb') {
      const gameId = await createGameSession({
        spaceId: space.id,
        gameType: 'coop_bomb',
        mode: space.mode,
        createdBy: user.uid,
        createdByName: user.displayName,
        partnerUid: partner?.uid,
        partnerName: partner?.displayName,
        promptText: 'Desactiven los 6 módulos antes de que explote',
        promptCategory: 'Cooperativo',
      });
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'game_invite',
        metaTitle: 'Misión: Bomba Cooperativa 💣',
        metaRefId: gameId,
        text: '¡Necesito tu ayuda! Desactivemos juntos la Bomba Cooperativa.',
      });
    } else if (kind === 'compliment') {
      const comp = QUICK_COMPLIMENTS[Math.floor(Math.random() * QUICK_COMPLIMENTS.length)];
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'mood_pulse',
        metaTitle: 'Mensaje sorpresa',
        text: comp,
      });
    } else if (kind === 'hug') {
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'mood_pulse',
        metaTitle: 'Pulso de cariño',
        text: 'Te mando un abrazo enorme desde aquí. ¿Cómo va tu día?',
      });
    } else if (kind === 'challenge') {
      await sendMessage({
        spaceId: space.id,
        senderId: user.uid,
        senderName: user.displayName,
        type: 'challenge_share',
        metaTitle: 'Hagamos un reto hoy',
        text: 'Pasemos a la pestaña de Retos y elijamos uno para cumplir hoy.',
      });
    }
  };

  const formatTime = (msg: ChatMessage) => {
    if (!msg.createdAt?.toDate) return 'Ahora';
    return msg.createdAt.toDate().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-11rem)] lg:h-[calc(100vh-6rem)] bg-white rounded-3xl border border-rose-100 shadow-sm overflow-hidden">
      {/* Chat Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#FFF5F9] to-[#F7F2FF] border-b border-rose-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            name={partner?.displayName || space.name}
            src={partner?.avatarUrl}
            color={partner?.avatarColor || '#8B5CF6'}
            size="md"
          />
          <div className="min-w-0">
            <h2 className="font-bold text-base text-[#32172E] truncate">
              {partner ? partner.displayName : `${space.name} (Sala de chat)`}
            </h2>
            <p className="text-xs text-[#6E4968] truncate">
              {partner
                ? `${partner.currentMood ? `Ánimo: ${partner.currentMood} · ` : ''}Conectados en Cuppi`
                : `Comparte el código ${space.inviteCode} para chatear en vivo`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('juegos')}
          className="px-3.5 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold text-[#FF4D8D] hover:bg-rose-50 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Gamepad2 className="w-4 h-4" />
          Jugar
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#FFFBFD]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#FF4D8D] flex items-center justify-center mb-3">
              <Heart className="w-7 h-7" />
            </div>
            <p className="font-bold text-[#32172E]">¡Empieza la conversación!</p>
            <p className="text-xs text-[#6E4968] mt-1 max-w-xs">
              Envía un mensaje, una pregunta rápida o invita a jugar Tic Tac Toe usando el botón +.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === user.uid;
            const isSpecial = msg.type !== 'text';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                {!isMine && (
                  <span className="text-[11px] font-semibold text-[#7A4B73] mb-1 ml-1">
                    {msg.senderName}
                  </span>
                )}
                <div
                  className={`max-w-[82%] sm:max-w-[68%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                    isSpecial
                      ? 'bg-gradient-to-br from-[#FFF0F6] to-[#F3EDFF] border border-rose-200 text-[#32172E]'
                      : isMine
                        ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1] text-white rounded-br-md'
                        : 'bg-white border border-rose-100 text-[#32172E] rounded-bl-md'
                  }`}
                >
                  {isSpecial && msg.metaTitle && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#FF4D8D] mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      {msg.metaTitle}
                    </div>
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap break-words">{msg.text}</p>
                  {msg.type === 'game_invite' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('juegos')}
                      className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#FF4D8D] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                    >
                      Ir a Juegos →
                    </button>
                  )}
                  {msg.type === 'challenge_share' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('retos')}
                      className="mt-2.5 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                    >
                      Ver Retos →
                    </button>
                  )}
                </div>
                <span className="text-[11px] text-[#8A6784] mt-1 px-1 tabular-nums">
                  {formatTime(msg)}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Action Bar */}
      {showActions && (
        <div className="px-4 py-3 bg-[#FFF5F9] border-t border-rose-100 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleQuickAction('question')}
            className="px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-[#32172E] hover:bg-rose-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF4D8D]" />
            Pregunta rápida
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('futbolin')}
            className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-semibold text-[#32172E] hover:bg-emerald-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-emerald-600" />
            Futbolín Digital ⚽
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('coop_bomb')}
            className="px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-[#32172E] hover:bg-rose-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Bomb className="w-3.5 h-3.5 text-[#FF4D8D]" />
            Bomba Coop 💣
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('connect4')}
            className="px-3 py-2 rounded-xl bg-white border border-violet-200 text-xs font-semibold text-[#32172E] hover:bg-violet-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5 text-violet-600" />
            Conecta 4
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('dilemma')}
            className="px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-[#32172E] hover:bg-sky-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5 text-sky-600" />
            Dilema ¿Qué prefieres?
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('compliment')}
            className="px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-semibold text-[#32172E] hover:bg-pink-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-[#FF4D8D]" />
            Cumplido sorpresa
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('hug')}
            className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-semibold text-[#32172E] hover:bg-emerald-50 flex items-center gap-1.5 cursor-pointer"
          >
            <SmilePlus className="w-3.5 h-3.5 text-emerald-600" />
            Mandar abrazo
          </button>
          <button
            type="button"
            onClick={() => handleQuickAction('challenge')}
            className="px-3 py-2 rounded-xl bg-white border border-amber-200 text-xs font-semibold text-[#32172E] hover:bg-amber-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            Compartir reto
          </button>
        </div>
      )}

      {/* Input Row */}
      <form
        onSubmit={handleSend}
        className="p-3 sm:p-4 bg-white border-t border-rose-100 flex items-center gap-2.5"
      >
        <button
          type="button"
          onClick={() => setShowActions((v) => !v)}
          aria-label="Más acciones"
          className="w-11 h-11 rounded-full bg-rose-50 text-[#FF4D8D] hover:bg-rose-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {showActions ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
        </button>
        <input
          type="text"
          value={text}
          maxLength={900}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribe un mensaje bonito..."
          className="flex-1 px-4 py-3 rounded-2xl bg-[#FFF8FB] border border-rose-100 text-sm text-[#32172E] focus:outline-none focus:ring-2 focus:ring-[#FF4D8D]/40"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Enviar mensaje"
          className="w-11 h-11 rounded-full bg-gradient-to-r from-[#FF4D8D] to-[#8B5CF6] text-white flex items-center justify-center shrink-0 shadow-sm hover:opacity-95 disabled:opacity-40 transition-opacity cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

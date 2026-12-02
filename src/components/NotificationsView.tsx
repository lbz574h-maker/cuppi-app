import React, { useEffect } from 'react';
import { Bell, Gamepad2, Heart, MessageCircle, SmilePlus, Trophy } from 'lucide-react';
import { markNotificationsRead } from '../services/cuppiService';
import { AppTab, CuppiNotification, CuppiSpace, UserPrivate } from '../types';

interface NotificationsViewProps {
  user: UserPrivate;
  space: CuppiSpace;
  notifications: CuppiNotification[];
  onNavigate: (tab: AppTab) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  user,
  space,
  notifications,
  onNavigate,
}) => {
  useEffect(() => {
    const unreadIds = notifications
      .filter((n) => !n.readByUids?.includes(user.uid))
      .map((n) => n.id);
    if (unreadIds.length > 0) {
      markNotificationsRead(space.id, user.uid, unreadIds);
    }
  }, [notifications, space.id, user.uid]);

  const getIcon = (type: CuppiNotification['type']) => {
    if (type === 'message') return { Icon: MessageCircle, cls: 'bg-violet-50 text-violet-600', tab: 'chat' as AppTab };
    if (type === 'challenge') return { Icon: Trophy, cls: 'bg-amber-50 text-amber-500', tab: 'retos' as AppTab };
    if (type === 'game') return { Icon: Gamepad2, cls: 'bg-sky-50 text-sky-600', tab: 'juegos' as AppTab };
    if (type === 'mood') return { Icon: SmilePlus, cls: 'bg-emerald-50 text-emerald-600', tab: 'emocional' as AppTab };
    return { Icon: Heart, cls: 'bg-rose-50 text-[#FF4D8D]', tab: 'recuerdos' as AppTab };
  };

  const formatAgo = (n: CuppiNotification) => {
    if (!n.createdAt?.toDate) return 'Reciente';
    const diffMin = Math.max(1, Math.floor((Date.now() - n.createdAt.toDate().getTime()) / 60000));
    if (diffMin < 60) return `Hace ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `Hace ${diffH} h`;
    return `Hace ${Math.floor(diffH / 24)} d`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#32172E]">Notificaciones</h1>
        <p className="text-sm text-[#6E4968]">Actividad reciente en {space.name}</p>
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-3xl border border-rose-100 p-10 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-[#FF4D8D] flex items-center justify-center">
            <Bell className="w-7 h-7" />
          </div>
          <p className="font-bold text-[#32172E]">Todo tranquilo por aquí</p>
          <p className="text-xs text-[#6E4968]">
            Cuando envíen mensajes, jueguen o reaccionen a un recuerdo aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-rose-100 divide-y divide-rose-100 shadow-xs overflow-hidden">
          {notifications.map((n) => {
            const { Icon, cls, tab } = getIcon(n.type);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(tab)}
                className="w-full p-4 sm:p-5 flex items-start gap-4 text-left hover:bg-[#FFF8FB] transition-colors cursor-pointer"
              >
                <div className={`w-11 h-11 rounded-2xl ${cls} flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-[#32172E]">{n.title}</p>
                  <p className="text-xs text-[#6E4968] mt-0.5 line-clamp-2">{n.body}</p>
                  <p className="text-[11px] text-[#8A6784] mt-1 tabular-nums">{formatAgo(n)}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

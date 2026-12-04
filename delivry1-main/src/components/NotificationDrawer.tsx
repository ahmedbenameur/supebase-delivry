import React, { useState } from 'react';
import {
  Bell,
  X,
  CheckCheck,
  Trash2,
  Bike,
  Sparkles,
  CookingPot,
  CheckCircle2,
  XCircle,
  Info,
  Volume2,
  VolumeX,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { AppNotification } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import { playNotificationChime } from '../utils/sound';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onDeleteNotification: (id: string) => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onTrackOrder?: (orderId: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onDeleteNotification,
  onSendTestNotification,
  onTrackOrder,
  soundEnabled,
  onToggleSound,
}) => {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [sendingTest, setSendingTest] = useState(false);

  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    return true;
  });

  const handleTestClick = async () => {
    setSendingTest(true);
    try {
      if (soundEnabled) {
        playNotificationChime();
      }
      await onSendTestNotification();
    } finally {
      setSendingTest(false);
    }
  };

  const formatTimeAgo = (isoString: string) => {
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes < 1) return t.justNow;
      if (diffMinutes < 60) return t.minutesAgo(diffMinutes);
      const diffHours = Math.floor(diffMinutes / 60);
      if (diffHours < 24) return t.hoursAgo(diffHours);
      return new Date(isoString).toLocaleDateString(lang === 'ar' ? 'ar-TN' : 'fr-FR');
    } catch {
      return '';
    }
  };

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'new_order':
        return (
          <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        );
      case 'order_status':
        return (
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <CookingPot className="w-4 h-4" />
          </div>
        );
      case 'pickup_ready':
      case 'delivering':
        return (
          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Bike className="w-4 h-4" />
          </div>
        );
      case 'delivered':
        return (
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        );
      case 'cancelled':
        return (
          <div className="w-9 h-9 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <XCircle className="w-4 h-4" />
          </div>
        );
      case 'system':
      default:
        return (
          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 ltr:right-0 rtl:left-0 max-w-full flex pl-0 rtl:pr-0">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-stone-200">
          {/* Header */}
          <div className="p-4 border-b border-orange-100 bg-gradient-to-r from-orange-50/60 to-amber-50/40">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-xs">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-stone-900 leading-none">
                    {t.notificationsTitle}
                  </h2>
                  <p className="text-[11px] text-stone-600 font-medium mt-0.5 leading-tight">
                    {t.notificationsSubtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Sound Toggle */}
                <button
                  onClick={onToggleSound}
                  className={`p-2 rounded-xl border transition ${
                    soundEnabled
                      ? 'bg-orange-100 text-orange-700 border-orange-200'
                      : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}
                  title={soundEnabled ? t.soundNotificationOn : t.soundNotificationOff}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>

                {/* Close Drawer */}
                <button
                  onClick={onClose}
                  className="p-2 text-stone-600 hover:text-stone-800 hover:bg-stone-100 rounded-xl transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Tabs & Quick Action */}
            <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-orange-100/60">
              <div className="flex items-center gap-1.5 bg-stone-100/80 p-0.5 rounded-xl text-xs font-bold">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    filter === 'all'
                      ? 'bg-white text-stone-900 shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {t.allNotificationsTab} ({notifications.length})
                </button>
                <button
                  onClick={() => setFilter('unread')}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    filter === 'unread'
                      ? 'bg-orange-500 text-white shadow-2xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {t.unreadNotificationsTab} ({unreadCount})
                </button>
              </div>

              {unreadCount > 0 && (
                <button
                  onClick={onMarkAllRead}
                  className="text-[11px] font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>{t.markAllAsRead}</span>
                </button>
              )}
            </div>
          </div>

          {/* Test Notification Simulator Button */}
          <div className="p-3 bg-amber-50/70 border-b border-amber-100 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-amber-900">
              {lang === 'ar' ? 'هل تريد تجربة رنة وتنبيه الإشعار؟' : 'Tester le carillon et l\'alerte en direct ?'}
            </span>
            <button
              onClick={handleTestClick}
              disabled={sendingTest}
              className="text-[11px] font-bold bg-amber-500 hover:bg-amber-600 active:scale-95 text-white px-2.5 py-1 rounded-lg transition flex items-center gap-1 shrink-0 shadow-2xs"
            >
              {sendingTest ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Bell className="w-3 h-3" />
              )}
              <span>{t.testNotificationBtn}</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {filteredNotifications.length === 0 ? (
              <div className="text-center py-16 px-4">
                <div className="w-14 h-14 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-500 text-2xl mx-auto mb-3 shadow-2xs">
                  🔔
                </div>
                <h3 className="text-xs font-black text-stone-800">{t.noNotifications}</h3>
                <p className="text-[11px] text-stone-600 mt-1 max-w-xs mx-auto">
                  {t.noNotificationsDesc}
                </p>
              </div>
            ) : (
              filteredNotifications.map((n) => {
                const titleText = lang === 'fr' ? n.titleFr || n.title : n.title;
                const messageText = lang === 'fr' ? n.messageFr || n.message : n.message;

                return (
                  <div
                    key={n.id}
                    className={`relative p-3 rounded-2xl border transition group ${
                      n.isRead
                        ? 'bg-white border-stone-200/90 text-stone-700'
                        : 'bg-orange-50/40 border-orange-200/90 text-stone-900 shadow-2xs'
                    }`}
                  >
                    {!n.isRead && (
                      <span className="absolute top-3 rtl:left-3 ltr:right-3 w-2 h-2 rounded-full bg-orange-500" />
                    )}

                    <div className="flex items-start gap-3">
                      {getNotificationIcon(n.type)}

                      <div className="flex-1 min-w-0 pr-2 rtl:pr-0 rtl:pl-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-black text-stone-900 truncate">
                            {titleText}
                          </h4>
                          <span className="text-[10px] text-stone-600 shrink-0 font-medium">
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </div>

                        <p className="text-xs text-stone-700 mt-1 leading-relaxed">
                          {messageText}
                        </p>

                        {/* Order action button if associated with an order */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100">
                          {n.orderId && onTrackOrder ? (
                            <button
                              onClick={() => {
                                onTrackOrder(n.orderId!);
                                onClose();
                              }}
                              className="text-[11px] font-black text-orange-600 hover:text-orange-700 flex items-center gap-1 bg-orange-100/70 hover:bg-orange-100 px-2.5 py-1 rounded-lg transition"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>{t.viewOrderTracking}</span>
                              {n.orderNumber && (
                                <span className="font-mono text-[10px] opacity-80">
                                  ({n.orderNumber})
                                </span>
                              )}
                            </button>
                          ) : (
                            <div />
                          )}

                          <div className="flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition">
                            {!n.isRead && (
                              <button
                                onClick={() => onMarkRead(n.id)}
                                className="text-[10px] text-stone-600 hover:text-stone-900 px-1.5 py-0.5 rounded hover:bg-stone-100 font-medium"
                                title="Marquer comme lu"
                              >
                                ✓
                              </button>
                            )}
                            <button
                              onClick={() => onDeleteNotification(n.id)}
                              className="text-stone-600 hover:text-red-600 p-1 rounded hover:bg-red-50 transition"
                              title={t.deleteNotification}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

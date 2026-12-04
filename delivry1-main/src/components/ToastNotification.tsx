import React, { useEffect } from 'react';
import { Bell, X, Bike, Sparkles, CheckCircle2, CookingPot, ExternalLink } from 'lucide-react';
import { AppNotification } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface ToastNotificationProps {
  notification: AppNotification | null;
  onDismiss: () => void;
  onOpenNotifications: () => void;
  onTrackOrder?: (orderId: string) => void;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({
  notification,
  onDismiss,
  onOpenNotifications,
  onTrackOrder,
}) => {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 7000);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;

  const titleText = lang === 'fr' ? notification.titleFr || notification.title : notification.title;
  const messageText = lang === 'fr' ? notification.messageFr || notification.message : notification.message;

  const getIcon = () => {
    switch (notification.type) {
      case 'new_order':
        return <Sparkles className="w-5 h-5 text-amber-500 animate-bounce" />;
      case 'pickup_ready':
      case 'delivering':
        return <Bike className="w-5 h-5 text-blue-500 animate-pulse" />;
      case 'delivered':
        return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'order_status':
        return <CookingPot className="w-5 h-5 text-orange-500" />;
      default:
        return <Bell className="w-5 h-5 text-orange-500 animate-wiggle" />;
    }
  };

  return (
    <div className="fixed top-14 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-50 animate-in slide-in-from-top-4 duration-300 pointer-events-auto">
      <div className="bg-stone-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-orange-500/30 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0 shadow-inner">
          {getIcon()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-orange-400">
              {t.newNotificationArrival}
            </span>
            <span className="text-[10px] text-stone-400 font-mono">
              {t.justNow}
            </span>
          </div>

          <h4 className="text-xs font-black text-white mt-0.5 truncate">
            {titleText}
          </h4>

          <p className="text-[11px] text-stone-300 mt-0.5 leading-snug line-clamp-2">
            {messageText}
          </p>

          <div className="flex items-center gap-2 mt-2 pt-1.5 border-t border-white/10">
            {notification.orderId && onTrackOrder ? (
              <button
                onClick={() => {
                  onTrackOrder(notification.orderId!);
                  onDismiss();
                }}
                className="text-[10px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1 bg-amber-500/20 px-2 py-0.5 rounded-md transition"
              >
                <ExternalLink className="w-3 h-3" />
                <span>{t.viewOrderTracking}</span>
              </button>
            ) : null}

            <button
              onClick={() => {
                onOpenNotifications();
                onDismiss();
              }}
              className="text-[10px] font-bold text-orange-400 hover:text-orange-300 transition"
            >
              {lang === 'ar' ? 'عرض التنبيهات' : 'Voir tout'}
            </button>
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="text-stone-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

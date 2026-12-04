import React from 'react';
import { Bike, Clock, CheckCircle2, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface ActiveOrderBannerProps {
  order: Order;
  onTrack: (orderId: string) => void;
}

export const ActiveOrderBanner: React.FC<ActiveOrderBannerProps> = ({ order, onTrack }) => {
  const { t, lang } = useLanguage();

  const getStatusInfo = (status: OrderStatus) => {
    if (status === 'pending_admin_approval' || (status === 'pending' && order.adminApprovalStatus !== 'approved')) {
      return {
        title: lang === 'ar'
          ? 'تم إرسال طلبك وهو بانتظار موافقة الإدارة'
          : 'Votre commande a été soumise et attend la validation de l\'administration',
        badge: lang === 'ar' ? 'بانتظار الإدارة ⏳' : 'Attente admin ⏳',
        badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
        progress: 16,
        icon: <Clock className="w-5 h-5 text-amber-600" />,
        subtitle: 'Your order has been submitted and is waiting for administration approval.',
      };
    }

    switch (status) {
      case 'approved_by_admin':
      case 'pending':
        return {
          title: lang === 'ar'
            ? 'اعتمدت الإدارة طلبك وأرسلته للمتجر'
            : 'Commande approuvée par l\'administration et transmise au commerce',
          badge: lang === 'ar' ? 'معتمد من الإدارة ✓' : 'Approuvée admin ✓',
          badgeColor: 'bg-sky-100 text-sky-900 border-sky-300',
          progress: 33,
          icon: <CheckCircle2 className="w-5 h-5 text-sky-600" />,
          subtitle: lang === 'ar'
            ? 'بانتظار قبول المتجر وبدء التحضير'
            : 'En attente de l\'acceptation par le commerce',
        };
      case 'accepted':
        return {
          title: t.activeBannerAccepted,
          badge: lang === 'ar' ? 'تم القبول ✓' : 'Acceptée ✓',
          badgeColor: 'bg-blue-100 text-blue-900 border-blue-300',
          progress: 50,
          icon: <CheckCircle2 className="w-5 h-5 text-blue-600" />,
          subtitle: lang === 'ar' ? 'جاري إعداد مكونات الوجبة طازجة' : 'Préparation des ingrédients frais',
        };
      case 'preparing':
        return {
          title: t.activeBannerPreparing,
          badge: lang === 'ar' ? 'قيد التحضير 🍳' : 'En cuisine 🍳',
          badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
          progress: 72,
          icon: <span className="text-xl">🍳</span>,
          subtitle: lang === 'ar' ? 'قريب يكمل ويخرج مع عامل التوصيل' : 'Bientôt prête pour le livreur',
        };
      case 'delivering':
        return {
          title: t.activeBannerDelivering,
          badge: lang === 'ar' ? 'في الطريق 🛵' : 'En route 🛵',
          badgeColor: 'bg-orange-100 text-orange-950 border-orange-300',
          progress: 90,
          icon: <Bike className="w-5 h-5 text-orange-600" />,
          subtitle: `${lang === 'ar' ? 'الوجهة:' : 'Destination :'} ${order.deliveryNeighborhood} (${order.deliveryAddress})`,
        };
      case 'rejected_by_admin':
        return {
          title: lang === 'ar' ? 'تم رفض الطلب من الإدارة' : 'Commande refusée par l\'administration',
          badge: lang === 'ar' ? 'مرفوض ✕' : 'Refusée ✕',
          badgeColor: 'bg-red-100 text-red-900 border-red-300',
          progress: 100,
          icon: <Clock className="w-5 h-5 text-red-600" />,
          subtitle: order.adminRejectionReason || (lang === 'ar' ? 'تم الرفض أثناء المراجعة الإدارية' : 'Refusée lors de la vérification'),
        };
      default:
        return {
          title: t.activeBannerSubtitle,
          badge: lang === 'ar' ? 'جاري المعالجة' : 'En cours',
          badgeColor: 'bg-stone-100 text-stone-800 border-stone-200',
          progress: 30,
          icon: <Clock className="w-5 h-5 text-stone-600" />,
          subtitle: t.appName,
        };
    }
  };

  const info = getStatusInfo(order.status);

  return (
    <div
      onClick={() => onTrack(order.id)}
      className="bg-gradient-to-r from-orange-50 via-amber-50 to-orange-100/70 border-2 border-orange-300 rounded-3xl p-4 sm:p-5 shadow-lg shadow-orange-500/10 cursor-pointer hover:border-orange-400 transition-all group relative overflow-hidden"
    >
      {/* Background soft glow */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-200/30 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white shadow-md border border-orange-200 flex items-center justify-center shrink-0">
            {info.icon}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${info.badgeColor}`}>
                {info.badge}
              </span>
              <span className="font-mono font-bold text-xs text-stone-600 tabular-nums">
                {order.orderNumber}
              </span>
              <span className="text-xs font-bold text-orange-700">
                • {order.restaurantName}
              </span>
            </div>
            <h3 className="text-sm font-black text-stone-900 mt-1">
              {info.title}
            </h3>
            <p className="text-xs text-stone-600 mt-0.5 font-medium flex items-center gap-1">
              <MapPin className="w-3 h-3 text-orange-500 shrink-0" />
              <span>{info.subtitle}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-orange-200/60">
          <div className="text-start sm:text-end">
            <span className="text-[10px] text-stone-500 block leading-none">{t.cashDueLabel}</span>
            <span className="text-sm font-black text-orange-600 font-mono tabular-nums">
              {order.total.toFixed(3)} {t.currency}
            </span>
          </div>

          <button className="bg-orange-500 group-hover:bg-orange-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 flex items-center gap-1 transition">
            <span>{t.trackLiveBtn}</span>
            {lang === 'ar' ? (
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            ) : (
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            )}
          </button>
        </div>
      </div>

      {/* Live progress bar */}
      <div className="mt-3.5 pt-2 border-t border-orange-200/60">
        <div className="flex justify-between text-[10px] font-black text-stone-500 mb-1 px-1">
          <span>{lang === 'ar' ? 'الإدارة' : 'Admin'}</span>
          <span>{lang === 'ar' ? 'اعتماد' : 'Approuvé'}</span>
          <span>{t.stepAccepted}</span>
          <span>{t.stepPreparing}</span>
          <span>{t.stepDelivering}</span>
          <span>{t.stepDelivered}</span>
        </div>
        <div className="w-full bg-orange-200/70 h-2 rounded-full overflow-hidden p-0.5">
          <div
            className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-700 ease-out shadow-xs"
            style={{ width: `${info.progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

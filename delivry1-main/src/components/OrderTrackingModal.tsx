import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Clock, Bike, CheckCheck, Phone, MapPin, RefreshCw, AlertCircle, Utensils } from 'lucide-react';
import { Order, OrderStatus } from '../types';
import { api } from '../api';
import { useLanguage } from '../i18n/LanguageContext';

interface OrderTrackingModalProps {
  orderId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  orderId,
  isOpen,
  onClose,
}) => {
  const { t, lang } = useLanguage();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setLastUpdated] = useState<Date>(new Date());

  const fetchOrder = async (silent = false) => {
    if (!orderId) return;
    if (!silent) setLoading(true);
    try {
      const data = await api.getOrder(orderId);
      setOrder(data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err: any) {
      setError(err.message || (lang === 'ar' ? 'تعذر جلب تفاصيل الطلب' : 'Impossible de récupérer la commande'));
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && orderId) {
      fetchOrder();
      // Fast polling (every 3.5 seconds) so customer sees status progression in real-time
      const interval = setInterval(() => {
        fetchOrder(true);
      }, 3500);
      return () => clearInterval(interval);
    }
  }, [isOpen, orderId]);

  if (!isOpen) return null;

  const steps: { key: OrderStatus; label: string; icon: React.ReactNode; desc: string }[] = [
    {
      key: 'pending_admin_approval',
      label: lang === 'ar' ? 'مراجعة الإدارة' : 'Validation Administration',
      icon: <Clock className="w-5 h-5" />,
      desc:
        lang === 'ar'
          ? 'تم تسجيل الطلب وإرسال بياناتك لإدارة كولني للمراجعة والاعتماد قبل إرساله للمتجر.'
          : 'Votre commande est en cours de vérification par l\'administration avant envoi au commerce.',
    },
    {
      key: 'approved_by_admin',
      label: lang === 'ar' ? 'اعتماد الإدارة' : 'Approuvée par l\'admin',
      icon: <CheckCircle2 className="w-5 h-5" />,
      desc:
        lang === 'ar'
          ? 'وافقت الإدارة على طلبك وأرسلته مباشرة إلى المتجر المختص.'
          : 'L\'administration a approuvé votre commande et l\'a transmise au commerce.',
    },
    {
      key: 'accepted',
      label: t.stepAccepted,
      icon: <CheckCircle2 className="w-5 h-5" />,
      desc:
        lang === 'ar'
          ? 'المتجر قبل الطلب وبدأ في التجهيز.'
          : 'Le commerce a accepté la commande et prépare les produits.',
    },
    {
      key: 'preparing',
      label: t.stepPreparing,
      icon: <span className="text-xl">🍳</span>,
      desc:
        lang === 'ar'
          ? 'الطلب قيد التحضير والتجهيز الآن.'
          : 'Préparation en cours.',
    },
    {
      key: 'delivering',
      label: t.stepDelivering,
      icon: <Bike className="w-5 h-5" />,
      desc:
        lang === 'ar'
          ? 'عامل التوصيل في الطريق إليك الآن في بئر علي بن خليفة.'
          : 'Le livreur est en route vers votre adresse.',
    },
    {
      key: 'delivered',
      label: t.stepDelivered,
      icon: <CheckCheck className="w-5 h-5" />,
      desc:
        lang === 'ar'
          ? 'تم تسليم الطلب بنجاح!'
          : 'Commande livrée avec succès !',
    },
  ];

  const getStepIndex = (ord: Order) => {
    switch (ord.status) {
      case 'pending_admin_approval':
        return 0;
      case 'pending':
        return ord.adminApprovalStatus === 'approved' ? 1 : 0;
      case 'approved_by_admin':
        return 1;
      case 'accepted':
        return 2;
      case 'preparing':
        return 3;
      case 'delivering':
        return 4;
      case 'delivered':
        return 5;
      case 'rejected_by_admin':
      case 'cancelled':
        return -1;
      default:
        return 0;
    }
  };

  const currentStepIdx = order ? getStepIndex(order) : 0;
  const isRejectedOrCancelled =
    order?.status === 'rejected_by_admin' || order?.status === 'cancelled';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-orange-100 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg sm:text-xl font-black">{t.trackingModalTitle}</span>
              {order && (
                <span className="bg-white/20 text-white text-xs px-2.5 py-0.5 rounded-full font-mono font-bold tabular-nums">
                  {order.orderNumber}
                </span>
              )}
            </div>
            <p className="text-xs text-orange-100 mt-0.5 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-300 inline-block" />
              <span>{t.trackingModalSubtitle}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => fetchOrder(false)}
              disabled={loading}
              title={t.refreshTooltip}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/25 text-white transition disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/25 text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {order && (
            <>
              {(order.status === 'pending_admin_approval' || order.adminApprovalStatus === 'pending') && (
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-xs font-semibold text-amber-950 space-y-1.5">
                  <div className="font-black text-amber-900">
                    Your order has been submitted and is waiting for administration approval.
                  </div>
                  <div className="text-amber-800">
                    {lang === 'ar'
                      ? 'تم إرسال طلبك بنجاح وهو الآن قيد مراجعة واعتماد الإدارة قبل إرساله إلى المتجر.'
                      : 'Votre commande a bien été soumise et attend la validation de l\'administration avant d\'être envoyée au commerce.'}
                  </div>
                </div>
              )}

              {order.adminApprovalStatus === 'approved' && order.adminApprovedAt && order.status === 'approved_by_admin' && (
                <div className="p-3.5 bg-sky-50 border border-sky-200 rounded-2xl text-xs font-semibold text-sky-900">
                  {lang === 'ar'
                    ? `تم اعتماد طلبك من الإدارة وإرساله إلى ${order.restaurantName}.`
                    : `Votre commande a été approuvée par l'administration et transmise à ${order.restaurantName}.`}
                </div>
              )}

              {/* Delivered Celebration Card */}
              {order.status === 'delivered' && (
                <div className="p-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-3xl text-center shadow-lg shadow-emerald-500/20 space-y-2">
                  <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center text-2xl mx-auto shadow-inner">
                    🎉
                  </div>
                  <h3 className="text-base font-black">{t.deliveredTitle}</h3>
                  <p className="text-xs text-emerald-100 font-medium max-w-sm mx-auto">
                    {t.deliveredCelebration(order.customerName)}
                  </p>
                </div>
              )}

              {/* Rejected by Admin / Cancelled Alert Card */}
              {isRejectedOrCancelled && (
                <div className="p-5 bg-red-50 border border-red-200 rounded-3xl text-center space-y-2">
                  <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                    ✕
                  </div>
                  <h4 className="text-sm font-black text-red-800">
                    {order.status === 'rejected_by_admin'
                      ? lang === 'ar'
                        ? 'تم رفض الطلب من الإدارة'
                        : 'Commande refusée par l\'administration'
                      : t.cancelledTitle}
                  </h4>
                  {order.adminRejectionReason ? (
                    <div className="p-3 bg-white border border-red-200 rounded-xl text-xs text-red-700 font-semibold max-w-sm mx-auto">
                      <span className="font-black">
                        {lang === 'ar' ? 'سبب الرفض: ' : 'Motif du refus : '}
                      </span>
                      {order.adminRejectionReason}
                    </div>
                  ) : (
                    <p className="text-xs text-red-600 max-w-sm mx-auto">{t.cancelledDesc}</p>
                  )}
                </div>
              )}

              {/* Progression Step-by-Step Timeline */}
              {!isRejectedOrCancelled && (
                <div className="relative pl-2 pr-2 py-2">
                  <div className="space-y-6">
                    {steps.map((st, idx) => {
                      const isCompleted = idx <= currentStepIdx;
                      const isCurrent = idx === currentStepIdx;

                      return (
                        <div key={st.key} className="flex items-start gap-3.5 relative">
                          {/* Vertical Connector Line */}
                          {idx < steps.length - 1 && (
                            <div
                              className={`absolute rtl:right-4.5 ltr:left-4.5 top-9 bottom-[-16px] w-0.5 transition-colors duration-500 ${
                                idx < currentStepIdx ? 'bg-orange-500' : 'bg-stone-200'
                              }`}
                            />
                          )}

                          {/* Node Icon */}
                          <div
                            className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 z-10 transition-all ${
                              isCurrent
                                ? 'bg-gradient-to-tr from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/30 scale-110 ring-4 ring-orange-100'
                                : isCompleted
                                ? 'bg-emerald-500 text-white shadow-xs'
                                : 'bg-stone-100 text-stone-400'
                            }`}
                          >
                            {st.icon}
                          </div>

                          {/* Step Text */}
                          <div className="flex-1 pt-0.5">
                            <div className="flex items-center justify-between">
                              <h4
                                className={`text-xs font-black ${
                                  isCurrent
                                    ? 'text-orange-600 text-sm'
                                    : isCompleted
                                    ? 'text-stone-900'
                                    : 'text-stone-400'
                                }`}
                              >
                                {st.label}
                              </h4>
                              {isCurrent && (
                                <span className="text-[10px] bg-orange-100 text-orange-700 px-2.5 py-0.5 rounded-full font-bold border border-orange-200">
                                  {t.currentStatusBadge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed">
                              {st.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Order Details & Summary Card */}
              <div className="p-4 bg-orange-50/50 rounded-2xl border border-orange-100/80 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold border-b border-orange-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-orange-500" />
                    <span className="text-stone-700">{t.restaurantLabel}</span>
                    <span className="text-orange-600 font-black">{order.restaurantName}</span>
                  </div>
                  <span className="text-[10px] font-mono text-stone-500">
                    {new Date(order.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-TN' : 'fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  {order.items.map((it, i) => (
                    <div key={i} className="flex justify-between text-stone-700">
                      <span className="truncate">
                        <strong className="text-orange-600 font-mono mx-1">{it.quantity}x</strong> {it.name}
                        {it.notes && (
                          <span className="text-[10px] text-stone-500 block rtl:mr-4 ltr:ml-4">
                            ({it.notes})
                          </span>
                        )}
                      </span>
                      <span className="font-bold shrink-0 font-mono">{(it.price * it.quantity).toFixed(3)} {t.currency}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-orange-100 space-y-1 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>{t.deliveryFeeLabel}</span>
                    <span className="font-mono">{order.deliveryFee.toFixed(3)} {t.currency}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-stone-900 pt-1">
                    <span>{t.totalLabel} ({t.cashPayment}):</span>
                    <span className="text-orange-600 font-black text-base font-mono">
                      {order.total.toFixed(3)} {t.currency}
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery Address & Customer Info */}
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/70 text-xs space-y-2">
                <div className="flex items-center gap-2 text-stone-800 font-bold">
                  <MapPin className="w-4 h-4 text-orange-500 shrink-0" />
                  <span>
                    {order.deliveryNeighborhood} - {order.deliveryAddress}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Phone className="w-4 h-4 text-orange-500 shrink-0" />
                  <span className="dir-ltr text-left font-mono font-bold">+216 {order.customerPhone}</span>
                  <span className="text-stone-500">({order.customerName})</span>
                </div>
                {order.customerNotes && (
                  <p className="text-[11px] text-amber-900 bg-amber-50 p-2 rounded-xl border border-amber-200/60">
                    {t.customerNotesPrompt} {order.customerNotes}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

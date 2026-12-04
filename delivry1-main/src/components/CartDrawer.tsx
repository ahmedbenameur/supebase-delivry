import React, { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  MapPin,
  Phone,
  User as UserIcon,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { CustomerAddress, OrderItem, Restaurant, User } from '../types';
import { BIR_ALI_NEIGHBORHOODS } from '../data/neighborhoods';
import { useLanguage } from '../i18n/LanguageContext';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: (OrderItem & { restaurantId: string; image?: string })[];
  restaurants: Restaurant[];
  user: User | null;
  savedAddresses?: CustomerAddress[];
  onUpdateQuantity: (menuItemId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearCart: () => void;
  onRequireAuth: () => void;
  onCheckout: (details: {
    restaurantId: string;
    customerName: string;
    deliveryNeighborhood: string;
    deliveryAddress: string;
    customerNotes: string;
    customerPhone: string;
    paymentMethod: 'cash_on_delivery';
    clientSubmissionId: string;
  }) => Promise<void>;
  defaultDeliveryFee: number;
}

const generateSubmissionId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  restaurants,
  user,
  savedAddresses = [],
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onRequireAuth,
  onCheckout,
  defaultDeliveryFee,
}) => {
  const { t, lang } = useLanguage();
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [neighborhood, setNeighborhood] = useState(user?.neighborhood || BIR_ALI_NEIGHBORHOODS[0]);
  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [clientSubmissionId, setClientSubmissionId] = useState<string>(generateSubmissionId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync with user if profile loaded later
  React.useEffect(() => {
    if (user) {
      if (user.name) setCustomerName(user.name);
      if (user.neighborhood) setNeighborhood(user.neighborhood);
      if (user.address) setAddress(user.address);
      if (user.phone) setPhone(user.phone);
    }
  }, [user]);

  // Regenerate idempotency key when drawer opens or cart contents change
  React.useEffect(() => {
    if (isOpen) {
      setClientSubmissionId(generateSubmissionId());
    }
  }, [isOpen, items.length]);

  // Clear error whenever cart items or delivery fields change
  React.useEffect(() => {
    setError(null);
  }, [items, customerName, phone, neighborhood, address, isOpen]);

  if (!isOpen) return null;

  // Active restaurant for this order
  const activeRestaurantId = items.length > 0 ? items[0].restaurantId : null;
  const currentRestaurant = restaurants.find((r) => r.id === activeRestaurantId);

  // Financial calculations
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const deliveryFee = currentRestaurant?.deliveryFee || defaultDeliveryFee || 1.5;
  const total = subtotal + deliveryFee;

  const handleConfirmOrder = async () => {
    if (submitting) return;
    setError(null);

    if (!user) {
      onRequireAuth();
      return;
    }

    if (!activeRestaurantId) {
      setError(t.cartEmptyTitle);
      return;
    }

    if (customerName.trim().length < 2) {
      setError(
        lang === 'ar'
          ? 'الرجاء إدخال الاسم الكامل للمستلم'
          : 'Veuillez saisir votre nom complet'
      );
      return;
    }

    const digitsPhone = phone.replace(/\D/g, '');
    if (digitsPhone.length < 8) {
      setError(
        lang === 'ar'
          ? 'الرجاء إدخال رقم هاتف تونسي صحيح (8 أرقام)'
          : 'Veuillez saisir un numéro de téléphone valide (8 chiffres)'
      );
      return;
    }

    if (!address.trim()) {
      setError(
        lang === 'ar'
          ? 'الرجاء إدخال عنوان التوصيل التفصيلي'
          : 'Veuillez saisir votre adresse de livraison exacte'
      );
      return;
    }

    if (currentRestaurant && subtotal < currentRestaurant.minOrder) {
      const remaining = (currentRestaurant.minOrder - subtotal).toFixed(3);
      setError(
        lang === 'ar'
          ? `الحد الأدنى للطلب من ${currentRestaurant.name} هو ${currentRestaurant.minOrder.toFixed(3)} ${t.currency} (أضف ${remaining} ${t.currency} إضافية)`
          : `Commande minimum chez ${currentRestaurant.name} : ${currentRestaurant.minOrder.toFixed(3)} ${t.currency} (manque ${remaining} ${t.currency})`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onCheckout({
        restaurantId: activeRestaurantId,
        customerName: customerName.trim(),
        deliveryNeighborhood: neighborhood,
        deliveryAddress: address.trim(),
        customerNotes: notes.trim(),
        customerPhone: digitsPhone,
        paymentMethod: 'cash_on_delivery',
        clientSubmissionId,
      });
      setNotes('');
      onClose();
    } catch (err: any) {
      setError(
        err?.message ||
          (lang === 'ar'
            ? 'تعذر إرسال الطلب، يرجى المحاولة مجدداً'
            : 'Impossible de soumettre la commande, veuillez réessayer')
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-stone-900/60 backdrop-blur-xs flex items-end sm:items-stretch justify-end"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-none h-[92dvh] sm:h-full flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom-sheet grab handle */}
        <div className="pt-2.5 pb-1 sm:hidden flex justify-center bg-orange-50/70">
          <div className="w-10 h-1 bg-stone-300 rounded-full" />
        </div>

        {/* Drawer Header */}
        <div className="px-4 py-3 sm:py-4 border-b border-orange-100 flex items-center justify-between bg-orange-50/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black text-stone-900 truncate">{t.cartTitle}</h2>
              <p className="text-[11px] text-stone-600 font-medium truncate">
                {currentRestaurant ? currentRestaurant.name : t.appName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-orange-100/60 rounded-xl transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center text-orange-600 mb-3">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-stone-800">{t.cartEmptyTitle}</h3>
            <p className="text-xs text-stone-600 mt-1 max-w-xs leading-relaxed">
              {t.cartEmptyDesc}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 min-h-[44px] px-6 bg-orange-600 text-white font-bold rounded-xl text-sm hover:bg-orange-700 transition shadow-md shadow-orange-600/20 cursor-pointer"
            >
              {t.browseFoodNow}
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Items List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-600 px-1">
                <span>{t.orderedDishes(items.length)}</span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-red-600 hover:text-red-700 min-h-[36px] px-2 flex items-center gap-1 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.clearCartBtn}</span>
                </button>
              </div>

              {items.map((item) => (
                <div
                  key={item.menuItemId}
                  className="p-3 bg-stone-50/90 rounded-2xl border border-stone-200/80 flex items-center justify-between gap-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-stone-900 truncate">{item.name}</h4>
                    <div className="text-xs font-bold text-orange-600 mt-0.5 tabular-nums">
                      {(item.price * item.quantity).toFixed(3)} {t.currency}
                    </div>
                    {item.notes && (
                      <p className="text-[11px] text-stone-600 truncate mt-0.5">
                        {t.notesLabel}: {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center bg-white rounded-xl border border-stone-200 shadow-2xs shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.menuItemId, -1)}
                      aria-label="-1"
                      className="min-w-[38px] min-h-[40px] flex items-center justify-center text-stone-700 hover:text-orange-600 transition cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-black min-w-6 text-center tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.menuItemId, 1)}
                      aria-label="+1"
                      className="min-w-[38px] min-h-[40px] flex items-center justify-center text-stone-700 hover:text-orange-600 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.menuItemId)}
                    aria-label={t.clearCartBtn}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-500 hover:text-red-600 rounded-xl transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Delivery Details Section */}
            <div className="p-3.5 sm:p-4 bg-orange-50/50 rounded-2xl border border-orange-100 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-orange-950">
                <MapPin className="w-4 h-4 text-orange-600" />
                <span>{t.deliveryDetailsTitle}</span>
              </div>

              {/* Quick 1-Tap Saved Addresses */}
              {savedAddresses.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-stone-600">
                    {lang === 'ar' ? 'اختر سريعاً من عناوينك:' : 'Adresses enregistrées :'}
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {savedAddresses.map((addr) => {
                      const isActive =
                        neighborhood === addr.neighborhood && address.trim() === addr.address.trim();
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setNeighborhood(addr.neighborhood);
                            setAddress(addr.address);
                          }}
                          className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition cursor-pointer ${
                            isActive
                              ? 'bg-orange-600 text-white border-orange-600'
                              : 'bg-white text-stone-700 border-stone-200 hover:border-orange-300'
                          }`}
                        >
                          {addr.label} · {addr.neighborhood}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    {t.nameLabel} *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={lang === 'ar' ? 'الاسم واللقب' : 'Nom complet'}
                      className="w-full min-h-[44px] px-3 rtl:pl-9 ltr:pr-9 bg-white border border-stone-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-none"
                    />
                    <UserIcon className="w-4 h-4 text-stone-400 absolute rtl:left-3 ltr:right-3 top-3 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    {t.phoneLabel} *
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      inputMode="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="w-full min-h-[44px] px-3 pr-9 bg-white border border-stone-200 rounded-xl text-sm font-mono dir-ltr text-left focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-none"
                    />
                    <Phone className="w-4 h-4 text-stone-400 absolute right-3 top-3 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  {t.neighborhoodLabel}
                </label>
                <select
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-white border border-stone-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-none"
                >
                  {BIR_ALI_NEIGHBORHOODS.map((nh) => (
                    <option key={nh} value={nh}>
                      {nh}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  {t.addressLabel} *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.addressPlaceholder}
                  className="w-full min-h-[44px] px-3 bg-white border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  {t.notesLabel}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.notesPlaceholder}
                  className="w-full min-h-[44px] px-3 bg-white border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* Payment Method Row */}
              <div className="flex items-center justify-between px-3 py-2.5 bg-amber-100/70 rounded-xl border border-amber-200 text-xs font-bold text-amber-950">
                <span>{t.paymentMethod}</span>
                <span>{t.cashPayment}</span>
              </div>

              {/* Mandatory Admin Verification Notice */}
              <div className="flex items-start gap-2 p-2.5 bg-white border border-orange-200 rounded-xl text-[11px] text-stone-700 font-medium leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <span>
                  {lang === 'ar'
                    ? 'ترسل تفاصيل الطلب ومعلوماتك أولاً لإدارة كولني للمراجعة والاعتماد قبل إرساله إلى المتجر.'
                    : "Votre commande et vos coordonnées sont d'abord vérifiées par l'administration avant d'être transmises au commerce."}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Sticky Drawer Footer with Totals & Thumb-Friendly Checkout Button */}
        {items.length > 0 && (
          <div className="p-4 pb-safe border-t border-stone-200 bg-white space-y-3 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!error && currentRestaurant && subtotal < currentRestaurant.minOrder && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `الحد الأدنى للطلب من هذا المطعم هو ${currentRestaurant.minOrder.toFixed(3)} ${t.currency} (المتبقي ${(currentRestaurant.minOrder - subtotal).toFixed(3)} ${t.currency})`
                    : `Minimum de commande : ${currentRestaurant.minOrder.toFixed(3)} ${t.currency} (manque ${(currentRestaurant.minOrder - subtotal).toFixed(3)} ${t.currency})`}
                </span>
              </div>
            )}

            <div className="space-y-1 text-xs tabular-nums">
              <div className="flex justify-between text-stone-600">
                <span>{t.subtotalLabel}</span>
                <span className="font-bold text-stone-800">{subtotal.toFixed(3)} {t.currency}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>{t.deliveryFeeLabel}</span>
                <span className="font-bold text-stone-800">{deliveryFee.toFixed(3)} {t.currency}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-stone-900 pt-1.5 border-t border-stone-100">
                <span>{t.totalLabel}</span>
                <span className="text-orange-600 text-base">{total.toFixed(3)} {t.currency}</span>
              </div>
            </div>

            {user ? (
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={submitting}
                className="w-full min-h-[50px] bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white font-black rounded-xl shadow-lg shadow-orange-600/25 transition disabled:opacity-50 text-sm flex items-center justify-center gap-2.5 cursor-pointer"
              >
                {submitting ? (
                  <span>{t.confirming}</span>
                ) : (
                  <>
                    <span>{t.confirmOrderBtn}</span>
                    <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-md font-mono tabular-nums">
                      {total.toFixed(3)} {t.currency}
                    </span>
                  </>
                )}
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="w-full min-h-[50px] bg-orange-600 hover:bg-orange-700 active:scale-[0.99] text-white font-black rounded-xl shadow-lg shadow-orange-600/25 transition text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{t.loginToOrderBtn}</span>
                </button>
                <p className="text-[11px] text-center text-stone-600 font-medium">
                  {t.loginToOrderDesc}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

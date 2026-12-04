import React, { useState, useEffect, useRef } from 'react';
import {
  Bike,
  LayoutDashboard,
  PackageCheck,
  Navigation,
  Wallet,
  User as UserIcon,
  Bell,
  Languages,
  LogOut,
  Phone,
  MapPin,
  Store,
  CheckCircle2,
  AlertCircle,
  Lock,
  Menu,
  X,
} from 'lucide-react';
import {
  AppNotification,
  CourierOverview,
  DeliveryAvailability,
  DeliveryWorkflowStatus,
  Order,
  Restaurant,
  User,
} from '../../types';
import { api } from '../../api';
import { useLanguage } from '../../i18n/LanguageContext';
import { BIR_ALI_NEIGHBORHOODS } from '../../data/neighborhoods';
import { playNotificationChime } from '../../utils/sound';
import { NotificationDrawer } from '../../components/NotificationDrawer';
import { ToastNotification } from '../../components/ToastNotification';
import { DeliveryRouteMap } from './DeliveryRouteMap';

interface CourierAppProps {
  user: User;
  pathname: string;
  onNavigate: (path: string, replace?: boolean) => void;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
}

type CourierTab = 'dashboard' | 'available' | 'active' | 'map' | 'earnings' | 'profile';

export const CourierApp: React.FC<CourierAppProps> = ({
  user,
  pathname,
  onNavigate,
  onUserUpdated,
  onLogout,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTab: CourierTab = pathname.startsWith('/courier/available')
    ? 'available'
    : pathname.startsWith('/courier/active')
    ? 'active'
    : pathname.startsWith('/courier/map')
    ? 'map'
    : pathname.startsWith('/courier/earnings')
    ? 'earnings'
    : pathname.startsWith('/courier/profile')
    ? 'profile'
    : 'dashboard';

  const [overview, setOverview] = useState<CourierOverview | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedMapOrderId, setSelectedMapOrderId] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'active' | 'completed' | 'cancelled'>('active');

  // Profile form state
  const [profileName, setProfileName] = useState(user.name);
  const [profilePhone, setProfilePhone] = useState(user.phone);
  const [profileNeighborhood, setProfileNeighborhood] = useState(user.neighborhood);
  const [profileVehicle, setProfileVehicle] = useState(user.vehicleType || 'دراجة نارية');

  // Notifications
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastNotif, setToastNotif] = useState<AppNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const knownIds = useRef<Set<string>>(new Set());
  const loadedOnce = useRef(false);

  const loadData = async () => {
    try {
      const [ov, rests, notifs] = await Promise.all([
        api.getCourierOverview(),
        api.getRestaurants(),
        api.getNotifications(),
      ]);
      setOverview(ov);
      setRestaurants(rests);
      setNotifications(notifs);
      if (!loadedOnce.current) {
        notifs.forEach((n) => knownIds.current.add(n.id));
        loadedOnce.current = true;
      } else {
        const fresh = notifs.find((n) => !knownIds.current.has(n.id) && !n.isRead);
        notifs.forEach((n) => knownIds.current.add(n.id));
        if (fresh) {
          if (soundEnabled) playNotificationChime();
          setToastNotif(fresh);
        }
      }
    } catch (err) {
      console.error('Failed loading courier overview:', err);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 4000);
    return () => clearInterval(timer);
  }, [user.id, soundEnabled]);

  const orders = overview?.orders || [];
  const availableOrders = orders.filter((o) => !o.courierId && (o.status === 'preparing' || o.status === 'accepted'));
  const myActiveOrders = orders.filter((o) => o.courierId === user.id && o.status === 'delivering');
  const myCompletedOrders = orders.filter((o) => o.courierId === user.id && o.status === 'delivered');
  const myCancelledOrders = orders.filter((o) => o.courierId === user.id && o.status === 'cancelled');

  const selectedMapOrder =
    orders.find((o) => o.id === selectedMapOrderId) || myActiveOrders[0] || availableOrders[0] || null;

  const currentStatus: DeliveryAvailability = user.deliveryStatus || 'available';

  const handleToggleStatus = async (status: DeliveryAvailability) => {
    setErrorMsg(null);
    setStatusLoading(true);
    try {
      const res = await api.updateDeliveryStatus(status);
      onUserUpdated(res.user);
      setSuccessMsg(res.message);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur');
    } finally {
      setStatusLoading(false);
    }
  };

  const handleClaimOrder = async (orderId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setActionId(orderId);
    try {
      const res = await api.pickupOrder(orderId);
      if (res.user) onUserUpdated(res.user);
      setSuccessMsg(res.message);
      await loadData();
      onNavigate('/courier/active');
    } catch (err: any) {
      setErrorMsg((lang === 'fr' && err?.errorFr) || err?.message || 'Error');
      await loadData();
    } finally {
      setActionId(null);
    }
  };

  const handleAdvanceWorkflow = async (orderId: string, nextStep: DeliveryWorkflowStatus) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setActionId(orderId);
    try {
      const res = await api.advanceDeliveryWorkflow(orderId, nextStep);
      if (res.user) onUserUpdated(res.user);
      setSuccessMsg(res.message);
      await loadData();
    } catch (err: any) {
      setErrorMsg((lang === 'fr' && err?.errorFr) || err?.message || 'Error');
      await loadData();
    } finally {
      setActionId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.updateProfile({
        name: profileName,
        phone: profilePhone,
        neighborhood: profileNeighborhood,
        vehicleType: profileVehicle,
      });
      onUserUpdated(res.user);
      setSuccessMsg(lang === 'ar' ? 'تم تحديث ملفك الشخصي بنجاح' : 'Profil mis à jour');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur');
    }
  };

  const navItems: { id: CourierTab; path: string; ar: string; fr: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'dashboard', path: '/courier', ar: 'لوحة التحكم', fr: 'Tableau de bord', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'available', path: '/courier/available', ar: 'الطلبات المتاحة', fr: 'Courses disponibles', icon: <Bike className="w-4 h-4" />, count: availableOrders.length },
    { id: 'active', path: '/courier/active', ar: 'توصيلاتي المسندة', fr: 'Mes livraisons', icon: <PackageCheck className="w-4 h-4" />, count: myActiveOrders.length },
    { id: 'map', path: '/courier/map', ar: 'الخريطة والتوجيه', fr: 'Carte & Itinéraire', icon: <Navigation className="w-4 h-4" /> },
    { id: 'earnings', path: '/courier/earnings', ar: 'الأرباح والمدفوعات', fr: 'Gains & Paiements', icon: <Wallet className="w-4 h-4" /> },
    { id: 'profile', path: '/courier/profile', ar: 'ملفي والتوفر', fr: 'Mon profil', icon: <UserIcon className="w-4 h-4" /> },
  ];

  const renderOrderCard = (order: Order, mode: 'available' | 'assigned') => {
    const rest = restaurants.find((r) => r.id === order.restaurantId);
    const step = order.deliveryWorkflowStatus || 'waiting_for_driver';
    const steps: { key: DeliveryWorkflowStatus; ar: string; fr: string }[] = [
      { key: 'waiting_for_driver', ar: 'انتظار السائق', fr: 'Attente' },
      { key: 'accepted_by_driver', ar: 'تم القبول', fr: 'Acceptée' },
      { key: 'picked_up', ar: 'تم الاستلام', fr: 'Récupérée' },
      { key: 'on_the_way', ar: 'في الطريق', fr: 'En route' },
      { key: 'delivered', ar: 'تم التسليم', fr: 'Livrée' },
    ];
    const stepIdx = steps.findIndex((s) => s.key === step);

    return (
      <div key={order.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="font-mono font-black text-sm text-slate-900 tabular-nums">{order.orderNumber}</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs font-bold text-slate-700">{order.restaurantName}</span>
          </div>
          <span className="font-mono font-black text-sm text-teal-700 tabular-nums">
            +{order.deliveryFee.toFixed(3)} {t.currency}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="font-bold text-slate-500 flex items-center gap-1">
              <Store className="w-3.5 h-3.5 text-amber-600" />
              <span>{t.restaurantPickupAddress}</span>
            </div>
            <div className="font-bold text-slate-900">{rest?.location || order.restaurantName}</div>
            {rest?.phone && (
              <a href={`tel:${rest.phone}`} className="inline-flex items-center gap-1 text-teal-700 font-mono font-bold">
                <Phone className="w-3 h-3" /> {rest.phone}
              </a>
            )}
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
            <div className="font-bold text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-teal-600" />
              <span>{t.clientDestination}</span>
            </div>
            <div className="font-bold text-slate-900">
              {order.deliveryNeighborhood} — {order.deliveryAddress}
            </div>
            <div className="text-slate-600 flex items-center justify-between">
              <span>{order.customerName}</span>
              <a href={`tel:${order.customerPhone}`} className="text-teal-700 font-mono font-bold">
                {order.customerPhone}
              </a>
            </div>
          </div>
        </div>

        {mode === 'assigned' && order.status === 'delivering' && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-800">
              <Lock className="w-3.5 h-3.5" />
              <span>{t.driverLockedNote}</span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {steps.map((st, idx) => (
                <div key={st.key} className="text-center">
                  <div
                    className={`h-1.5 rounded-full mb-1 ${
                      idx <= stepIdx ? 'bg-teal-600' : 'bg-slate-200'
                    }`}
                  />
                  <span className={`text-[10px] font-bold ${idx <= stepIdx ? 'text-slate-900' : 'text-slate-400'}`}>
                    {lang === 'ar' ? st.ar : st.fr}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-600">
            {t.cashToCollect}{' '}
            <strong className="font-mono text-slate-900 tabular-nums">
              {order.total.toFixed(3)} {t.currency}
            </strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedMapOrderId(order.id);
                onNavigate('/courier/map');
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1"
            >
              <Navigation className="w-3.5 h-3.5 text-teal-600" />
              <span>{lang === 'ar' ? 'المسار' : 'Itinéraire'}</span>
            </button>

            {mode === 'available' ? (
              <button
                type="button"
                disabled={actionId === order.id || currentStatus === 'offline'}
                onClick={() => handleClaimOrder(order.id)}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {actionId === order.id ? '...' : t.takeDeliveryBtn}
              </button>
            ) : order.status === 'delivering' ? (
              <>
                {step === 'accepted_by_driver' && (
                  <button
                    type="button"
                    disabled={actionId === order.id}
                    onClick={() => handleAdvanceWorkflow(order.id, 'picked_up')}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {t.btnMarkPickedUp}
                  </button>
                )}
                {step === 'picked_up' && (
                  <button
                    type="button"
                    disabled={actionId === order.id}
                    onClick={() => handleAdvanceWorkflow(order.id, 'on_the_way')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {t.btnMarkOnTheWay}
                  </button>
                )}
                {step === 'on_the_way' && (
                  <button
                    type="button"
                    disabled={actionId === order.id}
                    onClick={() => handleAdvanceWorkflow(order.id, 'delivered')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {t.btnMarkDelivered}
                  </button>
                )}
              </>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Independent Courier Sidebar */}
      <aside
        className={`fixed inset-y-0 z-40 w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'rtl:translate-x-full ltr:-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <Bike className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-black text-white leading-none">
                {lang === 'ar' ? 'كولني للموزعين' : 'Koulni Coursier'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{t.citySfax}</div>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.path);
                setSidebarOpen(false);
              }}
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition ${
                currentTab === item.id
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{lang === 'ar' ? item.ar : item.fr}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-slate-950/50 text-[10px] font-mono tabular-nums">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800 text-xs">
          <div className="font-bold text-white truncate">{user.name}</div>
          <div className="text-slate-400 font-mono mt-0.5">{user.phone}</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Courier Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-slate-700 truncate">
              {lang === 'ar' ? 'لوحة الموزع' : 'Espace Livreur'} · {user.name.split(' ')[0]}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={currentStatus}
              disabled={statusLoading}
              onChange={(e) => handleToggleStatus(e.target.value as DeliveryAvailability)}
              className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800"
            >
              <option value="available">{t.statusAvailable}</option>
              <option value="busy">{t.statusBusy}</option>
              <option value="offline">{t.statusOffline}</option>
            </select>

            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-teal-600" />
              <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotifOpen(true)}
              className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Bell className="w-4 h-4" />
              {notifications.filter((n) => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {notifications.filter((n) => !n.isRead).length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50"
              title={t.logout}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {currentStatus === 'offline' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs font-semibold">
              {t.offlineWarning}
            </div>
          )}

          {currentTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{lang === 'ar' ? 'متاحة للاستلام' : 'Disponibles'}</div>
                  <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
                    {availableOrders.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{t.activeDeliveriesCard}</div>
                  <div className="text-2xl font-black text-teal-700 font-mono tabular-nums mt-1">
                    {myActiveOrders.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{t.completedDeliveriesCard}</div>
                  <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
                    {myCompletedOrders.length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{t.totalEarningsCard}</div>
                  <div className="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-1">
                    {(overview?.stats.totalEarnings || 0).toFixed(3)} <span className="text-xs">{t.currency}</span>
                  </div>
                </div>
              </div>

              {myActiveOrders.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-black text-slate-900">
                    {lang === 'ar' ? 'توصيلاتك الجارية الآن' : 'Livraisons actives en cours'}
                  </h2>
                  <div className="space-y-3">{myActiveOrders.map((o) => renderOrderCard(o, 'assigned'))}</div>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black text-slate-900">
                    {lang === 'ar' ? 'طلبات جاهزة للاستلام' : 'Demandes disponibles'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('/courier/available')}
                    className="text-xs font-bold text-teal-700"
                  >
                    {t.viewAll}
                  </button>
                </div>
                {availableOrders.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                    {t.noDeliveriesTitle}
                  </div>
                ) : (
                  <div className="space-y-3">{availableOrders.slice(0, 3).map((o) => renderOrderCard(o, 'available'))}</div>
                )}
              </section>
            </div>
          )}

          {currentTab === 'available' && (
            <div className="space-y-4">
              <h1 className="text-lg font-black text-slate-900">
                {lang === 'ar' ? 'طلبات التوصيل المتاحة' : 'Demandes de livraison disponibles'} ({availableOrders.length})
              </h1>
              {availableOrders.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                  {t.noDeliveriesDesc}
                </div>
              ) : (
                availableOrders.map((o) => renderOrderCard(o, 'available'))
              )}
            </div>
          )}

          {currentTab === 'active' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-lg font-black text-slate-900">
                  {lang === 'ar' ? 'سجل توصيلاتي الخاصة' : 'Mes livraisons assignées'}
                </h1>
                <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setHistoryFilter('active')}
                    className={`px-3 py-1.5 rounded-lg ${historyFilter === 'active' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                  >
                    {lang === 'ar' ? `نشطة (${myActiveOrders.length})` : `Actives (${myActiveOrders.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryFilter('completed')}
                    className={`px-3 py-1.5 rounded-lg ${historyFilter === 'completed' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                  >
                    {lang === 'ar' ? `مكتملة (${myCompletedOrders.length})` : `Terminées (${myCompletedOrders.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryFilter('cancelled')}
                    className={`px-3 py-1.5 rounded-lg ${historyFilter === 'cancelled' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}
                  >
                    {lang === 'ar' ? `ملغاة (${myCancelledOrders.length})` : `Annulées (${myCancelledOrders.length})`}
                  </button>
                </div>
              </div>

              {historyFilter === 'active' &&
                (myActiveOrders.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                    {t.noDeliveriesTitle}
                  </div>
                ) : (
                  myActiveOrders.map((o) => renderOrderCard(o, 'assigned'))
                ))}

              {historyFilter === 'completed' &&
                (myCompletedOrders.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                    {t.noDeliveriesTitle}
                  </div>
                ) : (
                  myCompletedOrders.map((o) => renderOrderCard(o, 'assigned'))
                ))}

              {historyFilter === 'cancelled' &&
                (myCancelledOrders.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
                    {t.noCancelledDesc}
                  </div>
                ) : (
                  myCancelledOrders.map((o) => renderOrderCard(o, 'assigned'))
                ))}
            </div>
          )}

          {currentTab === 'map' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-lg font-black text-slate-900">
                  {lang === 'ar' ? 'الملاحة وخريطة التوصيل' : 'Navigation & Carte de livraison'}
                </h1>
                {orders.length > 0 && (
                  <select
                    value={selectedMapOrder?.id || ''}
                    onChange={(e) => setSelectedMapOrderId(e.target.value)}
                    className="py-2 px-3 bg-white border border-slate-200 rounded-xl text-xs font-bold"
                  >
                    {orders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} — {o.restaurantName} -&gt; {o.deliveryNeighborhood}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <DeliveryRouteMap
                selectedOrder={selectedMapOrder}
                restaurants={restaurants}
                courierNeighborhood={user.neighborhood}
              />
            </div>
          )}

          {currentTab === 'earnings' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{t.myDeliveryEarnings}</div>
                  <div className="text-xl font-black text-emerald-700 font-mono tabular-nums mt-1">
                    {(overview?.stats.totalEarnings || 0).toFixed(3)} {t.currency}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{t.myCashToHandover}</div>
                  <div className="text-xl font-black text-slate-900 font-mono tabular-nums mt-1">
                    {(overview?.stats.totalCashToHandover || 0).toFixed(3)} {t.currency}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">
                    {lang === 'ar' ? 'المدفوعات المستلمة:' : 'Versements reçus :'}
                  </div>
                  <div className="text-xl font-black text-teal-700 font-mono tabular-nums mt-1">
                    {(overview?.stats.paidOutTotal || 0).toFixed(3)} {t.currency}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 text-sm font-black text-slate-900">
                  {lang === 'ar' ? 'سجل التحويلات والدفعات المالية' : 'Historique des paiements reçus'}
                </div>
                {(overview?.payouts || []).length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    {lang === 'ar' ? 'لا توجد دفعات مسجلة بعد' : 'Aucun versement enregistré'}
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                        <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'البيان' : 'Libellé'}</th>
                        <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'المبلغ' : 'Montant'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(overview?.payouts || []).map((p) => (
                        <tr key={p.id} className="border-b border-slate-100 last:border-0">
                          <td className="p-3 font-mono tabular-nums text-slate-600">{p.createdAt.slice(0, 10)}</td>
                          <td className="p-3 font-semibold text-slate-800">{p.note}</td>
                          <td className="p-3 rtl:text-left ltr:text-right font-mono font-bold text-emerald-700 tabular-nums">
                            {p.amount.toFixed(3)} {t.currency}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {currentTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 max-w-xl space-y-4">
              <h1 className="text-base font-black text-slate-900">
                {lang === 'ar' ? 'الملف الشخصي لعامل التوصيل' : 'Profil du livreur'}
              </h1>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.nameLabel}</label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.phoneLabel}</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono dir-ltr text-left"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t.neighborhoodLabel}</label>
                <select
                  value={profileNeighborhood}
                  onChange={(e) => setProfileNeighborhood(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {BIR_ALI_NEIGHBORHOODS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'وسيلة النقل' : 'Véhicule'}
                </label>
                <input
                  type="text"
                  value={profileVehicle}
                  onChange={(e) => setProfileVehicle(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold"
              >
                {t.saveChanges}
              </button>
            </form>
          )}
        </main>
      </div>

      <ToastNotification
        notification={toastNotif}
        onDismiss={() => setToastNotif(null)}
        onOpenNotifications={() => setIsNotifOpen(true)}
      />

      <NotificationDrawer
        isOpen={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
        notifications={notifications}
        onMarkRead={async (id) => {
          await api.markNotificationRead(id);
          setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        }}
        onMarkAllRead={async () => {
          await api.markAllNotificationsRead();
          setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        }}
        onDeleteNotification={async (id) => {
          await api.deleteNotification(id);
          setNotifications((prev) => prev.filter((n) => n.id !== id));
        }}
        onSendTestNotification={async () => {
          const res = await api.sendTestNotification();
          setNotifications((prev) => [res.notification, ...prev]);
        }}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
      />
    </div>
  );
};

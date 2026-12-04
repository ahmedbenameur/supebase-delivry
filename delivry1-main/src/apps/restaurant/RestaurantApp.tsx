import React, { useState, useEffect, useRef } from 'react';
import {
  ChefHat,
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  BarChart3,
  Settings,
  Bell,
  Languages,
  LogOut,
  Plus,
  Trash2,
  Check,
  XCircle,
  Clock,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Menu,
  X,
} from 'lucide-react';
import {
  AppNotification,
  Category,
  MenuItem,
  Order,
  OrderStatus,
  Restaurant,
  RestaurantAnalytics,
  User,
} from '../../types';
import { api } from '../../api';
import { useLanguage } from '../../i18n/LanguageContext';
import { playNotificationChime } from '../../utils/sound';
import { NotificationDrawer } from '../../components/NotificationDrawer';
import { ToastNotification } from '../../components/ToastNotification';

interface RestaurantAppProps {
  user: User;
  pathname: string;
  onNavigate: (path: string, replace?: boolean) => void;
  onLogout: () => void;
}

type RestaurantTab = 'dashboard' | 'orders' | 'menu' | 'analytics' | 'settings';

export const RestaurantApp: React.FC<RestaurantAppProps> = ({
  user,
  pathname,
  onNavigate,
  onLogout,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTab: RestaurantTab = pathname.startsWith('/restaurant/orders')
    ? 'orders'
    : pathname.startsWith('/restaurant/menu')
    ? 'menu'
    : pathname.startsWith('/restaurant/analytics')
    ? 'analytics'
    : pathname.startsWith('/restaurant/settings')
    ? 'settings'
    : 'dashboard';

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [analytics, setAnalytics] = useState<RestaurantAnalytics | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orderFilter, setOrderFilter] = useState<'active' | 'all'>('active');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add item form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState('cat-mlawi');
  const [newPrice, setNewPrice] = useState('5.0');
  const [newDesc, setNewDesc] = useState('');
  const [newPrep, setNewPrep] = useState('15');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState('');

  // Settings form
  const [hoursInput, setHoursInput] = useState('');
  const [etaInput, setEtaInput] = useState('');
  const [minOrderInput, setMinOrderInput] = useState('5.0');
  const [phoneInput, setPhoneInput] = useState('');
  const [descInput, setDescInput] = useState('');

  // Notifications
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastNotif, setToastNotif] = useState<AppNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const knownIds = useRef<Set<string>>(new Set());
  const loadedOnce = useRef(false);

  const loadData = async () => {
    try {
      const [meRes, ordersRes, catsRes, notifs] = await Promise.all([
        api.getRestaurantMe(),
        api.getRestaurantOrders(),
        api.getCategories(),
        api.getNotifications(),
      ]);
      setRestaurant(meRes.restaurant);
      setMenu(meRes.menu);
      setAnalytics(meRes.analytics);
      setOrders(ordersRes);
      setCategories(catsRes);
      setNotifications(notifs);

      if (!loadedOnce.current) {
        setHoursInput(meRes.restaurant.openingHours || '09:00 - 23:30');
        setEtaInput(meRes.restaurant.estimatedDeliveryTime || '20 - 30 دقيقة');
        setMinOrderInput(String(meRes.restaurant.minOrder || 5));
        setPhoneInput(meRes.restaurant.phone || '');
        setDescInput(meRes.restaurant.description || '');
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
      console.error('Error loading restaurant data:', err);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 4500);
    return () => clearInterval(timer);
  }, [user.id, soundEnabled]);

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await api.updateOrderStatus(orderId, status);
      setNotice(res.message);
      await loadData();
    } catch (err: any) {
      setErrorMsg((lang === 'fr' && err?.errorFr) || err?.message || 'Erreur');
    }
  };

  const handleToggleOpen = async () => {
    if (!restaurant) return;
    setErrorMsg(null);
    try {
      const res = await api.updateRestaurantSettings({ isOpen: !restaurant.isOpen });
      setRestaurant(res.restaurant);
      setNotice(
        res.restaurant.isOpen
          ? lang === 'ar'
            ? 'تم فتح المتجر لاستقبال الطلبات'
            : 'Établissement ouvert'
          : lang === 'ar'
          ? 'تم إغلاق المتجر مؤقتاً'
          : 'Établissement fermé'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await api.updateRestaurantSettings({
        openingHours: hoursInput,
        estimatedDeliveryTime: etaInput,
        minOrder: parseFloat(minOrderInput) || 5,
        phone: phoneInput,
        description: descInput,
      });
      setRestaurant(res.restaurant);
      setNotice(res.message);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await api.addMenuItem({
        name: newName,
        categoryId: newCat,
        price: parseFloat(newPrice) || 4.0,
        description: newDesc,
        preparationTimeMinutes: parseInt(newPrep) || 15,
      });
      setNewName('');
      setNewDesc('');
      setShowAddForm(false);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erreur');
    }
  };

  const pendingCount = orders.filter((o) => o.status === 'approved_by_admin' || o.status === 'pending').length;
  const visibleOrders =
    orderFilter === 'active'
      ? orders.filter((o) => ['approved_by_admin', 'pending', 'accepted', 'preparing', 'delivering'].includes(o.status))
      : orders;

  const navItems: { id: RestaurantTab; path: string; ar: string; fr: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'dashboard', path: '/restaurant', ar: 'ملخص المطبخ', fr: 'Tableau de bord', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', path: '/restaurant/orders', ar: 'الطلبات المعتمدة', fr: 'Commandes approuvées', icon: <ClipboardList className="w-4 h-4" />, count: pendingCount },
    { id: 'menu', path: '/restaurant/menu', ar: 'المنيو والمنتجات', fr: 'Menu & Produits', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'analytics', path: '/restaurant/analytics', ar: 'المبيعات والأرباح', fr: 'Ventes & Revenus', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', path: '/restaurant/settings', ar: 'ساعات العمل والإعدادات', fr: 'Horaires & Paramètres', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 flex">
      {/* Restaurant Independent Sidebar */}
      <aside
        className={`fixed inset-y-0 z-40 w-64 bg-stone-900 text-stone-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'rtl:translate-x-full ltr:-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-white truncate">
                {restaurant?.name || (lang === 'ar' ? 'فضاء المطعم' : 'Espace Restaurant')}
              </div>
              <div className="text-[11px] text-stone-400 truncate">
                {lang === 'ar' ? 'إدارة الشريك' : 'Gestion Partenaire'}
              </div>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-stone-400">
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
                  ? 'bg-amber-600 text-white'
                  : 'text-stone-300 hover:bg-stone-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{lang === 'ar' ? item.ar : item.fr}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-stone-950/60 text-[10px] font-mono tabular-nums">
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-stone-800 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-stone-400">{lang === 'ar' ? 'حالة المتجر:' : 'Statut :'}</span>
            <span className={restaurant?.isOpen ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
              {restaurant?.isOpen ? (lang === 'ar' ? 'مفتوح' : 'Ouvert') : lang === 'ar' ? 'مغلق' : 'Fermé'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleOpen}
            className="w-full py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold"
          >
            {restaurant?.isOpen
              ? lang === 'ar'
                ? 'إغلاق المتجر مؤقتاً'
                : 'Fermer temporairement'
              : lang === 'ar'
              ? 'فتح المتجر للطلبات'
              : 'Ouvrir aux commandes'}
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-stone-200 px-4 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-stone-200 text-stone-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-stone-700 truncate">
              {restaurant?.name} · {restaurant?.openingHours || '09:00 - 23:30'}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center gap-1 whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-amber-600" />
              <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotifOpen(true)}
              className="relative p-2 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50"
            >
              <Bell className="w-4 h-4" />
              {notifications.filter((n) => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {notifications.filter((n) => !n.isRead).length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:text-red-600 hover:bg-red-50"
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

          {notice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {currentTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? 'طلبات بانتظار قبولك' : 'En attente d\'acceptation'}
                  </div>
                  <div className="text-2xl font-black text-amber-700 font-mono tabular-nums mt-1">
                    {analytics?.stats.pendingOrders || 0}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? 'قيد التحضير والتوصيل' : 'Actives en cours'}
                  </div>
                  <div className="text-2xl font-black text-stone-900 font-mono tabular-nums mt-1">
                    {analytics?.stats.activeOrders || 0}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? 'طلبات مكتملة' : 'Commandes livrées'}
                  </div>
                  <div className="text-2xl font-black text-stone-900 font-mono tabular-nums mt-1">
                    {analytics?.stats.deliveredOrders || 0}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? 'صافي أرباح المتجر' : 'Revenu net partenaire'}
                  </div>
                  <div className="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-1">
                    {(analytics?.stats.netPayout || 0).toFixed(3)} <span className="text-xs">{t.currency}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-stone-700">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'تظهر هنا الطلبات المعتمدة إدارياً والخاصة بمتجرك فقط، مع حماية خصوصية بيانات الزبائن.'
                      : 'Seules les commandes approuvées par l\'administration pour votre commerce s\'affichent ici.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/restaurant/orders')}
                  className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold"
                >
                  {lang === 'ar' ? 'إدارة الطلبات الواردة' : 'Gérer les commandes'}
                </button>
              </div>
            </div>
          )}

          {currentTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-black text-stone-900">
                    {lang === 'ar' ? 'الطلبات المعتمدة من الإدارة' : 'Commandes approuvées par l\'admin'}
                  </h1>
                  <p className="text-xs text-stone-600">{t.deliveryHandledByPlatform}</p>
                </div>
                <div className="flex items-center gap-1 bg-white border border-stone-200 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setOrderFilter('active')}
                    className={`px-3 py-1.5 rounded-lg ${orderFilter === 'active' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
                  >
                    {lang === 'ar' ? 'الجارية' : 'Actives'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderFilter('all')}
                    className={`px-3 py-1.5 rounded-lg ${orderFilter === 'all' ? 'bg-stone-900 text-white' : 'text-stone-600'}`}
                  >
                    {lang === 'ar' ? 'الكل' : 'Toutes'}
                  </button>
                </div>
              </div>

              {visibleOrders.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-xs text-stone-500">
                  {t.noIncomingOrders}
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleOrders.map((ord) => (
                    <div key={ord.id} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-black text-sm text-stone-900 tabular-nums">{ord.orderNumber}</span>
                          <span className="text-stone-400">·</span>
                          <span className="font-semibold text-stone-600">{ord.customerName}</span>
                          <span className="text-stone-400">·</span>
                          <span className="font-mono text-stone-500 tabular-nums">
                            {new Date(ord.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-TN' : 'fr-FR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <span className="font-mono font-black text-sm text-amber-700 tabular-nums">
                          {ord.subtotal.toFixed(3)} {t.currency}
                        </span>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {ord.items.map((it, i) => (
                          <div key={i} className="flex justify-between">
                            <span>
                              <strong className="font-mono">{it.quantity}×</strong> {it.name}{' '}
                              {it.notes && <span className="text-amber-700">({it.notes})</span>}
                            </span>
                            <span className="font-mono tabular-nums">{(it.price * it.quantity).toFixed(3)} {t.currency}</span>
                          </div>
                        ))}
                      </div>

                      {ord.customerNotes && (
                        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                          <strong>{t.customerNotesTitle}</strong> {ord.customerNotes}
                        </div>
                      )}

                      <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-stone-600">
                            {lang === 'ar' ? 'الحالة: ' : 'Statut : '}
                            <strong className="text-stone-900">
                              {ord.status === 'approved_by_admin'
                                ? lang === 'ar'
                                  ? 'معتمد من الإدارة — بانتظار قبولك'
                                  : 'Approuvée admin — à accepter'
                                : ord.status}
                            </strong>
                          </span>
                          {ord.adminApprovedAt && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px]">
                              ✓ {lang === 'ar' ? 'اعتماد إداري' : 'Validée admin'}{' '}
                              {new Date(ord.adminApprovedAt).toLocaleTimeString(lang === 'ar' ? 'ar-TN' : 'fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {(ord.status === 'approved_by_admin' || ord.status === 'pending') && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOrderStatus(ord.id, 'cancelled')}
                                className="px-3 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{t.rejectOrderBtn}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOrderStatus(ord.id, 'accepted')}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{t.acceptOrderBtn}</span>
                              </button>
                            </>
                          )}
                          {ord.status === 'accepted' && (
                            <button
                              type="button"
                              onClick={() => handleOrderStatus(ord.id, 'preparing')}
                              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                            >
                              {t.startCookingBtn}
                            </button>
                          )}
                          {ord.status === 'preparing' && (
                            <span className="text-xs font-semibold text-amber-700 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {lang === 'ar' ? 'بانتظار استلام عامل التوصيل' : 'En attente du livreur'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {currentTab === 'menu' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-black text-stone-900">
                  {lang === 'ar' ? `إدارة القائمة والمنتجات (${menu.length})` : `Menu & Produits (${menu.length})`}
                </h1>
                <button
                  type="button"
                  onClick={() => setShowAddForm((s) => !s)}
                  className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.addNewDishBtn}</span>
                </button>
              </div>

              {showAddForm && (
                <form onSubmit={handleAddItem} className="bg-white border border-stone-200 rounded-2xl p-5 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder={t.dishNameLabel}
                      className="py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                    />
                    <select
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value)}
                      className="py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder={t.dishPriceLabel}
                        className="py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono"
                      />
                      <input
                        type="number"
                        value={newPrep}
                        onChange={(e) => setNewPrep(e.target.value)}
                        placeholder="min"
                        className="py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder={t.dishDescLabel}
                    className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold"
                    >
                      {t.cancel}
                    </button>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">
                      {t.saveDishBtn}
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.dishNameLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.dishPriceLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'التوفر' : 'Statut'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {menu.map((item) => (
                      <tr key={item.id} className="border-b border-stone-100 last:border-0">
                        <td className="p-3">
                          <div className="font-bold text-stone-900">{item.name}</div>
                          <div className="text-[11px] text-stone-500 line-clamp-1">{item.description}</div>
                        </td>
                        <td className="p-3 font-mono font-bold tabular-nums">
                          {item.price.toFixed(3)} {t.currency}
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.updateMenuItem(item.id, { isAvailable: !item.isAvailable });
                              await loadData();
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] ${
                              item.isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {item.isAvailable ? t.menuItemAvailable : t.menuItemOutOfStock}
                          </button>
                        </td>
                        <td className="p-3 rtl:text-left ltr:text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {editingPriceId === item.id ? (
                              <div className="inline-flex items-center gap-1">
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0.1"
                                  value={editingPriceValue}
                                  onChange={(e) => setEditingPriceValue(e.target.value)}
                                  className="w-20 py-1 px-2 border border-amber-300 rounded-lg text-xs font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const num = Number(editingPriceValue);
                                    if (num > 0) {
                                      await api.updateMenuItem(item.id, { price: num });
                                      setEditingPriceId(null);
                                      await loadData();
                                    }
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                                >
                                  ✓
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPriceId(null)}
                                  className="px-2 py-1 rounded-lg border border-stone-200 text-stone-600 font-bold"
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPriceId(item.id);
                                  setEditingPriceValue(String(item.price));
                                }}
                                className="px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-50 font-bold"
                              >
                                {t.editPriceBtn}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await api.deleteMenuItem(item.id);
                                await loadData();
                              }}
                              className="p-1.5 text-stone-500 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'analytics' && analytics && (
            <div className="space-y-6">
              <h1 className="text-lg font-black text-stone-900">
                {lang === 'ar' ? 'إحصائيات المبيعات والإيرادات' : 'Statistiques de ventes et revenus'}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? 'إجمالي المبيعات (قبل العمولة)' : 'Ventes brutes'}
                  </div>
                  <div className="text-xl font-black font-mono tabular-nums mt-1">
                    {analytics.stats.grossRevenue.toFixed(3)} {t.currency}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? `عمولة المنصة (${analytics.stats.commissionRate}%)` : `Commission (${analytics.stats.commissionRate}%)`}
                  </div>
                  <div className="text-xl font-black text-amber-700 font-mono tabular-nums mt-1">
                    -{analytics.stats.platformCommission.toFixed(3)} {t.currency}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500 font-semibold">
                    {lang === 'ar' ? 'صافي المستحقات للمتجر' : 'Revenu net à percevoir'}
                  </div>
                  <div className="text-xl font-black text-emerald-700 font-mono tabular-nums mt-1">
                    {analytics.stats.netPayout.toFixed(3)} {t.currency}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-stone-200 text-sm font-black">
                  {lang === 'ar' ? 'المنتجات الأكثر مبيعاً' : 'Produits les plus commandés'}
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.dishNameLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'الكمية المباعة' : 'Quantité'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'الإيرادات' : 'Revenu'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topItems.map((it) => (
                      <tr key={it.name} className="border-b border-stone-100 last:border-0">
                        <td className="p-3 font-bold text-stone-900">{it.name}</td>
                        <td className="p-3 font-mono tabular-nums">{it.quantity}</td>
                        <td className="p-3 rtl:text-left ltr:text-right font-mono font-bold tabular-nums">
                          {it.revenue.toFixed(3)} {t.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'settings' && restaurant && (
            <form onSubmit={handleSaveSettings} className="bg-white border border-stone-200 rounded-2xl p-6 max-w-xl space-y-4">
              <h1 className="text-base font-black text-stone-900">
                {lang === 'ar' ? 'ساعات العمل وإعدادات المتجر' : 'Horaires d\'ouverture et paramètres'}
              </h1>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {lang === 'ar' ? 'أوقات العمل اليومية' : 'Horaires d\'ouverture'}
                </label>
                <input
                  type="text"
                  value={hoursInput}
                  onChange={(e) => setHoursInput(e.target.value)}
                  className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {lang === 'ar' ? 'مدة التحضير والتوصيل' : 'Délai estimé'}
                  </label>
                  <input
                    type="text"
                    value={etaInput}
                    onChange={(e) => setEtaInput(e.target.value)}
                    className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {lang === 'ar' ? 'الحد الأدنى للطلب (د.ت)' : 'Minimum de commande (TND)'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={minOrderInput}
                    onChange={(e) => setMinOrderInput(e.target.value)}
                    className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">{t.phoneLabel}</label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono dir-ltr text-left"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  {lang === 'ar' ? 'وصف المتجر' : 'Description'}
                </label>
                <textarea
                  rows={3}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold"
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

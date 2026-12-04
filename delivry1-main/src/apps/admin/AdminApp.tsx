import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  CheckSquare,
  Truck,
  Users,
  Bike,
  Store,
  Wallet,
  BarChart3,
  Settings,
  Bell,
  Languages,
  LogOut,
  Check,
  XCircle,
  Plus,
  AlertCircle,
  CheckCircle2,
  Menu,
  X,
  MessageSquare,
  Eye,
  Phone,
  MapPin,
  Clock,
  FileText,
} from 'lucide-react';
import {
  AppNotification,
  AppSettings,
  Order,
  PayoutRecord,
  Restaurant,
  StoreType,
  SupportTicket,
  User,
} from '../../types';
import { api } from '../../api';
import { useLanguage } from '../../i18n/LanguageContext';
import { BIR_ALI_NEIGHBORHOODS } from '../../data/neighborhoods';
import { playNotificationChime } from '../../utils/sound';
import { NotificationDrawer } from '../../components/NotificationDrawer';
import { ToastNotification } from '../../components/ToastNotification';

interface AdminAppProps {
  user: User;
  pathname: string;
  onNavigate: (path: string, replace?: boolean) => void;
  onLogout: () => void;
}

type AdminTab =
  | 'dashboard'
  | 'approvals'
  | 'deliveries'
  | 'customers'
  | 'couriers'
  | 'restaurants'
  | 'finance'
  | 'reports'
  | 'settings';

export const AdminApp: React.FC<AdminAppProps> = ({
  user,
  pathname,
  onNavigate,
  onLogout,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTab: AdminTab = pathname.startsWith('/admin/approvals')
    ? 'approvals'
    : pathname.startsWith('/admin/deliveries')
    ? 'deliveries'
    : pathname.startsWith('/admin/customers')
    ? 'customers'
    : pathname.startsWith('/admin/couriers')
    ? 'couriers'
    : pathname.startsWith('/admin/restaurants')
    ? 'restaurants'
    : pathname.startsWith('/admin/finance')
    ? 'finance'
    : pathname.startsWith('/admin/reports')
    ? 'reports'
    : pathname.startsWith('/admin/settings')
    ? 'settings'
    : 'dashboard';

  const [stats, setStats] = useState<any>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payouts, setPayouts] = useState<PayoutRecord[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add store modal/inline form
  const [showAddStore, setShowAddStore] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [storeType, setStoreType] = useState<StoreType>('restaurant');
  const [storeNeighborhood, setStoreNeighborhood] = useState<string>(BIR_ALI_NEIGHBORHOODS[0]);
  const [storePhone, setStorePhone] = useState('');
  const [storeCommission, setStoreCommission] = useState('12');

  // Payout form
  const [payoutRecipientRole, setPayoutRecipientRole] = useState<'delivery' | 'restaurant'>('delivery');
  const [payoutRecipientId, setPayoutRecipientId] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('10');
  const [payoutNote, setPayoutNote] = useState('');

  // Settings form
  const [feeInput, setFeeInput] = useState('1.5');
  const [minOrderInput, setMinOrderInput] = useState('4.0');
  const [commInput, setCommInput] = useState('12');
  const [supportPhoneInput, setSupportPhoneInput] = useState('74123456');
  const [announcementInput, setAnnouncementInput] = useState('');
  const [allowRegInput, setAllowRegInput] = useState(true);

  // Order review & decision modal (replaces browser prompt)
  const [reviewingOrder, setReviewingOrder] = useState<Order | null>(null);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');

  // Inline support reply
  const [replyingTicketId, setReplyingTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Notifications
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastNotif, setToastNotif] = useState<AppNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const knownIds = useRef<Set<string>>(new Set());
  const loadedOnce = useRef(false);

  const loadData = async () => {
    try {
      const [ov, notifs] = await Promise.all([api.getAdminOverview(), api.getNotifications()]);
      setStats(ov.stats);
      setRestaurants(ov.restaurants);
      setUsers(ov.users);
      setOrders(ov.orders);
      setPayouts(ov.payouts);
      setSupportTickets(ov.supportTickets);
      setSettings(ov.settings);
      setNotifications(notifs);

      if (!loadedOnce.current) {
        setFeeInput(String(ov.settings.defaultDeliveryFee));
        setMinOrderInput(String(ov.settings.minOrderAmount));
        setCommInput(String(ov.settings.defaultCommissionRate ?? 12));
        setSupportPhoneInput(ov.settings.supportPhone || '74123456');
        setAnnouncementInput(ov.settings.announcement || '');
        setAllowRegInput(ov.settings.allowNewRegistrations);
        const firstCourier = ov.users.find((u) => u.role === 'delivery');
        if (firstCourier) setPayoutRecipientId(firstCourier.id);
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
      console.error('Admin overview failed:', err);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 4500);
    return () => clearInterval(timer);
  }, [user.id, soundEnabled]);

  const customers = users.filter((u) => u.role === 'customer');
  const couriers = users.filter((u) => u.role === 'delivery');
  const pendingApprovalOrders = orders.filter(
    (o) => o.adminApprovalStatus === 'pending' || o.status === 'pending_admin_approval'
  );
  const filteredApprovalOrders = orders.filter((o) => {
    if (approvalFilter === 'pending') return o.adminApprovalStatus === 'pending' || o.status === 'pending_admin_approval';
    if (approvalFilter === 'approved') return o.adminApprovalStatus === 'approved';
    if (approvalFilter === 'rejected') return o.adminApprovalStatus === 'rejected' || o.status === 'rejected_by_admin';
    return true;
  });

  const openOrderReview = (ord: Order, startInRejectMode = false) => {
    setReviewingOrder(ord);
    setRejectMode(startInRejectMode);
    setRejectReasonInput('');
    setErrorMsg(null);
  };

  const handleApproveOrder = async (orderId: string) => {
    if (actionLoadingId) return;
    setActionLoadingId(orderId);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await api.approveOrderAdmin(orderId);
      setNotice(res.message);
      setReviewingOrder(null);
      setRejectMode(false);
      await loadData();
    } catch (err: any) {
      setErrorMsg((lang === 'fr' && err?.errorFr) || err?.message || 'Error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmRejectOrder = async (orderId: string) => {
    if (actionLoadingId) return;
    const cleanReason = rejectReasonInput.trim();
    if (cleanReason.length < 3) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى كتابة سبب واضح لرفض الطلب (3 أحرف على الأقل)'
          : 'Veuillez saisir un motif de refus (3 caractères minimum).'
      );
      return;
    }
    setActionLoadingId(orderId);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await api.rejectOrderAdmin(orderId, cleanReason);
      setNotice(res.message);
      setReviewingOrder(null);
      setRejectMode(false);
      setRejectReasonInput('');
      await loadData();
    } catch (err: any) {
      setErrorMsg((lang === 'fr' && err?.errorFr) || err?.message || 'Error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAssignCourier = async (orderId: string, courierId: string) => {
    if (!courierId) return;
    setErrorMsg(null);
    try {
      const res = await api.assignCourierAdmin(orderId, courierId);
      setNotice(res.message);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error');
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await api.createRestaurantAdmin({
        name: storeName,
        storeType,
        neighborhood: storeNeighborhood,
        location: storeNeighborhood,
        phone: storePhone,
        commissionRate: Number(storeCommission) || 12,
      });
      setNotice(res.message);
      setStoreName('');
      setStorePhone('');
      setShowAddStore(false);
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error');
    }
  };

  const handleCreatePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutRecipientId) return;
    setErrorMsg(null);
    try {
      const res = await api.createPayoutAdmin({
        recipientId: payoutRecipientId,
        recipientRole: payoutRecipientRole,
        amount: Number(payoutAmount) || 0,
        note: payoutNote || (lang === 'ar' ? 'تسوية مالية' : 'Règlement'),
      });
      setNotice(res.message);
      setPayoutNote('');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await api.updateAdminSettings({
        defaultDeliveryFee: Number(feeInput),
        minOrderAmount: Number(minOrderInput),
        defaultCommissionRate: Number(commInput),
        supportPhone: supportPhoneInput,
        announcement: announcementInput,
        allowNewRegistrations: allowRegInput,
      });
      setSettings(res.settings);
      setNotice(res.message);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error');
    }
  };

  const navItems: { id: AdminTab; path: string; ar: string; fr: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'dashboard', path: '/admin', ar: 'لوحة الإدارة العامة', fr: 'Vue globale', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'approvals', path: '/admin/approvals', ar: 'اعتماد ورفض الطلبات', fr: 'Approbation commandes', icon: <CheckSquare className="w-4 h-4" />, badge: pendingApprovalOrders.length },
    { id: 'deliveries', path: '/admin/deliveries', ar: 'إدارة التوصيل والأسطول', fr: 'Gestion livraisons', icon: <Truck className="w-4 h-4" /> },
    { id: 'restaurants', path: '/admin/restaurants', ar: 'إدارة المطاعم والمتاجر', fr: 'Commerces & Restos', icon: <Store className="w-4 h-4" /> },
    { id: 'couriers', path: '/admin/couriers', ar: 'إدارة عمّال التوصيل', fr: 'Gestion livreurs', icon: <Bike className="w-4 h-4" /> },
    { id: 'customers', path: '/admin/customers', ar: 'إدارة الزبائن', fr: 'Gestion clients', icon: <Users className="w-4 h-4" /> },
    { id: 'finance', path: '/admin/finance', ar: 'المدفوعات والعمولات', fr: 'Paiements & Commissions', icon: <Wallet className="w-4 h-4" /> },
    { id: 'reports', path: '/admin/reports', ar: 'التقارير والدعم', fr: 'Rapports & Support', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', path: '/admin/settings', ar: 'إعدادات المنصة', fr: 'Paramètres', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex">
      {/* Executive Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 z-40 w-64 bg-[#0B1120] text-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : 'rtl:translate-x-full ltr:-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-black text-white leading-none">
                {lang === 'ar' ? 'إدارة كولني' : 'Koulni Admin'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">{t.citySfax}</div>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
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
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {item.icon}
                <span>{lang === 'ar' ? item.ar : item.fr}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-mono font-black tabular-nums">
                  {item.badge}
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

      {/* Workspace Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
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
              {lang === 'ar' ? 'برج المراقبة الإداري — بئر علي بن خليفة' : 'Tour de contrôle Koulni — Bir Ali Ben Khalifa'}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1 whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-blue-600" />
              <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotifOpen(true)}
              className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Bell className="w-4 h-4" />
              {notifications.filter((n) => !n.isRead).length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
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

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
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

          {currentTab === 'dashboard' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">
                    {lang === 'ar' ? 'بانتظار الاعتماد' : 'Attente approbation'}
                  </div>
                  <div className="text-2xl font-black text-amber-600 font-mono tabular-nums mt-1">
                    {stats.pendingApprovalOrders}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">
                    {lang === 'ar' ? 'توصيلات نشطة' : 'Livraisons actives'}
                  </div>
                  <div className="text-2xl font-black text-blue-600 font-mono tabular-nums mt-1">
                    {stats.activeDeliveries}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">
                    {lang === 'ar' ? 'إجمالي المبيعات' : 'Volume total'}
                  </div>
                  <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
                    {stats.totalRevenue.toFixed(3)} <span className="text-xs">{t.currency}</span>
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">
                    {lang === 'ar' ? 'عمولات المنصة' : 'Commissions plateforme'}
                  </div>
                  <div className="text-2xl font-black text-emerald-700 font-mono tabular-nums mt-1">
                    {stats.platformCommissions.toFixed(3)} <span className="text-xs">{t.currency}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                  <span className="font-bold text-slate-600">{lang === 'ar' ? 'الزبائن المسجلون' : 'Clients'}</span>
                  <strong className="text-lg font-mono tabular-nums">{stats.totalCustomers}</strong>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                  <span className="font-bold text-slate-600">{lang === 'ar' ? 'عمّال التوصيل' : 'Livreurs'}</span>
                  <strong className="text-lg font-mono tabular-nums">{stats.totalCouriers}</strong>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
                  <span className="font-bold text-slate-600">{lang === 'ar' ? 'المتاجر الشريكة' : 'Commerces'}</span>
                  <strong className="text-lg font-mono tabular-nums">{stats.totalRestaurants}</strong>
                </div>
              </div>

              {pendingApprovalOrders.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-900">
                      {lang === 'ar' ? 'طلبات عاجلة بانتظار موافقة الإدارة' : 'Commandes en attente d\'approbation'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('/admin/approvals')}
                      className="text-xs font-bold text-blue-600"
                    >
                      {t.viewAll}
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {pendingApprovalOrders.map((ord) => (
                      <div key={ord.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div>
                            <span className="font-mono font-black text-slate-900">{ord.orderNumber}</span>
                            <span className="mx-2 text-slate-400">·</span>
                            <span className="font-bold text-slate-900">{ord.restaurantName}</span>
                            <span className="mx-2 text-slate-400">·</span>
                            <span className="text-slate-700 font-semibold">{ord.customerName}</span>
                            <span className="mx-2 text-slate-400">·</span>
                            <span className="font-mono text-slate-600 dir-ltr">{ord.customerPhone}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {ord.deliveryNeighborhood} — {ord.deliveryAddress} · {ord.items.length}{' '}
                            {lang === 'ar' ? 'منتجات' : 'articles'}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold tabular-nums">{ord.total.toFixed(3)} {t.currency}</span>
                          <button
                            type="button"
                            onClick={() => openOrderReview(ord, false)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'مراجعة التفاصيل' : 'Vérifier'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === ord.id}
                            onClick={() => handleApproveOrder(ord.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold"
                          >
                            {lang === 'ar' ? 'اعتماد وإرسال للمتجر' : 'Approuver'}
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === ord.id}
                            onClick={() => openOrderReview(ord, true)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 font-bold"
                          >
                            {t.rejectOrderBtn}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {currentTab === 'approvals' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-black text-slate-900">
                    {lang === 'ar' ? 'مراجعة واعتماد الطلبات الواردة' : 'Vérification & Approbation des commandes'}
                  </h1>
                  <p className="text-xs text-slate-600">
                    {lang === 'ar'
                      ? 'لا يتم إرسال أي طلب إلى المطعم أو المتجر قبل المراجعة والاعتماد الإداري.'
                      : 'Aucune commande n\'est transmise au commerce avant validation explicite de l\'administration.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl text-xs font-bold">
                  {(
                    [
                      { id: 'pending', ar: `بانتظار القرار (${pendingApprovalOrders.length})`, fr: `En attente (${pendingApprovalOrders.length})` },
                      { id: 'approved', ar: 'المعتمدة', fr: 'Approuvées' },
                      { id: 'rejected', ar: 'المرفوضة', fr: 'Refusées' },
                      { id: 'all', ar: 'الكل', fr: 'Toutes' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setApprovalFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        approvalFilter === tab.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {lang === 'ar' ? tab.ar : tab.fr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">#</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'المتجر' : 'Commerce'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'الزبون والهاتف والعنوان' : 'Client & Adresse'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'المنتجات والإجمالي' : 'Articles & Total'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'الاعتماد الإداري' : 'Statut Admin'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'المراجعة والقرار' : 'Décision'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApprovalOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          {lang === 'ar' ? 'لا توجد طلبات في هذا القسم حالياً' : 'Aucune commande dans cette section.'}
                        </td>
                      </tr>
                    ) : (
                      filteredApprovalOrders.map((ord) => (
                        <tr key={ord.id} className="border-b border-slate-100 last:border-0 align-top">
                          <td className="p-3">
                            <div className="font-mono font-bold tabular-nums text-slate-900">{ord.orderNumber}</div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              {new Date(ord.createdAt).toLocaleTimeString(lang === 'ar' ? 'ar-TN' : 'fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </td>
                          <td className="p-3 font-semibold text-slate-900">{ord.restaurantName}</td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900">{ord.customerName}</div>
                            <div className="text-[11px] font-mono text-slate-700 dir-ltr mt-0.5">{ord.customerPhone}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {ord.deliveryNeighborhood} — {ord.deliveryAddress}
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="font-mono font-bold tabular-nums text-slate-900">
                              {ord.total.toFixed(3)} {t.currency}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {ord.items.map((i) => `${i.quantity}× ${i.name}`).join('، ')}
                            </div>
                          </td>
                          <td className="p-3 font-bold">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[11px] ${
                                ord.adminApprovalStatus === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : ord.adminApprovalStatus === 'rejected'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {ord.adminApprovalStatus === 'approved'
                                ? lang === 'ar'
                                  ? 'معتمد'
                                  : 'Approuvé'
                                : ord.adminApprovalStatus === 'rejected'
                                ? lang === 'ar'
                                  ? 'مرفوض'
                                  : 'Refusé'
                                : lang === 'ar'
                                ? 'بانتظار القرار'
                                : 'En attente'}
                            </span>
                            {ord.adminRejectionReason && (
                              <div className="text-[11px] text-red-600 font-normal mt-1 max-w-xs">
                                {ord.adminRejectionReason}
                              </div>
                            )}
                          </td>
                          <td className="p-3 rtl:text-left ltr:text-right">
                            <div className="inline-flex flex-wrap items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => openOrderReview(ord, false)}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'التفاصيل' : 'Détails'}</span>
                              </button>
                              {ord.adminApprovalStatus === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={actionLoadingId === ord.id}
                                    onClick={() => handleApproveOrder(ord.id)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>{lang === 'ar' ? 'اعتماد' : 'Approuver'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionLoadingId === ord.id}
                                    onClick={() => openOrderReview(ord, true)}
                                    className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50 font-bold inline-flex items-center gap-1"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>{lang === 'ar' ? 'رفض' : 'Refuser'}</span>
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'deliveries' && (
            <div className="space-y-4">
              <h1 className="text-lg font-black text-slate-900">
                {lang === 'ar' ? 'إدارة التوصيل وتوجيه السائقين' : 'Supervision & Assignation des livraisons'}
              </h1>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">#</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'المسار' : 'Trajet'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'الحالة' : 'État'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'عامل التوصيل' : 'Livreur'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'تعيين' : 'Assigner'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders
                      .filter((o) => o.adminApprovalStatus === 'approved')
                      .map((ord) => (
                        <tr key={ord.id} className="border-b border-slate-100 last:border-0">
                          <td className="p-3 font-mono font-bold tabular-nums">{ord.orderNumber}</td>
                          <td className="p-3">
                            <div className="font-bold">{ord.restaurantName}</div>
                            <div className="text-slate-500">→ {ord.deliveryNeighborhood}</div>
                          </td>
                          <td className="p-3 font-mono">{ord.deliveryWorkflowStatus || ord.status}</td>
                          <td className="p-3 font-semibold">{ord.courierName || '—'}</td>
                          <td className="p-3 rtl:text-left ltr:text-right">
                            {ord.status !== 'delivered' && ord.status !== 'cancelled' && (
                              <select
                                value={ord.courierId || ''}
                                onChange={(e) => handleAssignCourier(ord.id, e.target.value)}
                                className="py-1 px-2 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold"
                              >
                                <option value="">{lang === 'ar' ? 'اختر سائقاً' : 'Choisir livreur'}</option>
                                {couriers.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.name} ({c.deliveryStatus || 'available'})
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'restaurants' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-black text-slate-900">
                  {lang === 'ar' ? `المطاعم والمتاجر الشريكة (${restaurants.length})` : `Commerces partenaires (${restaurants.length})`}
                </h1>
                <button
                  type="button"
                  onClick={() => setShowAddStore((s) => !s)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'إضافة متجر شريك' : 'Ajouter un commerce'}</span>
                </button>
              </div>

              {showAddStore && (
                <form onSubmit={handleCreateStore} className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المطعم أو المتجر' : 'Nom du commerce'}
                    className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <select
                    value={storeType}
                    onChange={(e) => setStoreType(e.target.value as StoreType)}
                    className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="restaurant">{lang === 'ar' ? 'مطعم' : 'Restaurant'}</option>
                    <option value="grocery">{lang === 'ar' ? 'بقالة' : 'Épicerie'}</option>
                    <option value="pharmacy">{lang === 'ar' ? 'شبه صيدلية' : 'Pharmacie'}</option>
                    <option value="shop">{lang === 'ar' ? 'متجر' : 'Boutique'}</option>
                  </select>
                  <select
                    value={storeNeighborhood}
                    onChange={(e) => setStoreNeighborhood(e.target.value)}
                    className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {BIR_ALI_NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    required
                    value={storePhone}
                    onChange={(e) => setStorePhone(e.target.value)}
                    placeholder="20123456"
                    className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                  <input
                    type="number"
                    value={storeCommission}
                    onChange={(e) => setStoreCommission(e.target.value)}
                    placeholder={lang === 'ar' ? 'العمولة %' : 'Commission %'}
                    className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                  <button type="submit" className="py-2 px-4 bg-slate-900 text-white rounded-xl font-bold">
                    {lang === 'ar' ? 'حفظ المتجر' : 'Enregistrer'}
                  </button>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'المتجر' : 'Nom'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'النوع' : 'Type'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'الحي' : 'Quartier'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'العمولة' : 'Commission'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'الحالة' : 'Statut'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {restaurants.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100 last:border-0">
                        <td className="p-3 font-bold text-slate-900">{r.name}</td>
                        <td className="p-3 uppercase font-mono text-[11px]">{r.storeType}</td>
                        <td className="p-3 text-slate-600">{r.neighborhood}</td>
                        <td className="p-3 font-mono tabular-nums">{r.commissionRate ?? 12}%</td>
                        <td className="p-3 rtl:text-left ltr:text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.updateRestaurantAdmin(r.id, { isOpen: !r.isOpen });
                              await loadData();
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold ${
                              r.isOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {r.isOpen ? (lang === 'ar' ? 'مفتوح' : 'Ouvert') : lang === 'ar' ? 'مغلق' : 'Fermé'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'couriers' && (
            <div className="space-y-4">
              <h1 className="text-lg font-black text-slate-900">
                {lang === 'ar' ? `أسطول التوصيل (${couriers.length})` : `Flotte livreurs (${couriers.length})`}
              </h1>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.nameLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.phoneLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'التمركز' : 'Zone'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'الحالة' : 'Disponibilité'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'إجراء' : 'Action'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {couriers.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 last:border-0">
                        <td className="p-3 font-bold text-slate-900">{c.name}</td>
                        <td className="p-3 font-mono dir-ltr">{c.phone}</td>
                        <td className="p-3 text-slate-600">{c.neighborhood}</td>
                        <td className="p-3 font-semibold">{c.deliveryStatus || 'available'}</td>
                        <td className="p-3 rtl:text-left ltr:text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.updateUserStatusAdmin(c.id, { isSuspended: !c.isSuspended });
                              await loadData();
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold ${
                              c.isSuspended ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {c.isSuspended ? (lang === 'ar' ? 'معلق — تفعيل' : 'Suspendu') : lang === 'ar' ? 'تعليق' : 'Suspendre'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'customers' && (
            <div className="space-y-4">
              <h1 className="text-lg font-black text-slate-900">
                {lang === 'ar' ? `الزبائن المسجلون (${customers.length})` : `Clients (${customers.length})`}
              </h1>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.nameLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.phoneLabel}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{t.neighborhoodLabel}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'الحساب' : 'Statut'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id} className="border-b border-slate-100 last:border-0">
                        <td className="p-3 font-bold text-slate-900">{c.name}</td>
                        <td className="p-3 font-mono dir-ltr">{c.phone}</td>
                        <td className="p-3 text-slate-600">{c.neighborhood}</td>
                        <td className="p-3 rtl:text-left ltr:text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.updateUserStatusAdmin(c.id, { isSuspended: !c.isSuspended });
                              await loadData();
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold ${
                              c.isSuspended ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {c.isSuspended ? (lang === 'ar' ? 'معلق' : 'Suspendu') : lang === 'ar' ? 'نشط' : 'Actif'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'finance' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{lang === 'ar' ? 'إجمالي المبيعات' : 'Volume total'}</div>
                  <div className="text-xl font-black font-mono tabular-nums mt-1">
                    {stats.totalRevenue.toFixed(3)} {t.currency}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{lang === 'ar' ? 'العمولات المحتسبة' : 'Commissions'}</div>
                  <div className="text-xl font-black text-blue-700 font-mono tabular-nums mt-1">
                    {stats.platformCommissions.toFixed(3)} {t.currency}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4">
                  <div className="text-xs text-slate-500 font-semibold">{lang === 'ar' ? 'معاليم التوصيل' : 'Frais de livraison'}</div>
                  <div className="text-xl font-black text-emerald-700 font-mono tabular-nums mt-1">
                    {stats.deliveryFeesCollected.toFixed(3)} {t.currency}
                  </div>
                </div>
              </div>

              <form onSubmit={handleCreatePayout} className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{lang === 'ar' ? 'الفئة' : 'Type'}</label>
                  <select
                    value={payoutRecipientRole}
                    onChange={(e) => {
                      const role = e.target.value as 'delivery' | 'restaurant';
                      setPayoutRecipientRole(role);
                      setPayoutRecipientId(role === 'delivery' ? couriers[0]?.id || '' : restaurants[0]?.id || '');
                    }}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="delivery">{lang === 'ar' ? 'عامل توصيل' : 'Livreur'}</option>
                    <option value="restaurant">{lang === 'ar' ? 'مطعم / متجر' : 'Commerce'}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{lang === 'ar' ? 'المستفيد' : 'Bénéficiaire'}</label>
                  <select
                    value={payoutRecipientId}
                    onChange={(e) => setPayoutRecipientId(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {payoutRecipientRole === 'delivery'
                      ? couriers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))
                      : restaurants.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{lang === 'ar' ? 'المبلغ (د.ت)' : 'Montant'}</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">{lang === 'ar' ? 'البيان' : 'Note'}</label>
                  <input
                    type="text"
                    value={payoutNote}
                    onChange={(e) => setPayoutNote(e.target.value)}
                    placeholder={lang === 'ar' ? 'تسوية أسبوعية' : 'Versement'}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <button type="submit" className="py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold">
                  {lang === 'ar' ? 'تسجيل دفعة' : 'Enregistrer paiement'}
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'المستفيد' : 'Bénéficiaire'}</th>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'البيان' : 'Note'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'المبلغ' : 'Montant'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map((p) => (
                      <tr key={p.id} className="border-b border-slate-100 last:border-0">
                        <td className="p-3 font-mono tabular-nums text-slate-600">{p.createdAt.slice(0, 10)}</td>
                        <td className="p-3 font-bold text-slate-900">{p.recipientName}</td>
                        <td className="p-3 text-slate-600">{p.note}</td>
                        <td className="p-3 rtl:text-left ltr:text-right font-mono font-bold text-emerald-700 tabular-nums">
                          {p.amount.toFixed(3)} {t.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {currentTab === 'reports' && (
            <div className="space-y-6">
              <h1 className="text-lg font-black text-slate-900">
                {lang === 'ar' ? 'التقارير وتذاكر دعم الزبائن' : 'Rapports statistiques & Support client'}
              </h1>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 text-sm font-black flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  <span>{lang === 'ar' ? 'تذاكر الدعم الواردة' : 'Tickets Support Clients'}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {supportTickets.map((tk) => (
                    <div key={tk.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold">
                          {tk.ticketNumber} · {tk.customerName} ({tk.customerPhone})
                        </span>
                        <span className={tk.status === 'resolved' ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                          {tk.status}
                        </span>
                      </div>
                      <div className="font-bold text-slate-900">{tk.subject}</div>
                      <p className="text-slate-600">{tk.message}</p>
                      {tk.adminReply && (
                        <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700">
                          <strong>{lang === 'ar' ? 'رد الإدارة السابق: ' : 'Réponse : '}</strong>
                          {tk.adminReply}
                        </div>
                      )}
                      {replyingTicketId === tk.id ? (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={lang === 'ar' ? 'اكتب رد الإدارة للزبون...' : 'Écrire votre réponse...'}
                            className="flex-1 min-w-48 py-1.5 px-3 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!replyText.trim()) return;
                              await api.replySupportAdmin(tk.id, { status: 'resolved', adminReply: replyText.trim() });
                              setReplyingTicketId(null);
                              setReplyText('');
                              await loadData();
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                          >
                            {lang === 'ar' ? 'إرسال وإغلاق' : 'Envoyer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyingTicketId(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 font-bold"
                          >
                            {t.cancel}
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingTicketId(tk.id);
                              setReplyText(tk.adminReply || '');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold"
                          >
                            {lang === 'ar' ? 'الرد وإغلاق التذكرة' : 'Répondre & Résoudre'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentTab === 'settings' && settings && (
            <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-2xl p-6 max-w-xl space-y-4 text-xs">
              <h1 className="text-base font-black text-slate-900">
                {lang === 'ar' ? 'إعدادات منصة كولني العامة' : 'Paramètres globaux de la plateforme'}
              </h1>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'معلوم التوصيل الافتراضي' : 'Livraison défaut'}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={feeInput}
                    onChange={(e) => setFeeInput(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'الحد الأدنى للطلب' : 'Min commande'}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={minOrderInput}
                    onChange={(e) => setMinOrderInput(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'نسبة العمولة %' : 'Commission %'}
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={commInput}
                    onChange={(e) => setCommInput(e.target.value)}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'هاتف خدمة الدعم' : 'Téléphone support'}
                </label>
                <input
                  type="text"
                  value={supportPhoneInput}
                  onChange={(e) => setSupportPhoneInput(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'شريط الإعلان العام للزبائن' : 'Annonce plateforme'}
                </label>
                <input
                  type="text"
                  value={announcementInput}
                  onChange={(e) => setAnnouncementInput(e.target.value)}
                  className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={allowRegInput}
                  onChange={(e) => setAllowRegInput(e.target.checked)}
                />
                <span>{lang === 'ar' ? 'السماح بتسجيل حسابات جديدة' : 'Autoriser les nouvelles inscriptions'}</span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button type="submit" className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold">
                  {t.saveChanges}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await api.resetDemo();
                    setNotice(res.message);
                    await loadData();
                  }}
                  className="px-4 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 font-bold"
                >
                  {lang === 'ar' ? 'إعادة ضبط البيانات التجريبية' : 'Réinitialiser démo'}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Complete Order Review & Decision Modal */}
      {reviewingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-base">
                    {lang === 'ar' ? 'مراجعة تفاصيل الطلب' : 'Vérification complète de la commande'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 font-mono text-xs font-bold tabular-nums">
                    {reviewingOrder.orderNumber}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 mt-1 flex items-center gap-1.5 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(reviewingOrder.createdAt).toLocaleString(lang === 'ar' ? 'ar-TN' : 'fr-FR')}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewingOrder(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {/* Customer Complete Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-[11px] font-black uppercase text-slate-500">
                    {lang === 'ar' ? 'معلومات الزبون الكاملة' : 'Informations client'}
                  </div>
                  <div className="font-black text-sm text-slate-900">{reviewingOrder.customerName}</div>
                  <div className="flex items-center gap-1.5 font-mono font-bold text-slate-800 dir-ltr">
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    <span>+216 {reviewingOrder.customerPhone}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>{reviewingOrder.deliveryNeighborhood}</strong> — {reviewingOrder.deliveryAddress}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-[11px] font-black uppercase text-slate-500">
                    {lang === 'ar' ? 'المتجر والدفع' : 'Commerce & Paiement'}
                  </div>
                  <div className="font-black text-sm text-slate-900">{reviewingOrder.restaurantName}</div>
                  <div className="text-slate-700">
                    <strong>{lang === 'ar' ? 'طريقة الدفع: ' : 'Paiement : '}</strong>
                    {t.cashPayment} ({reviewingOrder.paymentMethod})
                  </div>
                  <div>
                    <strong>{lang === 'ar' ? 'حالة الاعتماد: ' : 'Validation : '}</strong>
                    <span
                      className={
                        reviewingOrder.adminApprovalStatus === 'approved'
                          ? 'text-emerald-700 font-bold'
                          : reviewingOrder.adminApprovalStatus === 'rejected'
                          ? 'text-red-700 font-bold'
                          : 'text-amber-700 font-bold'
                      }
                    >
                      {reviewingOrder.adminApprovalStatus} ({reviewingOrder.status})
                    </span>
                  </div>
                </div>
              </div>

              {/* Customer Instructions / Notes */}
              {reviewingOrder.customerNotes && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-950 flex items-start gap-2">
                  <FileText className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block">{lang === 'ar' ? 'ملاحظات الزبون:' : 'Instructions client :'}</strong>
                    <span>{reviewingOrder.customerNotes}</span>
                  </div>
                </div>
              )}

              {/* Ordered Products Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 font-black text-slate-800">
                  {lang === 'ar' ? 'المنتجات والكميات المطلوبة' : 'Articles commandés'}
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-slate-50/50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="p-3 rtl:text-right ltr:text-left">{lang === 'ar' ? 'المنتج' : 'Article'}</th>
                      <th className="p-3 text-center">{lang === 'ar' ? 'الكمية' : 'Qté'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'سعر الوحدة' : 'P.U'}</th>
                      <th className="p-3 rtl:text-left ltr:text-right">{lang === 'ar' ? 'المجموع' : 'Sous-total'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviewingOrder.items.map((it, idx) => (
                      <tr key={idx} className="border-b border-slate-100 last:border-0">
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{it.name}</div>
                          {it.notes && <div className="text-[11px] text-amber-700">{it.notes}</div>}
                        </td>
                        <td className="p-3 text-center font-mono font-bold tabular-nums">{it.quantity}</td>
                        <td className="p-3 rtl:text-left ltr:text-right font-mono tabular-nums">
                          {it.price.toFixed(3)} {t.currency}
                        </td>
                        <td className="p-3 rtl:text-left ltr:text-right font-mono font-bold tabular-nums">
                          {(it.price * it.quantity).toFixed(3)} {t.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-1.5">
                  <div className="flex justify-between text-slate-600">
                    <span>{t.subtotalLabel}</span>
                    <span className="font-mono font-bold tabular-nums">
                      {reviewingOrder.subtotal.toFixed(3)} {t.currency}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>{t.deliveryFeeLabel}</span>
                    <span className="font-mono font-bold tabular-nums">
                      {reviewingOrder.deliveryFee.toFixed(3)} {t.currency}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                    <span>{t.totalLabel}</span>
                    <span className="font-mono text-blue-700 tabular-nums">
                      {reviewingOrder.total.toFixed(3)} {t.currency}
                    </span>
                  </div>
                </div>
              </div>

              {/* Rejection Reason Display (if already rejected) */}
              {reviewingOrder.adminRejectionReason && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-800">
                  <strong>{lang === 'ar' ? 'سبب الرفض المسجل: ' : 'Motif de refus enregistré : '}</strong>
                  {reviewingOrder.adminRejectionReason}
                </div>
              )}

              {/* Audit History */}
              <div className="border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="font-black text-slate-800">
                  {lang === 'ar' ? 'سجل الحالات والإجراءات الإدارية' : 'Historique complet & audit'}
                </div>
                <div className="space-y-1.5">
                  {(reviewingOrder.adminActionHistory && reviewingOrder.adminActionHistory.length > 0
                    ? reviewingOrder.adminActionHistory
                    : reviewingOrder.statusHistory.map((s) => ({
                        action: s.status,
                        actorName: s.actorRole || 'system',
                        time: s.time,
                        note: s.note,
                        reason: undefined,
                      }))
                  ).map((entry, idx) => (
                    <div key={idx} className="text-[11px] flex flex-wrap items-center justify-between gap-2 py-1 border-b border-slate-100 last:border-0">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{entry.action}</span>
                        <span className="mx-1.5 text-slate-400">·</span>
                        <span className="font-semibold text-slate-700">{entry.actorName}</span>
                        {(entry.reason || entry.note) && (
                          <span className="text-slate-600 mx-1.5">— {entry.reason || entry.note}</span>
                        )}
                      </div>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {new Date(entry.time).toLocaleString(lang === 'ar' ? 'ar-TN' : 'fr-FR')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reject Reason Input (when pending & rejectMode active) */}
              {reviewingOrder.adminApprovalStatus === 'pending' && rejectMode && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-2.5">
                  <label className="block font-black text-red-900">
                    {lang === 'ar'
                      ? 'سبب رفض الطلب (إجباري — سيظهر للزبون ولن يُرسل الطلب للمتجر):'
                      : 'Motif du refus (obligatoire — transmis au client, commande non envoyée au commerce) :'}
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReasonInput}
                    onChange={(e) => setRejectReasonInput(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'مثال: رقم الهاتف غير مشغل / العنوان غير واضح / خارج نطاق التوصيل...'
                        : 'Ex : Numéro injoignable, adresse incomplète...'
                    }
                    className="w-full p-2.5 bg-white border border-red-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20"
                  />
                </div>
              )}
            </div>

            {/* Modal Footer Decision Buttons */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setReviewingOrder(null);
                  setRejectMode(false);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold"
              >
                {lang === 'ar' ? 'إغلاق' : 'Fermer'}
              </button>

              {reviewingOrder.adminApprovalStatus === 'pending' && (
                <div className="flex flex-wrap items-center gap-2">
                  {rejectMode ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setRejectMode(false)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold"
                      >
                        {t.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={actionLoadingId === reviewingOrder.id || rejectReasonInput.trim().length < 3}
                        onClick={() => handleConfirmRejectOrder(reviewingOrder.id)}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold"
                      >
                        {lang === 'ar' ? 'تأكيد الرفض وإبلاغ الزبون' : 'Confirmer le refus'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={actionLoadingId === reviewingOrder.id}
                        onClick={() => setRejectMode(true)}
                        className="px-4 py-2 rounded-xl border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'رفض الطلب' : 'Refuser'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={actionLoadingId === reviewingOrder.id}
                        onClick={() => handleApproveOrder(reviewingOrder.id)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'اعتماد وإرسال للمتجر' : 'Approuver et envoyer au commerce'}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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

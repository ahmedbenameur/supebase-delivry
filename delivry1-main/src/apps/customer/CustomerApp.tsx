import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  ShoppingBag,
  Bell,
  Languages,
  LogOut,
  User as UserIcon,
  MapPin,
  HelpCircle,
  Package,
  Store,
  Utensils,
  ShoppingBasket,
  Pill,
  Gift,
  Plus,
  Trash2,
  CheckCircle2,
  Send,
  Star,
  Clock,
  ChevronLeft,
  Home,
} from 'lucide-react';
import {
  AppNotification,
  AppSettings,
  Category,
  CustomerAddress,
  MenuItem,
  Order,
  OrderItem,
  Restaurant,
  StoreType,
  SupportTicket,
  User,
} from '../../types';
import { api } from '../../api';
import { useLanguage } from '../../i18n/LanguageContext';
import { BIR_ALI_NEIGHBORHOODS } from '../../data/neighborhoods';
import { playNotificationChime } from '../../utils/sound';
import { DishCard } from '../../components/DishCard';
import { CartDrawer } from '../../components/CartDrawer';
import { OrderTrackingModal } from '../../components/OrderTrackingModal';
import { NotificationDrawer } from '../../components/NotificationDrawer';
import { ToastNotification } from '../../components/ToastNotification';
import { ActiveOrderBanner } from '../../components/ActiveOrderBanner';
import { RestaurantDetail } from '../../components/RestaurantDetail';

interface CustomerAppProps {
  user: User | null;
  pathname: string;
  onNavigate: (path: string, replace?: boolean) => void;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
}

type CustomerPage = 'home' | 'orders' | 'profile' | 'support';

export const CustomerApp: React.FC<CustomerAppProps> = ({
  user,
  pathname,
  onNavigate,
  onUserUpdated,
  onLogout,
}) => {
  const { t, lang, toggleLang } = useLanguage();

  const currentPage: CustomerPage = pathname.startsWith('/customer/orders')
    ? 'orders'
    : pathname.startsWith('/customer/profile')
    ? 'profile'
    : pathname.startsWith('/customer/support')
    ? 'support'
    : 'home';

  // Storefront Data
  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [selectedStoreType, setSelectedStoreType] = useState<StoreType | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<Restaurant | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Cart State
  const [cartItems, setCartItems] = useState<(OrderItem & { restaurantId: string; image?: string })[]>(() => {
    try {
      const saved = localStorage.getItem('koulni_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Orders & Tracking
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [orderSubmittedNotice, setOrderSubmittedNotice] = useState<{
    orderNumber: string;
    message: string;
  } | null>(null);

  // Profile & Addresses
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [newAddrLabel, setNewAddrLabel] = useState('');
  const [newAddrNeighborhood, setNewAddrNeighborhood] = useState<string>(BIR_ALI_NEIGHBORHOODS[0]);
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  // Support Tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketCategory, setTicketCategory] = useState<'order' | 'delivery' | 'payment' | 'other'>('order');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketOrderId, setTicketOrderId] = useState('');
  const [ticketNotice, setTicketNotice] = useState<string | null>(null);

  // Notifications
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastNotif, setToastNotif] = useState<AppNotification | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const knownNotifIds = useRef<Set<string>>(new Set());
  const notifsLoaded = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem('koulni_cart', JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const [cats, rests, items, sett] = await Promise.all([
          api.getCategories(),
          api.getRestaurants(),
          api.getMenuItems(),
          api.getSettings(),
        ]);
        setCategories(cats);
        setRestaurants(rests);
        setMenuItems(items);
        setSettings(sett);
      } catch (err) {
        console.error('Error loading storefront:', err);
      }
    };
    loadCatalog();
  }, []);

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      setActiveOrder(null);
      setAddresses([]);
      setTickets([]);
      setNotifications([]);
      knownNotifIds.current.clear();
      notifsLoaded.current = false;
      return;
    }

    setProfileName(user.name);
    setProfilePhone(user.phone);

    const loadUserScoped = async () => {
      try {
        const [ordersData, addrData, ticketData, notifData] = await Promise.all([
          api.getMyOrders(),
          api.getCustomerAddresses(),
          api.getSupportTickets(),
          api.getNotifications(),
        ]);
        setMyOrders(ordersData);
        const active = ordersData.find((o) =>
          ['pending_admin_approval', 'approved_by_admin', 'pending', 'accepted', 'preparing', 'delivering'].includes(o.status)
        );
        setActiveOrder(active || null);
        setAddresses(addrData);
        setTickets(ticketData);
        setNotifications(notifData);
        if (!notifsLoaded.current) {
          notifData.forEach((n) => knownNotifIds.current.add(n.id));
          notifsLoaded.current = true;
        }
      } catch {
        // silent
      }
    };

    loadUserScoped();
    const timer = setInterval(async () => {
      try {
        const [ordersData, notifData] = await Promise.all([api.getMyOrders(), api.getNotifications()]);
        setMyOrders(ordersData);
        const active = ordersData.find((o) =>
          ['pending_admin_approval', 'approved_by_admin', 'pending', 'accepted', 'preparing', 'delivering'].includes(o.status)
        );
        setActiveOrder(active || null);
        setNotifications(notifData);

        const fresh = notifData.find((n) => !knownNotifIds.current.has(n.id) && !n.isRead);
        notifData.forEach((n) => knownNotifIds.current.add(n.id));
        if (fresh) {
          if (soundEnabled) playNotificationChime();
          setToastNotif(fresh);
        }
      } catch {
        // silent
      }
    }, 4500);

    return () => clearInterval(timer);
  }, [user, soundEnabled]);

  const handleAddToCart = (item: MenuItem, notes?: string) => {
    setCartItems((prev) => {
      if (prev.length > 0 && prev[0].restaurantId !== item.restaurantId) {
        return [
          {
            menuItemId: item.id,
            name: item.name,
            price: item.price,
            quantity: 1,
            notes,
            restaurantId: item.restaurantId,
            image: item.image,
          },
        ];
      }
      const idx = prev.findIndex((i) => i.menuItemId === item.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1, notes: notes || copy[idx].notes };
        return copy;
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          notes,
          restaurantId: item.restaurantId,
          image: item.image,
        },
      ];
    });
  };

  const handleUpdateCartQuantity = (menuItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((it) => (it.menuItemId === menuItemId ? { ...it, quantity: it.quantity + delta } : it))
        .filter((it) => it.quantity > 0)
    );
  };

  const handleCheckout = async (details: {
    restaurantId: string;
    customerName: string;
    deliveryNeighborhood: string;
    deliveryAddress: string;
    customerNotes: string;
    customerPhone: string;
    paymentMethod: 'cash_on_delivery';
    clientSubmissionId: string;
  }) => {
    if (!user) {
      setIsCartOpen(false);
      onNavigate('/customer/login');
      return;
    }
    const res = await api.createOrder({
      restaurantId: details.restaurantId,
      items: cartItems.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity, notes: i.notes })),
      customerName: details.customerName,
      deliveryNeighborhood: details.deliveryNeighborhood,
      deliveryAddress: details.deliveryAddress,
      customerNotes: details.customerNotes,
      customerPhone: details.customerPhone,
      paymentMethod: details.paymentMethod,
      clientSubmissionId: details.clientSubmissionId,
    });
    setCartItems([]);
    setActiveOrder(res.order);
    setMyOrders((prev) => [res.order, ...prev.filter((o) => o.id !== res.order.id)]);
    setOrderSubmittedNotice({
      orderNumber: res.order.orderNumber,
      message: res.message || 'Your order has been submitted and is waiting for administration approval.',
    });
    setTrackingOrderId(res.order.id);
    setIsTrackingOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSavedMsg(null);
    const res = await api.updateProfile({ name: profileName, phone: profilePhone });
    onUserUpdated(res.user);
    setProfileSavedMsg(lang === 'ar' ? 'تم حفظ معلوماتك الشخصية بنجاح' : 'Profil mis à jour avec succès');
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrLabel.trim() || !newAddrStreet.trim()) return;
    const res = await api.addCustomerAddress({
      label: newAddrLabel,
      neighborhood: newAddrNeighborhood,
      address: newAddrStreet,
      isDefault: addresses.length === 0,
    });
    setAddresses(res.addresses);
    onUserUpdated(res.user);
    setNewAddrLabel('');
    setNewAddrStreet('');
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    const res = await api.createSupportTicket({
      category: ticketCategory,
      subject: ticketSubject,
      message: ticketMessage,
      orderId: ticketOrderId || undefined,
    });
    setTickets((prev) => [res.ticket, ...prev]);
    setTicketSubject('');
    setTicketMessage('');
    setTicketOrderId('');
    setTicketNotice(
      lang === 'ar' ? 'تم إرسال رسالتك لفريق الدعم بنجاح' : 'Votre demande de support a été envoyée.'
    );
  };

  const filteredStores = useMemo(() => {
    return restaurants.filter((r) => {
      const matchType = selectedStoreType === 'all' ? true : r.storeType === selectedStoreType;
      const matchCat = selectedCategory ? r.categoryIds.includes(selectedCategory) : true;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch = q
        ? r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.neighborhood.toLowerCase().includes(q)
        : true;
      return matchType && matchCat && matchSearch;
    });
  }, [restaurants, selectedStoreType, selectedCategory, searchQuery]);

  const filteredProducts = useMemo(() => {
    const storeIds = new Set(
      restaurants.filter((r) => (selectedStoreType === 'all' ? true : r.storeType === selectedStoreType)).map((r) => r.id)
    );
    return menuItems.filter((m) => {
      if (!storeIds.has(m.restaurantId)) return false;
      if (selectedCategory && m.categoryId !== selectedCategory) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        return (
          m.name.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.restaurantName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, restaurants, selectedStoreType, selectedCategory, searchQuery]);

  const storeTypeMeta: Record<StoreType, { ar: string; fr: string; icon: React.ReactNode }> = {
    restaurant: { ar: 'مطاعم', fr: 'Restaurants', icon: <Utensils className="w-3.5 h-3.5" /> },
    grocery: { ar: 'بقالة', fr: 'Épicerie', icon: <ShoppingBasket className="w-3.5 h-3.5" /> },
    pharmacy: { ar: 'صيدلية', fr: 'Pharmacie', icon: <Pill className="w-3.5 h-3.5" /> },
    shop: { ar: 'متاجر', fr: 'Boutiques', icon: <Gift className="w-3.5 h-3.5" /> },
  };

  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of cartItems) {
      map[it.menuItemId] = (map[it.menuItemId] || 0) + it.quantity;
    }
    return map;
  }, [cartItems]);

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const activeCartStore = useMemo(
    () => (cartItems.length > 0 ? restaurants.find((r) => r.id === cartItems[0].restaurantId) : undefined),
    [cartItems, restaurants]
  );
  const cartDeliveryFee = activeCartStore?.deliveryFee || settings?.defaultDeliveryFee || 1.5;
  const cartTotal = cartItems.length > 0 ? cartSubtotal + cartDeliveryFee : 0;
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;

  const [brokenStoreImages, setBrokenStoreImages] = useState<Record<string, boolean>>({});

  const gotoProtected = (path: string) => {
    setSelectedStore(null);
    if (!user) {
      onNavigate('/customer/login');
      return;
    }
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-stone-900 flex flex-col overflow-x-clip">
      {/* Top Bar Contract: Compact 3-zone header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-13 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Start: Brand Identity */}
          <button
            type="button"
            onClick={() => {
              setSelectedStore(null);
              onNavigate('/customer');
            }}
            className="flex items-center gap-2 shrink-0 cursor-pointer min-h-[40px]"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-black text-sm sm:text-base shrink-0">
              {lang === 'ar' ? 'ك' : 'K'}
            </div>
            <div className="rtl:text-right ltr:text-left">
              <div className="font-black text-stone-900 text-sm leading-none whitespace-nowrap">
                {t.appName}
              </div>
              <div className="hidden sm:block text-[11px] text-stone-500 mt-0.5 whitespace-nowrap">
                {t.citySfax}
              </div>
            </div>
          </button>

          {/* Center: Desktop Customer Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setSelectedStore(null);
                onNavigate('/customer');
              }}
              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                currentPage === 'home' ? 'bg-orange-50 text-orange-700' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'المتاجر والمنتجات' : 'Boutiques & Menu'}</span>
            </button>

            <button
              type="button"
              onClick={() => gotoProtected('/customer/orders')}
              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                currentPage === 'orders' ? 'bg-orange-50 text-orange-700' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'طلباتي وتتبعها' : 'Mes commandes'}</span>
            </button>

            <button
              type="button"
              onClick={() => gotoProtected('/customer/profile')}
              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                currentPage === 'profile' ? 'bg-orange-50 text-orange-700' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'حسابي وعناويني' : 'Profil & Adresses'}</span>
            </button>

            <button
              type="button"
              onClick={() => gotoProtected('/customer/support')}
              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
                currentPage === 'support' ? 'bg-orange-50 text-orange-700' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'الدعم والمساعدة' : 'Support'}</span>
            </button>
          </nav>

          {/* End: Customer Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="min-h-[38px] sm:min-h-[40px] px-2.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-orange-600 shrink-0" />
              <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => setIsNotifOpen(true)}
                className="relative min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-50 shrink-0 cursor-pointer"
                title={t.notificationsTitle}
                aria-label={t.notificationsTitle}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifs}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={lang === 'ar' ? 'السلة' : 'Panier'}
              className="relative min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'السلة' : 'Panier'}</span>
              {cartCount > 0 && (
                <span className="bg-white text-orange-700 rounded px-1.5 py-0.2 text-[10px] font-black tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={onLogout}
                className="min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:text-red-600 hover:bg-red-50 shrink-0 cursor-pointer"
                title={t.logout}
                aria-label={t.logout}
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/customer/login')}
                className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-800 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.login}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content (Extra bottom padding on mobile so sticky bar + bottom nav never hide cards) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-36 md:pb-24 space-y-4 sm:space-y-6">
        {orderSubmittedNotice && (
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-black text-amber-950">
                  {orderSubmittedNotice.message}{' '}
                  <span className="font-mono text-orange-700">({orderSubmittedNotice.orderNumber})</span>
                </div>
                <div className="text-amber-800 font-medium">
                  {lang === 'ar'
                    ? 'تم إرسال طلبك بنجاح وهو الآن بانتظار موافقة الإدارة قبل تحويله إلى المتجر.'
                    : 'Votre commande a été soumise et attend la validation de l\'administration.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOrderSubmittedNotice(null)}
              className="text-xs font-bold text-amber-800 hover:text-amber-950 shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {currentPage === 'orders' ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-black text-stone-900">
                  {lang === 'ar' ? 'طلباتي وتتبع التوصيل' : 'Mes commandes & suivi'}
                </h1>
                <p className="text-xs text-stone-600 mt-0.5">
                  {lang === 'ar'
                    ? 'متابعة حالة طلباتك من الاعتماد الإداري حتى الوصول لباب المنزل'
                    : 'Suivez chaque commande en direct de la validation à la livraison'}
                </p>
              </div>
            </div>

            {myOrders.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center">
                <Package className="w-10 h-10 text-stone-400 mx-auto mb-3" />
                <p className="text-sm font-bold text-stone-800">{t.noPastOrders}</p>
                <button
                  type="button"
                  onClick={() => onNavigate('/customer')}
                  className="mt-4 px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold"
                >
                  {t.browseFoodNow}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myOrders.map((ord) => {
                  const statusLabel =
                    ord.status === 'pending_admin_approval' || ord.adminApprovalStatus === 'pending'
                      ? lang === 'ar'
                        ? 'بانتظار اعتماد الإدارة'
                        : 'Attente validation admin'
                      : ord.status === 'approved_by_admin'
                      ? lang === 'ar'
                        ? 'معتمد وأرسل للمتجر'
                        : 'Approuvée par admin'
                      : ord.status === 'rejected_by_admin'
                      ? lang === 'ar'
                        ? 'مرفوض من الإدارة'
                        : 'Refusée par admin'
                      : ord.status === 'accepted'
                      ? lang === 'ar'
                        ? 'قبلها المتجر'
                        : 'Acceptée commerce'
                      : ord.status === 'preparing'
                      ? lang === 'ar'
                        ? 'قيد التحضير'
                        : 'En préparation'
                      : ord.status === 'delivering'
                      ? lang === 'ar'
                        ? 'في الطريق'
                        : 'En livraison'
                      : ord.status === 'delivered'
                      ? lang === 'ar'
                        ? 'تم التوصيل'
                        : 'Livrée'
                      : lang === 'ar'
                      ? 'ملغي'
                      : 'Annulée';

                  const statusColor =
                    ord.status === 'rejected_by_admin' || ord.status === 'cancelled'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : ord.status === 'pending_admin_approval' || ord.adminApprovalStatus === 'pending'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : ord.status === 'delivered'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-orange-50 text-orange-700 border-orange-200';

                  return (
                    <div
                      key={ord.id}
                      className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono font-black text-sm text-stone-900 tabular-nums">
                              {ord.orderNumber}
                            </span>
                            <span className="text-stone-400">·</span>
                            <span className="text-xs font-bold text-stone-700 truncate">{ord.restaurantName}</span>
                          </div>
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${statusColor}`}>
                            {statusLabel}
                          </span>
                        </div>

                        <div className="mt-3 space-y-1 text-xs text-stone-600">
                          {ord.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between">
                              <span>
                                {it.quantity}× {it.name}
                              </span>
                              <span className="font-mono tabular-nums">{(it.price * it.quantity).toFixed(3)} {t.currency}</span>
                            </div>
                          ))}
                        </div>

                        {(ord.status === 'pending_admin_approval' || ord.adminApprovalStatus === 'pending') && (
                          <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-semibold text-amber-900">
                            Your order has been submitted and is waiting for administration approval.
                          </div>
                        )}

                        {ord.status === 'rejected_by_admin' && ord.adminRejectionReason && (
                          <div className="mt-3 p-2.5 bg-red-50 border border-red-200 rounded-xl text-[11px] font-semibold text-red-700">
                            <strong>{lang === 'ar' ? 'سبب الرفض: ' : 'Motif du refus : '}</strong>
                            {ord.adminRejectionReason}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                        <div className="text-xs font-bold text-stone-900 font-mono tabular-nums">
                          {ord.total.toFixed(3)} {t.currency}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setTrackingOrderId(ord.id);
                            setIsTrackingOpen(true);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold"
                        >
                          {t.trackLiveBtn}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : currentPage === 'profile' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Info */}
            <section className="bg-white border border-stone-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <UserIcon className="w-5 h-5 text-orange-600" />
                <h1 className="text-base font-black text-stone-900">
                  {lang === 'ar' ? 'المعلومات الشخصية' : 'Informations personnelles'}
                </h1>
              </div>

              {profileSavedMsg && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{profileSavedMsg}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">{t.nameLabel}</label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full py-2.5 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">{t.phoneLabel}</label>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full py-2.5 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono dir-ltr text-left"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                >
                  {t.saveChanges}
                </button>
              </form>
            </section>

            {/* Saved Addresses */}
            <section className="bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-orange-600" />
                <h2 className="text-base font-black text-stone-900">
                  {lang === 'ar' ? 'العناوين المحفوظة للتوصيل' : 'Mes adresses enregistrées'}
                </h2>
              </div>

              <div className="space-y-2.5">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="p-3.5 rounded-xl border border-stone-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-black text-stone-900">
                        {addr.label}
                        {addr.isDefault && (
                          <span className="text-[11px] font-semibold text-emerald-700 mx-2">
                            · {lang === 'ar' ? 'افتراضي' : 'Par défaut'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-600 mt-0.5">
                        {addr.neighborhood} — {addr.address}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await api.updateCustomerAddress(addr.id, { isDefault: true });
                            setAddresses(res.addresses);
                            onUserUpdated(res.user);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-stone-200 text-[11px] font-bold hover:bg-stone-50"
                        >
                          {lang === 'ar' ? 'تعيين افتراضي' : 'Défaut'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.deleteCustomerAddress(addr.id);
                          setAddresses(res.addresses);
                          onUserUpdated(res.user);
                        }}
                        className="p-1.5 text-stone-500 hover:text-red-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddAddress} className="pt-4 border-t border-stone-100 space-y-3">
                <div className="text-xs font-bold text-stone-800">
                  {lang === 'ar' ? 'إضافة عنوان جديد' : 'Ajouter une adresse'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newAddrLabel}
                    onChange={(e) => setNewAddrLabel(e.target.value)}
                    placeholder={lang === 'ar' ? 'التسمية (مثال: المنزل، العمل)' : 'Nom (ex: Maison)'}
                    className="py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  />
                  <select
                    value={newAddrNeighborhood}
                    onChange={(e) => setNewAddrNeighborhood(e.target.value)}
                    className="py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  >
                    {BIR_ALI_NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={newAddrStreet}
                  onChange={(e) => setNewAddrStreet(e.target.value)}
                  placeholder={t.addressPlaceholder}
                  className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'حفظ العنوان' : 'Enregistrer l\'adresse'}</span>
                </button>
              </form>
            </section>
          </div>
        ) : currentPage === 'support' ? (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <section className="lg:col-span-2 bg-white border border-stone-200 rounded-2xl p-6">
              <h1 className="text-base font-black text-stone-900 mb-1">
                {lang === 'ar' ? 'مركز مساعدة الزبائن' : 'Support Client Koulni'}
              </h1>
              <p className="text-xs text-stone-600 mb-4">
                {lang === 'ar'
                  ? `للحالات العاجلة اتصل بنا على ${settings?.supportPhone || '74123456'} أو افتح تذكرة دعم.`
                  : `Urgence : ${settings?.supportPhone || '74123456'} ou ouvrez un ticket ci-dessous.`}
              </p>

              {ticketNotice && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold">
                  {ticketNotice}
                </div>
              )}

              <form onSubmit={handleCreateTicket} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {lang === 'ar' ? 'نوع الاستفسار' : 'Catégorie'}
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as any)}
                    className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  >
                    <option value="order">{lang === 'ar' ? 'مشكلة في طلب' : 'Problème de commande'}</option>
                    <option value="delivery">{lang === 'ar' ? 'التوصيل والتوقيت' : 'Livraison & délai'}</option>
                    <option value="payment">{lang === 'ar' ? 'الدفع والفاتورة' : 'Paiement'}</option>
                    <option value="other">{lang === 'ar' ? 'استفسار عام' : 'Autre'}</option>
                  </select>
                </div>
                {myOrders.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      {lang === 'ar' ? 'رقم الطلب (اختياري)' : 'Commande concernée (optionnel)'}
                    </label>
                    <select
                      value={ticketOrderId}
                      onChange={(e) => setTicketOrderId(e.target.value)}
                      className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                    >
                      <option value="">--</option>
                      {myOrders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.orderNumber} — {o.restaurantName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {lang === 'ar' ? 'الموضوع' : 'Sujet'}
                  </label>
                  <input
                    type="text"
                    required
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    {lang === 'ar' ? 'الرسالة' : 'Message'}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    className="w-full py-2 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[46px] bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إرسال طلب الدعم' : 'Envoyer le ticket'}</span>
                </button>
              </form>
            </section>

            <section className="lg:col-span-3 space-y-3">
              <h2 className="text-base font-black text-stone-900">
                {lang === 'ar' ? 'تذاكر الدعم السابقة' : 'Historique de mes demandes'}
              </h2>
              {tickets.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-xs text-stone-500">
                  {lang === 'ar' ? 'لا توجد تذاكر دعم مفتوحة حالياً' : 'Aucun ticket ouvert pour le moment'}
                </div>
              ) : (
                tickets.map((tk) => (
                  <div key={tk.id} className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-stone-900">{tk.ticketNumber} · {tk.subject}</span>
                      <span
                        className={`font-bold ${
                          tk.status === 'resolved' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {tk.status === 'resolved'
                          ? lang === 'ar'
                            ? 'تمت المعالجة'
                            : 'Résolu'
                          : lang === 'ar'
                          ? 'قيد المتابعة'
                          : 'En cours'}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600">{tk.message}</p>
                    {tk.adminReply && (
                      <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800">
                        <strong className="text-orange-700">
                          {lang === 'ar' ? 'رد الدعم: ' : 'Réponse support : '}
                        </strong>
                        {tk.adminReply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>
          </div>
        ) : selectedStore ? (
          <RestaurantDetail
            restaurant={selectedStore}
            menuItems={menuItems.filter((m) => m.restaurantId === selectedStore.id)}
            categories={categories}
            onBack={() => setSelectedStore(null)}
            onAddToCart={handleAddToCart}
            cartQuantities={cartQuantities}
            onUpdateQuantity={handleUpdateCartQuantity}
          />
        ) : (
          /* Customer Homepage */
          <div className="space-y-5 sm:space-y-7">
            {settings?.announcement && (
              <div className="px-3.5 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs font-semibold text-amber-900 flex items-center justify-between gap-2">
                <span className="truncate">{settings.announcement}</span>
                <span className="text-[11px] font-bold text-amber-700 shrink-0">{t.citySfax}</span>
              </div>
            )}

            {/* Compact Mobile-First Storefront Hero + Search */}
            <section className="bg-stone-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 relative overflow-hidden">
              <div className="max-w-2xl space-y-2.5 sm:space-y-3.5">
                <div className="text-[11px] sm:text-xs font-bold text-orange-400">
                  {t.locationRestricted}
                </div>
                <h1 className="text-lg sm:text-3xl font-black tracking-tight leading-snug">
                  {user
                    ? t.greetingUser(user.name)
                    : lang === 'ar'
                    ? 'اطلب وجبتك ومقاضيك في دقائق'
                    : 'Vos repas et courses livrés chez vous'}
                </h1>
                <p className="hidden sm:block text-sm text-stone-300 leading-relaxed">
                  {lang === 'ar'
                    ? 'اطلب وجباتك، مقاضي الدار، مستلزمات الصيدلية وهداياك مع توصيل سريع والدفع كاش عند الاستلام.'
                    : 'Commandez vos repas, courses alimentaires, produits de pharmacie et articles du quotidien en un clic.'}
                </p>

                <div className="relative pt-1">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ابحث عن متجر أو وجبة (ملاوي، بيتزا، بقالة...)'
                        : 'Rechercher un commerce ou produit...'
                    }
                    className="w-full min-h-[46px] bg-white text-stone-900 font-semibold placeholder-stone-500 py-2.5 rtl:pr-10 rtl:pl-16 ltr:pl-10 ltr:pr-16 rounded-xl sm:rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                  <Search className="w-4 h-4 text-orange-600 absolute top-4.5 rtl:right-3.5 ltr:left-3.5 pointer-events-none" />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute top-2.5 rtl:left-2 ltr:right-2 min-h-[34px] px-2.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                    >
                      {t.clearSearch}
                    </button>
                  )}
                </div>
              </div>
            </section>

            {activeOrder && (
              <ActiveOrderBanner
                order={activeOrder}
                onTrack={(id) => {
                  setTrackingOrderId(id);
                  setIsTrackingOpen(true);
                }}
              />
            )}

            {/* Single-Line Store Types & Categories Filter Bar */}
            <section className="space-y-2.5 sm:space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-0 sm:flex-wrap">
                {(
                  [
                    { id: 'all', labelAr: 'الكل', labelFr: 'Tout', icon: <Store className="w-3.5 h-3.5" /> },
                    { id: 'restaurant', labelAr: 'المطاعم', labelFr: 'Restaurants', icon: storeTypeMeta.restaurant.icon },
                    { id: 'grocery', labelAr: 'البقالة', labelFr: 'Épicerie', icon: storeTypeMeta.grocery.icon },
                    { id: 'pharmacy', labelAr: 'صيدلية', labelFr: 'Pharmacie', icon: storeTypeMeta.pharmacy.icon },
                    { id: 'shop', labelAr: 'متاجر', labelFr: 'Boutiques', icon: storeTypeMeta.shop.icon },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSelectedStoreType(tab.id);
                      setSelectedCategory(null);
                    }}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition flex items-center gap-1.5 cursor-pointer ${
                      selectedStoreType === tab.id
                        ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-orange-300'
                    }`}
                  >
                    {tab.icon}
                    <span>{lang === 'ar' ? tab.labelAr : tab.labelFr}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-0">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border cursor-pointer ${
                    selectedCategory === null
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-600 border-stone-200'
                  }`}
                >
                  {lang === 'ar' ? 'جميع الأقسام' : 'Toutes catégories'}
                </button>
                {categories
                  .filter((c) => selectedStoreType === 'all' || c.storeType === selectedStoreType)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id === selectedCategory ? null : cat.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border flex items-center gap-1.5 cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.name}</span>
                    </button>
                  ))}
              </div>
            </section>

            {/* Stores Directory: Horizontal swipe strip on phones, full responsive grid on tablet/desktop */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-black text-stone-900">
                  {lang === 'ar'
                    ? `المتاجر والمحلات (${filteredStores.length})`
                    : `Commerces (${filteredStores.length})`}
                </h2>
                {filteredStores.length > 1 && (
                  <span className="sm:hidden text-[11px] font-semibold text-stone-500">
                    {lang === 'ar' ? 'اسحب للمزيد ←' : 'Glisser →'}
                  </span>
                )}
              </div>

              {filteredStores.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-2">
                  <p className="text-xs font-bold text-stone-600">
                    {lang === 'ar' ? 'لا توجد متاجر مطابقة لبحثك' : 'Aucun commerce correspondant'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedStoreType('all');
                      setSelectedCategory(null);
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'عرض كل المتاجر' : 'Tout afficher'}
                  </button>
                </div>
              ) : (
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 scrollbar-none -mx-3 px-3 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
                  {filteredStores.map((store) => (
                    <div
                      key={store.id}
                      onClick={() => setSelectedStore(store)}
                      className="w-[248px] shrink-0 snap-start sm:w-auto bg-white rounded-2xl border border-stone-200 overflow-hidden cursor-pointer hover:shadow-md hover:border-orange-200 transition-all group flex flex-col"
                    >
                      <div className="relative aspect-16/10 sm:aspect-16/9 w-full bg-stone-100 overflow-hidden">
                        {!brokenStoreImages[store.id] && store.image ? (
                          <img
                            src={store.image}
                            alt={store.name}
                            referrerPolicy="no-referrer"
                            onError={() => setBrokenStoreImages((prev) => ({ ...prev, [store.id]: true }))}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-orange-100 via-amber-50 to-stone-100 flex items-center justify-center text-orange-500">
                            <Store className="w-8 h-8 opacity-80" />
                          </div>
                        )}
                      </div>
                      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="text-[11px] font-bold text-stone-500 flex items-center justify-between gap-2">
                            <span className="truncate">
                              {lang === 'ar' ? storeTypeMeta[store.storeType]?.ar : storeTypeMeta[store.storeType]?.fr}
                            </span>
                            <span className="flex items-center gap-1 text-stone-800 font-mono tabular-nums shrink-0">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              {store.rating.toFixed(1)}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-extrabold text-stone-900 mt-0.5 truncate group-hover:text-orange-600 transition-colors">
                            {store.name}
                          </h3>
                          <p className="text-xs text-stone-600 mt-0.5 line-clamp-1 sm:line-clamp-2">
                            {store.description}
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between text-[11px] sm:text-xs">
                          <div className="text-stone-600 flex items-center gap-1.5 font-mono tabular-nums">
                            <span className={store.isOpen ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                              {store.isOpen ? (lang === 'ar' ? 'مفتوح' : 'Ouvert') : lang === 'ar' ? 'مغلق' : 'Fermé'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {store.estimatedDeliveryTime}
                            </span>
                          </div>
                          <span className="text-orange-600 font-bold flex items-center gap-0.5 whitespace-nowrap">
                            {t.viewMenu}
                            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-0 ltr:rotate-180" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Quick-Add Products Grid */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-base font-black text-stone-900">
                  {lang === 'ar'
                    ? `المنتجات والوجبات (${filteredProducts.length})`
                    : `Produits & Plats (${filteredProducts.length})`}
                </h2>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center space-y-2">
                  <p className="text-xs font-bold text-stone-600">
                    {lang === 'ar' ? 'لا توجد منتجات مطابقة' : 'Aucun produit trouvé'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedStoreType('all');
                      setSelectedCategory(null);
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-orange-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'إعادة ضبط البحث' : 'Réinitialiser'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                  {filteredProducts.map((dish) => (
                    <DishCard
                      key={dish.id}
                      item={dish}
                      onAddToCart={handleAddToCart}
                      quantityInCart={cartQuantities[dish.id] || 0}
                      onUpdateQuantity={handleUpdateCartQuantity}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Always-Accessible Sticky Order Action Bar on Mobile (sits cleanly above bottom nav, never covers it) */}
      {cartCount > 0 && !isCartOpen && (
        <>
          {/* Mobile Sticky Bottom Order Bar */}
          <div className="md:hidden fixed bottom-[56px] inset-x-0 z-30 px-3 pb-2 pointer-events-none">
            <div className="pointer-events-auto bg-stone-900 text-white rounded-2xl shadow-xl shadow-stone-900/25 border border-stone-800 px-3.5 py-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-black text-xs shrink-0 tabular-nums">
                  {cartCount}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-stone-300 font-medium truncate">
                    {activeCartStore?.name || t.cartTitle}
                  </div>
                  <div className="text-sm font-black text-white tabular-nums">
                    {cartTotal.toFixed(3)} {t.currency}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="min-h-[42px] px-4 rounded-xl bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-black text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md shadow-orange-600/30 transition cursor-pointer"
              >
                <span>{lang === 'ar' ? 'اطلب الآن' : 'Commander'}</span>
                <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              </button>
            </div>
          </div>

          {/* Tablet / Desktop Floating Sticky Order Bar */}
          <div className="hidden md:flex fixed bottom-5 ltr:right-6 rtl:left-6 z-30 bg-stone-900 text-white rounded-2xl shadow-2xl border border-stone-700/80 p-2 ltr:pl-4 rtl:pr-4 items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-600/20 border border-orange-500/40 text-orange-400 flex items-center justify-center font-black text-xs tabular-nums">
                {cartCount}
              </div>
              <div>
                <div className="text-[11px] text-stone-400 font-medium">
                  {activeCartStore?.name || t.cartTitle}
                </div>
                <div className="text-sm font-black tabular-nums">
                  {cartTotal.toFixed(3)} {t.currency}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="min-h-[42px] px-5 rounded-xl bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-black text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
            >
              <span>{lang === 'ar' ? 'اطلب الآن' : 'Commander'}</span>
              <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
            </button>
          </div>
        </>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-4 h-14 pb-safe text-[11px] font-bold">
        <button
          type="button"
          onClick={() => {
            setSelectedStore(null);
            onNavigate('/customer');
          }}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
            currentPage === 'home' ? 'text-orange-600' : 'text-stone-500'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>{lang === 'ar' ? 'الرئيسية' : 'Accueil'}</span>
        </button>
        <button
          type="button"
          onClick={() => gotoProtected('/customer/orders')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
            currentPage === 'orders' ? 'text-orange-600' : 'text-stone-500'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{lang === 'ar' ? 'طلباتي' : 'Commandes'}</span>
        </button>
        <button
          type="button"
          onClick={() => gotoProtected('/customer/profile')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
            currentPage === 'profile' ? 'text-orange-600' : 'text-stone-500'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span>{lang === 'ar' ? 'حسابي' : 'Profil'}</span>
        </button>
        <button
          type="button"
          onClick={() => gotoProtected('/customer/support')}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer ${
            currentPage === 'support' ? 'text-orange-600' : 'text-stone-500'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          <span>{lang === 'ar' ? 'الدعم' : 'Support'}</span>
        </button>
      </nav>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-300 py-6 border-t border-stone-800 hidden md:block">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between text-xs">
          <span>{t.appName} — {t.locationRestricted}</span>
          <span>{t.cashOnDelivery}</span>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        restaurants={restaurants}
        user={user}
        savedAddresses={addresses}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={(id) => setCartItems((prev) => prev.filter((i) => i.menuItemId !== id))}
        onClearCart={() => setCartItems([])}
        onRequireAuth={() => {
          setIsCartOpen(false);
          onNavigate('/customer/login');
        }}
        onCheckout={handleCheckout}
        defaultDeliveryFee={settings?.defaultDeliveryFee || 1.5}
      />

      <OrderTrackingModal
        orderId={trackingOrderId}
        isOpen={isTrackingOpen}
        onClose={() => {
          setIsTrackingOpen(false);
          setTrackingOrderId(null);
        }}
      />

      <ToastNotification
        notification={toastNotif}
        onDismiss={() => setToastNotif(null)}
        onOpenNotifications={() => setIsNotifOpen(true)}
        onTrackOrder={(orderId) => {
          setTrackingOrderId(orderId);
          setIsTrackingOpen(true);
        }}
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
        onTrackOrder={(orderId) => {
          setTrackingOrderId(orderId);
          setIsTrackingOpen(true);
        }}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
      />
    </div>
  );
};

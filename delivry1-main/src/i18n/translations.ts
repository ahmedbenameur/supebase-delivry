export type Language = 'ar' | 'fr';

export interface Translations {
  // Brand & Meta
  appName: string;
  tagline: string;
  locationRestricted: string;
  fastDelivery: string;
  cashOnDelivery: string;
  citySfax: string;
  rightsReserved: string;

  // Header & Nav
  home: string;
  myRestaurant: string;
  adminPortal: string;
  login: string;
  logout: string;
  myProfile: string;
  cart: string;
  trackActiveOrder: string;

  // Hero & Search
  greetingGuest: string;
  greetingUser: (name: string) => string;
  heroSubtitle: string;
  searchPlaceholder: string;
  clearSearch: string;
  exclusiveBadge: string;

  // Categories
  allCategories: string;
  categoriesTitle: string;
  viewAll: string;
  catMlawi: string;
  catChapati: string;
  catKaskrout: string;
  catPizza: string;
  catTacos: string;
  catBurger: string;
  catKafteji: string;
  catDrinks: string;

  // Special Sections
  specialOffersTitle: string;
  specialOffersBadge: string;
  restaurantsTitle: string;
  restaurantsSubtitle: string;
  demoBadge: string;
  popularDishesTitle: string;
  searchResultsTitle: (q: string, count: number) => string;
  categoryDishesTitle: (cat: string, count: number) => string;
  popularDishesSubtitle: string;
  noDishesFound: string;
  noDishesFoundDesc: string;
  showAllDishes: string;

  // Dish Card
  popularBadge: string;
  offerBadge: string;
  minutes: string;
  currency: string;
  addNotesTooltip: string;
  addToCart: string;
  addedToCart: string;
  outOfStock: string;
  customizeDishTitle: (dish: string) => string;
  customizeDishDesc: string;
  customizeDishPlaceholder: string;
  cancel: string;
  confirmAndAdd: string;

  // Restaurant Card & Details
  openNow: string;
  closed: string;
  deliveryFee: string;
  viewMenu: string;
  backToRestaurants: string;
  allMenu: (count: number) => string;

  // Cart Drawer
  cartTitle: string;
  cartEmptyTitle: string;
  cartEmptyDesc: string;
  browseFoodNow: string;
  orderedDishes: (count: number) => string;
  clearCartBtn: string;
  deliveryDetailsTitle: string;
  neighborhoodLabel: string;
  addressLabel: string;
  addressPlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  paymentMethod: string;
  cashPayment: string;
  subtotalLabel: string;
  deliveryFeeLabel: string;
  totalLabel: string;
  confirmOrderBtn: string;
  confirming: string;
  loginToOrderBtn: string;
  loginToOrderDesc: string;

  // Active Order Banner & Tracking
  activeBannerPending: string;
  activeBannerAccepted: string;
  activeBannerPreparing: string;
  activeBannerDelivering: string;
  activeBannerSubtitle: string;
  trackLiveBtn: string;
  cashDueLabel: string;
  stepPending: string;
  stepAccepted: string;
  stepPreparing: string;
  stepDelivering: string;
  stepDelivered: string;
  stepCancelled: string;

  // Order Tracking Modal
  trackingModalTitle: string;
  trackingModalSubtitle: string;
  deliveredCelebration: (name: string) => string;
  deliveredTitle: string;
  cancelledTitle: string;
  cancelledDesc: string;
  currentStatusBadge: string;
  restaurantLabel: string;
  customerLabel: string;
  customerNotesPrompt: string;
  refreshTooltip: string;

  // Auth Modal
  authModalSubtitle: string;
  loginTab: string;
  registerTab: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  passwordLabel: string;
  loginSubmit: string;
  registerSubmit: string;
  quickCustomerFill: string;
  orRegisterNew: string;

  // Profile Modal
  profileTitle: string;
  editProfile: string;
  cancelEdit: string;
  saveChanges: string;
  phoneText: string;
  defaultNeighborhood: string;
  defaultAddress: string;
  pastOrdersTitle: (count: number) => string;
  noPastOrders: string;
  loadingOrders: string;
  trackOrderAction: string;

  // Restaurant Portal
  restPortalBadge: string;
  restPortalSubtitle: string;
  restSwitchAdmin: string;
  restLockedBadge: string;
  incomingOrdersTab: (count: number) => string;
  manageMenuTab: (count: number) => string;
  netRevenueTitle: string;
  netRevenueNote: string;
  noIncomingOrders: string;
  noIncomingOrdersDesc: string;
  newOrderBadge: string;
  orderNumberLabel: string;
  customerNotesTitle: string;
  deliveryHandledByPlatform: string;
  kitchenInstructions: string;
  anonymousClient: string;
  restaurantAccountNet: string;
  deliveryFeePlatformNote: string;
  clientTotalAmount: string;
  acceptOrderBtn: string;
  rejectOrderBtn: string;
  startCookingBtn: string;
  handToCourierBtn: string;
  deliveredSuccessBtn: string;
  addNewDishBtn: string;
  menuItemAvailable: string;
  menuItemOutOfStock: string;
  editPriceBtn: string;
  addDishModalTitle: (rest: string) => string;
  addDishModalDesc: string;
  dishNameLabel: string;
  dishCategoryLabel: string;
  dishPriceLabel: string;
  dishDescLabel: string;
  dishImageLabel: string;
  saveDishBtn: string;

  // Delivery Courier Portal
  deliveryPortal: string;
  deliveryPortalBadge: string;
  deliverySubtitle: string;
  deliveriesInTransitTab: (count: number) => string;
  deliveriesAvailableTab: (count: number) => string;
  deliveriesCompletedTab: (count: number) => string;
  takeDeliveryBtn: string;
  confirmHandoverBtn: string;
  cashToCollect: string;
  clientDestination: string;
  clientPhoneLabel: string;
  callClient: string;
  callRestaurant: string;
  quickCourierFill: string;
  totalCashCollected: string;
  noDeliveriesTitle: string;
  noDeliveriesDesc: string;
  assignedToYou: string;
  readyForPickup: string;
  restaurantPickupAddress: string;

  // Multiple Delivery Drivers System
  statusAvailable: string;
  statusBusy: string;
  statusOffline: string;
  driverAvailability: string;
  driverPersonalStats: string;
  myDeliveriesCount: string;
  myActiveDeliveriesCount: string;
  myDeliveryEarnings: string;
  myCashToHandover: string;
  deliveryAlreadyTaken: string;
  offlineWarning: string;
  driverLockedNote: string;
  driverOtherAssigned: (name: string) => string;
  driverStatusChanged: string;
  driverAccount: (name: string) => string;
  quickCourier1Fill: string;
  quickCourier2Fill: string;
  quickCourier3Fill: string;
  accountTypeLabel: string;
  accountTypeCustomer: string;
  accountTypeDelivery: string;
  deliveriesCancelledTab: (count: number) => string;
  myCancelledCount: string;
  noCancelledTitle: string;
  noCancelledDesc: string;
  completedDeliveriesCard: string;
  activeDeliveriesCard: string;
  cancelledDeliveriesCard: string;
  totalEarningsCard: string;
  cancellationReason: string;
  cancelledBadge: string;

  // Sequential Delivery Workflow (5 Steps)
  workflowWaiting: string;
  workflowAccepted: string;
  workflowPickedUp: string;
  workflowOnTheWay: string;
  workflowDelivered: string;
  btnMarkPickedUp: string;
  btnMarkOnTheWay: string;
  btnMarkDelivered: string;
  workflowStepLabel: string;

  // Notifications System (All Accounts)
  notificationsTitle: string;
  notificationsSubtitle: string;
  noNotifications: string;
  noNotificationsDesc: string;
  markAllAsRead: string;
  allNotificationsTab: string;
  unreadNotificationsTab: string;
  deleteNotification: string;
  testNotificationBtn: string;
  newNotificationArrival: string;
  viewOrderTracking: string;
  soundNotificationOn: string;
  soundNotificationOff: string;
  justNow: string;
  minutesAgo: (m: number) => string;
  hoursAgo: (h: number) => string;
}

export const translations: Record<Language, Translations> = {
  ar: {
    appName: 'كولني',
    tagline: 'أشهى ماكل في بئر علي',
    locationRestricted: 'حصرياً لأهالي معتمدية بئر علي بن خليفة - ولاية صفاقس',
    fastDelivery: '🛵 توصيل سريع وسخون',
    cashOnDelivery: '💵 الدفع عند الاستلام كاش',
    citySfax: 'صفاقس - تونس',
    rightsReserved: '© 2026 كولني - كافة الحقوق محفوظة',

    home: 'الرئيسية والطلب',
    myRestaurant: 'لوحة المطعم',
    adminPortal: 'لوحة الإدارة',
    login: 'تسجيل الدخول',
    logout: 'تسجيل الخروج',
    myProfile: 'حسابي',
    cart: 'سلة المشتريات',
    trackActiveOrder: 'تتبع طلبك',

    greetingGuest: 'أهلاً بيك في كولني!',
    greetingUser: (name: string) => `أهلاً بيك يا ${name.split(' ')[0]}!`,
    heroSubtitle: 'شنوة يشهيك اليوم؟ ملاوي سخونة، شباتي، كسكروت، كفتاجي، أو بيتزا إيطالية توصلك لباب دارك.',
    searchPlaceholder: 'شنوة تحب تاكل؟ ابحث عن ملاوي، شباتي، بيتزا...',
    clearSearch: 'مسح',
    exclusiveBadge: 'حصرياً',

    allCategories: 'كل الأكلات',
    categoriesTitle: 'أصناف المأكولات (الأقسام)',
    viewAll: 'عرض الكل',
    catMlawi: 'ملاوي',
    catChapati: 'شباتي',
    catKaskrout: 'كسكروت',
    catPizza: 'بيتزا',
    catTacos: 'طاكوس',
    catBurger: 'برغر',
    catKafteji: 'كفتاجي',
    catDrinks: 'مشروبات',

    specialOffersTitle: 'عروض وتخفيضات كولني الخاصة',
    specialOffersBadge: 'أسعار خاصة 🔥',
    restaurantsTitle: 'المطاعم المتوفرة في بئر علي بن خليفة',
    restaurantsSubtitle: 'مطاعم محلية جاهزة لتلقي طلباتكم وتوصيلها فوراً',
    demoBadge: 'بيانات تجريبية',
    popularDishesTitle: 'أشهر الأكلات المطلوبة في بئر علي',
    searchResultsTitle: (q: string, count: number) => `نتائج البحث عن "${q}" (${count})`,
    categoryDishesTitle: (cat: string, count: number) => `قائمة وجبات ${cat} (${count})`,
    popularDishesSubtitle: 'مخبوزة ومحضرة فالحين عند الطلب',
    noDishesFound: 'لا توجد أكلات مطابقة لبحثك',
    noDishesFoundDesc: 'جرب البحث عن ملاوي، شباتي، أو اختر صنفاً آخر من القائمة أعلاه.',
    showAllDishes: 'عرض كل الأكلات',

    popularBadge: 'أكثر طلباً',
    offerBadge: 'تخفيض خاص 🔥',
    minutes: 'دقيقة',
    currency: 'د.ت',
    addNotesTooltip: 'إضافة ملاحظة على الوجبة (هريسة، جبن...)',
    addToCart: 'زيد للسلة',
    addedToCart: 'تمت الإضافة',
    outOfStock: 'نفذ اليوم',
    customizeDishTitle: (dish: string) => `تخصيص وجبة ${dish}`,
    customizeDishDesc: 'اكتب شنوة تحب تبدل في الوجبة (مثلاً: بلاش بصل، كثر الهريسة العربي، صوص زيادة...)',
    customizeDishPlaceholder: 'اكتب ملاحظتك هنا...',
    cancel: 'إلغاء',
    confirmAndAdd: 'تأكيد والإضافة للسلة',

    openNow: 'مفتوح الآن 🟢',
    closed: 'مغلق حالياً',
    deliveryFee: 'معلوم التوصيل',
    viewMenu: 'استعراض المنيو',
    backToRestaurants: 'الرجوع لكل مطاعم بئر علي',
    allMenu: (count: number) => `كل القائمة (${count})`,

    cartTitle: 'سلة المشتريات',
    cartEmptyTitle: 'سلتك فارغة',
    cartEmptyDesc: 'ما زلت ما اخترتش شنوة تاكل؟ اختر ملاوي سخونة، شباتي مهدية، أو بيتزا بنينة وكول على ذوقك!',
    browseFoodNow: 'استعرض المأكولات الآن',
    orderedDishes: (count: number) => `الوجبات المطلوبة (${count})`,
    clearCartBtn: 'تفريغ السلة',
    deliveryDetailsTitle: 'عنوان التوصيل في بئر علي بن خليفة',
    neighborhoodLabel: 'الحي / المنطقة',
    addressLabel: 'العنوان التفصيلي / نقطة دالة',
    addressPlaceholder: 'مثال: حذا صيدلية الليل، نهج النور، دار باللون الأزرق',
    notesLabel: 'ملاحظة للمطعم أو السائق (اختياري)',
    notesPlaceholder: 'مثال: بلاش بصل، كثر الهريسة العربي، صوص زيادة...',
    paymentMethod: 'طريقة الدفع:',
    cashPayment: 'خلاص كاش عند الاستلام',
    subtotalLabel: 'مجموع الوجبات:',
    deliveryFeeLabel: 'معلوم التوصيل (بئر علي):',
    totalLabel: 'المجموع الجملي:',
    confirmOrderBtn: 'تأكيد الطلب الآن 🛵',
    confirming: '⏳ جاري تأكيد الطلب...',
    loginToOrderBtn: 'سجل دخولك لتأكيد الطلب 🔐',
    loginToOrderDesc: 'تسجيل الدخول يضمن بقاء طلبك وتتبعه خطوة بخطوة',

    activeBannerPending: 'طلبك وصل وبانتظار موافقة المطعم',
    activeBannerAccepted: 'المطعم وافق على طلبك وبدأ في تجهيز السلعة',
    activeBannerPreparing: 'الأكل سخون قاعد يطيب على الطاجين في المطبخ',
    activeBannerDelivering: 'عامل التوصيل في الطريق إليك الآن في بئر علي بن خليفة!',
    activeBannerSubtitle: 'كولني بئر علي بن خليفة',
    trackLiveBtn: 'تتبع مباشر',
    cashDueLabel: 'المبلغ المطلوب (كاش):',
    stepPending: 'تسجيل الطلب',
    stepAccepted: 'الموافقة',
    stepPreparing: 'التحضير',
    stepDelivering: 'في الطريق 🛵',
    stepDelivered: 'التسليم',
    stepCancelled: 'ملغي',

    trackingModalTitle: 'متابعة حالة الطلب لحظة بلحظة',
    trackingModalSubtitle: 'تحديث حي وتلقائي حتى استلام وجبتك',
    deliveredCelebration: (name: string) => `صحة وبالشفاء ليك يا ${name}! شكراً لاختيارك كولني في بئر علي بن خليفة.`,
    deliveredTitle: 'تم تسليم طلبك بنجاح!',
    cancelledTitle: 'تم إلغاء هذا الطلب',
    cancelledDesc: 'عذراً، تعذر إتمام الطلب من طرف المطعم. يرجى تجربة مطعم آخر أو إعادة الطلب.',
    currentStatusBadge: 'الحالة الحالية',
    restaurantLabel: 'المطعم:',
    customerLabel: 'الزبون:',
    customerNotesPrompt: 'ملاحظتك:',
    refreshTooltip: 'تحديث فوري للحالة',

    authModalSubtitle: 'توصيل المأكولات حصرياً في معتمدية بئر علي بن خليفة',
    loginTab: 'تسجيل الدخول',
    registerTab: 'إنشاء حساب جديد',
    nameLabel: 'الاسم واللقب',
    namePlaceholder: 'مثال: محمد الصالح بن عمارة',
    phoneLabel: 'رقم الهاتف التونسي (8 أرقام)',
    phonePlaceholder: 'مثال: 98123456 أو 20111222',
    passwordLabel: 'كلمة السر',
    loginSubmit: 'دخول لحسابي 🚀',
    registerSubmit: 'تسجيل وتأكيد الحساب ✨',
    quickCustomerFill: '👤 ملء سريع بحساب زبون تجريبي (محمد الصالح)',
    orRegisterNew: 'أو سجل برقم هاتفك التونسي الجديد بكل سهولة',

    profileTitle: 'معلومات الحساب وعنوان التوصيل المحفوظ',
    editProfile: 'تعديل البيانات',
    cancelEdit: 'إلغاء التعديل',
    saveChanges: 'حفظ التغييرات',
    phoneText: 'رقم الهاتف:',
    defaultNeighborhood: 'الحي الافتراضي:',
    defaultAddress: 'العنوان التفصيلي:',
    pastOrdersTitle: (count: number) => `طلباتك السابقة في بئر علي (${count})`,
    noPastOrders: 'ما زال ما عندكش طلبات مسجلة. اطلب توة ملاوي أو شباتي سخونة!',
    loadingOrders: '⏳ جاري تحميل طلباتك السابقة...',
    trackOrderAction: 'تتبع الطلب 🛵',

    restPortalBadge: 'لوحة تحكم أصحاب المطاعم',
    restPortalSubtitle: 'استقبل الطلبات في الوقت الفعلي، حظر المأكولات، وعدل الأسعار بسهولة في بئر علي بن خليفة.',
    restSwitchAdmin: 'تبديل المطعم (صلاحيات المسؤول):',
    restLockedBadge: 'حسابك مرتبط حصرياً بمطعم:',
    incomingOrdersTab: (count: number) => `الطلبات الواردة (${count})`,
    manageMenuTab: (count: number) => `إدارة المنيو والأسعار (${count})`,
    netRevenueTitle: '💰 مجموع حساب المطعم الصافي (الأكلات فقط):',
    netRevenueNote: 'معاليم التوصيل خاصة بعمّال التوصيل ومنصة كولني ولا تدخل في حساب المطعم.',
    noIncomingOrders: 'لا توجد طلبات واردة حالياً',
    noIncomingOrdersDesc: 'الطلبات الجديدة من أهالي بئر علي بن خليفة ستظهر هنا مباشرة مع تنبيه فوري!',
    newOrderBadge: 'طلب جديد 🔔',
    orderNumberLabel: 'رقم الطلب',
    customerNotesTitle: 'ملاحظة الزبون:',
    deliveryHandledByPlatform: '🛵 التوصيل مؤمن عبر كولني (بيانات الزبون خاصة بعامل التوصيل فقط لحماية الخصوصية)',
    kitchenInstructions: 'تعليمات الطبخ والتحضير:',
    anonymousClient: 'طلب من زبون كولني',
    restaurantAccountNet: 'مجموع حساب المطعم (أكلات فقط):',
    deliveryFeePlatformNote: 'معلوم التوصيل (خاص بالمنصة / السائق):',
    clientTotalAmount: 'المبلغ الإجمالي عند الزبون (كاش للسائق):',
    acceptOrderBtn: 'قبول الطلب',
    rejectOrderBtn: 'رفض',
    startCookingBtn: 'بدء التحضير على الطاجين 🍳',
    handToCourierBtn: 'تسليم لعامل التوصيل 🛵',
    deliveredSuccessBtn: 'تم التوصيل بنجاح ✓',
    addNewDishBtn: 'إضافة وجبة جديدة',
    menuItemAvailable: 'متوفر',
    menuItemOutOfStock: 'نفذ اليوم',
    editPriceBtn: 'تعديل السعر',
    addDishModalTitle: (rest: string) => `إضافة وجبة جديدة إلى منيو ${rest}`,
    addDishModalDesc: 'أدخل تفاصيل الأكلة لتظهر فوراً لزبائن بئر علي بن خليفة.',
    dishNameLabel: 'اسم الوجبة',
    dishCategoryLabel: 'التصنيف',
    dishPriceLabel: 'السعر (د.ت)',
    dishDescLabel: 'الوصف والمكونات',
    dishImageLabel: 'رابط الصورة (اختياري)',
    saveDishBtn: 'حفظ وإضافة للمنيو',

    // Delivery Courier Portal
    deliveryPortal: 'فضاء التوصيل',
    deliveryPortalBadge: 'لوحة عامل التوصيل الرسمي',
    deliverySubtitle: 'استقبال طلبات التوصيل، الاطلاع على عنوان الزبون في بئر علي، وتأكيد تسليم الوجبة واستخلاص الكاش.',
    deliveriesInTransitTab: (count: number) => `توصيلات جارية (${count})`,
    deliveriesAvailableTab: (count: number) => `جاهزة للاستلام (${count})`,
    deliveriesCompletedTab: (count: number) => `تم تسليمها اليوم (${count})`,
    takeDeliveryBtn: 'استلام وبدء التوصيل 🛵',
    confirmHandoverBtn: 'تأكيد التسليم واستلام الكاش ✓',
    cashToCollect: 'المبلغ المطلوب تحصيله كاش من الزبون:',
    clientDestination: 'عنوان وجهة الزبون:',
    clientPhoneLabel: 'هاتف الزبون:',
    callClient: 'اتصال بالزبون',
    callRestaurant: 'اتصال بالمطعم',
    quickCourierFill: '🛵 ملء سريع بحساب عامل التوصيل (أنور الطرابلسي)',
    totalCashCollected: 'مجموع المبالغ المحصلة (كاش للشركة):',
    noDeliveriesTitle: 'لا توجد توصيلات حالياً',
    noDeliveriesDesc: 'الطلبات الجاهزة من مطاعم بئر علي بن خليفة ستظهر هنا فور تحضيرها لتوصيلها!',
    assignedToYou: 'في عهدتك للتوصيل',
    readyForPickup: 'جاهز للاستلام من المطعم',
    restaurantPickupAddress: 'عنوان المطعم للاستلام:',

    // Multiple Delivery Drivers System
    statusAvailable: 'متاح للتوصيل 🟢',
    statusBusy: 'مشغول بتوصيل 🟡',
    statusOffline: 'غير متصل (خارج العمل) 🔴',
    driverAvailability: 'حالة التوفر الحالية:',
    driverPersonalStats: 'لوحة قيادتي وأرباحي الشخصية',
    myDeliveriesCount: 'توصيلاتي المنجزة:',
    myActiveDeliveriesCount: 'قيد التوصيل الآن:',
    myDeliveryEarnings: 'أرباحي الصافية (معاليم التوصيل):',
    myCashToHandover: 'الكاش المحصل الواجب تسليمه:',
    deliveryAlreadyTaken: 'عذراً، هذا الطلب تم قبوله بالفعل من قبل عامل توصيل آخر!',
    offlineWarning: 'أنت حالياً في وضع "غير متصل". يرجى تغيير حالتك إلى "متاح للتوصيل" لتتمكن من استلام وقبول الطلبات.',
    driverLockedNote: '🔒 هذا الطلب محجوز ومسند إليك حصرياً، لا يمكن لأي سائق آخر إدارته.',
    driverOtherAssigned: (name: string) => `قيد التوصيل بواسطة السائق ${name}`,
    driverStatusChanged: 'تم تحديث حالة التوفر بنجاح',
    driverAccount: (name: string) => `حساب السائق الشخصي: ${name}`,
    quickCourier1Fill: '🛵 السائق 1: أنور الطرابلسي (21000111)',
    quickCourier2Fill: '🛵 السائق 2: حسام الخليفي (21000222)',
    quickCourier3Fill: '🛵 السائق 3: وائل الفرجاني (21000333)',
    accountTypeLabel: 'نوع الحساب المراد إنشاؤه:',
    accountTypeCustomer: '👤 حساب زبون (طلب الأكلات)',
    accountTypeDelivery: '🛵 حساب عامل توصيل (الانضمام لأسطول كولني)',
    deliveriesCancelledTab: (count: number) => `توصيلات ملغاة (${count})`,
    myCancelledCount: 'توصيلاتي الملغاة:',
    noCancelledTitle: 'لا توجد توصيلات ملغاة',
    noCancelledDesc: 'سجلك نظيف تماماً! لم يتم إلغاء أي من طلبات التوصيل المسندة إليك.',
    completedDeliveriesCard: 'عدد التوصيلات المكتملة',
    activeDeliveriesCard: 'توصيلاتي النشطة',
    cancelledDeliveriesCard: 'توصيلاتي الملغاة',
    totalEarningsCard: 'مجموع أرباحي الصافية',
    cancellationReason: 'سبب الإلغاء:',
    cancelledBadge: 'ملغاة ❌',

    // Sequential Delivery Workflow (5 Steps)
    workflowWaiting: 'بانتظار عامل التوصيل',
    workflowAccepted: 'تم القبول من السائق',
    workflowPickedUp: 'تم الاستلام من المطعم',
    workflowOnTheWay: 'في الطريق إلى الزبون',
    workflowDelivered: 'تم التسليم بنجاح',
    btnMarkPickedUp: 'تأكيد استلام الوجبة من المطعم 📦',
    btnMarkOnTheWay: 'بدء التوجه إلى الزبون 🛵',
    btnMarkDelivered: 'تأكيد التسليم بنجاح واستلام الكاش ✓',
    workflowStepLabel: 'مسار التوصيل التسلسلي',

    // Notifications System (All Accounts)
    notificationsTitle: 'مركز الإشعارات والتنبيهات',
    notificationsSubtitle: 'تنبيهات فورية ومباشرة لحالة طلباتك، المطبخ، وعمليات التوصيل',
    noNotifications: 'لا توجد تنبيهات جديدة حالياً',
    noNotificationsDesc: 'كل التحديثات الخاصة بطلباتك أو مطبخك أو عمليات التوصيل في بئر علي ستصلك هنا مباشرة مع رنة تنبيه!',
    markAllAsRead: 'تحديد الكل كمقروء',
    allNotificationsTab: 'كل التنبيهات',
    unreadNotificationsTab: 'غير مقروءة',
    deleteNotification: 'حذف',
    testNotificationBtn: '🔔 إرسال إشعار تجريبي',
    newNotificationArrival: 'وصلك تنبيه جديد!',
    viewOrderTracking: 'متابعة الطلب 🛵',
    soundNotificationOn: 'الصوت مفعل',
    soundNotificationOff: 'الصوت مكتوم',
    justNow: 'الآن',
    minutesAgo: (m: number) => `منذ ${m} دقيقة`,
    hoursAgo: (h: number) => `منذ ${h} ساعة`,
  },
  fr: {
    appName: 'Koulni',
    tagline: 'Les meilleurs plats à Bir Ali',
    locationRestricted: 'Exclusivement pour les habitants de Bir Ali Ben Khalifa - Sfax',
    fastDelivery: '🛵 Livraison rapide & chaude',
    cashOnDelivery: '💵 Paiement en espèces à la livraison',
    citySfax: 'Sfax - Tunisie',
    rightsReserved: '© 2026 Koulni - Tous droits réservés',

    home: 'Accueil & Menu',
    myRestaurant: 'Espace Restaurant',
    adminPortal: 'Administration',
    login: 'Connexion',
    logout: 'Déconnexion',
    myProfile: 'Mon Compte',
    cart: 'Mon Panier',
    trackActiveOrder: 'Suivre ma commande',

    greetingGuest: 'Bienvenue sur Koulni !',
    greetingUser: (name: string) => `Bienvenue, ${name.split(' ')[0]} !`,
    heroSubtitle: 'De quoi avez-vous envie aujourd\'hui ? Mlawi bien chaud, Chapati, Casse-croûte, Kafteji ou Pizza italienne livrés chez vous.',
    searchPlaceholder: 'Que voulez-vous manger ? (Mlawi, Chapati, Pizza...)',
    clearSearch: 'Effacer',
    exclusiveBadge: 'Exclusif',

    allCategories: 'Tous les plats',
    categoriesTitle: 'Catégories de repas',
    viewAll: 'Voir tout',
    catMlawi: 'Mlawi',
    catChapati: 'Chapati',
    catKaskrout: 'Casse-croûte',
    catPizza: 'Pizza',
    catTacos: 'Tacos',
    catBurger: 'Burger',
    catKafteji: 'Kafteji',
    catDrinks: 'Boissons',

    specialOffersTitle: 'Offres & Promotions Koulni',
    specialOffersBadge: 'Prix réduits 🔥',
    restaurantsTitle: 'Restaurants disponibles à Bir Ali Ben Khalifa',
    restaurantsSubtitle: 'Restaurants locaux prêts à préparer et livrer vos commandes',
    demoBadge: 'Données Démo',
    popularDishesTitle: 'Les plats les plus demandés à Bir Ali',
    searchResultsTitle: (q: string, count: number) => `Résultats pour "${q}" (${count})`,
    categoryDishesTitle: (cat: string, count: number) => `Plats dans la catégorie ${cat} (${count})`,
    popularDishesSubtitle: 'Préparés et cuits à la minute sur commande',
    noDishesFound: 'Aucun plat correspondant à votre recherche',
    noDishesFoundDesc: 'Essayez de chercher mlawi, chapati ou sélectionnez une autre catégorie.',
    showAllDishes: 'Afficher tous les plats',

    popularBadge: 'Populaire',
    offerBadge: 'Promo Spéciale 🔥',
    minutes: 'min',
    currency: 'TND',
    addNotesTooltip: 'Ajouter une note spéciale (sans piment, extra fromage...)',
    addToCart: 'Ajouter au panier',
    addedToCart: 'Ajouté !',
    outOfStock: 'Épuisé aujourd\'hui',
    customizeDishTitle: (dish: string) => `Personnaliser : ${dish}`,
    customizeDishDesc: 'Indiquez vos préférences (ex: sans oignon, harissa en plus, sauce algérienne...)',
    customizeDishPlaceholder: 'Écrivez votre remarque ici...',
    cancel: 'Annuler',
    confirmAndAdd: 'Confirmer & Ajouter',

    openNow: 'Ouvert maintenant 🟢',
    closed: 'Fermé actuellement',
    deliveryFee: 'Frais de livraison',
    viewMenu: 'Consulter le menu',
    backToRestaurants: 'Retour aux restaurants',
    allMenu: (count: number) => `Tout le menu (${count})`,

    cartTitle: 'Mon Panier',
    cartEmptyTitle: 'Votre panier est vide',
    cartEmptyDesc: 'Vous n\'avez pas encore choisi ? Choisissez un délicieux mlawi chaud, un chapati ou une pizza !',
    browseFoodNow: 'Explorer les plats maintenant',
    orderedDishes: (count: number) => `Articles commandés (${count})`,
    clearCartBtn: 'Vider le panier',
    deliveryDetailsTitle: 'Adresse de livraison à Bir Ali Ben Khalifa',
    neighborhoodLabel: 'Quartier / Secteur',
    addressLabel: 'Adresse détaillée / Point de repère',
    addressPlaceholder: 'Ex: Près de la grande mosquée, rue Ennour, maison bleue',
    notesLabel: 'Note pour le restaurant ou le livreur (optionnel)',
    notesPlaceholder: 'Ex: Sans oignon, bien chaud, harissa supplémentaire...',
    paymentMethod: 'Mode de paiement :',
    cashPayment: 'Paiement en espèces à la livraison',
    subtotalLabel: 'Sous-total plats :',
    deliveryFeeLabel: 'Frais de livraison (Bir Ali) :',
    totalLabel: 'Total à payer :',
    confirmOrderBtn: 'Confirmer la commande 🛵',
    confirming: '⏳ Confirmation en cours...',
    loginToOrderBtn: 'Connectez-vous pour commander 🔐',
    loginToOrderDesc: 'La connexion vous permet de suivre votre commande pas-à-pas',

    activeBannerPending: 'Votre commande est reçue, en attente du restaurant',
    activeBannerAccepted: 'Le restaurant a validé et prépare les ingrédients',
    activeBannerPreparing: 'Votre plat est en cours de cuisson sur le tajine',
    activeBannerDelivering: 'Le livreur est en route vers vous à Bir Ali Ben Khalifa !',
    activeBannerSubtitle: 'Koulni Bir Ali Ben Khalifa',
    trackLiveBtn: 'Suivre en direct',
    cashDueLabel: 'Montant à payer (Espèces) :',
    stepPending: 'Enregistrée',
    stepAccepted: 'Validée',
    stepPreparing: 'En préparation',
    stepDelivering: 'En livraison 🛵',
    stepDelivered: 'Livrée',
    stepCancelled: 'Annulée',

    trackingModalTitle: 'Suivi de commande en temps réel',
    trackingModalSubtitle: 'Mise à jour en direct jusqu\'à la livraison',
    deliveredCelebration: (name: string) => `Bon appétit ${name} ! Merci d\'avoir choisi Koulni à Bir Ali Ben Khalifa.`,
    deliveredTitle: 'Commande livrée avec succès !',
    cancelledTitle: 'Commande annulée',
    cancelledDesc: 'Désolé, la commande n\'a pas pu être honorée par le restaurant. Veuillez réessayer.',
    currentStatusBadge: 'État actuel',
    restaurantLabel: 'Restaurant :',
    customerLabel: 'Client :',
    customerNotesPrompt: 'Votre note :',
    refreshTooltip: 'Actualiser maintenant',

    authModalSubtitle: 'Livraison de repas exclusivement à Bir Ali Ben Khalifa',
    loginTab: 'Connexion',
    registerTab: 'Nouveau compte',
    nameLabel: 'Nom et Prénom',
    namePlaceholder: 'Ex: Mohamed Salah Ben Amara',
    phoneLabel: 'Numéro tunisien (8 chiffres)',
    phonePlaceholder: 'Ex: 98123456 ou 20111222',
    passwordLabel: 'Mot de passe',
    loginSubmit: 'Me connecter 🚀',
    registerSubmit: 'Créer mon compte ✨',
    quickCustomerFill: '👤 Remplissage rapide compte client test (Mohamed)',
    orRegisterNew: 'Ou inscrivez-vous avec votre numéro tunisien',

    profileTitle: 'Profil & Adresse enregistrée',
    editProfile: 'Modifier mes infos',
    cancelEdit: 'Annuler',
    saveChanges: 'Enregistrer',
    phoneText: 'Téléphone :',
    defaultNeighborhood: 'Quartier par défaut :',
    defaultAddress: 'Adresse détaillée :',
    pastOrdersTitle: (count: number) => `Vos commandes précédentes (${count})`,
    noPastOrders: 'Vous n\'avez pas encore de commandes. Commandez un bon plat dès maintenant !',
    loadingOrders: '⏳ Chargement de vos commandes...',
    trackOrderAction: 'Suivre 🛵',

    restPortalBadge: 'Espace Restaurateurs',
    restPortalSubtitle: 'Recevez les commandes en direct, gérez les cuissons et mettez à jour votre menu à Bir Ali Ben Khalifa.',
    restSwitchAdmin: 'Changer de restaurant (Supervision Admin) :',
    restLockedBadge: 'Votre compte est lié exclusivement à :',
    incomingOrdersTab: (count: number) => `Commandes reçues (${count})`,
    manageMenuTab: (count: number) => `Gestion du menu (${count})`,
    netRevenueTitle: '💰 Total net restaurant (hors livraison) :',
    netRevenueNote: 'Les frais de livraison reviennent aux livreurs et à la plateforme Koulni.',
    noIncomingOrders: 'Aucune commande reçue pour le moment',
    noIncomingOrdersDesc: 'Les nouvelles commandes des habitants de Bir Ali s\'afficheront ici instantanément !',
    newOrderBadge: 'Nouvelle commande 🔔',
    orderNumberLabel: 'N° Commande',
    customerNotesTitle: 'Remarque du client :',
    deliveryHandledByPlatform: '🛵 Livraison gérée par Koulni (Coordonnées client confidentielles, réservées au livreur)',
    kitchenInstructions: 'Instructions de préparation :',
    anonymousClient: 'Commande Client Koulni',
    restaurantAccountNet: 'Part restaurant (plats uniquement) :',
    deliveryFeePlatformNote: 'Frais de livraison (Plateforme / Livreur) :',
    clientTotalAmount: 'Total payé par le client (au livreur) :',
    acceptOrderBtn: 'Accepter',
    rejectOrderBtn: 'Refuser',
    startCookingBtn: 'Lancer la cuisson 🍳',
    handToCourierBtn: 'Remettre au livreur 🛵',
    deliveredSuccessBtn: 'Livraison terminée ✓',
    addNewDishBtn: 'Ajouter un plat',
    menuItemAvailable: 'Disponible',
    menuItemOutOfStock: 'Épuisé aujourd\'hui',
    editPriceBtn: 'Modifier le prix',
    addDishModalTitle: (rest: string) => `Ajouter un plat au menu de ${rest}`,
    addDishModalDesc: 'Renseignez les informations du plat pour l\'afficher aux clients de Bir Ali.',
    dishNameLabel: 'Nom du plat',
    dishCategoryLabel: 'Catégorie',
    dishPriceLabel: 'Prix (TND)',
    dishDescLabel: 'Description & Ingrédients',
    dishImageLabel: 'URL de l\'image (optionnel)',
    saveDishBtn: 'Enregistrer le plat',

    // Delivery Courier Portal
    deliveryPortal: 'Espace Livreur',
    deliveryPortalBadge: 'Espace Livreur Officiel',
    deliverySubtitle: 'Prenez en charge les livraisons, consultez l\'adresse exacte à Bir Ali et confirmez la remise client avec encaissement cash.',
    deliveriesInTransitTab: (count: number) => `Mes livraisons (${count})`,
    deliveriesAvailableTab: (count: number) => `Prêtes à récupérer (${count})`,
    deliveriesCompletedTab: (count: number) => `Livrées aujourd'hui (${count})`,
    takeDeliveryBtn: 'Prendre en charge la livraison 🛵',
    confirmHandoverBtn: 'Confirmer la remise & encaissement cash ✓',
    cashToCollect: 'Montant cash à encaisser auprès du client :',
    clientDestination: 'Adresse de livraison du client :',
    clientPhoneLabel: 'Téléphone du client :',
    callClient: 'Appeler le client',
    callRestaurant: 'Appeler le restaurant',
    quickCourierFill: '🛵 Remplissage rapide compte Livreur (Anouar Trabelsi)',
    totalCashCollected: 'Total espèces collectées (à reverser) :',
    noDeliveriesTitle: 'Aucune livraison pour le moment',
    noDeliveriesDesc: 'Les commandes prêtes des restaurants de Bir Ali Ben Khalifa s\'afficheront ici pour livraison !',
    assignedToYou: 'En cours de livraison par vous',
    readyForPickup: 'Prête au restaurant',
    restaurantPickupAddress: 'Adresse du restaurant pour récupération :',

    // Multiple Delivery Drivers System
    statusAvailable: 'Disponible 🟢',
    statusBusy: 'Occupé en course 🟡',
    statusOffline: 'Hors ligne (Repos) 🔴',
    driverAvailability: 'Statut de disponibilité :',
    driverPersonalStats: 'Mon Tableau de Bord & Gains Personnels',
    myDeliveriesCount: 'Mes courses livrées :',
    myActiveDeliveriesCount: 'Mes livraisons en cours :',
    myDeliveryEarnings: 'Mes gains livraison (Revenus nets) :',
    myCashToHandover: 'Total espèces à reverser :',
    deliveryAlreadyTaken: 'Cette commande a déjà été acceptée par un autre livreur !',
    offlineWarning: 'Vous êtes actuellement hors ligne. Activez le mode "Disponible" pour accepter de nouvelles livraisons.',
    driverLockedNote: '🔒 Cette livraison vous est assignée exclusivement. Aucun autre livreur ne peut la modifier.',
    driverOtherAssigned: (name: string) => `Prise en charge par ${name}`,
    driverStatusChanged: 'Statut de disponibilité mis à jour avec succès',
    driverAccount: (name: string) => `Espace personnel : ${name}`,
    quickCourier1Fill: '🛵 Livreur 1 : Anouar Trabelsi (21000111)',
    quickCourier2Fill: '🛵 Livreur 2 : Houssem Khelifi (21000222)',
    quickCourier3Fill: '🛵 Livreur 3 : Wael Ferjani (21000333)',
    accountTypeLabel: 'Type de compte à créer :',
    accountTypeCustomer: '👤 Client (Commander des repas)',
    accountTypeDelivery: '🛵 Livreur (Rejoindre la flotte Koulni)',
    deliveriesCancelledTab: (count: number) => `Annulées (${count})`,
    myCancelledCount: 'Mes livraisons annulées :',
    noCancelledTitle: 'Aucune livraison annulée',
    noCancelledDesc: 'Votre historique est parfait ! Aucune livraison qui vous a été assignée n\'a été annulée.',
    completedDeliveriesCard: 'Nombre de livraisons terminées',
    activeDeliveriesCard: 'Mes livraisons actives',
    cancelledDeliveriesCard: 'Mes livraisons annulées',
    totalEarningsCard: 'Mes gains totaux',
    cancellationReason: 'Raison de l\'annulation :',
    cancelledBadge: 'Annulée ❌',

    // Sequential Delivery Workflow (5 Steps)
    workflowWaiting: 'En attente de livreur',
    workflowAccepted: 'Acceptée par le livreur',
    workflowPickedUp: 'Récupérée au restaurant',
    workflowOnTheWay: 'En route vers le client',
    workflowDelivered: 'Livrée avec succès',
    btnMarkPickedUp: 'Confirmer le retrait au restaurant 📦',
    btnMarkOnTheWay: 'En route vers le client 🛵',
    btnMarkDelivered: 'Confirmer livraison & encaissement cash ✓',
    workflowStepLabel: 'Suivi séquentiel de livraison',

    // Notifications System (All Accounts)
    notificationsTitle: 'Centre de Notifications & Alertes',
    notificationsSubtitle: 'Alertes en direct pour le suivi de vos commandes, cuisine et livraisons',
    noNotifications: 'Aucune notification pour le moment',
    noNotificationsDesc: 'Toutes les mises à jour relatives à vos commandes, restaurants ou courses à Bir Ali s\'afficheront ici en direct !',
    markAllAsRead: 'Tout marquer comme lu',
    allNotificationsTab: 'Toutes',
    unreadNotificationsTab: 'Non lues',
    deleteNotification: 'Supprimer',
    testNotificationBtn: '🔔 Envoyer une notification test',
    newNotificationArrival: 'Nouvelle notification reçue !',
    viewOrderTracking: 'Suivre la commande 🛵',
    soundNotificationOn: 'Son activé',
    soundNotificationOff: 'Son coupé',
    justNow: 'À l\'instant',
    minutesAgo: (m: number) => `Il y a ${m} min`,
    hoursAgo: (h: number) => `Il y a ${h} h`,
  },
};

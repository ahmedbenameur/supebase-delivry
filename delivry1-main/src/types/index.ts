export type UserRole = 'customer' | 'restaurant' | 'delivery' | 'admin';

export type PortalType = 'customer' | 'courier' | 'restaurant' | 'admin';

export type DeliveryAvailability = 'available' | 'busy' | 'offline';

export type StoreType = 'restaurant' | 'grocery' | 'pharmacy' | 'shop';

export type AdminApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface CustomerAddress {
  id: string;
  label: string;
  neighborhood: string;
  address: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  uid?: string;
  email?: string;
  name: string;
  phone: string; // Tunisian phone number e.g. 98123456
  role: UserRole;
  neighborhood: string; // Bir Ali Ben Khalifa neighborhood
  address: string; // Detailed street/landmark
  addresses?: CustomerAddress[];
  restaurantId?: string; // If role === 'restaurant'
  deliveryStatus?: DeliveryAvailability; // If role === 'delivery'
  vehicleType?: string; // If role === 'delivery'
  isSuspended?: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token?: string;
  user: User;
  message?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  image: string;
  storeType?: StoreType;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  restaurantOwnerUid?: string;
  categoryId: string;
  name: string;
  description: string;
  price: number; // In TND (e.g. 4.500)
  image: string;
  isPopular?: boolean;
  isOffer?: boolean;
  discountPrice?: number;
  isAvailable: boolean;
  preparationTimeMinutes: number;
}

export interface Restaurant {
  id: string;
  name: string;
  storeType: StoreType;
  categoryIds: string[];
  description: string;
  location: string;
  neighborhood: string;
  phone: string;
  ownerUid?: string;
  rating: number;
  reviewCount: number;
  isOpen: boolean;
  openingHours?: string;
  commissionRate?: number;
  estimatedDeliveryTime: string;
  deliveryFee: number;
  minOrder: number;
  image: string;
  isDemo: boolean;
}

export type OrderStatus =
  | 'pending_admin_approval' // بانتظار موافقة الإدارة
  | 'approved_by_admin' // معتمد من الإدارة وأرسل للمتجر
  | 'rejected_by_admin' // مرفوض من الإدارة
  | 'pending' // (توافق قديم) في الانتظار
  | 'accepted' // تم قبول الطلب من المتجر
  | 'preparing' // قيد التحضير
  | 'delivering' // خرج مع عامل التوصيل
  | 'delivered' // تم التوصيل بالصحة والعافية
  | 'cancelled'; // ملغي

export type DeliveryWorkflowStatus =
  | 'waiting_for_driver' // بانتظار عامل التوصيل
  | 'accepted_by_driver' // قبلها عامل التوصيل
  | 'picked_up' // تم الاستلام من المطعم
  | 'on_the_way' // في الطريق إلى الزبون
  | 'delivered'; // تم التوصيل بنجاح

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

export interface AdminActionHistoryEntry {
  action: 'submitted' | 'approved' | 'rejected' | 'courier_assigned';
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  time: string;
  reason?: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  restaurantId: string;
  restaurantName: string;
  restaurantOwnerUid?: string;
  storeType?: StoreType;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  commissionAmount?: number;
  total: number;
  status: OrderStatus;
  adminApprovalStatus: AdminApprovalStatus;
  adminApprovedBy?: string;
  adminApprovedByName?: string;
  adminApprovedAt?: string;
  adminRejectedBy?: string;
  adminRejectedByName?: string;
  adminRejectedAt?: string;
  adminRejectionReason?: string;
  deliveryWorkflowStatus?: DeliveryWorkflowStatus;
  deliveryPoolOpen?: boolean;
  deliveryNeighborhood: string;
  deliveryAddress: string;
  customerNotes?: string;
  paymentMethod: 'cash_on_delivery';
  courierId?: string;
  courierName?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: {
    status: OrderStatus;
    time: string;
    note?: string;
    actorId?: string;
    actorRole?: UserRole;
  }[];
  adminActionHistory?: AdminActionHistoryEntry[];
}

export interface PayoutRecord {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientRole: 'delivery' | 'restaurant';
  amount: number;
  note: string;
  status: 'paid' | 'pending';
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  category: 'order' | 'delivery' | 'payment' | 'other';
  subject: string;
  message: string;
  orderId?: string;
  status: 'open' | 'in_progress' | 'resolved';
  adminReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId?: string;
  targetRole?: UserRole;
  restaurantId?: string;
  restaurantOwnerUid?: string;
  title: string;
  titleFr: string;
  message: string;
  messageFr: string;
  type: 'new_order' | 'order_status' | 'pickup_ready' | 'delivering' | 'delivered' | 'cancelled' | 'system';
  orderId?: string;
  orderNumber?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AppSettings {
  defaultDeliveryFee: number;
  minOrderAmount: number;
  defaultCommissionRate: number;
  allowNewRegistrations: boolean;
  supportPhone: string;
  announcement?: string;
  city: 'بئر علي بن خليفة';
}

export interface RestaurantAnalytics {
  restaurant: Restaurant;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    activeOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    grossRevenue: number;
    commissionRate: number;
    platformCommission: number;
    netPayout: number;
  };
  topItems: { name: string; quantity: number; revenue: number }[];
  dailyRevenue: { date: string; orders: number; revenue: number }[];
}

export interface CourierOverview {
  orders: Order[];
  payouts: PayoutRecord[];
  stats: {
    availableCount: number;
    activeCount: number;
    completedCount: number;
    cancelledCount: number;
    totalEarnings: number;
    totalCashToHandover: number;
    paidOutTotal: number;
  };
}

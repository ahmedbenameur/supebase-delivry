import {
  AppNotification,
  AppSettings,
  AuthResponse,
  Category,
  CourierOverview,
  CustomerAddress,
  DeliveryAvailability,
  DeliveryWorkflowStatus,
  MenuItem,
  Order,
  OrderStatus,
  PayoutRecord,
  PortalType,
  Restaurant,
  RestaurantAnalytics,
  StoreType,
  SupportTicket,
  User,
  UserRole,
} from './types';

// In-memory bearer fallback alongside HttpOnly session cookie (never stored in localStorage)
let inMemoryToken: string | null = null;

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && path !== '/api/auth/login' && path !== '/api/auth/register') {
      inMemoryToken = null;
    }
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      errorFr?: string;
      status?: number;
    };
    if (data.errorFr) err.errorFr = data.errorFr;
    err.status = res.status;
    throw err;
  }

  return data as T;
}

export const api = {
  // Auth & Profile
  register: async (payload: {
    name: string;
    phone: string;
    password: string;
    neighborhood: string;
    address: string;
    role?: 'customer' | 'delivery';
    portal?: PortalType;
    vehicleType?: string;
  }): Promise<AuthResponse> => {
    const data = await request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.token) setAuthToken(data.token);
    return data;
  },

  login: async (payload: { phone: string; password: string; portal?: PortalType }): Promise<AuthResponse> => {
    const data = await request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (data.token) setAuthToken(data.token);
    return data;
  },

  logout: async () => {
    setAuthToken(null);
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network failure on logout
    }
  },

  getMe: async (): Promise<{ user: User }> => {
    return request<{ user: User }>('/api/auth/me');
  },

  updateProfile: async (payload: Partial<User>): Promise<{ message: string; user: User }> => {
    return request<{ message: string; user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  // Settings & Catalog
  getSettings: async (): Promise<AppSettings> => {
    return request<AppSettings>('/api/settings');
  },

  getCategories: async (storeType?: StoreType | 'all'): Promise<Category[]> => {
    const qs = storeType && storeType !== 'all' ? `?storeType=${encodeURIComponent(storeType)}` : '';
    return request<Category[]>(`/api/categories${qs}`);
  },

  getRestaurants: async (category?: string, storeType?: StoreType | 'all'): Promise<Restaurant[]> => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (storeType && storeType !== 'all') params.set('storeType', storeType);
    const qs = params.toString();
    return request<Restaurant[]>(`/api/restaurants${qs ? `?${qs}` : ''}`);
  },

  getRestaurant: async (id: string): Promise<{ restaurant: Restaurant; menuItems: MenuItem[] }> => {
    return request<{ restaurant: Restaurant; menuItems: MenuItem[] }>(`/api/restaurants/${encodeURIComponent(id)}`);
  },

  getMenuItems: async (params?: {
    category?: string;
    restaurant?: string;
    search?: string;
    popular?: boolean;
    offers?: boolean;
    storeType?: StoreType | 'all';
  }): Promise<MenuItem[]> => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.set('category', params.category);
    if (params?.restaurant) searchParams.set('restaurant', params.restaurant);
    if (params?.search) searchParams.set('search', params.search);
    if (params?.popular) searchParams.set('popular', 'true');
    if (params?.offers) searchParams.set('offers', 'true');
    if (params?.storeType && params.storeType !== 'all') searchParams.set('storeType', params.storeType);
    const qs = searchParams.toString();
    return request<MenuItem[]>(`/api/menu-items${qs ? `?${qs}` : ''}`);
  },

  // Customer Saved Addresses & Support
  getCustomerAddresses: async (): Promise<CustomerAddress[]> => {
    return request<CustomerAddress[]>('/api/customer/addresses');
  },

  addCustomerAddress: async (payload: {
    label: string;
    neighborhood: string;
    address: string;
    isDefault?: boolean;
  }): Promise<{ addresses: CustomerAddress[]; user: User }> => {
    return request('/api/customer/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateCustomerAddress: async (
    id: string,
    payload: Partial<CustomerAddress>
  ): Promise<{ addresses: CustomerAddress[]; user: User }> => {
    return request(`/api/customer/addresses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteCustomerAddress: async (id: string): Promise<{ addresses: CustomerAddress[]; user: User }> => {
    return request(`/api/customer/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getSupportTickets: async (): Promise<SupportTicket[]> => {
    return request<SupportTicket[]>('/api/customer/support');
  },

  createSupportTicket: async (payload: {
    category: 'order' | 'delivery' | 'payment' | 'other';
    subject: string;
    message: string;
    orderId?: string;
  }): Promise<{ ticket: SupportTicket }> => {
    return request('/api/customer/support', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Orders
  createOrder: async (payload: {
    restaurantId: string;
    items: { menuItemId: string; quantity: number; notes?: string }[];
    deliveryNeighborhood: string;
    deliveryAddress: string;
    customerNotes?: string;
    customerPhone?: string;
    customerName?: string;
    paymentMethod?: 'cash_on_delivery';
    clientSubmissionId?: string;
  }): Promise<{ message: string; order: Order; deduplicated?: boolean }> => {
    return request<{ message: string; order: Order; deduplicated?: boolean }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMyOrders: async (): Promise<Order[]> => {
    return request<Order[]>('/api/orders/my-orders');
  },

  getOrder: async (id: string): Promise<Order> => {
    return request<Order>(`/api/orders/${encodeURIComponent(id)}`);
  },

  updateOrderStatus: async (
    id: string,
    status: OrderStatus,
    note?: string
  ): Promise<{ success: boolean; message: string; order: Order }> => {
    return request(`/api/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    });
  },

  // Restaurant Portal (strictly restaurant role)
  getRestaurantMe: async (): Promise<{
    restaurant: Restaurant;
    menu: MenuItem[];
    analytics: RestaurantAnalytics;
  }> => {
    return request('/api/restaurant-portal/me');
  },

  getRestaurantOrders: async (): Promise<Order[]> => {
    return request<Order[]>('/api/restaurant-portal/orders');
  },

  updateRestaurantSettings: async (payload: {
    isOpen?: boolean;
    openingHours?: string;
    estimatedDeliveryTime?: string;
    minOrder?: number;
    description?: string;
    phone?: string;
  }): Promise<{ message: string; restaurant: Restaurant }> => {
    return request('/api/restaurant-portal/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  addMenuItem: async (payload: {
    name: string;
    categoryId: string;
    price: number;
    description: string;
    image?: string;
    preparationTimeMinutes?: number;
  }): Promise<{ message: string; item: MenuItem }> => {
    return request('/api/restaurant-portal/menu-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateMenuItem: async (id: string, payload: Partial<MenuItem>): Promise<{ message: string; item: MenuItem }> => {
    return request(`/api/restaurant-portal/menu-items/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteMenuItem: async (id: string): Promise<{ message: string }> => {
    return request(`/api/restaurant-portal/menu-items/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // Courier Portal (strictly delivery role)
  getCourierOverview: async (): Promise<CourierOverview> => {
    return request<CourierOverview>('/api/courier/overview');
  },

  getDeliveryOrders: async (): Promise<Order[]> => {
    return request<Order[]>('/api/delivery-portal/orders');
  },

  pickupOrder: async (id: string): Promise<{ success: boolean; message: string; order: Order; user?: User }> => {
    return request(`/api/delivery-portal/orders/${encodeURIComponent(id)}/pickup`, {
      method: 'POST',
    });
  },

  advanceDeliveryWorkflow: async (
    id: string,
    step: DeliveryWorkflowStatus
  ): Promise<{ success: boolean; message: string; order: Order; user?: User }> => {
    return request(`/api/delivery-portal/orders/${encodeURIComponent(id)}/workflow`, {
      method: 'PATCH',
      body: JSON.stringify({ step }),
    });
  },

  deliverOrder: async (id: string): Promise<{ success: boolean; message: string; order: Order; user?: User }> => {
    return request(`/api/delivery-portal/orders/${encodeURIComponent(id)}/deliver`, {
      method: 'POST',
    });
  },

  updateDeliveryStatus: async (status: DeliveryAvailability): Promise<{ message: string; user: User }> => {
    return request('/api/delivery-portal/status', {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  // Admin Portal (strictly admin role)
  getAdminOverview: async (): Promise<{
    stats: {
      totalOrders: number;
      pendingApprovalOrders: number;
      activeDeliveries: number;
      pendingOrders: number;
      deliveredOrders: number;
      cancelledOrders: number;
      totalCustomers: number;
      totalCouriers: number;
      totalRestaurants: number;
      totalMenuItems: number;
      totalRevenue: number;
      deliveryFeesCollected: number;
      platformCommissions: number;
      openSupportTickets: number;
    };
    restaurants: Restaurant[];
    users: User[];
    customers: User[];
    orders: Order[];
    recentOrders: Order[];
    payouts: PayoutRecord[];
    supportTickets: SupportTicket[];
    settings: AppSettings;
  }> => {
    return request('/api/admin/overview');
  },

  approveOrderAdmin: async (id: string): Promise<{ success: boolean; message: string; order: Order }> => {
    return request(`/api/admin/orders/${encodeURIComponent(id)}/approve`, { method: 'POST' });
  },

  rejectOrderAdmin: async (id: string, reason: string): Promise<{ success: boolean; message: string; order: Order }> => {
    return request(`/api/admin/orders/${encodeURIComponent(id)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },

  assignCourierAdmin: async (id: string, courierId: string): Promise<{ success: boolean; message: string; order: Order }> => {
    return request(`/api/admin/orders/${encodeURIComponent(id)}/assign-courier`, {
      method: 'POST',
      body: JSON.stringify({ courierId }),
    });
  },

  createRestaurantAdmin: async (payload: {
    name: string;
    storeType: StoreType;
    neighborhood: string;
    location: string;
    phone: string;
    description?: string;
    deliveryFee?: number;
    minOrder?: number;
    commissionRate?: number;
    openingHours?: string;
  }): Promise<{ message: string; restaurant: Restaurant }> => {
    return request('/api/admin/restaurants', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateRestaurantAdmin: async (
    id: string,
    payload: Partial<Restaurant>
  ): Promise<{ message: string; restaurant: Restaurant }> => {
    return request(`/api/admin/restaurants/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateUserRoleAdmin: async (
    targetId: string,
    role: UserRole,
    restaurantId?: string
  ): Promise<{ message: string; user: User }> => {
    return request(`/api/admin/users/${encodeURIComponent(targetId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role, restaurantId }),
    });
  },

  updateUserStatusAdmin: async (
    targetId: string,
    payload: { isSuspended?: boolean; deliveryStatus?: DeliveryAvailability }
  ): Promise<{ message: string; user: User }> => {
    return request(`/api/admin/users/${encodeURIComponent(targetId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  createPayoutAdmin: async (payload: {
    recipientId: string;
    recipientRole: 'delivery' | 'restaurant';
    amount: number;
    note: string;
  }): Promise<{ message: string; payout: PayoutRecord }> => {
    return request('/api/admin/payouts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  replySupportAdmin: async (
    id: string,
    payload: { status: 'open' | 'in_progress' | 'resolved'; adminReply: string }
  ): Promise<{ message: string; ticket: SupportTicket }> => {
    return request(`/api/admin/support/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  updateAdminSettings: async (payload: {
    defaultDeliveryFee?: number;
    minOrderAmount?: number;
    defaultCommissionRate?: number;
    supportPhone?: string;
    allowNewRegistrations?: boolean;
    announcement?: string;
  }): Promise<{ message: string; settings: AppSettings }> => {
    return request('/api/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  resetDemo: async (): Promise<{ message: string }> => {
    return request('/api/admin/seed-reset', { method: 'POST' });
  },

  // Notifications
  getNotifications: async (): Promise<AppNotification[]> => {
    return request<AppNotification[]>('/api/notifications');
  },

  markNotificationRead: async (id: string): Promise<{ message: string; notification: AppNotification }> => {
    return request(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
  },

  markAllNotificationsRead: async (): Promise<{ message: string }> => {
    return request('/api/notifications/read-all', { method: 'POST' });
  },

  deleteNotification: async (id: string): Promise<{ message: string }> => {
    return request(`/api/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  sendTestNotification: async (): Promise<{ message: string; notification: AppNotification }> => {
    return request('/api/notifications/test', { method: 'POST' });
  },
};

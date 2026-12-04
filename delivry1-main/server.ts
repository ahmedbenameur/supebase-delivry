import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import {
  initSupabaseStore,
  isSupabaseEnabled,
  readCache,
  setCache,
  flushStore,
} from './server/supabaseStore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// Persistent database file path
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'koulni_db.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Password hashing helper
function hashPassword(password: string, salt = 'koulni_bir_ali_salt_2026'): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 32, 'sha256').toString('hex');
}

// Token generation
function generateToken(userId: string): string {
  const payload = `${userId}:${Date.now()}:${crypto.randomBytes(12).toString('hex')}`;
  return Buffer.from(payload).toString('base64');
}

function parseToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const parts = decoded.split(':');
    return parts[0] || null;
  } catch {
    return null;
  }
}

// Cookie helpers (HttpOnly session cookie so no auth token lives in localStorage)
const SESSION_COOKIE_NAME = 'koulni_session';

function parseCookies(req: express.Request): Record<string, string> {
  const raw = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!raw) return out;
  raw.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      const k = pair.slice(0, idx).trim();
      const v = pair.slice(idx + 1).trim();
      if (k) {
        try {
          out[k] = decodeURIComponent(v);
        } catch {
          out[k] = v;
        }
      }
    }
  });
  return out;
}

function setSessionCookie(req: express.Request, res: express.Response, token: string) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin || '').startsWith('https://');
  const maxAge = 7 * 24 * 60 * 60;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin || '').startsWith('https://');
  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

// Types for DB
type UserRole = 'customer' | 'restaurant' | 'delivery' | 'admin';
type PortalType = 'customer' | 'courier' | 'restaurant' | 'admin';
type StoreType = 'restaurant' | 'grocery' | 'pharmacy' | 'shop';
type AdminApprovalStatus = 'pending' | 'approved' | 'rejected';

interface CustomerAddress {
  id: string;
  label: string;
  neighborhood: string;
  address: string;
  isDefault?: boolean;
}

interface DBUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  passwordHash: string;
  role: UserRole;
  neighborhood: string;
  address: string;
  addresses?: CustomerAddress[];
  restaurantId?: string;
  deliveryStatus?: 'available' | 'busy' | 'offline';
  vehicleType?: string;
  isSuspended?: boolean;
  createdAt: string;
}

interface DBCategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
  image: string;
  storeType?: StoreType;
}

interface DBRestaurant {
  id: string;
  name: string;
  storeType: StoreType;
  categoryIds: string[];
  description: string;
  location: string;
  neighborhood: string;
  phone: string;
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

interface DBMenuItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  image: string;
  isPopular?: boolean;
  isOffer?: boolean;
  discountPrice?: number;
  isAvailable: boolean;
  preparationTimeMinutes: number;
}

interface DBOrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

type DeliveryWorkflowStatus =
  | 'waiting_for_driver'
  | 'accepted_by_driver'
  | 'picked_up'
  | 'on_the_way'
  | 'delivered';

type DBOrderStatus =
  | 'pending_admin_approval'
  | 'approved_by_admin'
  | 'rejected_by_admin'
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'delivering'
  | 'delivered'
  | 'cancelled';

interface DBAdminActionHistoryEntry {
  action: 'submitted' | 'approved' | 'rejected' | 'courier_assigned';
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  time: string;
  reason?: string;
  note?: string;
}

interface DBOrder {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  restaurantId: string;
  restaurantName: string;
  storeType?: StoreType;
  items: DBOrderItem[];
  subtotal: number;
  deliveryFee: number;
  commissionAmount?: number;
  total: number;
  status: DBOrderStatus;
  adminApprovalStatus: AdminApprovalStatus;
  adminApprovedBy?: string;
  adminApprovedByName?: string;
  adminApprovedAt?: string;
  adminRejectedBy?: string;
  adminRejectedByName?: string;
  adminRejectedAt?: string;
  adminRejectionReason?: string;
  deliveryWorkflowStatus?: DeliveryWorkflowStatus;
  deliveryNeighborhood: string;
  deliveryAddress: string;
  customerNotes?: string;
  paymentMethod: 'cash_on_delivery';
  courierId?: string;
  courierName?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: {
    status: DBOrderStatus;
    time: string;
    note?: string;
    actorId?: string;
    actorRole?: UserRole;
  }[];
  adminActionHistory?: DBAdminActionHistoryEntry[];
}

interface DBPayoutRecord {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientRole: 'delivery' | 'restaurant';
  amount: number;
  note: string;
  status: 'paid' | 'pending';
  createdAt: string;
}

interface DBSupportTicket {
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

interface DBNotification {
  id: string;
  userId?: string;
  targetRole?: UserRole;
  restaurantId?: string;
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

interface DBData {
  users: DBUser[];
  tokens: Record<string, string>;
  categories: DBCategory[];
  restaurants: DBRestaurant[];
  menuItems: DBMenuItem[];
  orders: DBOrder[];
  payouts: DBPayoutRecord[];
  supportTickets: DBSupportTicket[];
  notifications: DBNotification[];
  settings: {
    defaultDeliveryFee: number;
    minOrderAmount: number;
    defaultCommissionRate: number;
    allowNewRegistrations: boolean;
    supportPhone: string;
    announcement: string;
    city: string;
  };
}

const PORTAL_ROLE_MAP: Record<PortalType, UserRole> = {
  customer: 'customer',
  courier: 'delivery',
  restaurant: 'restaurant',
  admin: 'admin',
};

function getExtraCategories(): DBCategory[] {
  return [
    {
      id: 'cat-grocery',
      name: 'بقالة ومواد غذائية',
      slug: 'grocery',
      icon: '🛒',
      storeType: 'grocery',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-pharmacy',
      name: 'شبه صيدلية وعناية',
      slug: 'pharmacy',
      icon: '💊',
      storeType: 'pharmacy',
      image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-shop',
      name: 'متاجر ومكتبة وهدايا',
      slug: 'shop',
      icon: '🛍️',
      storeType: 'shop',
      image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=600&q=80',
    },
  ];
}

function getExtraStores(): DBRestaurant[] {
  return [
    {
      id: 'rest-grocery-1',
      name: 'مغازة وبقالة النور (تجريبي)',
      storeType: 'grocery',
      categoryIds: ['cat-grocery', 'cat-drinks'],
      description: 'مواد غذائية طازجة، زيت زيتون بئر علي، حليب ومشتقاته، خضر وغلال يومية.',
      location: 'نهج السوق المركزي، بئر علي بن خليفة',
      neighborhood: 'حي النور',
      phone: '26111222',
      rating: 4.8,
      reviewCount: 47,
      isOpen: true,
      openingHours: '07:00 - 22:00',
      commissionRate: 10,
      estimatedDeliveryTime: '20 - 30 دقيقة',
      deliveryFee: 1.5,
      minOrder: 6.0,
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    {
      id: 'rest-pharmacy-1',
      name: 'شبه صيدلية الأمل بئر علي (تجريبي)',
      storeType: 'pharmacy',
      categoryIds: ['cat-pharmacy'],
      description: 'مستلزمات العناية اليومية، فيتامينات، إسعافات أولية، وعناية بالرضع والأم.',
      location: 'قبالة المستشفى المحلي، بئر علي بن خليفة',
      neighborhood: 'وسط المدينة',
      phone: '27444555',
      rating: 4.9,
      reviewCount: 38,
      isOpen: true,
      openingHours: '08:00 - 21:30',
      commissionRate: 8,
      estimatedDeliveryTime: '15 - 25 دقيقة',
      deliveryFee: 1.5,
      minOrder: 5.0,
      image: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    {
      id: 'rest-shop-1',
      name: 'متجر ومكتبة الياسمين (تجريبي)',
      storeType: 'shop',
      categoryIds: ['cat-shop'],
      description: 'أدوات مدرسية ومكتبية، إكسسوارات هواتف، ومنتجات حرفية من خشب الزيتون.',
      location: 'شارع الاستقلال، بئر علي بن خليفة',
      neighborhood: 'حي الاستقلال',
      phone: '28777888',
      rating: 4.7,
      reviewCount: 29,
      isOpen: true,
      openingHours: '08:30 - 20:30',
      commissionRate: 12,
      estimatedDeliveryTime: '25 - 35 دقيقة',
      deliveryFee: 2.0,
      minOrder: 5.0,
      image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
  ];
}

function getExtraMenuItems(): DBMenuItem[] {
  return [
    {
      id: 'menu-g1',
      restaurantId: 'rest-grocery-1',
      restaurantName: 'مغازة وبقالة النور (تجريبي)',
      categoryId: 'cat-grocery',
      name: 'قارورة زيت زيتون بكر بئر علي 1 لتر',
      description: 'زيت زيتون تونسي بكر ممتاز عصرة أولى من بساتين بئر علي بن خليفة.',
      price: 24.0,
      image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-g2',
      restaurantId: 'rest-grocery-1',
      restaurantName: 'مغازة وبقالة النور (تجريبي)',
      categoryId: 'cat-grocery',
      name: 'باك ماء معدني 6 قوارير × 1.5 لتر',
      description: 'صندوق ماء معدني صافية طبيعي توصيل مباشر لباب الدار.',
      price: 5.4,
      image: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-g3',
      restaurantId: 'rest-grocery-1',
      restaurantName: 'مغازة وبقالة النور (تجريبي)',
      categoryId: 'cat-grocery',
      name: 'قفة خضر طازجة يومية (3 كغ)',
      description: 'طماطم، فلفل، بطاطا، بصل ومعدنوس طازج مقطوف صباحاً.',
      price: 8.5,
      discountPrice: 10.0,
      isOffer: true,
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      preparationTimeMinutes: 8,
    },
    {
      id: 'menu-p1',
      restaurantId: 'rest-pharmacy-1',
      restaurantName: 'شبه صيدلية الأمل بئر علي (تجريبي)',
      categoryId: 'cat-pharmacy',
      name: 'علبة فيتامين C + زنك فوار (20 قرص)',
      description: 'مكمل غذائي لدعم المناعة والنشاط اليومي بطعم البرتقال.',
      price: 14.5,
      image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-p2',
      restaurantId: 'rest-pharmacy-1',
      restaurantName: 'شبه صيدلية الأمل بئر علي (تجريبي)',
      categoryId: 'cat-pharmacy',
      name: 'حقيبة إسعافات أولية منزلية كاملة',
      description: 'ضمادات معقمة، مطهر جروح، شاش طبي، ومقص إسعافات.',
      price: 19.0,
      image: 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-p3',
      restaurantId: 'rest-pharmacy-1',
      restaurantName: 'شبه صيدلية الأمل بئر علي (تجريبي)',
      categoryId: 'cat-pharmacy',
      name: 'كريم واقي شمس SPF 50+ للبشرة الحساسة',
      description: 'حماية عالية من أشعة الشمس ومناسب لجميع أنواع البشرة.',
      price: 36.0,
      discountPrice: 42.0,
      isOffer: true,
      image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-s1',
      restaurantId: 'rest-shop-1',
      restaurantName: 'متجر ومكتبة الياسمين (تجريبي)',
      categoryId: 'cat-shop',
      name: 'شاحن هاتف سريع USB-C 25W + كابل',
      description: 'رأس شاحن سريع أصلي متوافق مع أندرويد وآيفون مع كابل مقوى.',
      price: 28.0,
      image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-s2',
      restaurantId: 'rest-shop-1',
      restaurantName: 'متجر ومكتبة الياسمين (تجريبي)',
      categoryId: 'cat-shop',
      name: 'باك أدوات مدرسية ومكتبية متكامل',
      description: '4 كراسات، أقلام جافة، مسطرة، ومقلمة قماشية عملية.',
      price: 16.5,
      image: 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      preparationTimeMinutes: 6,
    },
  ];
}

// Initial Seed Data for Bir Ali Ben Khalifa
function getInitialData(): DBData {
  const categories: DBCategory[] = [
    {
      id: 'cat-mlawi',
      name: 'ملاوي',
      slug: 'mlawi',
      icon: '🫓',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-chapati',
      name: 'شباتي',
      slug: 'chapati',
      icon: '🥙',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-kaskrout',
      name: 'كسكروت',
      slug: 'kaskrout',
      icon: '🥖',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-pizza',
      name: 'بيتزا',
      slug: 'pizza',
      icon: '🍕',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-tacos',
      name: 'طاكوس',
      slug: 'tacos',
      icon: '🌯',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-burger',
      name: 'برغر',
      slug: 'burger',
      icon: '🍔',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-kafteji',
      name: 'كفتاجي',
      slug: 'kafteji',
      icon: '🍳',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    },
    {
      id: 'cat-drinks',
      name: 'مشروبات',
      slug: 'drinks',
      icon: '🥤',
      storeType: 'restaurant',
      image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80',
    },
    ...getExtraCategories(),
  ];

  const restaurants: DBRestaurant[] = [
    {
      id: 'rest-1',
      name: 'فاست فود بن خليفة (تجريبي)',
      storeType: 'restaurant',
      categoryIds: ['cat-mlawi', 'cat-chapati', 'cat-kaskrout'],
      description: 'أشهر ملاوي وشباتي وكسكروت بالهريسة العربي والتن في قلب بئر علي بن خليفة.',
      location: 'شارع الحبيب بورقيبة، وسط مدينة بئر علي بن خليفة',
      neighborhood: 'وسط المدينة',
      phone: '20111222',
      rating: 4.8,
      reviewCount: 142,
      isOpen: true,
      openingHours: '10:00 - 23:30',
      commissionRate: 12,
      estimatedDeliveryTime: '15 - 25 دقيقة',
      deliveryFee: 1.5,
      minOrder: 5.0,
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    {
      id: 'rest-2',
      name: 'بيتزيريا النور (تجريبي)',
      storeType: 'restaurant',
      categoryIds: ['cat-pizza', 'cat-tacos', 'cat-burger'],
      description: 'أشهى أنواع البيتزا الإيطالية، طاكوس فرنساوي محشي بالجبن، وبرغر طازج.',
      location: 'نهج الحبيب ثامر قبالة حي النور، بئر علي بن خليفة',
      neighborhood: 'حي النور',
      phone: '22333444',
      rating: 4.9,
      reviewCount: 96,
      isOpen: true,
      openingHours: '11:00 - 00:00',
      commissionRate: 12,
      estimatedDeliveryTime: '20 - 30 دقيقة',
      deliveryFee: 1.5,
      minOrder: 8.0,
      image: 'https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    {
      id: 'rest-3',
      name: 'كفتاجي وصحن البركة (تجريبي)',
      storeType: 'restaurant',
      categoryIds: ['cat-kafteji', 'cat-kaskrout'],
      description: 'كفتاجي حار بالعظمة والقرع، صحن تونسي، وصحن مشوي بالكبّاب وفريت مقرمشة.',
      location: 'قرب السوق الأسبوعي ومحطة اللواج، بئر علي بن خليفة',
      neighborhood: 'بئر علي القديمة',
      phone: '98555666',
      rating: 4.7,
      reviewCount: 78,
      isOpen: true,
      openingHours: '09:00 - 22:00',
      commissionRate: 12,
      estimatedDeliveryTime: '15 - 20 دقيقة',
      deliveryFee: 1.5,
      minOrder: 4.0,
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    {
      id: 'rest-4',
      name: 'سناك ومقلوب الأندلس (تجريبي)',
      storeType: 'restaurant',
      categoryIds: ['cat-mlawi', 'cat-chapati', 'cat-tacos'],
      description: 'سندويتشات متنوعة، مقلوب تونسي سخون، شباتي مهدية وملاوي دبل تشيز.',
      location: 'طريق صفاقس كلم 1، بئر علي بن خليفة',
      neighborhood: 'حي الخضراء',
      phone: '54123789',
      rating: 4.6,
      reviewCount: 64,
      isOpen: true,
      openingHours: '11:30 - 23:30',
      commissionRate: 12,
      estimatedDeliveryTime: '20 - 35 دقيقة',
      deliveryFee: 1.5,
      minOrder: 5.0,
      image: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    {
      id: 'rest-5',
      name: 'كافيه وعصائر الواحة (تجريبي)',
      storeType: 'restaurant',
      categoryIds: ['cat-drinks'],
      description: 'عصائر طازجة، سيتروناد تونسية باللوز، موخيتو منعش ومشروبات غازية مثلجة.',
      location: 'ساحة الاستقلال، بئر علي بن خليفة',
      neighborhood: 'حي الاستقلال',
      phone: '29888999',
      rating: 4.9,
      reviewCount: 52,
      isOpen: true,
      openingHours: '07:30 - 23:00',
      commissionRate: 10,
      estimatedDeliveryTime: '10 - 20 دقيقة',
      deliveryFee: 1.5,
      minOrder: 3.0,
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      isDemo: true,
    },
    ...getExtraStores(),
  ];

  const menuItems: DBMenuItem[] = [
    {
      id: 'menu-1',
      restaurantId: 'rest-1',
      restaurantName: 'فاست فود بن خليفة (تجريبي)',
      categoryId: 'cat-mlawi',
      name: 'ملاوي تن وعظمة وجبن',
      description: 'ملاوي مورقة سخونة مع هريسة عربي، تن ممتاز، عظمة مسموطة وجبن مرحي.',
      price: 3.8,
      image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 10,
    },
    {
      id: 'menu-2',
      restaurantId: 'rest-1',
      restaurantName: 'فاست فود بن خليفة (تجريبي)',
      categoryId: 'cat-mlawi',
      name: 'ملاوي شاورما دجاج متبلة',
      description: 'عجينة ملاوي طازجة مع قطع دجاج شاورما متبلة بالبهارات الخاصة وجبن موزاريلا.',
      price: 4.8,
      image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 12,
    },
    {
      id: 'menu-3',
      restaurantId: 'rest-1',
      restaurantName: 'فاست فود بن خليفة (تجريبي)',
      categoryId: 'cat-chapati',
      name: 'شباتي تونسي أصيل',
      description: 'خبزة شباتي طايبة على الطاجين مع عجة عظام، تن، هريسة وزيت زيتونة وجبن.',
      price: 4.2,
      image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 12,
    },
    {
      id: 'menu-4',
      restaurantId: 'rest-1',
      restaurantName: 'فاست فود بن خليفة (تجريبي)',
      categoryId: 'cat-kaskrout',
      name: 'كسكروت تونسي كلاسيك',
      description: 'باقات مقرمشة، سلاطة مشوية، هريسة، تن، كبار، عظام وجبن.',
      price: 3.5,
      image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80',
      isPopular: false,
      isAvailable: true,
      preparationTimeMinutes: 8,
    },
    {
      id: 'menu-5',
      restaurantId: 'rest-1',
      restaurantName: 'فاست فود بن خليفة (تجريبي)',
      categoryId: 'cat-mlawi',
      name: 'عرض كومبو بن خليفة (تخفيض)',
      description: '2 ملاوي سبيسيال مشكلة + باكو فريت سخون + كانيت كوكا أو بوڨا.',
      price: 11.5,
      discountPrice: 14.0,
      isOffer: true,
      isPopular: true,
      image: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      preparationTimeMinutes: 15,
    },
    {
      id: 'menu-6',
      restaurantId: 'rest-2',
      restaurantName: 'بيتزيريا النور (تجريبي)',
      categoryId: 'cat-pizza',
      name: 'بيتزا نبتون تونة وزيتون',
      description: 'صلصة طماطم إيطالية مع أعشاب عطرية، موزاريلا غنية، تن وسلاطة خضراء وزيتون أسود.',
      price: 9.5,
      image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 18,
    },
    {
      id: 'menu-7',
      restaurantId: 'rest-2',
      restaurantName: 'بيتزيريا النور (تجريبي)',
      categoryId: 'cat-pizza',
      name: 'بيتزا كواترو فورماجي 4 أجبان',
      description: 'مزيج الموزاريلا، جبن أزرق، غرويير، وشيدار ذائب على عجينة رقيقة مخبوزة على الحجر.',
      price: 12.0,
      image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 20,
    },
    {
      id: 'menu-8',
      restaurantId: 'rest-2',
      restaurantName: 'بيتزيريا النور (تجريبي)',
      categoryId: 'cat-tacos',
      name: 'طاكوس دجاج وصوص ألجيريان',
      description: 'طاكوس محشي بقطع صدر دجاج مقلي، صوص جبن كريمية، فريت وهريسة وصوص ألجيريان.',
      price: 7.5,
      image: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 15,
    },
    {
      id: 'menu-9',
      restaurantId: 'rest-2',
      restaurantName: 'بيتزيريا النور (تجريبي)',
      categoryId: 'cat-burger',
      name: 'برغر كولني دوبل جبن ولحم',
      description: 'شريحتين لحم بقري مفروم طازج، جبن شيدار دوبل، صوص كولني السرية، وخس وطماطم.',
      price: 8.5,
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 14,
    },
    {
      id: 'menu-10',
      restaurantId: 'rest-2',
      restaurantName: 'بيتزيريا النور (تجريبي)',
      categoryId: 'cat-pizza',
      name: 'عرض العائلة 2 بيتزا كبار (تخفيض)',
      description: '2 بيتزا نبتون حجم عائلي كبير + قارورة مشروب غازي 1.5 لتر مثلجة.',
      price: 21.0,
      discountPrice: 25.5,
      isOffer: true,
      isPopular: false,
      image: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=600&q=80',
      isAvailable: true,
      preparationTimeMinutes: 22,
    },
    {
      id: 'menu-11',
      restaurantId: 'rest-3',
      restaurantName: 'كفتاجي وصحن البركة (تجريبي)',
      categoryId: 'cat-kafteji',
      name: 'صحن كفتاجي ملكي مشكل',
      description: 'كفتاجي حار أصيل بالقرع والفلفل المقطع بالسكين مع بطاطا وعظام مقلية ورشة بقدونس وبصل.',
      price: 6.0,
      image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 12,
    },
    {
      id: 'menu-12',
      restaurantId: 'rest-3',
      restaurantName: 'كفتاجي وصحن البركة (تجريبي)',
      categoryId: 'cat-kafteji',
      name: 'صحن تونسي مشكل',
      description: 'صحن تونسي مع سلطة خضراء، سلاطة مشوية، تن، زيتون، كبار، بطاطا مسلوقة وعظام مروبة.',
      price: 5.5,
      image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 10,
    },
    {
      id: 'menu-13',
      restaurantId: 'rest-3',
      restaurantName: 'كفتاجي وصحن البركة (تجريبي)',
      categoryId: 'cat-kaskrout',
      name: 'كسكروت كفتاجي وتن حار',
      description: 'خبزة باڨات دافية محشية كفتاجي سخون مع تن وهريسة وفريت مقرمشة.',
      price: 3.5,
      image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 8,
    },
    {
      id: 'menu-14',
      restaurantId: 'rest-4',
      restaurantName: 'سناك ومقلوب الأندلس (تجريبي)',
      categoryId: 'cat-tacos',
      name: 'مقلوب تونسي سكالوب وجبن',
      description: 'عجينة بيتزا رقيقة مخبوزة فالحين ومطوية على قطع سكالوب مشوي، صوص جبن وخضار.',
      price: 6.5,
      image: 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 15,
    },
    {
      id: 'menu-15',
      restaurantId: 'rest-4',
      restaurantName: 'سناك ومقلوب الأندلس (تجريبي)',
      categoryId: 'cat-chapati',
      name: 'شباتي مهدية دوبل موزاريلا',
      description: 'شباتي عريض محشي عجة تن وزيتون مع طبقة مضاعفة من جبن الموزاريلا السايح.',
      price: 5.0,
      image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 12,
    },
    {
      id: 'menu-16',
      restaurantId: 'rest-5',
      restaurantName: 'كافيه وعصائر الواحة (تجريبي)',
      categoryId: 'cat-drinks',
      name: 'سيتروناد تونسية طبيعية باللوز',
      description: 'عصير ليمون تونسي طازج محضر يومياً ومزين بلوز مرحي وسكر موزون، منعش جداً.',
      price: 3.0,
      image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 5,
    },
    {
      id: 'menu-17',
      restaurantId: 'rest-5',
      restaurantName: 'كافيه وعصائر الواحة (تجريبي)',
      categoryId: 'cat-drinks',
      name: 'عصير غلال طبيعي كوكتيل',
      description: 'عصير فواكه موسمية طازجة (فريز، موز، برتقال، تفاح) بدون مواد حافظة.',
      price: 4.5,
      image: 'https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=600&q=80',
      isPopular: true,
      isAvailable: true,
      preparationTimeMinutes: 7,
    },
    {
      id: 'menu-18',
      restaurantId: 'rest-5',
      restaurantName: 'كافيه وعصائر الواحة (تجريبي)',
      categoryId: 'cat-drinks',
      name: 'مشروب غازي كانيت 33cl (بوڨا / كوكا / فانتا)',
      description: 'كانيت باردة مثلجة حسب الاختيار (بوڨا سيدر، بوڨا بيضاء، كوكا كولا، فانتا).',
      price: 2.0,
      image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80',
      isPopular: false,
      isAvailable: true,
      preparationTimeMinutes: 2,
    },
    {
      id: 'menu-19',
      restaurantId: 'rest-5',
      restaurantName: 'كافيه وعصائر الواحة (تجريبي)',
      categoryId: 'cat-drinks',
      name: 'قارورة ماء معدني صافية 0.5 لتر',
      description: 'ماء معدني طبيعي تونسي معبأ ومبرد.',
      price: 1.0,
      image: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?auto=format&fit=crop&w=600&q=80',
      isPopular: false,
      isAvailable: true,
      preparationTimeMinutes: 1,
    },
    ...getExtraMenuItems(),
  ];

  const defaultCustomer: DBUser = {
    id: 'user-demo-customer',
    name: 'محمد الصالح بن عمارة',
    phone: '98123456',
    email: 'mohamed.customer@koulni.tn',
    passwordHash: hashPassword('123456'),
    role: 'customer',
    neighborhood: 'حي النور',
    address: 'شارع البيئة قرب جامع النور، بئر علي بن خليفة',
    addresses: [
      {
        id: 'addr-1',
        label: 'المنزل',
        neighborhood: 'حي النور',
        address: 'شارع البيئة قرب جامع النور، بئر علي بن خليفة',
        isDefault: true,
      },
      {
        id: 'addr-2',
        label: 'العمل',
        neighborhood: 'وسط المدينة (شارع الحبيب بورقيبة)',
        address: 'مقابل القباضة المالية، بئر علي بن خليفة',
        isDefault: false,
      },
    ],
    createdAt: new Date().toISOString(),
  };

  const restUsers: DBUser[] = [
    {
      id: 'user-demo-rest-1',
      name: 'سفيان الخليفي (فاست فود بن خليفة)',
      phone: '20111222',
      passwordHash: hashPassword('123456'),
      role: 'restaurant',
      neighborhood: 'وسط المدينة',
      address: 'شارع الحبيب بورقيبة، بئر علي بن خليفة',
      restaurantId: 'rest-1',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-rest-2',
      name: 'أنيس النوري (بيتزيريا النور)',
      phone: '22333444',
      passwordHash: hashPassword('123456'),
      role: 'restaurant',
      neighborhood: 'حي النور',
      address: 'نهج الحبيب ثامر، بئر علي بن خليفة',
      restaurantId: 'rest-2',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-rest-3',
      name: 'مبروك البركة (كفتاجي وصحن البركة)',
      phone: '98555666',
      passwordHash: hashPassword('123456'),
      role: 'restaurant',
      neighborhood: 'بئر علي القديمة',
      address: 'قرب السوق الأسبوعي، بئر علي بن خليفة',
      restaurantId: 'rest-3',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-rest-4',
      name: 'بلقاسم الأندلسي (سناك ومقلوب الأندلس)',
      phone: '54123789',
      passwordHash: hashPassword('123456'),
      role: 'restaurant',
      neighborhood: 'حي الخضراء',
      address: 'طريق صفاقس كلم 1، بئر علي بن خليفة',
      restaurantId: 'rest-4',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-rest-5',
      name: 'حمزة الواحي (كافيه وعصائر الواحة)',
      phone: '29888999',
      passwordHash: hashPassword('123456'),
      role: 'restaurant',
      neighborhood: 'حي الاستقلال',
      address: 'ساحة الاستقلال، بئر علي بن خليفة',
      restaurantId: 'rest-5',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-rest-grocery',
      name: 'عماد النور (مغازة وبقالة النور)',
      phone: '26111222',
      passwordHash: hashPassword('123456'),
      role: 'restaurant',
      neighborhood: 'حي النور',
      address: 'نهج السوق المركزي، بئر علي بن خليفة',
      restaurantId: 'rest-grocery-1',
      createdAt: new Date().toISOString(),
    },
  ];

  const defaultAdmin: DBUser = {
    id: 'user-demo-admin',
    name: 'إدارة منصة كولني (بئر علي بن خليفة)',
    phone: '99000111',
    passwordHash: hashPassword('admin123'),
    role: 'admin',
    neighborhood: 'وسط المدينة',
    address: 'المقر المركزي، بئر علي بن خليفة، صفاقس',
    createdAt: new Date().toISOString(),
  };

  const defaultCouriers: DBUser[] = [
    {
      id: 'user-demo-delivery',
      name: 'أنور الطرابلسي (Livreur Anouar)',
      phone: '21000111',
      passwordHash: hashPassword('123456'),
      role: 'delivery',
      deliveryStatus: 'available',
      vehicleType: 'دراجة نارية سريعة (Forza 125)',
      neighborhood: 'وسط المدينة',
      address: 'شارع الحبيب بورقيبة، بئر علي بن خليفة',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-delivery-2',
      name: 'حسام الخليفي (Livreur Houssem)',
      phone: '21000222',
      passwordHash: hashPassword('123456'),
      role: 'delivery',
      deliveryStatus: 'available',
      vehicleType: 'سكوتر توصيل حراري',
      neighborhood: 'حي النور',
      address: 'حي النور قرب جامع النور، بئر علي بن خليفة',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'user-demo-delivery-3',
      name: 'وائل الفرجاني (Livreur Wael)',
      phone: '21000333',
      passwordHash: hashPassword('123456'),
      role: 'delivery',
      deliveryStatus: 'busy',
      vehicleType: 'دراجة نارية',
      neighborhood: 'حي الخضراء',
      address: 'طريق صفاقس كلم 1، بئر علي بن خليفة',
      createdAt: new Date().toISOString(),
    },
  ];

  const sampleOrder1: DBOrder = {
    id: 'order-demo-1',
    orderNumber: 'KOU-1042',
    customerId: 'user-demo-customer',
    customerName: 'محمد الصالح بن عمارة',
    customerPhone: '98123456',
    courierId: 'user-demo-delivery',
    courierName: 'أنور الطرابلسي (Livreur Anouar)',
    restaurantId: 'rest-1',
    restaurantName: 'فاست فود بن خليفة (تجريبي)',
    storeType: 'restaurant',
    items: [
      { menuItemId: 'menu-1', name: 'ملاوي تن وعظمة وجبن', price: 3.8, quantity: 2, notes: 'كثر الهريسة العربي وعيشك' },
      { menuItemId: 'menu-18', name: 'مشروب غازي كانيت 33cl', price: 2.0, quantity: 1, notes: 'بوڨا سيدر باردة' },
    ],
    subtotal: 9.6,
    deliveryFee: 1.5,
    commissionAmount: 1.152,
    total: 11.1,
    status: 'delivering',
    adminApprovalStatus: 'approved',
    adminApprovedAt: new Date(Date.now() - 24 * 60 * 1000).toISOString(),
    deliveryWorkflowStatus: 'on_the_way',
    deliveryNeighborhood: 'حي النور',
    deliveryAddress: 'شارع البيئة قرب جامع النور، بئر علي بن خليفة',
    customerNotes: 'الرجاء الاتصال قبل الوصول بـ 5 دقائق',
    paymentMethod: 'cash_on_delivery',
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    statusHistory: [
      { status: 'pending', time: new Date(Date.now() - 25 * 60 * 1000).toISOString(), note: 'تم تسجيل الطلب في كولني بنجاح' },
      { status: 'accepted', time: new Date(Date.now() - 22 * 60 * 1000).toISOString(), note: 'تمت موافقة الإدارة والمطعم على الطلب' },
      { status: 'preparing', time: new Date(Date.now() - 18 * 60 * 1000).toISOString(), note: 'الأكل سخون قاعد يطيب على الطاجين' },
      { status: 'delivering', time: new Date(Date.now() - 5 * 60 * 1000).toISOString(), note: 'استلم عامل التوصيل (أنور) الوجبة وهو في الطريق إليك الآن 🛵' },
    ],
  };

  const sampleOrder2: DBOrder = {
    id: 'order-demo-2',
    orderNumber: 'KOU-2088',
    customerId: 'user-demo-customer',
    customerName: 'محمد الصالح بن عمارة',
    customerPhone: '98123456',
    restaurantId: 'rest-2',
    restaurantName: 'بيتزيريا النور (تجريبي)',
    storeType: 'restaurant',
    items: [
      { menuItemId: 'menu-6', name: 'بيتزا نبتون تونة وزيتون', price: 9.5, quantity: 1, notes: 'صلصة طماطم خفيفة وزيتون زيادة' },
      { menuItemId: 'menu-18', name: 'مشروب غازي كانيت 33cl', price: 2.0, quantity: 1, notes: 'كوكا كولا مثلجة' },
    ],
    subtotal: 11.5,
    deliveryFee: 1.5,
    commissionAmount: 1.38,
    total: 13.0,
    status: 'preparing',
    adminApprovalStatus: 'approved',
    adminApprovedAt: new Date(Date.now() - 9 * 60 * 1000).toISOString(),
    deliveryWorkflowStatus: 'waiting_for_driver',
    deliveryNeighborhood: 'وسط المدينة (شارع الحبيب بورقيبة)',
    deliveryAddress: 'نهج الحبيب بورقيبة قرب البلدية، بئر علي بن خليفة',
    customerNotes: 'دار باللون الأبيض مع باب حديدي أزرق',
    paymentMethod: 'cash_on_delivery',
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    statusHistory: [
      { status: 'pending', time: new Date(Date.now() - 10 * 60 * 1000).toISOString(), note: 'تم تسجيل الطلب في كولني بنجاح' },
      { status: 'preparing', time: new Date(Date.now() - 5 * 60 * 1000).toISOString(), note: 'البيتزا في الفرن وتجهز قريباً للاستلام' },
    ],
  };

  const sampleOrder3: DBOrder = {
    id: 'order-demo-3',
    orderNumber: 'KOU-3120',
    customerId: 'user-demo-customer',
    customerName: 'محمد الصالح بن عمارة',
    customerPhone: '98123456',
    courierId: 'user-demo-delivery',
    courierName: 'أنور الطرابلسي (Livreur Anouar)',
    restaurantId: 'rest-3',
    restaurantName: 'كفتاجي وصحن البركة (تجريبي)',
    storeType: 'restaurant',
    items: [
      { menuItemId: 'menu-11', name: 'صحن كفتاجي ملكي مشكل', price: 6.0, quantity: 1 },
      { menuItemId: 'menu-12', name: 'صحن تونسي مشكل', price: 5.5, quantity: 1 },
    ],
    subtotal: 11.5,
    deliveryFee: 1.5,
    commissionAmount: 1.38,
    total: 13.0,
    status: 'delivered',
    adminApprovalStatus: 'approved',
    adminApprovedAt: new Date(Date.now() - 118 * 60 * 1000).toISOString(),
    deliveryWorkflowStatus: 'delivered',
    deliveryNeighborhood: 'بئر علي القديمة',
    deliveryAddress: 'حذا السوق الأسبوعي، بئر علي بن خليفة',
    paymentMethod: 'cash_on_delivery',
    createdAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    statusHistory: [
      { status: 'delivered', time: new Date(Date.now() - 90 * 60 * 1000).toISOString(), note: 'تم تسليم الوجبة بنجاح واستخلاص 13.000 د.ت كاش.' },
    ],
  };

  const sampleOrder4: DBOrder = {
    id: 'order-demo-4',
    orderNumber: 'KOU-4155',
    customerId: 'user-demo-customer',
    customerName: 'محمد الصالح بن عمارة',
    customerPhone: '98123456',
    courierId: 'user-demo-delivery-2',
    courierName: 'حسام الخليفي (Livreur Houssem)',
    restaurantId: 'rest-4',
    restaurantName: 'سناك ومقلوب الأندلس (تجريبي)',
    storeType: 'restaurant',
    items: [{ menuItemId: 'menu-14', name: 'مقلوب تونسي سكالوب وجبن', price: 6.5, quantity: 2 }],
    subtotal: 13.0,
    deliveryFee: 1.5,
    commissionAmount: 1.56,
    total: 14.5,
    status: 'delivered',
    adminApprovalStatus: 'approved',
    adminApprovedAt: new Date(Date.now() - 148 * 60 * 1000).toISOString(),
    deliveryWorkflowStatus: 'delivered',
    deliveryNeighborhood: 'حي الخضراء',
    deliveryAddress: 'طريق صفاقس كلم 1، بئر علي بن خليفة',
    paymentMethod: 'cash_on_delivery',
    createdAt: new Date(Date.now() - 150 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
    statusHistory: [
      { status: 'delivered', time: new Date(Date.now() - 110 * 60 * 1000).toISOString(), note: 'تم تسليم الوجبة واستخلاص 14.500 د.ت كاش.' },
    ],
  };

  const sampleOrderPendingAdmin: DBOrder = {
    id: 'order-demo-pending-admin',
    orderNumber: 'KOU-5091',
    customerId: 'user-demo-customer',
    customerName: 'محمد الصالح بن عمارة',
    customerPhone: '98123456',
    restaurantId: 'rest-1',
    restaurantName: 'فاست فود بن خليفة (تجريبي)',
    storeType: 'restaurant',
    items: [
      { menuItemId: 'menu-3', name: 'شباتي تونسي أصيل', price: 4.2, quantity: 2 },
    ],
    subtotal: 8.4,
    deliveryFee: 1.5,
    commissionAmount: 1.008,
    total: 9.9,
    status: 'pending_admin_approval',
    adminApprovalStatus: 'pending',
    deliveryWorkflowStatus: 'waiting_for_driver',
    deliveryNeighborhood: 'حي الاستقلال',
    deliveryAddress: 'قرب المدرسة الإعدادية، بئر علي بن خليفة',
    customerNotes: 'رجاءً شباتي محمر جيداً',
    paymentMethod: 'cash_on_delivery',
    createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    statusHistory: [
      {
        status: 'pending_admin_approval',
        time: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
        note: 'تم تسجيل الطلب وبانتظار مراجعة واعتماد الإدارة قبل إرساله للمتجر',
        actorId: 'user-demo-customer',
        actorRole: 'customer',
      },
    ],
    adminActionHistory: [
      {
        action: 'submitted',
        actorId: 'user-demo-customer',
        actorName: 'محمد الصالح بن عمارة',
        actorRole: 'customer',
        time: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
        note: 'بانتظار مراجعة واعتماد الإدارة',
      },
    ],
  };

  return {
    users: [defaultCustomer, ...restUsers, defaultAdmin, ...defaultCouriers],
    tokens: {},
    categories,
    restaurants,
    menuItems,
    orders: [sampleOrderPendingAdmin, sampleOrder1, sampleOrder2, sampleOrder3, sampleOrder4],
    payouts: [
      {
        id: 'payout-seed-1',
        recipientId: 'user-demo-delivery',
        recipientName: 'أنور الطرابلسي (Livreur Anouar)',
        recipientRole: 'delivery',
        amount: 12.0,
        note: 'مستحقات التوصيل الأسبوعية - دفعة 1',
        status: 'paid',
        createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
      },
      {
        id: 'payout-seed-2',
        recipientId: 'rest-1',
        recipientName: 'فاست فود بن خليفة (تجريبي)',
        recipientRole: 'restaurant',
        amount: 45.2,
        note: 'تحويل صافي مبيعات المطعم بعد خصم العمولة',
        status: 'paid',
        createdAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
      },
    ],
    supportTickets: [
      {
        id: 'ticket-seed-1',
        ticketNumber: 'SUP-304',
        customerId: 'user-demo-customer',
        customerName: 'محمد الصالح بن عمارة',
        customerPhone: '98123456',
        category: 'delivery',
        subject: 'استفسار حول التوصيل لعمادة وادي الشيخ',
        message: 'هل التوصيل متاح إلى وادي الشيخ بعد الساعة الثامنة مساءً؟',
        status: 'resolved',
        adminReply: 'نعم، خدمة التوصيل متوفرة يومياً حتى الساعة 23:30 لعمادات بئر علي بن خليفة.',
        createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
      },
    ],
    notifications: [
      {
        id: 'notif-seed-1',
        userId: 'user-demo-customer',
        title: '🛵 عامل التوصيل في الطريق إليك الآن',
        titleFr: '🛵 Votre livreur est en route',
        message: 'عامل التوصيل أنور استلم طلبك KOU-1042 من فاست فود بن خليفة وهو في الطريق إلى حي النور.',
        messageFr: 'Le livreur Anouar a récupéré votre commande KOU-1042 et se dirige vers votre adresse.',
        type: 'delivering',
        orderId: 'order-demo-1',
        orderNumber: 'KOU-1042',
        isRead: false,
        createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      },
      {
        id: 'notif-seed-2',
        restaurantId: 'rest-1',
        targetRole: 'restaurant',
        title: '🔔 طلب جديد وارد KOU-1042',
        titleFr: '🔔 Nouvelle commande reçue KOU-1042',
        message: 'طلب جديد بقيمة صافية 9.600 د.ت تم إعداده وتسليمه لعامل التوصيل بنجاح.',
        messageFr: 'Nouvelle commande d\'un montant net de 9.600 TND transmise au livreur.',
        type: 'new_order',
        orderId: 'order-demo-1',
        orderNumber: 'KOU-1042',
        isRead: true,
        createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      },
      {
        id: 'notif-seed-3',
        targetRole: 'delivery',
        title: '🛵 مهمة توصيل متاحة KOU-2088',
        titleFr: '🛵 Nouvelle course disponible KOU-2088',
        message: 'طلب جديد جاهز في بيتزيريا النور للتوصيل إلى وسط المدينة.',
        messageFr: 'Nouvelle commande prête chez Pizzeria Ennour vers le centre-ville.',
        type: 'pickup_ready',
        orderId: 'order-demo-2',
        orderNumber: 'KOU-2088',
        isRead: false,
        createdAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
      },
      {
        id: 'notif-seed-4',
        targetRole: 'admin',
        title: '⚡ طلب جديد بانتظار الاعتماد (KOU-5091)',
        titleFr: '⚡ Nouvelle commande en attente d\'approbation (KOU-5091)',
        message: 'طلب KOU-5091 بقيمة 9.900 د.ت بانتظار مراجعة واعتماد الإدارة.',
        messageFr: 'Commande KOU-5091 (9.900 TND) en attente d\'approbation administrative.',
        type: 'system',
        orderId: 'order-demo-pending-admin',
        orderNumber: 'KOU-5091',
        isRead: false,
        createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      },
    ],
    settings: {
      defaultDeliveryFee: 1.5,
      minOrderAmount: 4.0,
      defaultCommissionRate: 12,
      allowNewRegistrations: true,
      supportPhone: '74123456',
      announcement: 'مرحباً بكم في كولني! توصيل المطاعم، البقالة، الصيدليات والمتاجر في بئر علي بن خليفة 🛵',
      city: 'بئر علي بن خليفة',
    },
  };
}

// Source de données brute : cache Supabase si activé, sinon fichier JSON local
function readRawDb(): string | null {
  if (isSupabaseEnabled()) {
    const cached = readCache();
    return cached ? JSON.stringify(cached) : null;
  }
  return fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, 'utf8') : null;
}

// Database helper functions with safe incremental schema upgrades
function loadDB(): DBData {
  try {
    const rawDb = readRawDb();
    if (rawDb !== null) {
      const parsed: DBData = JSON.parse(rawDb);
      let modified = false;

      if (!parsed.notifications) {
        parsed.notifications = [];
        modified = true;
      }
      if (!parsed.orders) {
        parsed.orders = [];
        modified = true;
      }
      if (!parsed.payouts) {
        parsed.payouts = [];
        modified = true;
      }
      if (!parsed.supportTickets) {
        parsed.supportTickets = [];
        modified = true;
      }
      if (typeof parsed.settings?.defaultCommissionRate !== 'number') {
        parsed.settings.defaultCommissionRate = 12;
        modified = true;
      }

      // Ensure new store-type categories exist
      for (const cat of getExtraCategories()) {
        if (!parsed.categories.some((c) => c.id === cat.id)) {
          parsed.categories.push(cat);
          modified = true;
        }
      }
      for (const cat of parsed.categories) {
        if (!cat.storeType) {
          cat.storeType = 'restaurant';
          modified = true;
        }
      }

      // Ensure new grocery/pharmacy/shop stores exist & backfill storeType
      for (const rest of parsed.restaurants) {
        if (!rest.storeType) {
          rest.storeType = 'restaurant';
          modified = true;
        }
        if (!rest.openingHours) {
          rest.openingHours = '09:00 - 23:30';
          modified = true;
        }
        if (typeof rest.commissionRate !== 'number') {
          rest.commissionRate = 12;
          modified = true;
        }
      }
      for (const store of getExtraStores()) {
        if (!parsed.restaurants.some((r) => r.id === store.id)) {
          parsed.restaurants.push(store);
          modified = true;
        }
      }
      for (const item of getExtraMenuItems()) {
        if (!parsed.menuItems.some((m) => m.id === item.id)) {
          parsed.menuItems.push(item);
          modified = true;
        }
      }

      // Ensure grocery merchant user exists
      const groceryUser: DBUser = {
        id: 'user-demo-rest-grocery',
        name: 'عماد النور (مغازة وبقالة النور)',
        phone: '26111222',
        passwordHash: hashPassword('123456'),
        role: 'restaurant',
        neighborhood: 'حي النور',
        address: 'نهج السوق المركزي، بئر علي بن خليفة',
        restaurantId: 'rest-grocery-1',
        createdAt: new Date().toISOString(),
      };
      if (!parsed.users.some((u) => u.id === groceryUser.id || cleanPhone(u.phone) === '26111222')) {
        parsed.users.push(groceryUser);
        modified = true;
      }

      // Ensure default customer saved addresses exist
      for (const u of parsed.users) {
        if (u.role === 'customer' && (!u.addresses || u.addresses.length === 0)) {
          u.addresses = [
            {
              id: `addr-${u.id}-1`,
              label: 'العنوان الرئيسي',
              neighborhood: u.neighborhood || 'وسط المدينة',
              address: u.address || 'بئر علي بن خليفة',
              isDefault: true,
            },
          ];
          modified = true;
        }
      }

      // Ensure multiple delivery drivers exist
      const couriersToEnsure: DBUser[] = [
        {
          id: 'user-demo-delivery',
          name: 'أنور الطرابلسي (Livreur Anouar)',
          phone: '21000111',
          passwordHash: hashPassword('123456'),
          role: 'delivery',
          deliveryStatus: 'available',
          vehicleType: 'دراجة نارية سريعة (Forza 125)',
          neighborhood: 'وسط المدينة',
          address: 'شارع الحبيب بورقيبة، بئر علي بن خليفة',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'user-demo-delivery-2',
          name: 'حسام الخليفي (Livreur Houssem)',
          phone: '21000222',
          passwordHash: hashPassword('123456'),
          role: 'delivery',
          deliveryStatus: 'available',
          vehicleType: 'سكوتر توصيل حراري',
          neighborhood: 'حي النور',
          address: 'حي النور قرب جامع النور، بئر علي بن خليفة',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'user-demo-delivery-3',
          name: 'وائل الفرجاني (Livreur Wael)',
          phone: '21000333',
          passwordHash: hashPassword('123456'),
          role: 'delivery',
          deliveryStatus: 'busy',
          vehicleType: 'دراجة نارية',
          neighborhood: 'حي الخضراء',
          address: 'طريق صفاقس كلم 1، بئر علي بن خليفة',
          createdAt: new Date().toISOString(),
        },
      ];

      for (const courier of couriersToEnsure) {
        const existingIdx = parsed.users.findIndex((u) => u.phone === courier.phone || u.id === courier.id);
        if (existingIdx === -1) {
          parsed.users.push(courier);
          modified = true;
        } else {
          if (!parsed.users[existingIdx].deliveryStatus) {
            parsed.users[existingIdx].deliveryStatus = courier.deliveryStatus;
            modified = true;
          }
          if (!parsed.users[existingIdx].vehicleType) {
            parsed.users[existingIdx].vehicleType = courier.vehicleType;
            modified = true;
          }
        }
      }

      // Backfill adminApprovalStatus, explicit admin-first statuses, and deliveryWorkflowStatus on existing orders
      for (const order of parsed.orders) {
        if (!order.adminApprovalStatus) {
          order.adminApprovalStatus = order.status === 'cancelled' || order.status === 'rejected_by_admin' ? 'rejected' : 'approved';
          modified = true;
        }
        if (order.adminApprovalStatus === 'pending' && order.status === 'pending') {
          order.status = 'pending_admin_approval';
          modified = true;
        } else if (order.adminApprovalStatus === 'approved' && order.status === 'pending') {
          order.status = 'approved_by_admin';
          modified = true;
        } else if (order.adminApprovalStatus === 'rejected' && order.status === 'cancelled') {
          order.status = 'rejected_by_admin';
          modified = true;
        }
        if (!order.adminActionHistory) {
          order.adminActionHistory = [
            {
              action: 'submitted',
              actorId: order.customerId,
              actorName: order.customerName,
              actorRole: 'customer',
              time: order.createdAt,
              note: 'تم تسجيل الطلب',
            },
          ];
          if (order.adminApprovalStatus === 'approved') {
            order.adminActionHistory.push({
              action: 'approved',
              actorId: order.adminApprovedBy || 'user-demo-admin',
              actorName: order.adminApprovedByName || 'إدارة منصة كولني',
              actorRole: 'admin',
              time: order.adminApprovedAt || order.createdAt,
              note: 'تم اعتماد الطلب وإرساله للمتجر',
            });
          } else if (order.adminApprovalStatus === 'rejected') {
            order.adminActionHistory.push({
              action: 'rejected',
              actorId: order.adminRejectedBy || 'user-demo-admin',
              actorName: order.adminRejectedByName || 'إدارة منصة كولني',
              actorRole: 'admin',
              time: order.adminRejectedAt || order.updatedAt,
              reason: order.adminRejectionReason || 'مرفوض من الإدارة',
            });
          }
          modified = true;
        }
        if (!order.deliveryWorkflowStatus) {
          if (order.status === 'delivered') {
            order.deliveryWorkflowStatus = 'delivered';
          } else if (order.status === 'delivering' && order.courierId) {
            order.deliveryWorkflowStatus = 'on_the_way';
          } else if (order.courierId) {
            order.deliveryWorkflowStatus = 'accepted_by_driver';
          } else {
            order.deliveryWorkflowStatus = 'waiting_for_driver';
          }
          modified = true;
        }
      }

      // Ensure at least one available approved order exists for couriers
      const hasAvailableOrder = parsed.orders.some(
        (o) => o.adminApprovalStatus === 'approved' && !o.courierId && (o.status === 'preparing' || o.status === 'accepted')
      );
      if (!hasAvailableOrder) {
        const sampleOrder2: DBOrder = {
          id: `order-available-${Date.now()}`,
          orderNumber: 'KOU-2088',
          customerId: 'user-demo-customer',
          customerName: 'محمد الصالح بن عمارة',
          customerPhone: '98123456',
          restaurantId: 'rest-2',
          restaurantName: 'بيتزيريا النور (تجريبي)',
          storeType: 'restaurant',
          items: [
            { menuItemId: 'menu-6', name: 'بيتزا نبتون تونة وزيتون', price: 9.5, quantity: 1, notes: 'صلصة طماطم خفيفة وزيتون زيادة' },
            { menuItemId: 'menu-18', name: 'مشروب غازي كانيت 33cl', price: 2.0, quantity: 1, notes: 'كوكا كولا مثلجة' },
          ],
          subtotal: 11.5,
          deliveryFee: 1.5,
          commissionAmount: 1.38,
          total: 13.0,
          status: 'preparing',
          adminApprovalStatus: 'approved',
          deliveryWorkflowStatus: 'waiting_for_driver',
          deliveryNeighborhood: 'وسط المدينة (شارع الحبيب بورقيبة)',
          deliveryAddress: 'نهج الحبيب بورقيبة قرب البلدية، بئر علي بن خليفة',
          customerNotes: 'دار باللون الأبيض مع باب حديدي أزرق',
          paymentMethod: 'cash_on_delivery',
          createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
          updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          statusHistory: [
            { status: 'pending', time: new Date(Date.now() - 10 * 60 * 1000).toISOString(), note: 'تم تسجيل الطلب في كولني بنجاح' },
            { status: 'preparing', time: new Date(Date.now() - 5 * 60 * 1000).toISOString(), note: 'البيتزا في الفرن وتجهز قريباً للاستلام والتوصيل' },
          ],
        };
        parsed.orders.unshift(sampleOrder2);
        modified = true;
      }

      if (modified) {
        saveDB(parsed);
      }
      return parsed;
    }
  } catch (err) {
    console.error('Error reading db file, regenerating fresh data:', err);
  }
  const initial = getInitialData();
  saveDB(initial);
  return initial;
}

function saveDB(data: DBData): void {
  if (isSupabaseEnabled()) {
    setCache(data as unknown as Record<string, any>);
    return;
  }
  try {
    const tempFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, DB_FILE);
  } catch (err) {
    console.error('Error saving db file:', err);
  }
}

class AsyncMutex {
  private queue: Promise<void> = Promise.resolve();

  async runExclusive<T>(fn: () => Promise<T> | T): Promise<T> {
    let release: () => void;
    const currentTicket = new Promise<void>((resolve) => {
      release = resolve;
    });
    const previousTicket = this.queue;
    this.queue = this.queue.then(() => currentTicket);

    await previousTicket;
    try {
      return await fn();
    } finally {
      release!();
    }
  }
}

const dbTransactionMutex = new AsyncMutex();

interface TransactionResult {
  success?: boolean;
  message?: string;
  order?: DBOrder;
  user?: Partial<DBUser>;
  errorStatus?: number;
  error?: string;
  errorFr?: string;
}

async function runInTransaction<T = TransactionResult>(
  action: (db: DBData) => Promise<{ result: T; save?: boolean }> | { result: T; save?: boolean }
): Promise<T> {
  return dbTransactionMutex.runExclusive(async () => {
    const db = loadDB();
    const { result, save = true } = await action(db);
    if (save) {
      saveDB(db);
      // Écritures critiques (prise en charge d'une livraison, statuts) : attendre Supabase avant de répondre
      await flushStore();
    }
    return result;
  });
}

const WORKFLOW_NEXT_STEP: Record<DeliveryWorkflowStatus, DeliveryWorkflowStatus | null> = {
  waiting_for_driver: 'accepted_by_driver',
  accepted_by_driver: 'picked_up',
  picked_up: 'on_the_way',
  on_the_way: 'delivered',
  delivered: null,
};

function getEffectiveWorkflowStep(order: DBOrder): DeliveryWorkflowStatus {
  if (order.deliveryWorkflowStatus) return order.deliveryWorkflowStatus;
  if (order.status === 'delivered') return 'delivered';
  if (order.status === 'delivering' && order.courierId) return 'on_the_way';
  if (order.courierId) return 'accepted_by_driver';
  return 'waiting_for_driver';
}

function isOrderAdminApproved(order: DBOrder): boolean {
  return (
    order.adminApprovalStatus === 'approved' &&
    order.status !== 'pending_admin_approval' &&
    order.status !== 'rejected_by_admin'
  );
}

function sanitizeOrderForRestaurant(order: DBOrder) {
  return {
    ...order,
    customerId: undefined,
    customerName: 'زبون كولني | Client Koulni',
    customerPhone: 'مخفي (خاص بالإدارة وعامل التوصيل)',
    deliveryAddress: 'بئر علي بن خليفة (توصيل المنصة)',
    deliveryNeighborhood: 'بئر علي بن خليفة',
  };
}

function sanitizeOrderForUnassignedCourier(order: DBOrder) {
  return {
    ...order,
    customerId: undefined,
    customerName: 'زبون كولني (يظهر بعد القبول)',
    customerPhone: 'مخفي حتى قبول المهمة',
    deliveryAddress: `${order.deliveryNeighborhood} — يظهر العنوان الدقيق بعد قبول التوصيل`,
  };
}

function createNotification(
  db: DBData,
  notif: {
    userId?: string;
    targetRole?: UserRole;
    restaurantId?: string;
    title: string;
    titleFr: string;
    message: string;
    messageFr: string;
    type: DBNotification['type'];
    orderId?: string;
    orderNumber?: string;
  }
): DBNotification {
  if (!db.notifications) db.notifications = [];

  // Prevent duplicate identical order notifications within 30 seconds
  if (notif.orderId) {
    const nowMs = Date.now();
    const existing = db.notifications.find(
      (n) =>
        n.orderId === notif.orderId &&
        n.type === notif.type &&
        n.targetRole === notif.targetRole &&
        n.userId === notif.userId &&
        n.restaurantId === notif.restaurantId &&
        nowMs - new Date(n.createdAt).getTime() < 30000
    );
    if (existing) {
      return existing;
    }
  }

  const newNotif: DBNotification = {
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ...notif,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.notifications.unshift(newNotif);
  if (db.notifications.length > 250) {
    db.notifications = db.notifications.slice(0, 250);
  }
  return newNotif;
}

function sanitizeUser(user: DBUser) {
  const { passwordHash, ...rest } = user;
  return rest;
}

function cleanPhone(raw: string): string {
  let cleaned = String(raw || '').replace(/\D/g, '');
  if (cleaned.startsWith('216') && cleaned.length > 8) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.startsWith('00216')) {
    cleaned = cleaned.slice(5);
  }
  return cleaned;
}

// Authentication middleware supporting both HttpOnly cookie and Bearer token + CSRF check
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  const cookies = parseCookies(req);
  let token: string | null = null;
  let viaCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (cookies[SESSION_COOKIE_NAME]) {
    token = cookies[SESSION_COOKIE_NAME];
    viaCookie = true;
  }

  if (!token) {
    return res.status(401).json({
      error: 'الرجاء تسجيل الدخول أولاً',
      errorFr: 'Veuillez vous connecter d\'abord.',
    });
  }

  // CSRF check for mutating requests authenticated exclusively via cookie
  if (viaCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const xrw = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (xrw !== 'XMLHttpRequest' && origin && host && !origin.includes(host)) {
      return res.status(403).json({
        error: 'طلب غير موثوق المصدر',
        errorFr: 'Requête refusée (vérification CSRF).',
      });
    }
  }

  const db = loadDB();
  const userId = db.tokens[token] || parseToken(token);

  if (!userId) {
    return res.status(401).json({
      error: 'جلسة العمل انتهت أو غير صالحة، يرجى إعادة تسجيل الدخول',
      errorFr: 'Session expirée ou invalide, veuillez vous reconnecter.',
    });
  }

  const user = db.users.find((u) => u.id === userId);
  if (!user) {
    return res.status(401).json({ error: 'المستخدم غير موجود', errorFr: 'Utilisateur introuvable.' });
  }

  if (user.isSuspended) {
    return res.status(403).json({
      error: 'تم تعليق هذا الحساب من طرف الإدارة',
      errorFr: 'Ce compte a été suspendu par l\'administration.',
    });
  }

  (req as any).user = user;
  (req as any).token = token;
  next();
}

// Strict server-side RBAC role guard
function requireRole(...allowedRoles: UserRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const user = (req as any).user as DBUser | undefined;
    if (!user) {
      return res.status(401).json({ error: 'الرجاء تسجيل الدخول أولاً', errorFr: 'Authentification requise.' });
    }
    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        error: 'غير مصرح لك بالوصول إلى هذه الواجهة أو العملية',
        errorFr: 'Accès refusé : autorisations insuffisantes pour ce portail.',
      });
    }
    next();
  };
}

// ===================== API ROUTES =====================

app.get('/api/health', (req, res) => {
  const db = loadDB();
  res.json({
    status: 'ok',
    storage: isSupabaseEnabled() ? 'supabase' : 'local-json-file',
    appName: 'Koulni (كولني)',
    city: 'بئر علي بن خليفة',
    region: 'صفاقس',
    country: 'تونس',
    totalRestaurants: db.restaurants.length,
    totalMenuItems: db.menuItems.length,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/settings', (req, res) => {
  const db = loadDB();
  res.json(db.settings);
});

// Auth: Register (restricted exclusively to customer or delivery via their own portals)
app.post('/api/auth/register', (req, res) => {
  const { name, phone, password, neighborhood, address, role, portal, vehicleType } = req.body;

  const db = loadDB();
  if (!db.settings.allowNewRegistrations) {
    return res.status(403).json({
      error: 'تم إيقاف التسجيلات الجديدة مؤقتاً من طرف الإدارة',
      errorFr: 'Les nouvelles inscriptions sont temporairement désactivées.',
    });
  }

  if (portal === 'admin' || portal === 'restaurant' || role === 'admin' || role === 'restaurant') {
    return res.status(403).json({
      error: 'لا يمكن إنشاء حسابات المطاعم أو الإدارة ذاتياً. يرجى التواصل مع إدارة المنصة.',
      errorFr: 'La création de comptes restaurant ou administrateur nécessite une validation manuelle.',
    });
  }

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'الرجاء إدخال الاسم واللقب', errorFr: 'Veuillez saisir votre nom complet.' });
  }

  if (!phone || !String(phone).trim()) {
    return res.status(400).json({ error: 'الرجاء إدخال رقم الهاتف', errorFr: 'Veuillez saisir votre numéro.' });
  }

  const normalizedPhone = cleanPhone(phone);
  if (normalizedPhone.length !== 8) {
    return res.status(400).json({
      error: 'رقم الهاتف التونسي يجب أن يتكون من 8 أرقام (مثال: 98123456)',
      errorFr: 'Le numéro tunisien doit contenir 8 chiffres.',
    });
  }

  if (!password || String(password).length < 4) {
    return res.status(400).json({
      error: 'كلمة السر يجب أن تحتوي على 4 أحرف أو أرقام على الأقل',
      errorFr: 'Le mot de passe doit contenir au moins 4 caractères.',
    });
  }

  const existing = db.users.find((u) => cleanPhone(u.phone) === normalizedPhone);
  if (existing) {
    return res.status(400).json({
      error: 'رقم الهاتف هذا مسجل بالفعل. يرجى تسجيل الدخول',
      errorFr: 'Ce numéro est déjà enregistré. Veuillez vous connecter.',
    });
  }

  const requestedRole: UserRole = portal === 'courier' || role === 'delivery' ? 'delivery' : 'customer';
  const selectedNeighborhood = neighborhood && String(neighborhood).trim() ? String(neighborhood).trim() : 'وسط المدينة (شارع الحبيب بورقيبة)';
  const detailedAddress = address && String(address).trim() ? String(address).trim() : 'بئر علي بن خليفة';

  const newUser: DBUser = {
    id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: String(name).trim(),
    phone: normalizedPhone,
    passwordHash: hashPassword(String(password)),
    role: requestedRole,
    deliveryStatus: requestedRole === 'delivery' ? 'available' : undefined,
    vehicleType: requestedRole === 'delivery' ? String(vehicleType || 'دراجة نارية') : undefined,
    neighborhood: selectedNeighborhood,
    address: detailedAddress,
    addresses:
      requestedRole === 'customer'
        ? [
            {
              id: `addr-${Date.now()}`,
              label: 'المنزل',
              neighborhood: selectedNeighborhood,
              address: detailedAddress,
              isDefault: true,
            },
          ]
        : undefined,
    createdAt: new Date().toISOString(),
  };

  const token = generateToken(newUser.id);
  db.users.push(newUser);
  db.tokens[token] = newUser.id;
  saveDB(db);

  setSessionCookie(req, res, token);

  const welcomeMsg =
    requestedRole === 'delivery'
      ? 'تم إنشاء حساب عامل التوصيل بنجاح! مرحباً بك في فريق كولني'
      : 'تم إنشاء الحساب بنجاح! أهلاً بيك في كولني';

  return res.status(201).json({
    message: welcomeMsg,
    token,
    user: sanitizeUser(newUser),
  });
});

// Auth: Role-Strict Portal Login
app.post('/api/auth/login', (req, res) => {
  const { phone, password, portal } = req.body as {
    phone?: string;
    password?: string;
    portal?: PortalType;
  };

  if (!phone || !password) {
    return res.status(400).json({
      error: 'الرجاء إدخال رقم الهاتف وكلمة السر',
      errorFr: 'Veuillez saisir votre numéro et mot de passe.',
    });
  }

  const normalizedPhone = cleanPhone(phone);
  const db = loadDB();

  const user = db.users.find((u) => cleanPhone(u.phone) === normalizedPhone);
  if (!user) {
    return res.status(401).json({
      error: 'رقم الهاتف غير مسجل في تطبيق كولني',
      errorFr: 'Numéro de téléphone non enregistré sur Koulni.',
    });
  }

  const incomingHash = hashPassword(password);
  if (user.passwordHash !== incomingHash) {
    return res.status(401).json({
      error: 'كلمة السر غير صحيحة. يرجى التثبت والمحاولة مجدداً',
      errorFr: 'Mot de passe incorrect.',
    });
  }

  if (user.isSuspended) {
    return res.status(403).json({
      error: 'هذا الحساب معلق حالياً. يرجى الاتصال بإدارة المنصة.',
      errorFr: 'Ce compte est suspendu. Veuillez contacter l\'administration.',
    });
  }

  // Enforce strict portal <-> role isolation on login
  if (portal && PORTAL_ROLE_MAP[portal] && user.role !== PORTAL_ROLE_MAP[portal]) {
    return res.status(403).json({
      error: 'هذا الحساب غير مخوّل للدخول عبر هذه الواجهة. يرجى استخدام صفحة الدخول الخاصة بصفتك.',
      errorFr: 'Ce compte n\'est pas autorisé sur ce portail de connexion.',
    });
  }

  const token = generateToken(user.id);
  db.tokens[token] = user.id;
  saveDB(db);

  setSessionCookie(req, res, token);

  return res.json({
    message: `مرحباً بيك مجدداً ${user.name}!`,
    token,
    user: sanitizeUser(user),
  });
});

app.post('/api/auth/logout', (req, res) => {
  const cookies = parseCookies(req);
  const authHeader = req.headers.authorization;
  const token =
    (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null) ||
    cookies[SESSION_COOKIE_NAME];

  if (token) {
    const db = loadDB();
    if (db.tokens[token]) {
      delete db.tokens[token];
      saveDB(db);
    }
  }
  clearSessionCookie(req, res);
  res.json({ success: true });
});

app.get('/api/auth/me', authenticate, (req, res) => {
  const user = (req as any).user as DBUser;
  return res.json({ user: sanitizeUser(user) });
});

app.patch('/api/auth/profile', authenticate, (req, res) => {
  const user = (req as any).user as DBUser;
  const { name, neighborhood, address, phone, email, vehicleType } = req.body;

  const db = loadDB();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser) {
    return res.status(404).json({ error: 'المستخدم غير موجود' });
  }

  if (name && String(name).trim()) dbUser.name = String(name).trim();
  if (neighborhood && String(neighborhood).trim()) dbUser.neighborhood = String(neighborhood).trim();
  if (address && String(address).trim()) dbUser.address = String(address).trim();
  if (typeof email === 'string') dbUser.email = email.trim();
  if (typeof vehicleType === 'string' && dbUser.role === 'delivery') dbUser.vehicleType = vehicleType.trim();
  if (phone && String(phone).trim()) {
    const cleaned = cleanPhone(phone);
    if (cleaned.length === 8) {
      dbUser.phone = cleaned;
    }
  }

  saveDB(db);
  return res.json({
    message: 'تم تحديث بياناتك بنجاح',
    user: sanitizeUser(dbUser),
  });
});

// ===================== PUBLIC CATALOG =====================

app.get('/api/categories', (req, res) => {
  const db = loadDB();
  const { storeType } = req.query;
  let list = db.categories;
  if (storeType && typeof storeType === 'string' && storeType !== 'all') {
    list = list.filter((c) => c.storeType === storeType);
  }
  res.json(list);
});

app.get('/api/restaurants', (req, res) => {
  const db = loadDB();
  const { category, storeType } = req.query;

  let results = db.restaurants;
  if (storeType && typeof storeType === 'string' && storeType !== 'all') {
    results = results.filter((r) => r.storeType === storeType);
  }
  if (category && typeof category === 'string') {
    results = results.filter((r) => r.categoryIds.includes(category));
  }

  res.json(results);
});

app.get('/api/restaurants/:id', (req, res) => {
  const db = loadDB();
  const rest = db.restaurants.find((r) => r.id === req.params.id);
  if (!rest) {
    return res.status(404).json({ error: 'المتجر غير موجود' });
  }
  const items = db.menuItems.filter((m) => m.restaurantId === rest.id);
  res.json({ restaurant: rest, menuItems: items, ...rest, menu: items });
});

app.get('/api/menu-items', (req, res) => {
  const db = loadDB();
  const { category, restaurant, search, popular, offers, storeType } = req.query;

  let items = db.menuItems;

  if (storeType && typeof storeType === 'string' && storeType !== 'all') {
    const matchingRestIds = new Set(db.restaurants.filter((r) => r.storeType === storeType).map((r) => r.id));
    items = items.filter((m) => matchingRestIds.has(m.restaurantId));
  }

  if (category && typeof category === 'string') {
    items = items.filter((m) => m.categoryId === category);
  }

  if (restaurant && typeof restaurant === 'string') {
    items = items.filter((m) => m.restaurantId === restaurant);
  }

  if (popular === 'true') {
    items = items.filter((m) => m.isPopular);
  }

  if (offers === 'true') {
    items = items.filter((m) => m.isOffer || (m.discountPrice && m.discountPrice > m.price));
  }

  if (search && typeof search === 'string') {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.restaurantName.toLowerCase().includes(q)
    );
  }

  res.json(items);
});

// ===================== CUSTOMER PORTAL ROUTES =====================

app.get('/api/customer/addresses', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const dbUser = db.users.find((u) => u.id === user.id);
  res.json(dbUser?.addresses || []);
});

app.post('/api/customer/addresses', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const { label, neighborhood, address, isDefault } = req.body;
  if (!label || !neighborhood || !address) {
    return res.status(400).json({ error: 'الرجاء إدخال اسم العنوان والحي والعنوان التفصيلي' });
  }
  const db = loadDB();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser) return res.status(404).json({ error: 'المستخدم غير موجود' });

  if (!dbUser.addresses) dbUser.addresses = [];
  if (isDefault || dbUser.addresses.length === 0) {
    dbUser.addresses.forEach((a) => (a.isDefault = false));
    dbUser.neighborhood = String(neighborhood).trim();
    dbUser.address = String(address).trim();
  }
  const newAddr: CustomerAddress = {
    id: `addr-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    label: String(label).trim(),
    neighborhood: String(neighborhood).trim(),
    address: String(address).trim(),
    isDefault: Boolean(isDefault || dbUser.addresses.length === 0),
  };
  dbUser.addresses.push(newAddr);
  saveDB(db);
  res.status(201).json({ addresses: dbUser.addresses, user: sanitizeUser(dbUser) });
});

app.patch('/api/customer/addresses/:id', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const { label, neighborhood, address, isDefault } = req.body;
  const db = loadDB();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser || !dbUser.addresses) return res.status(404).json({ error: 'العنوان غير موجود' });

  const target = dbUser.addresses.find((a) => a.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'العنوان غير موجود' });

  if (label) target.label = String(label).trim();
  if (neighborhood) target.neighborhood = String(neighborhood).trim();
  if (address) target.address = String(address).trim();
  if (isDefault) {
    dbUser.addresses.forEach((a) => (a.isDefault = a.id === target.id));
    dbUser.neighborhood = target.neighborhood;
    dbUser.address = target.address;
  }

  saveDB(db);
  res.json({ addresses: dbUser.addresses, user: sanitizeUser(dbUser) });
});

app.delete('/api/customer/addresses/:id', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser || !dbUser.addresses) return res.status(404).json({ error: 'العنوان غير موجود' });

  dbUser.addresses = dbUser.addresses.filter((a) => a.id !== req.params.id);
  if (dbUser.addresses.length > 0 && !dbUser.addresses.some((a) => a.isDefault)) {
    dbUser.addresses[0].isDefault = true;
    dbUser.neighborhood = dbUser.addresses[0].neighborhood;
    dbUser.address = dbUser.addresses[0].address;
  }
  saveDB(db);
  res.json({ addresses: dbUser.addresses, user: sanitizeUser(dbUser) });
});

app.get('/api/customer/support', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const tickets = (db.supportTickets || []).filter((t) => t.customerId === user.id);
  res.json(tickets);
});

app.post('/api/customer/support', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const { category, subject, message, orderId } = req.body;
  if (!subject || !message) {
    return res.status(400).json({ error: 'الرجاء إدخال موضوع الرسالة وتفاصيل الشكوى أو الاستفسار' });
  }
  const db = loadDB();
  if (!db.supportTickets) db.supportTickets = [];
  const now = new Date().toISOString();
  const ticket: DBSupportTicket = {
    id: `ticket-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    ticketNumber: `SUP-${Math.floor(100 + Math.random() * 900)}`,
    customerId: user.id,
    customerName: user.name,
    customerPhone: user.phone,
    category: ['order', 'delivery', 'payment', 'other'].includes(category) ? category : 'other',
    subject: String(subject).trim(),
    message: String(message).trim(),
    orderId: orderId || undefined,
    status: 'open',
    createdAt: now,
    updatedAt: now,
  };
  db.supportTickets.unshift(ticket);
  createNotification(db, {
    targetRole: 'admin',
    title: `💬 تذكرة دعم جديدة (${ticket.ticketNumber})`,
    titleFr: `💬 Nouveau ticket support (${ticket.ticketNumber})`,
    message: `${user.name}: ${ticket.subject}`,
    messageFr: `${user.name} : ${ticket.subject}`,
    type: 'system',
  });
  saveDB(db);
  res.status(201).json({ ticket });
});

// Orders: Create Order (customer only; ALWAYS starts at pending_admin_approval and goes ONLY to administration first!)
app.post('/api/orders', authenticate, requireRole('customer'), async (req, res) => {
  const user = (req as any).user as DBUser;
  const {
    restaurantId,
    items,
    deliveryNeighborhood,
    deliveryAddress,
    customerNotes,
    customerPhone,
    customerName,
    paymentMethod,
    clientSubmissionId,
  } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'السلة فارغة، أضف منتجات لطلبك أولاً', errorFr: 'Votre panier est vide.' });
  }

  const finalName = typeof customerName === 'string' && customerName.trim() ? customerName.trim() : user.name;
  const finalPhone = (typeof customerPhone === 'string' && cleanPhone(customerPhone)) || cleanPhone(user.phone);
  const finalNeighborhood =
    (typeof deliveryNeighborhood === 'string' && deliveryNeighborhood.trim()) ||
    user.neighborhood ||
    'وسط المدينة (شارع الحبيب بورقيبة)';
  const finalAddress =
    (typeof deliveryAddress === 'string' && deliveryAddress.trim()) || user.address || '';
  const finalNotes = typeof customerNotes === 'string' ? customerNotes.trim() : '';
  const finalPaymentMethod: 'cash_on_delivery' =
    paymentMethod === 'cash_on_delivery' || !paymentMethod ? 'cash_on_delivery' : 'cash_on_delivery';

  if (!finalName || finalName.length < 2) {
    return res.status(400).json({
      error: 'الرجاء إدخال الاسم الكامل للزبون',
      errorFr: 'Veuillez fournir votre nom complet.',
    });
  }
  if (!finalPhone || finalPhone.length < 8) {
    return res.status(400).json({
      error: 'الرجاء إدخال رقم هاتف تونسي صحيح (8 أرقام)',
      errorFr: 'Veuillez fournir un numéro de téléphone valide (8 chiffres).',
    });
  }
  if (!finalAddress) {
    return res.status(400).json({
      error: 'الرجاء إدخال عنوان التوصيل الدقيق',
      errorFr: 'Veuillez fournir une adresse de livraison précise.',
    });
  }

  try {
    const tx = await runInTransaction<TransactionResult & { deduplicated?: boolean }>(async (db) => {
      const restaurant = db.restaurants.find((r) => r.id === restaurantId);
      if (!restaurant) {
        return { result: { errorStatus: 404, error: 'المتجر المحدد غير متوفر حالياً' }, save: false };
      }
      if (!restaurant.isOpen) {
        return {
          result: {
            errorStatus: 400,
            error: `عذراً، ${restaurant.name} مغلق حالياً ولا يقبل الطلبات`,
            errorFr: `Désolé, ${restaurant.name} est actuellement fermé.`,
          },
          save: false,
        };
      }

      let subtotal = 0;
      const orderItems: DBOrderItem[] = [];

      for (const item of items) {
        const menuItem = db.menuItems.find((m) => m.id === item.menuItemId);
        if (!menuItem) {
          return { result: { errorStatus: 400, error: `منتج غير موجود: ${item.name || item.menuItemId}` }, save: false };
        }
        if (menuItem.restaurantId !== restaurant.id) {
          return { result: { errorStatus: 400, error: `المنتج "${menuItem.name}" لا ينتمي إلى المتجر المختار` }, save: false };
        }
        if (!menuItem.isAvailable) {
          return { result: { errorStatus: 400, error: `عذراً، "${menuItem.name}" غير متوفر حالياً` }, save: false };
        }
        const quantity = Math.max(1, parseInt(item.quantity) || 1);
        const price = menuItem.price;
        subtotal += price * quantity;
        orderItems.push({
          menuItemId: menuItem.id,
          name: menuItem.name,
          price,
          quantity,
          notes: item.notes || '',
        });
      }

      const deliveryFee = restaurant.deliveryFee || db.settings.defaultDeliveryFee || 1.5;
      const total = parseFloat((subtotal + deliveryFee).toFixed(3));
      const commissionRate = restaurant.commissionRate ?? db.settings.defaultCommissionRate ?? 12;
      const commissionAmount = parseFloat(((subtotal * commissionRate) / 100).toFixed(3));

      if (subtotal < (restaurant.minOrder || 3.0)) {
        return {
          result: {
            errorStatus: 400,
            error: `الحد الأدنى للطلب من هذا المتجر هو ${restaurant.minOrder} د.ت`,
            errorFr: `Minimum de commande pour ce commerce : ${restaurant.minOrder} TND`,
          },
          save: false,
        };
      }

      // Duplicate order submission guard (idempotencyKey or identical pending submission within 15 seconds)
      const submissionKey =
        typeof clientSubmissionId === 'string' && clientSubmissionId.trim()
          ? `${user.id}:${clientSubmissionId.trim()}`
          : undefined;

      const itemsSignature = JSON.stringify(orderItems.map((i) => [i.menuItemId, i.quantity, i.notes || '']));
      const nowMs = Date.now();
      const duplicateOrder = db.orders.find((o) => {
        if (submissionKey && o.idempotencyKey === submissionKey) return true;
        if (
          o.customerId === user.id &&
          o.restaurantId === restaurant.id &&
          o.status === 'pending_admin_approval' &&
          nowMs - new Date(o.createdAt).getTime() < 15000 &&
          JSON.stringify(o.items.map((i) => [i.menuItemId, i.quantity, i.notes || ''])) === itemsSignature
        ) {
          return true;
        }
        return false;
      });

      if (duplicateOrder) {
        return {
          result: {
            success: true,
            deduplicated: true,
            message: 'Your order has been submitted and is waiting for administration approval.',
            order: duplicateOrder,
          },
          save: false,
        };
      }

      const orderNumber = `KOU-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date().toISOString();

      const newOrder: DBOrder = {
        id: `order-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderNumber,
        idempotencyKey: submissionKey,
        customerId: user.id,
        customerName: finalName,
        customerPhone: finalPhone,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        storeType: restaurant.storeType,
        items: orderItems,
        subtotal: parseFloat(subtotal.toFixed(3)),
        deliveryFee: parseFloat(deliveryFee.toFixed(3)),
        commissionAmount,
        total,
        status: 'pending_admin_approval',
        adminApprovalStatus: 'pending',
        deliveryWorkflowStatus: 'waiting_for_driver',
        deliveryNeighborhood: finalNeighborhood,
        deliveryAddress: finalAddress,
        customerNotes: finalNotes,
        paymentMethod: finalPaymentMethod,
        createdAt: now,
        updatedAt: now,
        statusHistory: [
          {
            status: 'pending_admin_approval',
            time: now,
            note: 'تم تسجيل الطلب وإرسال كامل معلومات الزبون إلى الإدارة للمراجعة والاعتماد',
            actorId: user.id,
            actorRole: 'customer',
          },
        ],
        adminActionHistory: [
          {
            action: 'submitted',
            actorId: user.id,
            actorName: finalName,
            actorRole: 'customer',
            time: now,
            note: `طلب جديد (${orderNumber}) إلى ${restaurant.name} بانتظار موافقة الإدارة`,
          },
        ],
      };

      db.orders.unshift(newOrder);

      // 1. Notify Customer (waiting for admin approval)
      createNotification(db, {
        userId: user.id,
        title: `تم استلام طلبك (${orderNumber}) — بانتظار الإدارة`,
        titleFr: `Commande ${orderNumber} soumise — en attente de validation`,
        message: `Your order has been submitted and is waiting for administration approval. (طلب رقم ${orderNumber})`,
        messageFr: `Votre commande ${orderNumber} a été soumise et attend l'approbation de l'administration.`,
        type: 'order_status',
        orderId: newOrder.id,
        orderNumber,
      });

      // 2. Notify Administration ONLY (do NOT notify restaurant or couriers before admin approval!)
      createNotification(db, {
        targetRole: 'admin',
        title: `طلب جديد بانتظار المراجعة والاعتماد (${orderNumber})`,
        titleFr: `Nouvelle commande à vérifier (${orderNumber})`,
        message: `الزبون ${finalName} (${finalPhone}) طلب من ${restaurant.name} بقيمة ${newOrder.total.toFixed(3)} د.ت — بانتظار اعتمادك قبل إرساله للمتجر.`,
        messageFr: `Client ${finalName} (${finalPhone}) — ${restaurant.name} (${newOrder.total.toFixed(3)} TND). En attente de validation.`,
        type: 'new_order',
        orderId: newOrder.id,
        orderNumber,
      });

      return {
        result: {
          success: true,
          message: 'Your order has been submitted and is waiting for administration approval.',
          order: newOrder,
        },
        save: true,
      };
    });

    if (tx.errorStatus) {
      return res.status(tx.errorStatus).json({ error: tx.error, errorFr: tx.errorFr });
    }
    return res.status(tx.deduplicated ? 200 : 201).json(tx);
  } catch (err) {
    console.error('Order creation error:', err);
    return res.status(500).json({ error: 'حدث خطأ أثناء إنشاء الطلب' });
  }
});

app.get('/api/orders/my-orders', authenticate, requireRole('customer'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const customerOrders = db.orders.filter((o) => o.customerId === user.id);
  res.json(customerOrders);
});

app.get('/api/orders/:id', authenticate, (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const order = db.orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'الطلب غير موجود' });
  }

  if (user.role === 'customer' && order.customerId !== user.id) {
    return res.status(403).json({ error: 'ليس لديك صلاحية لمشاهدة هذا الطلب' });
  }

  if (user.role === 'restaurant') {
    if (!user.restaurantId || order.restaurantId !== user.restaurantId || !isOrderAdminApproved(order)) {
      return res.status(403).json({ error: 'ليس لديك صلاحية لمشاهدة هذا الطلب قبل اعتماد الإدارة' });
    }
    return res.json(sanitizeOrderForRestaurant(order));
  }

  if (user.role === 'delivery') {
    if (!isOrderAdminApproved(order)) {
      return res.status(403).json({ error: 'الطلب غير معتمد من الإدارة بعد' });
    }
    if (order.courierId && order.courierId !== user.id) {
      return res.status(403).json({
        error: 'غير مصرح لك بمشاهدة تفاصيل طلب مسند حصرياً لعامل توصيل آخر',
        errorFr: 'Non autorisé : cette commande est assignée exclusivement à un autre livreur.',
      });
    }
    if (!order.courierId) {
      return res.json(sanitizeOrderForUnassignedCourier(order));
    }
  }

  res.json(order);
});

// Update Order Status (Restaurant or Admin or Assigned Driver — strictly AFTER admin approval)
app.patch('/api/orders/:id/status', authenticate, async (req, res) => {
  const user = (req as any).user as DBUser;
  const { status, note } = req.body;

  const validStatuses: DBOrderStatus[] = ['accepted', 'preparing', 'delivering', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'حالة الطلب غير صالحة' });
  }

  try {
    const responsePayload = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        return { result: { errorStatus: 404, error: 'الطلب غير موجود' }, save: false };
      }

      if (user.role === 'customer') {
        return { result: { errorStatus: 403, error: 'الزبون لا يملك صلاحية تغيير حالة الطلب' }, save: false };
      }

      // Mandatory check: NO order can be confirmed/updated by restaurant or courier before explicit admin approval
      if (!isOrderAdminApproved(order)) {
        return {
          result: {
            errorStatus: 403,
            error: 'لا يمكن تأكيد أو تعديل هذا الطلب قبل موافقة الإدارة الصريحة',
            errorFr: 'Impossible de traiter cette commande avant approbation explicite de l\'administration.',
          },
          save: false,
        };
      }

      if (user.role === 'restaurant') {
        if (!user.restaurantId || order.restaurantId !== user.restaurantId) {
          return { result: { errorStatus: 403, error: 'ليس لديك صلاحية لتعديل طلبات متجر آخر' }, save: false };
        }
        if (order.status === 'delivering' || order.status === 'delivered') {
          return {
            result: {
              errorStatus: 400,
              error: 'الطلب خرج بالفعل مع عامل التوصيل ولا يمكن تعديل حالته من المطعم',
              errorFr: 'La commande a déjà été prise en charge par le livreur.',
            },
            save: false,
          };
        }
        if (!['accepted', 'preparing', 'cancelled'].includes(status)) {
          return {
            result: {
              errorStatus: 403,
              error: 'صلاحيات المطعم تشمل قبول الطلب أو بدء التحضير أو الإلغاء فقط',
              errorFr: 'Action non autorisée pour le compte restaurant.',
            },
            save: false,
          };
        }
        if (status === 'accepted' && !['approved_by_admin', 'pending'].includes(order.status)) {
          return {
            result: { errorStatus: 409, error: 'الطلب تم قبوله أو تجاوزه بالفعل' },
            save: false,
          };
        }
        if (status === 'preparing' && order.status !== 'accepted') {
          return {
            result: { errorStatus: 400, error: 'يجب قبول الطلب أولاً قبل بدء التحضير' },
            save: false,
          };
        }
      }

      if (user.role === 'delivery') {
        if (order.adminApprovalStatus !== 'approved') {
          return { result: { errorStatus: 403, error: 'الطلب غير معتمد من الإدارة' }, save: false };
        }
        if (order.courierId && order.courierId !== user.id) {
          return {
            result: {
              errorStatus: 403,
              error: 'غير مصرح لك بتعديل أو إدارة هذا الطلب لأنه مسند حصرياً لعامل توصيل آخر',
              errorFr: 'Non autorisé : cette livraison est assignée exclusivement à un autre livreur.',
            },
            save: false,
          };
        }
        if (!['delivering', 'delivered'].includes(status)) {
          return {
            result: { errorStatus: 403, error: 'عامل التوصيل يمكنه فقط تحديث حالات التوصيل' },
            save: false,
          };
        }

        const currentStep = getEffectiveWorkflowStep(order);
        if (status === 'delivering') {
          if (currentStep !== 'waiting_for_driver' || !['accepted', 'preparing'].includes(order.status)) {
            return {
              result: {
                errorStatus: 400,
                error: 'لا يمكن تجاوز مراحل التوصيل المتسلسلة',
                errorFr: 'Transition invalide.',
              },
              save: false,
            };
          }
          const courierUser = db.users.find((u) => u.id === user.id);
          if (courierUser?.deliveryStatus === 'offline') {
            return {
              result: { errorStatus: 400, error: 'أنت حالياً غير متصل. قم بتفعيل وضع متاح أولاً.' },
              save: false,
            };
          }
          order.courierId = user.id;
          order.courierName = user.name;
          order.deliveryWorkflowStatus = 'accepted_by_driver';
          if (courierUser && courierUser.deliveryStatus === 'available') {
            courierUser.deliveryStatus = 'busy';
          }
        }
        if (status === 'delivered') {
          if (order.courierId !== user.id || currentStep !== 'on_the_way') {
            return {
              result: {
                errorStatus: 400,
                error: 'لا يمكنك تخطي خطوات التوصيل أو تأكيد طلب غير مسند إليك',
              },
              save: false,
            };
          }
          order.deliveryWorkflowStatus = 'delivered';
          const courierUser = db.users.find((u) => u.id === user.id);
          const remainingActive = db.orders.some(
            (o) => o.id !== order.id && o.courierId === user.id && o.status === 'delivering'
          );
          if (courierUser && !remainingActive && courierUser.deliveryStatus === 'busy') {
            courierUser.deliveryStatus = 'available';
          }
        }
      }

      if (user.role === 'admin' && status === 'delivered') {
        order.deliveryWorkflowStatus = 'delivered';
      }

      const now = new Date().toISOString();
      order.status = status;
      order.updatedAt = now;

      let defaultNote = '';
      switch (status) {
        case 'accepted':
          defaultNote = 'قبل المتجر الطلب وبدأ في التجهيز';
          break;
        case 'preparing':
          defaultNote = 'الطلب قيد التحضير الآن وجاهز قريباً للاستلام';
          break;
        case 'delivering':
          defaultNote = 'خرج مع عامل التوصيل وهو في الطريق إليك';
          break;
        case 'delivered':
          defaultNote = 'تم تسليم الطلب بنجاح، بالصحة والعافية!';
          break;
        case 'cancelled':
          defaultNote = 'تم إلغاء الطلب';
          break;
      }

      order.statusHistory.push({
        status,
        time: now,
        note: note || defaultNote,
        actorId: user.id,
        actorRole: user.role,
      });

      if (status === 'accepted') {
        createNotification(db, {
          userId: order.customerId,
          title: 'تم قبول طلبك من المتجر ✅',
          titleFr: 'Commande acceptée par le commerce ✅',
          message: `وافق ${order.restaurantName} على طلبك ${order.orderNumber} وبدأ في التجهيز.`,
          messageFr: `${order.restaurantName} a accepté votre commande ${order.orderNumber}.`,
          type: 'order_status',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
        createNotification(db, {
          targetRole: 'delivery',
          title: `🛵 طلب معتمد وجاهز قريباً (${order.orderNumber})`,
          titleFr: `🛵 Course disponible (${order.orderNumber})`,
          message: `طلب ${order.orderNumber} لدى ${order.restaurantName} متجه إلى ${order.deliveryNeighborhood}.`,
          messageFr: `Commande ${order.orderNumber} chez ${order.restaurantName} vers ${order.deliveryNeighborhood}.`,
          type: 'pickup_ready',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
      } else if (status === 'preparing') {
        createNotification(db, {
          userId: order.customerId,
          title: 'طلبك قيد التحضير الآن 🍳',
          titleFr: 'En cours de préparation 🍳',
          message: `طلبك ${order.orderNumber} قيد التحضير حالياً في ${order.restaurantName}.`,
          messageFr: `Votre commande ${order.orderNumber} est en cours de préparation chez ${order.restaurantName}.`,
          type: 'order_status',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
        createNotification(db, {
          targetRole: 'delivery',
          title: `🛵 طلب جاهز للاستلام (${order.orderNumber})`,
          titleFr: `🛵 Commande prête pour retrait (${order.orderNumber})`,
          message: `طلب ${order.orderNumber} في ${order.restaurantName} للتوصيل إلى ${order.deliveryNeighborhood}.`,
          messageFr: `Commande ${order.orderNumber} chez ${order.restaurantName} vers ${order.deliveryNeighborhood}.`,
          type: 'pickup_ready',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
      } else if (status === 'cancelled') {
        createNotification(db, {
          userId: order.customerId,
          title: '❌ تم إلغاء الطلب',
          titleFr: '❌ Commande annulée',
          message: `نعتذر منك، تم إلغاء طلبك ${order.orderNumber}: ${note || 'تعذر إتمام الطلب'}.`,
          messageFr: `Désolé, votre commande ${order.orderNumber} a été annulée.`,
          type: 'cancelled',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
        createNotification(db, {
          targetRole: 'admin',
          title: `⚠️ تم إلغاء طلب (${order.orderNumber})`,
          titleFr: `⚠️ Commande annulée (${order.orderNumber})`,
          message: `تم إلغاء الطلب ${order.orderNumber} (${order.restaurantName}).`,
          messageFr: `Commande ${order.orderNumber} annulée (${order.restaurantName}).`,
          type: 'cancelled',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
      }

      return {
        result: { success: true, message: 'تم تحديث حالة الطلب بنجاح', order },
        save: true,
      };
    });

    if (responsePayload.errorStatus) {
      return res.status(responsePayload.errorStatus).json({
        error: responsePayload.error,
        errorFr: responsePayload.errorFr,
      });
    }
    return res.json(responsePayload);
  } catch (err) {
    console.error('Error in status update transaction:', err);
    return res.status(500).json({ error: 'حدث خطأ في الخادم أثناء تحديث الطلب' });
  }
});

// ===================== RESTAURANT PORTAL (STRICTLY SCOPED TO OWN RESTAURANT) =====================

app.get('/api/restaurant-portal/me', authenticate, requireRole('restaurant'), (req, res) => {
  const user = (req as any).user as DBUser;
  if (!user.restaurantId) {
    return res.status(403).json({ error: 'حسابك غير مرتبط بأي مطعم أو متجر' });
  }
  const db = loadDB();
  const restaurant = db.restaurants.find((r) => r.id === user.restaurantId);
  if (!restaurant) {
    return res.status(404).json({ error: 'بيانات المتجر غير موجودة' });
  }

  const menu = db.menuItems.filter((m) => m.restaurantId === restaurant.id);
  const approvedOrders = db.orders.filter(
    (o) => o.restaurantId === restaurant.id && isOrderAdminApproved(o)
  );

  const nonCancelled = approvedOrders.filter((o) => o.status !== 'cancelled' && o.status !== 'rejected_by_admin');
  const grossRevenue = nonCancelled.reduce((sum, o) => sum + o.subtotal, 0);
  const commissionRate = restaurant.commissionRate ?? db.settings.defaultCommissionRate ?? 12;
  const platformCommission = (grossRevenue * commissionRate) / 100;
  const netPayout = grossRevenue - platformCommission;

  const itemTotals: Record<string, { name: string; quantity: number; revenue: number }> = {};
  for (const ord of nonCancelled) {
    for (const it of ord.items) {
      if (!itemTotals[it.name]) {
        itemTotals[it.name] = { name: it.name, quantity: 0, revenue: 0 };
      }
      itemTotals[it.name].quantity += it.quantity;
      itemTotals[it.name].revenue += it.price * it.quantity;
    }
  }
  const topItems = Object.values(itemTotals)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const dailyMap: Record<string, { date: string; orders: number; revenue: number }> = {};
  for (const ord of nonCancelled) {
    const d = ord.createdAt.slice(0, 10);
    if (!dailyMap[d]) dailyMap[d] = { date: d, orders: 0, revenue: 0 };
    dailyMap[d].orders += 1;
    dailyMap[d].revenue += ord.subtotal;
  }

  res.json({
    restaurant,
    menu,
    analytics: {
      restaurant,
      stats: {
        totalOrders: approvedOrders.length,
        pendingOrders: approvedOrders.filter((o) => o.status === 'approved_by_admin' || o.status === 'pending').length,
        activeOrders: approvedOrders.filter((o) => ['accepted', 'preparing', 'delivering'].includes(o.status)).length,
        deliveredOrders: approvedOrders.filter((o) => o.status === 'delivered').length,
        cancelledOrders: approvedOrders.filter((o) => o.status === 'cancelled').length,
        grossRevenue: parseFloat(grossRevenue.toFixed(3)),
        commissionRate,
        platformCommission: parseFloat(platformCommission.toFixed(3)),
        netPayout: parseFloat(netPayout.toFixed(3)),
      },
      topItems,
      dailyRevenue: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date)),
    },
  });
});

app.get('/api/restaurant-portal/orders', authenticate, requireRole('restaurant'), (req, res) => {
  const user = (req as any).user as DBUser;
  if (!user.restaurantId) {
    return res.status(403).json({ error: 'حسابك غير مرتبط بأي مطعم في بئر علي' });
  }
  const db = loadDB();

  // Strictly show ONLY orders explicitly APPROVED by admin, scoped to this restaurant, with customer PII masked!
  const orders = db.orders.filter(
    (o) => o.restaurantId === user.restaurantId && isOrderAdminApproved(o)
  );

  return res.json(orders.map((o) => sanitizeOrderForRestaurant(o)));
});

app.patch('/api/restaurant-portal/settings', authenticate, requireRole('restaurant'), (req, res) => {
  const user = (req as any).user as DBUser;
  if (!user.restaurantId) {
    return res.status(403).json({ error: 'حسابك غير مرتبط بأي مطعم' });
  }
  const db = loadDB();
  const rest = db.restaurants.find((r) => r.id === user.restaurantId);
  if (!rest) return res.status(404).json({ error: 'المتجر غير موجود' });

  const { isOpen, openingHours, estimatedDeliveryTime, minOrder, description, phone } = req.body;
  if (typeof isOpen === 'boolean') rest.isOpen = isOpen;
  if (typeof openingHours === 'string' && openingHours.trim()) rest.openingHours = openingHours.trim();
  if (typeof estimatedDeliveryTime === 'string' && estimatedDeliveryTime.trim()) {
    rest.estimatedDeliveryTime = estimatedDeliveryTime.trim();
  }
  if (typeof minOrder === 'number' && minOrder >= 0) rest.minOrder = minOrder;
  if (typeof description === 'string') rest.description = description.trim();
  if (typeof phone === 'string' && cleanPhone(phone).length === 8) rest.phone = cleanPhone(phone);

  saveDB(db);
  res.json({ message: 'تم تحديث إعدادات المطعم بنجاح', restaurant: rest });
});

app.post('/api/restaurant-portal/menu-items', authenticate, requireRole('restaurant'), (req, res) => {
  const user = (req as any).user as DBUser;
  if (!user.restaurantId) {
    return res.status(403).json({ error: 'غير مصرح لك بإضافة منتجات' });
  }

  const { name, categoryId, price, description, image, preparationTimeMinutes } = req.body;
  if (!name || price === undefined || !categoryId) {
    return res.status(400).json({ error: 'الرجاء توفير اسم المنتج والسعر والتصنيف' });
  }

  const db = loadDB();
  const rest = db.restaurants.find((r) => r.id === user.restaurantId);
  if (!rest) return res.status(404).json({ error: 'المتجر غير موجود' });

  const newItem: DBMenuItem = {
    id: `menu-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    restaurantId: rest.id,
    restaurantName: rest.name,
    categoryId,
    name: String(name).trim(),
    description: description ? String(description).trim() : '',
    price: parseFloat(price) || 4.0,
    image: image || rest.image,
    isAvailable: true,
    preparationTimeMinutes: parseInt(preparationTimeMinutes) || 15,
  };

  db.menuItems.push(newItem);
  saveDB(db);
  res.status(201).json({ message: 'تمت إضافة المنتج للقائمة بنجاح', item: newItem });
});

app.patch('/api/restaurant-portal/menu-items/:id', authenticate, requireRole('restaurant'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const item = db.menuItems.find((m) => m.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'المنتج غير موجود' });

  if (!user.restaurantId || item.restaurantId !== user.restaurantId) {
    return res.status(403).json({ error: 'غير مصرح بتعديل منتجات متجر آخر' });
  }

  const { isAvailable, price, name, description, categoryId, preparationTimeMinutes } = req.body;
  if (typeof isAvailable === 'boolean') item.isAvailable = isAvailable;
  if (typeof price === 'number' && price > 0) item.price = price;
  if (typeof name === 'string' && name.trim()) item.name = name.trim();
  if (typeof description === 'string') item.description = description.trim();
  if (typeof categoryId === 'string' && categoryId.trim()) item.categoryId = categoryId.trim();
  if (typeof preparationTimeMinutes === 'number' && preparationTimeMinutes > 0) {
    item.preparationTimeMinutes = preparationTimeMinutes;
  }

  saveDB(db);
  res.json({ message: 'تم تحديث المنتج بنجاح', item });
});

app.delete('/api/restaurant-portal/menu-items/:id', authenticate, requireRole('restaurant'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const item = db.menuItems.find((m) => m.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'المنتج غير موجود' });
  if (!user.restaurantId || item.restaurantId !== user.restaurantId) {
    return res.status(403).json({ error: 'غير مصرح بحذف منتجات متجر آخر' });
  }
  db.menuItems = db.menuItems.filter((m) => m.id !== req.params.id);
  saveDB(db);
  res.json({ message: 'تم حذف المنتج من القائمة بنجاح' });
});

// ===================== DELIVERY COURIER PORTAL (STRICTLY DELIVERY ROLE) =====================

app.get('/api/courier/overview', authenticate, requireRole('delivery'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();

  const visibleOrders = db.orders
    .filter((o) => {
      if (!isOrderAdminApproved(o)) return false;
      if (!o.courierId && (o.status === 'preparing' || o.status === 'accepted')) return true;
      if (o.courierId === user.id) return true;
      return false;
    })
    .map((o) => (o.courierId === user.id ? o : sanitizeOrderForUnassignedCourier(o)));

  const myOrders = visibleOrders.filter((o) => o.courierId === user.id);
  const availableOrders = visibleOrders.filter((o) => !o.courierId);
  const activeOrders = myOrders.filter((o) => o.status === 'delivering');
  const completedOrders = myOrders.filter((o) => o.status === 'delivered');
  const cancelledOrders = myOrders.filter((o) => o.status === 'cancelled');

  const totalEarnings = completedOrders.reduce((s, o) => s + o.deliveryFee, 0);
  const totalCashToHandover = completedOrders.reduce((s, o) => s + o.total, 0);
  const payouts = (db.payouts || []).filter((p) => p.recipientId === user.id && p.recipientRole === 'delivery');
  const paidOutTotal = payouts.reduce((s, p) => s + (p.status === 'paid' ? p.amount : 0), 0);

  res.json({
    orders: visibleOrders,
    payouts,
    stats: {
      availableCount: availableOrders.length,
      activeCount: activeOrders.length,
      completedCount: completedOrders.length,
      cancelledCount: cancelledOrders.length,
      totalEarnings: parseFloat(totalEarnings.toFixed(3)),
      totalCashToHandover: parseFloat(totalCashToHandover.toFixed(3)),
      paidOutTotal: parseFloat(paidOutTotal.toFixed(3)),
    },
  });
});

app.get('/api/delivery-portal/orders', authenticate, requireRole('delivery'), (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();

  const driverVisibleOrders = db.orders
    .filter((o) => {
      if (!isOrderAdminApproved(o)) return false;
      if (!o.courierId && (o.status === 'preparing' || o.status === 'accepted')) {
        return true;
      }
      if (o.courierId === user.id) {
        return true;
      }
      return false;
    })
    .map((o) => (o.courierId === user.id ? o : sanitizeOrderForUnassignedCourier(o)));

  res.json(driverVisibleOrders);
});

app.post('/api/delivery-portal/orders/:id/pickup', authenticate, requireRole('delivery'), async (req, res) => {
  const user = (req as any).user as DBUser;

  try {
    const responsePayload = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) {
        return { result: { errorStatus: 404, error: 'الطلب غير موجود', errorFr: 'Commande introuvable' }, save: false };
      }

      if (!isOrderAdminApproved(order)) {
        return { result: { errorStatus: 403, error: 'الطلب غير معتمد من الإدارة' }, save: false };
      }

      if (order.courierId && order.courierId !== user.id) {
        return {
          result: {
            errorStatus: 409,
            error: `عذراً، هذا الطلب تم قبوله مسبقاً وحصرياً من طرف عامل توصيل آخر (${order.courierName || 'Livreur'})`,
            errorFr: `Désolé, cette livraison a déjà été prise en charge par un autre livreur (${order.courierName || 'Livreur'}).`,
          },
          save: false,
        };
      }

      if (order.courierId === user.id) {
        return { result: { success: true, message: 'هذا الطلب مسند إليك بالفعل', order, user: sanitizeUser(user) }, save: false };
      }

      if (getEffectiveWorkflowStep(order) !== 'waiting_for_driver') {
        return {
          result: { errorStatus: 400, error: 'هذا الطلب لم يعد في مرحلة انتظار السائق', errorFr: 'Commande non disponible.' },
          save: false,
        };
      }

      if (!['accepted', 'preparing'].includes(order.status)) {
        return {
          result: {
            errorStatus: 400,
            error: 'لا يمكن استلام هذا الطلب حالياً لأن المتجر لم يقم بقبوله أو تحضيره بعد',
            errorFr: 'Commande pas encore acceptée ou préparée par le commerce.',
          },
          save: false,
        };
      }

      const courierUser = db.users.find((u) => u.id === user.id);
      if (courierUser?.deliveryStatus === 'offline') {
        return {
          result: {
            errorStatus: 400,
            error: 'أنت حالياً غير متصل (Hors ligne). يرجى تفعيل وضع "متاح للتوصيل" أولاً.',
            errorFr: 'Vous êtes hors ligne. Activez le mode "Disponible" d\'abord.',
          },
          save: false,
        };
      }

      const now = new Date().toISOString();
      order.status = 'delivering';
      order.deliveryWorkflowStatus = 'accepted_by_driver';
      order.courierId = user.id;
      order.courierName = user.name;
      order.updatedAt = now;

      if (courierUser && courierUser.deliveryStatus === 'available') {
        courierUser.deliveryStatus = 'busy';
      }

      order.statusHistory.push({
        status: 'delivering',
        time: now,
        note: `قبل عامل التوصيل (${user.name.split(' ')[0]}) المهمة وهو متجه للمتجر للاستلام`,
      });

      createNotification(db, {
        userId: order.customerId,
        title: 'قبل عامل التوصيل طلبك 🛵',
        titleFr: 'Livreur assigné à votre commande 🛵',
        message: `قبل عامل التوصيل (${user.name.split(' ')[0]}) طلبك ${order.orderNumber} وسيتوجه إلى ${order.restaurantName}.`,
        messageFr: `Le livreur (${user.name.split(' ')[0]}) a accepté votre commande ${order.orderNumber}.`,
        type: 'delivering',
        orderId: order.id,
        orderNumber: order.orderNumber,
      });

      createNotification(db, {
        restaurantId: order.restaurantId,
        targetRole: 'restaurant',
        title: `🛵 تم إسناد الطلب لسائق (${order.orderNumber})`,
        titleFr: `🛵 Livreur assigné (${order.orderNumber})`,
        message: `قبل عامل التوصيل (${user.name}) الطلب وهو قادم للاستلام.`,
        messageFr: `Le livreur (${user.name}) arrive pour le retrait.`,
        type: 'delivering',
        orderId: order.id,
        orderNumber: order.orderNumber,
      });

      return {
        result: {
          success: true,
          message: 'تم قبول الطلب وتأمينه باسمك حصرياً',
          order,
          user: courierUser ? sanitizeUser(courierUser) : undefined,
        },
        save: true,
      };
    });

    if (responsePayload.errorStatus) {
      return res.status(responsePayload.errorStatus).json({ error: responsePayload.error, errorFr: responsePayload.errorFr });
    }
    return res.json(responsePayload);
  } catch (err) {
    console.error('Error in pickup transaction:', err);
    return res.status(500).json({ error: 'حدث خطأ في الخادم' });
  }
});

app.patch('/api/delivery-portal/orders/:id/workflow', authenticate, requireRole('delivery'), async (req, res) => {
  const user = (req as any).user as DBUser;
  const { step } = req.body as { step?: DeliveryWorkflowStatus };
  const allowedSteps: DeliveryWorkflowStatus[] = ['accepted_by_driver', 'picked_up', 'on_the_way', 'delivered'];

  if (!step || !allowedSteps.includes(step)) {
    return res.status(400).json({ error: 'مرحلة التوصيل المطلوبة غير صالحة', errorFr: 'Étape invalide.' });
  }

  try {
    const responsePayload = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { result: { errorStatus: 404, error: 'الطلب غير موجود' }, save: false };
      if (order.adminApprovalStatus !== 'approved') return { result: { errorStatus: 403, error: 'الطلب غير معتمد' }, save: false };
      if (order.status === 'cancelled') return { result: { errorStatus: 400, error: 'طلب ملغى' }, save: false };

      if (step === 'accepted_by_driver') {
        if (order.courierId && order.courierId !== user.id) {
          return { result: { errorStatus: 409, error: 'هذا الطلب تم قبوله مسبقاً من عامل توصيل آخر' }, save: false };
        }
      } else {
        if (!order.courierId || order.courierId !== user.id) {
          return { result: { errorStatus: 403, error: 'غير مصرح لك بتعديل طلب مسند لعامل توصيل آخر' }, save: false };
        }
      }

      const currentStep = getEffectiveWorkflowStep(order);
      if (WORKFLOW_NEXT_STEP[currentStep] !== step) {
        return {
          result: {
            errorStatus: 400,
            error: `لا يمكن تخطي مراحل التوصيل! المرحلة التالية المسموح بها هي "${WORKFLOW_NEXT_STEP[currentStep] || 'مكتمل'}".`,
            errorFr: `Transition non autorisée (${currentStep} -> ${step}).`,
          },
          save: false,
        };
      }

      const courierUser = db.users.find((u) => u.id === user.id);
      const now = new Date().toISOString();

      if (step === 'accepted_by_driver') {
        if (!['accepted', 'preparing'].includes(order.status)) {
          return { result: { errorStatus: 400, error: 'المتجر لم يقبل أو يجهز الطلب بعد' }, save: false };
        }
        if (courierUser?.deliveryStatus === 'offline') {
          return { result: { errorStatus: 400, error: 'أنت حالياً غير متصل. قم بتفعيل وضع متاح أولاً.' }, save: false };
        }
        order.courierId = user.id;
        order.courierName = user.name;
        order.deliveryWorkflowStatus = 'accepted_by_driver';
        order.status = 'delivering';
        order.updatedAt = now;
        if (courierUser && courierUser.deliveryStatus === 'available') courierUser.deliveryStatus = 'busy';
        order.statusHistory.push({ status: 'delivering', time: now, note: `قبل عامل التوصيل (${user.name.split(' ')[0]}) المهمة` });
      } else if (step === 'picked_up') {
        order.deliveryWorkflowStatus = 'picked_up';
        order.status = 'delivering';
        order.updatedAt = now;
        order.statusHistory.push({ status: 'delivering', time: now, note: `تم الاستلام من ${order.restaurantName}` });
        createNotification(db, {
          userId: order.customerId,
          title: 'تم استلام طلبك من المتجر 📦',
          titleFr: 'Commande récupérée 📦',
          message: `استلم عامل التوصيل طلبك ${order.orderNumber} من ${order.restaurantName}.`,
          messageFr: `Le livreur a récupéré votre commande ${order.orderNumber}.`,
          type: 'delivering',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
      } else if (step === 'on_the_way') {
        order.deliveryWorkflowStatus = 'on_the_way';
        order.status = 'delivering';
        order.updatedAt = now;
        order.statusHistory.push({ status: 'delivering', time: now, note: `عامل التوصيل في الطريق إلى ${order.deliveryNeighborhood}` });
        createNotification(db, {
          userId: order.customerId,
          title: 'عامل التوصيل في الطريق إليك 🛵',
          titleFr: 'Votre livreur est en route 🛵',
          message: `عامل التوصيل في الطريق الآن إلى ${order.deliveryNeighborhood} بطلبك ${order.orderNumber}.`,
          messageFr: `Le livreur est en route vers ${order.deliveryNeighborhood}.`,
          type: 'delivering',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
      } else if (step === 'delivered') {
        order.deliveryWorkflowStatus = 'delivered';
        order.status = 'delivered';
        order.updatedAt = now;
        order.statusHistory.push({
          status: 'delivered',
          time: now,
          note: `تم التسليم بنجاح واستخلاص ${order.total.toFixed(3)} د.ت كاش.`,
        });
        const remainingActive = db.orders.some((o) => o.id !== order.id && o.courierId === user.id && o.status === 'delivering');
        if (courierUser && !remainingActive && courierUser.deliveryStatus === 'busy') courierUser.deliveryStatus = 'available';

        createNotification(db, {
          userId: order.customerId,
          title: 'تم تسليم الطلب بنجاح 🎉',
          titleFr: 'Commande livrée avec succès 🎉',
          message: `تم تسليم طلبك ${order.orderNumber}. شكراً لاختيارك كولني!`,
          messageFr: `Votre commande ${order.orderNumber} a été livrée.`,
          type: 'delivered',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
        createNotification(db, {
          restaurantId: order.restaurantId,
          targetRole: 'restaurant',
          title: `✓ تم تسليم الطلب (${order.orderNumber})`,
          titleFr: `✓ Commande livrée (${order.orderNumber})`,
          message: `تم تسليم الطلب ${order.orderNumber} للزبون بنجاح.`,
          messageFr: `La commande ${order.orderNumber} a été remise au client.`,
          type: 'delivered',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
        createNotification(db, {
          targetRole: 'admin',
          title: `✓ اكتمل توصيل (${order.orderNumber})`,
          titleFr: `✓ Livraison terminée (${order.orderNumber})`,
          message: `أتم السائق ${user.name} توصيل ${order.orderNumber} (${order.total.toFixed(3)} د.ت).`,
          messageFr: `${user.name} a livré ${order.orderNumber} (${order.total.toFixed(3)} TND).`,
          type: 'delivered',
          orderId: order.id,
          orderNumber: order.orderNumber,
        });
      }

      return {
        result: {
          success: true,
          message: 'تم تحديث مرحلة التوصيل بنجاح',
          order,
          user: courierUser ? sanitizeUser(courierUser) : undefined,
        },
        save: true,
      };
    });

    if (responsePayload.errorStatus) {
      return res.status(responsePayload.errorStatus).json({ error: responsePayload.error, errorFr: responsePayload.errorFr });
    }
    return res.json(responsePayload);
  } catch (err) {
    console.error('Error in workflow transaction:', err);
    return res.status(500).json({ error: 'حدث خطأ في الخادم' });
  }
});

app.post('/api/delivery-portal/orders/:id/deliver', authenticate, requireRole('delivery'), async (req, res) => {
  const user = (req as any).user as DBUser;
  try {
    const responsePayload = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { result: { errorStatus: 404, error: 'الطلب غير موجود' }, save: false };
      if (!order.courierId || order.courierId !== user.id) {
        return { result: { errorStatus: 403, error: 'غير مصرح لك بتأكيد تسليم هذا الطلب' }, save: false };
      }
      if (getEffectiveWorkflowStep(order) !== 'on_the_way') {
        return { result: { errorStatus: 400, error: 'يجب المرور بجميع مراحل التوصيل قبل التأكيد النهائي' }, save: false };
      }
      const now = new Date().toISOString();
      order.status = 'delivered';
      order.deliveryWorkflowStatus = 'delivered';
      order.updatedAt = now;
      order.statusHistory.push({ status: 'delivered', time: now, note: `تم التسليم بنجاح (${order.total.toFixed(3)} د.ت كاش).` });

      const courierUser = db.users.find((u) => u.id === user.id);
      const remainingActive = db.orders.some((o) => o.id !== order.id && o.courierId === user.id && o.status === 'delivering');
      if (courierUser && !remainingActive && courierUser.deliveryStatus === 'busy') courierUser.deliveryStatus = 'available';

      return { result: { success: true, message: 'تم تأكيد التسليم بنجاح', order, user: courierUser ? sanitizeUser(courierUser) : undefined }, save: true };
    });

    if (responsePayload.errorStatus) {
      return res.status(responsePayload.errorStatus).json({ error: responsePayload.error, errorFr: responsePayload.errorFr });
    }
    return res.json(responsePayload);
  } catch (err) {
    return res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

app.patch('/api/delivery-portal/status', authenticate, requireRole('delivery'), async (req, res) => {
  const user = (req as any).user as DBUser;
  const { status } = req.body;
  if (!['available', 'busy', 'offline'].includes(status)) {
    return res.status(400).json({ error: 'حالة غير صالحة' });
  }

  try {
    const updatedUser = await runInTransaction<ReturnType<typeof sanitizeUser>>(async (db) => {
      const dbUser = db.users.find((u) => u.id === user.id);
      if (!dbUser) throw new Error('المستخدم غير موجود');
      dbUser.deliveryStatus = status;
      return { result: sanitizeUser(dbUser), save: true };
    });
    return res.json({ message: 'تم تحديث حالة التوفر بنجاح', user: updatedUser });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'فشل تحديث الحالة' });
  }
});

// ===================== ADMIN PORTAL (STRICTLY ADMIN ROLE) =====================

app.get('/api/admin/overview', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDB();
  const customers = db.users.filter((u) => u.role === 'customer');
  const couriers = db.users.filter((u) => u.role === 'delivery');
  const validOrders = db.orders.filter((o) => o.status !== 'cancelled' && o.status !== 'rejected_by_admin');
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const deliveryFeesCollected = validOrders.reduce((sum, o) => sum + o.deliveryFee, 0);
  const platformCommissions = validOrders.reduce((sum, o) => {
    const rest = db.restaurants.find((r) => r.id === o.restaurantId);
    const rate = rest?.commissionRate ?? db.settings.defaultCommissionRate ?? 12;
    return sum + (o.commissionAmount ?? (o.subtotal * rate) / 100);
  }, 0);

  res.json({
    stats: {
      totalOrders: db.orders.length,
      pendingApprovalOrders: db.orders.filter(
        (o) => o.adminApprovalStatus === 'pending' || o.status === 'pending_admin_approval'
      ).length,
      activeDeliveries: db.orders.filter((o) => o.status === 'delivering').length,
      pendingOrders: db.orders.filter((o) => o.status === 'pending_admin_approval' || o.status === 'approved_by_admin' || o.status === 'pending').length,
      deliveredOrders: db.orders.filter((o) => o.status === 'delivered').length,
      cancelledOrders: db.orders.filter((o) => o.status === 'cancelled' || o.status === 'rejected_by_admin').length,
      totalCustomers: customers.length,
      totalCouriers: couriers.length,
      totalRestaurants: db.restaurants.length,
      totalMenuItems: db.menuItems.length,
      totalRevenue: parseFloat(totalRevenue.toFixed(3)),
      deliveryFeesCollected: parseFloat(deliveryFeesCollected.toFixed(3)),
      platformCommissions: parseFloat(platformCommissions.toFixed(3)),
      openSupportTickets: (db.supportTickets || []).filter((t) => t.status !== 'resolved').length,
    },
    restaurants: db.restaurants,
    users: db.users.map((u) => sanitizeUser(u)),
    customers: db.users.map((u) => sanitizeUser(u)),
    orders: db.orders,
    recentOrders: db.orders.slice(0, 20),
    payouts: db.payouts || [],
    supportTickets: db.supportTickets || [],
    settings: db.settings,
  });
});

app.post('/api/admin/orders/:id/approve', authenticate, requireRole('admin'), async (req, res) => {
  const adminUser = (req as any).user as DBUser;
  try {
    const result = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { result: { errorStatus: 404, error: 'الطلب غير موجود', errorFr: 'Commande introuvable.' }, save: false };

      // Strict idempotency & duplicate approval prevention
      if (order.adminApprovalStatus === 'approved' || order.status === 'approved_by_admin') {
        return {
          result: {
            errorStatus: 409,
            error: 'تم اعتماد هذا الطلب مسبقاً ولا يمكن تكرار الاعتماد',
            errorFr: 'Cette commande a déjà été approuvée.',
          },
          save: false,
        };
      }
      if (
        order.adminApprovalStatus === 'rejected' ||
        order.status === 'rejected_by_admin' ||
        order.status === 'cancelled'
      ) {
        return {
          result: {
            errorStatus: 409,
            error: 'لا يمكن اعتماد طلب مرفوض أو ملغي مسبقاً',
            errorFr: 'Impossible d\'approuver une commande déjà rejetée ou annulée.',
          },
          save: false,
        };
      }
      if (order.status !== 'pending_admin_approval' && order.status !== 'pending') {
        return {
          result: {
            errorStatus: 409,
            error: 'الطلب ليس في مرحلة انتظار موافقة الإدارة',
            errorFr: 'La commande n\'est plus en attente de validation.',
          },
          save: false,
        };
      }

      const now = new Date().toISOString();
      order.status = 'approved_by_admin';
      order.adminApprovalStatus = 'approved';
      order.adminApprovedBy = adminUser.id;
      order.adminApprovedByName = adminUser.name;
      order.adminApprovedAt = now;
      order.updatedAt = now;

      order.statusHistory.push({
        status: 'approved_by_admin',
        time: now,
        note: `تمت مراجعة الطلب واعتماده من طرف المسؤول (${adminUser.name}) وإرساله إلى ${order.restaurantName}`,
        actorId: adminUser.id,
        actorRole: 'admin',
      });

      if (!order.adminActionHistory) order.adminActionHistory = [];
      order.adminActionHistory.push({
        action: 'approved',
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorRole: 'admin',
        time: now,
        note: `اعتماد إداري وإرسال الطلب إلى ${order.restaurantName}`,
      });

      // Only NOW send notification to the relevant restaurant
      createNotification(db, {
        restaurantId: order.restaurantId,
        targetRole: 'restaurant',
        title: `🔔 طلب جديد معتمد من الإدارة (${order.orderNumber})`,
        titleFr: `🔔 Nouvelle commande approuvée (${order.orderNumber})`,
        message: `طلب جديد معتمد بقيمة ${order.subtotal.toFixed(3)} د.ت وصل لمتجرك وبانتظار القبول والتحضير.`,
        messageFr: `Commande ${order.orderNumber} approuvée (${order.subtotal.toFixed(3)} TND) prête à être acceptée.`,
        type: 'new_order',
        orderId: order.id,
        orderNumber: order.orderNumber,
      });

      // Notify Customer that their order has been approved
      createNotification(db, {
        userId: order.customerId,
        title: `تم اعتماد طلبك (${order.orderNumber}) ✅`,
        titleFr: `Commande approuvée (${order.orderNumber}) ✅`,
        message: `تمت الموافقة على طلبك ${order.orderNumber} وإرساله إلى ${order.restaurantName} للتحضير.`,
        messageFr: `Votre commande ${order.orderNumber} a été approuvée par l'administration et envoyée à ${order.restaurantName}.`,
        type: 'order_status',
        orderId: order.id,
        orderNumber: order.orderNumber,
      });

      return { result: { success: true, message: 'تم اعتماد الطلب وإرساله للمتجر بنجاح', order }, save: true };
    });

    if (result.errorStatus) return res.status(result.errorStatus).json({ error: result.error, errorFr: result.errorFr });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'فشل اعتماد الطلب' });
  }
});

app.post('/api/admin/orders/:id/reject', authenticate, requireRole('admin'), async (req, res) => {
  const adminUser = (req as any).user as DBUser;
  const { reason } = req.body;
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';

  if (!cleanReason || cleanReason.length < 3) {
    return res.status(400).json({
      error: 'يجب تقديم سبب واضح لرفض الطلب (3 أحرف على الأقل)',
      errorFr: 'Un motif de refus détaillé est obligatoire.',
    });
  }

  try {
    const result = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { result: { errorStatus: 404, error: 'الطلب غير موجود', errorFr: 'Commande introuvable.' }, save: false };

      if (order.adminApprovalStatus === 'rejected' || order.status === 'rejected_by_admin') {
        return {
          result: { errorStatus: 409, error: 'تم رفض هذا الطلب مسبقاً', errorFr: 'Cette commande a déjà été refusée.' },
          save: false,
        };
      }
      if (order.adminApprovalStatus === 'approved' || order.status === 'delivered') {
        return {
          result: {
            errorStatus: 409,
            error: 'لا يمكن رفض طلب تم اعتماده أو تنفيذه مسبقاً',
            errorFr: 'Impossible de refuser une commande déjà approuvée.',
          },
          save: false,
        };
      }

      const now = new Date().toISOString();
      order.adminApprovalStatus = 'rejected';
      order.adminRejectionReason = cleanReason;
      order.adminRejectedBy = adminUser.id;
      order.adminRejectedByName = adminUser.name;
      order.adminRejectedAt = now;
      order.status = 'rejected_by_admin';
      order.updatedAt = now;

      order.statusHistory.push({
        status: 'rejected_by_admin',
        time: now,
        note: `تم رفض الطلب من الإدارة (${adminUser.name}): ${cleanReason}`,
        actorId: adminUser.id,
        actorRole: 'admin',
      });

      if (!order.adminActionHistory) order.adminActionHistory = [];
      order.adminActionHistory.push({
        action: 'rejected',
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorRole: 'admin',
        time: now,
        reason: cleanReason,
      });

      // Notify ONLY the customer with the rejection reason (never sent to restaurant)
      createNotification(db, {
        userId: order.customerId,
        title: `❌ تم رفض الطلب (${order.orderNumber})`,
        titleFr: `❌ Commande refusée (${order.orderNumber})`,
        message: `نعتذر، تم رفض طلبك ${order.orderNumber} من الإدارة. السبب: ${cleanReason}`,
        messageFr: `Désolé, votre commande ${order.orderNumber} a été refusée. Motif : ${cleanReason}`,
        type: 'cancelled',
        orderId: order.id,
        orderNumber: order.orderNumber,
      });

      return { result: { success: true, message: 'تم رفض الطلب وحفظ السبب وإبلاغ الزبون', order }, save: true };
    });

    if (result.errorStatus) return res.status(result.errorStatus).json({ error: result.error, errorFr: result.errorFr });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'فشل رفض الطلب' });
  }
});

app.post('/api/admin/orders/:id/assign-courier', authenticate, requireRole('admin'), async (req, res) => {
  const adminUser = (req as any).user as DBUser;
  const { courierId } = req.body;
  if (!courierId) return res.status(400).json({ error: 'الرجاء اختيار عامل توصيل' });

  try {
    const result = await runInTransaction<TransactionResult>(async (db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return { result: { errorStatus: 404, error: 'الطلب غير موجود' }, save: false };
      if (!isOrderAdminApproved(order)) {
        return { result: { errorStatus: 400, error: 'يجب اعتماد الطلب إدارياً أولاً قبل إسناده لسائق' }, save: false };
      }
      const courier = db.users.find((u) => u.id === courierId && u.role === 'delivery');
      if (!courier) return { result: { errorStatus: 404, error: 'عامل التوصيل غير موجود' }, save: false };

      const now = new Date().toISOString();
      order.courierId = courier.id;
      order.courierName = courier.name;
      if (['approved_by_admin', 'pending', 'accepted', 'preparing'].includes(order.status)) {
        order.status = 'delivering';
        order.deliveryWorkflowStatus = 'accepted_by_driver';
      }
      order.updatedAt = now;
      order.statusHistory.push({
        status: order.status,
        time: now,
        note: `تم إسناد الطلب من الإدارة إلى عامل التوصيل (${courier.name})`,
        actorId: adminUser.id,
        actorRole: 'admin',
      });
      if (!order.adminActionHistory) order.adminActionHistory = [];
      order.adminActionHistory.push({
        action: 'courier_assigned',
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorRole: 'admin',
        time: now,
        note: `إسناد السائق ${courier.name}`,
      });

      createNotification(db, {
        userId: courier.id,
        targetRole: 'delivery',
        title: `🛵 إسناد مهمة توصيل (${order.orderNumber})`,
        titleFr: `🛵 Course assignée par l'admin (${order.orderNumber})`,
        message: `أسندت الإدارة لك توصيل طلب ${order.orderNumber} من ${order.restaurantName} إلى ${order.deliveryNeighborhood}.`,
        messageFr: `L'administration vous a assigné la commande ${order.orderNumber} (${order.restaurantName}).`,
        type: 'delivering',
        orderId: order.id,
        orderNumber: order.orderNumber,
      });

      return { result: { success: true, message: 'تم إسناد عامل التوصيل بنجاح', order }, save: true };
    });

    if (result.errorStatus) return res.status(result.errorStatus).json({ error: result.error });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'فشل إسناد السائق' });
  }
});

app.post('/api/admin/restaurants', authenticate, requireRole('admin'), (req, res) => {
  const { name, storeType, neighborhood, location, phone, description, deliveryFee, minOrder, commissionRate, openingHours } = req.body;
  if (!name || !neighborhood || !phone) {
    return res.status(400).json({ error: 'الرجاء إدخال اسم المتجر والحي ورقم الهاتف' });
  }
  const db = loadDB();
  const sType: StoreType = ['restaurant', 'grocery', 'pharmacy', 'shop'].includes(storeType) ? storeType : 'restaurant';
  const defaultCat =
    sType === 'grocery' ? 'cat-grocery' : sType === 'pharmacy' ? 'cat-pharmacy' : sType === 'shop' ? 'cat-shop' : 'cat-mlawi';

  const newRest: DBRestaurant = {
    id: `rest-${Date.now()}`,
    name: String(name).trim(),
    storeType: sType,
    categoryIds: [defaultCat],
    description: String(description || 'متجر شريك في بئر علي بن خليفة').trim(),
    location: String(location || neighborhood).trim(),
    neighborhood: String(neighborhood).trim(),
    phone: cleanPhone(phone) || '20000000',
    rating: 5.0,
    reviewCount: 1,
    isOpen: true,
    openingHours: String(openingHours || '08:00 - 23:00'),
    commissionRate: Number(commissionRate) || db.settings.defaultCommissionRate || 12,
    estimatedDeliveryTime: '20 - 30 دقيقة',
    deliveryFee: Number(deliveryFee) || db.settings.defaultDeliveryFee || 1.5,
    minOrder: Number(minOrder) || 4.0,
    image:
      sType === 'grocery'
        ? 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80'
        : sType === 'pharmacy'
        ? 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=800&q=80'
        : sType === 'shop'
        ? 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80'
        : 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    isDemo: false,
  };
  db.restaurants.push(newRest);
  saveDB(db);
  res.status(201).json({ message: 'تمت إضافة المتجر بنجاح', restaurant: newRest });
});

app.patch('/api/admin/restaurants/:id', authenticate, requireRole('admin'), (req, res) => {
  const db = loadDB();
  const rest = db.restaurants.find((r) => r.id === req.params.id);
  if (!rest) return res.status(404).json({ error: 'المتجر غير موجود' });

  const { name, storeType, isOpen, deliveryFee, minOrder, commissionRate, openingHours, phone, location } = req.body;
  if (typeof name === 'string' && name.trim()) rest.name = name.trim();
  if (['restaurant', 'grocery', 'pharmacy', 'shop'].includes(storeType)) rest.storeType = storeType;
  if (typeof isOpen === 'boolean') rest.isOpen = isOpen;
  if (typeof deliveryFee === 'number') rest.deliveryFee = deliveryFee;
  if (typeof minOrder === 'number') rest.minOrder = minOrder;
  if (typeof commissionRate === 'number') rest.commissionRate = commissionRate;
  if (typeof openingHours === 'string') rest.openingHours = openingHours.trim();
  if (typeof phone === 'string' && cleanPhone(phone).length === 8) rest.phone = cleanPhone(phone);
  if (typeof location === 'string' && location.trim()) rest.location = location.trim();

  saveDB(db);
  res.json({ message: 'تم تحديث المتجر بنجاح', restaurant: rest });
});

app.patch('/api/admin/users/:id/role', authenticate, requireRole('admin'), (req, res) => {
  const { role, restaurantId } = req.body;
  if (!['customer', 'delivery', 'restaurant', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'صلاحية غير صالحة' });
  }

  const db = loadDB();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'المستخدم غير موجود' });

  target.role = role;
  if (role === 'restaurant') {
    target.restaurantId = restaurantId || db.restaurants[0]?.id || 'rest-1';
  } else {
    target.restaurantId = undefined;
  }
  if (role === 'delivery' && !target.deliveryStatus) {
    target.deliveryStatus = 'available';
  }

  saveDB(db);
  res.json({ message: 'تم تحديث صلاحية المستخدم بنجاح', user: sanitizeUser(target) });
});

app.patch('/api/admin/users/:id/status', authenticate, requireRole('admin'), (req, res) => {
  const { isSuspended, deliveryStatus } = req.body;
  const db = loadDB();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'المستخدم غير موجود' });

  if (typeof isSuspended === 'boolean') target.isSuspended = isSuspended;
  if (target.role === 'delivery' && ['available', 'busy', 'offline'].includes(deliveryStatus)) {
    target.deliveryStatus = deliveryStatus;
  }
  saveDB(db);
  res.json({ message: 'تم تحديث حالة الحساب بنجاح', user: sanitizeUser(target) });
});

app.post('/api/admin/payouts', authenticate, requireRole('admin'), (req, res) => {
  const { recipientId, recipientRole, amount, note } = req.body;
  if (!recipientId || !['delivery', 'restaurant'].includes(recipientRole) || !(Number(amount) > 0)) {
    return res.status(400).json({ error: 'بيانات الدفعة المالية غير مكتملة' });
  }
  const db = loadDB();
  let recipientName = recipientId;
  if (recipientRole === 'delivery') {
    const u = db.users.find((x) => x.id === recipientId);
    if (!u) return res.status(404).json({ error: 'عامل التوصيل غير موجود' });
    recipientName = u.name;
  } else {
    const r = db.restaurants.find((x) => x.id === recipientId);
    if (!r) return res.status(404).json({ error: 'المتجر غير موجود' });
    recipientName = r.name;
  }
  if (!db.payouts) db.payouts = [];
  const payout: DBPayoutRecord = {
    id: `payout-${Date.now()}`,
    recipientId,
    recipientName,
    recipientRole,
    amount: parseFloat(Number(amount).toFixed(3)),
    note: String(note || 'تسوية مالية').trim(),
    status: 'paid',
    createdAt: new Date().toISOString(),
  };
  db.payouts.unshift(payout);
  saveDB(db);
  res.status(201).json({ message: 'تم تسجيل الدفعة المالية بنجاح', payout });
});

app.patch('/api/admin/support/:id', authenticate, requireRole('admin'), (req, res) => {
  const { status, adminReply } = req.body;
  const db = loadDB();
  const ticket = (db.supportTickets || []).find((t) => t.id === req.params.id);
  if (!ticket) return res.status(404).json({ error: 'التذكرة غير موجودة' });

  if (['open', 'in_progress', 'resolved'].includes(status)) ticket.status = status;
  if (typeof adminReply === 'string') ticket.adminReply = adminReply.trim();
  ticket.updatedAt = new Date().toISOString();

  createNotification(db, {
    userId: ticket.customerId,
    title: `💬 رد الإدارة على تذكرتك (${ticket.ticketNumber})`,
    titleFr: `💬 Réponse support (${ticket.ticketNumber})`,
    message: ticket.adminReply || 'تم تحديث حالة طلب الدعم الخاص بك.',
    messageFr: ticket.adminReply || 'Votre ticket support a été mis à jour.',
    type: 'system',
  });

  saveDB(db);
  res.json({ message: 'تم تحديث التذكرة بنجاح', ticket });
});

app.patch('/api/admin/settings', authenticate, requireRole('admin'), (req, res) => {
  const { defaultDeliveryFee, announcement, minOrderAmount, defaultCommissionRate, supportPhone, allowNewRegistrations } = req.body;
  const db = loadDB();

  if (typeof defaultDeliveryFee === 'number') db.settings.defaultDeliveryFee = defaultDeliveryFee;
  if (typeof minOrderAmount === 'number') db.settings.minOrderAmount = minOrderAmount;
  if (typeof defaultCommissionRate === 'number') db.settings.defaultCommissionRate = defaultCommissionRate;
  if (typeof announcement === 'string') db.settings.announcement = announcement.trim();
  if (typeof supportPhone === 'string' && supportPhone.trim()) db.settings.supportPhone = supportPhone.trim();
  if (typeof allowNewRegistrations === 'boolean') db.settings.allowNewRegistrations = allowNewRegistrations;

  saveDB(db);
  res.json({ message: 'تم تحديث إعدادات منصة كولني بنجاح', settings: db.settings });
});

app.post('/api/admin/seed-reset', authenticate, requireRole('admin'), (req, res) => {
  const fresh = getInitialData();
  saveDB(fresh);
  res.json({ message: 'تمت إعادة ضبط البيانات التجريبية بنجاح' });
});

// ===================== NOTIFICATIONS SYSTEM FOR ALL ACCOUNTS =====================

app.get('/api/notifications', authenticate, (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();
  const allNotifications = db.notifications || [];

  const userNotifications = allNotifications.filter((n) => {
    if (n.userId && n.userId === user.id) return true;
    if (user.role === 'admin') return n.targetRole === 'admin' || !n.targetRole;
    if (user.role === 'restaurant') {
      return n.targetRole === 'restaurant' && (!n.restaurantId || (user.restaurantId && n.restaurantId === user.restaurantId));
    }
    if (user.role === 'delivery') return n.targetRole === 'delivery';
    return false;
  });

  res.json(userNotifications);
});

app.patch('/api/notifications/:id/read', authenticate, (req, res) => {
  const db = loadDB();
  const notif = (db.notifications || []).find((n) => n.id === req.params.id);
  if (!notif) return res.status(404).json({ error: 'الإشعار غير موجود' });

  notif.isRead = true;
  saveDB(db);
  res.json({ message: 'تم تحديث حالة الإشعار', notification: notif });
});

app.post('/api/notifications/read-all', authenticate, (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();

  (db.notifications || []).forEach((n) => {
    let matches = false;
    if (n.userId && n.userId === user.id) matches = true;
    else if (user.role === 'admin' && (n.targetRole === 'admin' || !n.targetRole)) matches = true;
    else if (user.role === 'restaurant' && n.targetRole === 'restaurant' && (!n.restaurantId || n.restaurantId === user.restaurantId)) matches = true;
    else if (user.role === 'delivery' && n.targetRole === 'delivery') matches = true;

    if (matches) n.isRead = true;
  });

  saveDB(db);
  res.json({ message: 'تم تحديد جميع الإشعارات كمقروءة' });
});

app.delete('/api/notifications/:id', authenticate, (req, res) => {
  const db = loadDB();
  const initialLen = db.notifications?.length || 0;
  db.notifications = (db.notifications || []).filter((n) => n.id !== req.params.id);
  if (db.notifications.length === initialLen) return res.status(404).json({ error: 'الإشعار غير موجود' });

  saveDB(db);
  res.json({ message: 'تم حذف الإشعار بنجاح' });
});

app.post('/api/notifications/test', authenticate, (req, res) => {
  const user = (req as any).user as DBUser;
  const db = loadDB();

  let title = 'تنبيه تجريبي من كولني 🔔';
  let titleFr = 'Notification test Koulni 🔔';
  let message = `مرحباً ${user.name.split(' ')[0]}! نظام الإشعارات الفوري يعمل بكفاءة في بئر علي بن خليفة.`;
  let messageFr = `Bonjour ${user.name.split(' ')[0]} ! Le système de notifications fonctionne parfaitement à Bir Ali.`;
  let type: DBNotification['type'] = 'system';

  if (user.role === 'restaurant') {
    title = '🔔 طلب تجريبي وارد إلى متجرك';
    titleFr = '🔔 Commande test reçue';
    message = 'هذا إشعار تجريبي لاختبار التنبيه عند وصول طلبات معتمدة من الإدارة!';
    messageFr = 'Notification de test pour vérifier l\'alerte lors d\'une commande approuvée !';
    type = 'new_order';
  } else if (user.role === 'delivery') {
    title = '🛵 مهمة توصيل تجريبية جاهزة';
    titleFr = '🛵 Mission de livraison test disponible';
    message = 'هذا إشعار تجريبي لاختبار التنبيه عند توفر طلب توصيل جديد!';
    messageFr = 'Notification de test pour vérifier l\'alerte d\'une nouvelle course !';
    type = 'pickup_ready';
  } else if (user.role === 'admin') {
    title = '⚡ تنبيه إداري فوري من المنصة';
    titleFr = '⚡ Alerte administrative de la plateforme';
    message = 'اختبار التنبيهات الخاصة بإدارة منصة كولني بنجاح.';
    messageFr = 'Test des notifications de supervision administrative.';
    type = 'system';
  }

  const notif = createNotification(db, {
    userId: user.id,
    targetRole: user.role,
    restaurantId: user.restaurantId,
    title,
    titleFr,
    message,
    messageFr,
    type,
    orderNumber: `TEST-${Math.floor(100 + Math.random() * 900)}`,
  });

  saveDB(db);
  res.json({ message: 'تم إرسال الإشعار التجريبي بنجاح!', notification: notif });
});

// ===================== FRONTEND SERVING =====================

function getCliArgValue(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === flag && args[i + 1]) {
      return args[i + 1];
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return undefined;
}

function resolveListenPort(): number {
  const cliPort = getCliArgValue('--port');
  if (cliPort && /^\d+$/.test(cliPort)) {
    return parseInt(cliPort, 10);
  }
  const envPort = process.env.PORT;
  const nginxPort = process.env.NGINX_PORT;
  if (envPort && /^\d+$/.test(envPort) && envPort !== nginxPort) {
    return parseInt(envPort, 10);
  }
  const defaultPort = process.env.DEFAULT_APP_PORT;
  if (defaultPort && /^\d+$/.test(defaultPort)) {
    return parseInt(defaultPort, 10);
  }
  return 3000;
}

function resolveListenHost(): string {
  return getCliArgValue('--host') || process.env.HOST || '0.0.0.0';
}

async function startServer() {
  // Connecte Supabase (si SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY sont définis) avant d'accepter des requêtes
  const supabaseOn = await initSupabaseStore(() => {
    try {
      return fs.existsSync(DB_FILE) ? JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) : null;
    } catch {
      return null;
    }
  });
  if (supabaseOn) {
    loadDB(); // applique les migrations / crée les données de démo si Supabase est vide
    await flushStore();
  } else {
    console.log('[Koulni] Supabase non configuré — stockage local data/koulni_db.json');
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const PORT = resolveListenPort();
  const HOST = resolveListenHost();

  let viteMiddleware: express.RequestHandler | null = null;
  let vitePromise: Promise<any> | null = null;

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    if (process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        if (!vitePromise) return next();
        const vite = await vitePromise;
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patchedCode = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in AI Studio runtime */'
          )
          .replace('setupForwardConsoleHandler(transport, forwardConsole);', '');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(patchedCode);
      } catch (err) {
        return next(err);
      }
    });

    app.use(async (req, res, next) => {
      try {
        if (!viteMiddleware && vitePromise) {
          const isHtmlProbe =
            (req.method === 'GET' || req.method === 'HEAD') &&
            !req.path.startsWith('/api/') &&
            !req.path.startsWith('/src/') &&
            !req.path.startsWith('/@') &&
            !req.path.includes('.');

          if (isHtmlProbe) {
            await Promise.race([
              vitePromise,
              new Promise((resolve) => setTimeout(resolve, 250)),
            ]);
            if (!viteMiddleware) {
              if (req.method === 'HEAD') {
                return res.status(200).end();
              }
              return res.sendFile(path.resolve(__dirname, 'index.html'));
            }
          } else {
            await vitePromise;
          }
        }
        if (viteMiddleware) {
          return viteMiddleware(req, res, next);
        }
        return next();
      } catch (err) {
        return next(err);
      }
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`[Koulni] Server running on http://${HOST}:${PORT}`);
    console.log(`[Koulni] Portals: /customer | /courier | /restaurant | /admin`);
  });

  server.on('error', (err) => {
    console.error('[Koulni] HTTP server error:', err);
    process.exit(1);
  });

  if (!isProduction) {
    vitePromise = import('vite')
      .then(({ createServer: createViteServer }) =>
        createViteServer({
          server: {
            middlewareMode: true,
            hmr: false,
            ws: false,
          },
          appType: 'spa',
        })
      )
      .then((vite) => {
        viteMiddleware = vite.middlewares;
        return vite;
      });

    vitePromise.catch((err) => {
      console.error('[Koulni] Vite middleware initialization error:', err);
    });
  }
}

startServer().catch((err) => {
  console.error('[Koulni] Failed to start server:', err);
  process.exit(1);
});

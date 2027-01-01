export type ProductCategory = 'herbal_medicine' | 'beauty_skincare' | 'perfumes_fragrances';

export type ProductStatus = 'draft' | 'published' | 'archived';

export type ProductReviewStatus = 'pending_review' | 'approved' | 'rejected';

export type DeliveryType = 'local' | 'nationwide' | 'pickup' | 'custom';

export type OrderStatus =
  | 'Pending Payment'
  | 'Payment Confirmed'
  | 'Processing'
  | 'Ready for Dispatch'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'paystack' | 'whatsapp_enquiry' | 'manual_transfer';

export type PaymentStatus = 'Pending' | 'Verification Submitted' | 'Paid' | 'Failed' | 'Refunded';

export interface ProductVariation {
  id: string;
  sizeName: string;
  measurement: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  sku: string;
  imageUrl?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: ProductCategory;
  subcategory?: string;
  brand?: string;
  shortDescription?: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  sku: string;
  status: ProductStatus;
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  specialOffer: boolean;
  isDemo: boolean;
  isSuggested?: boolean;
  reviewStatus?: ProductReviewStatus;
  researchSource?: string;
  images: string[];
  variations: ProductVariation[];
  totalStock: number;
  ingredients?: string;
  usageDirections?: string;
  warnings?: string;
  regulatoryInfo?: string;
  specifications?: ProductSpec[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string; // `${productId}::${variationId || 'base'}`
  productId: string;
  productName: string;
  category: ProductCategory;
  imageUrl: string;
  variationId?: string;
  sizeName?: string;
  measurement?: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  isDemo?: boolean;
}

export interface DeliveryZone {
  id: string;
  name: string;
  type: DeliveryType;
  states: string[];
  fee: number;
  freeAbove?: number;
  estimatedDays?: string;
  notes?: string;
  active: boolean;
  updatedAt?: unknown;
}

export interface Coupon {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxUses?: number;
  usageCount: number;
  startsAt?: string;
  endsAt?: string;
  description?: string;
  active: boolean;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: ProductCategory;
  variationId?: string;
  sizeName?: string;
  measurement?: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  isGuest: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryState: string;
  deliveryCity: string;
  deliveryInstructions?: string;
  deliveryZoneName: string;
  deliveryType: DeliveryType;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  currency: 'NGN';
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTracking {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  itemCount: number;
  totalAmount: number;
  deliveryType: DeliveryType;
  deliveryState: string;
  estimatedDelivery?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  addresses: SavedAddress[];
  wishlistIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAt?: unknown;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt?: unknown;
}

export interface StoreSettings {
  brandName: string;
  announcementText?: string;
  announcementEnabled?: boolean;
  heroHeadline: string;
  heroSubtext: string;
  heroImageUrl?: string;
  categoryImages?: {
    herbal_medicine?: string;
    beauty_skincare?: string;
    perfumes_fragrances?: string;
  };
  aboutTitle?: string;
  aboutBody?: string;
  aboutImageUrl?: string;
  whatsappNumber?: string;
  contactEmail?: string;
  contactPhone?: string;
  businessAddress?: string;
  businessHours?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  shippingPolicy?: string;
  returnsPolicy?: string;
  privacyPolicy?: string;
  termsPolicy?: string;
  bankTransferInstructions?: string;
  analyticsConsentText?: string;
  updatedAt?: unknown;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'shop'; category?: ProductCategory | 'all'; collection?: 'featured' | 'bestsellers' | 'new' | 'offers'; search?: string }
  | { page: 'product'; productId: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderNumber: string; reference?: string }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'account'; tab?: 'profile' | 'orders' | 'addresses' | 'wishlist' }
  | { page: 'wishlist' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'faq' }
  | { page: 'policy'; kind: 'privacy' | 'terms' | 'shipping' | 'returns' }
  | { page: 'admin'; tab?: 'overview' | 'suggestions' | 'products' | 'orders' | 'customers' | 'promotions' | 'delivery' | 'content' | 'reviews' | 'messages' | 'settings' | 'reports' };

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending Payment',
  'Payment Confirmed',
  'Processing',
  'Ready for Dispatch',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const CATEGORY_META: Record<
  ProductCategory,
  {
    label: string;
    shortLabel: string;
    slug: string;
    description: string;
    subcategories: string[];
  }
> = {
  herbal_medicine: {
    label: 'Herbal Medicine',
    shortLabel: 'Herbal',
    slug: 'herbal-medicine',
    description: 'Traditional botanical preparations and wellness blends offered in flexible container sizes and quantities.',
    subcategories: ['Herbal Liquids', 'Herbal Capsules', 'Herbal Teas', 'Botanical Powders', 'Extracts & Tinctures', 'Wellness Blends'],
  },
  beauty_skincare: {
    label: 'Beauty & Skincare',
    shortLabel: 'Beauty',
    slug: 'beauty-skincare',
    description: 'Thoughtfully selected body creams, lotions, facial serums, oils, soaps, and everyday skin essentials.',
    subcategories: ['Body Creams', 'Body Lotions', 'Face Creams', 'Serums', 'Beauty Oils', 'Botanical Soaps', 'Skincare Sets'],
  },
  perfumes_fragrances: {
    label: 'Perfumes & Fragrances',
    shortLabel: 'Perfumes',
    slug: 'perfumes-fragrances',
    description: 'Fine Eau de Parfum, concentrated perfume oils, unisex blends, and body sprays across multiple bottle sizes.',
    subcategories: ["Men's Perfumes", "Women's Perfumes", 'Unisex Fragrances', 'Perfume Oils', 'Body Sprays', 'Discovery Sets'],
  },
};

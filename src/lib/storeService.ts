import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { generateDocId, slugify } from './format';
import { BRAND_IMAGES } from './mediaAssets';
import type {
  ContactMessage,
  Coupon,
  DeliveryZone,
  Order,
  OrderStatus,
  OrderTracking,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductVariation,
  Review,
  StoreSettings,
  UserProfile,
} from '../types/store';

// ---- Image Media Cache for uploaded Firestore productMedia ----
const mediaUrlCache = new Map<string, string>();

export async function resolveMediaUrl(ref: string): Promise<string> {
  if (!ref.startsWith('media:')) return ref;
  const mediaId = ref.slice('media:'.length);
  const cached = mediaUrlCache.get(mediaId);
  if (cached) return cached;
  try {
    const snap = await getDoc(doc(db, 'productMedia', mediaId));
    if (snap.exists()) {
      const dataUrl = String(snap.data().dataUrl || '');
      if (dataUrl) {
        mediaUrlCache.set(mediaId, dataUrl);
        return dataUrl;
      }
    }
    return '';
  } catch {
    return '';
  }
}

export async function uploadProductMedia(
  dataUrl: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  alt: string,
  productId?: string,
): Promise<string> {
  const id = generateDocId('med');
  const payload: Record<string, unknown> = {
    id,
    mimeType,
    dataUrl: dataUrl.slice(0, 350000),
    alt: alt.trim().slice(0, 200) || 'TJ HERBS product image',
    createdAt: serverTimestamp(),
  };
  if (productId) payload.productId = productId.slice(0, 128);
  try {
    await setDoc(doc(db, 'productMedia', id), payload);
    mediaUrlCache.set(id, dataUrl);
    return `media:${id}`;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `productMedia/${id}`);
  }
}

// ---- Admin Check ----
export async function checkAdminMembership(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---- Store Settings ----
export async function fetchStoreSettings(): Promise<StoreSettings | null> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) return null;
    return snap.data() as StoreSettings;
  } catch (err) {
    console.warn('Could not fetch store settings:', err);
    return null;
  }
}

export async function saveStoreSettings(settings: Omit<StoreSettings, 'updatedAt'>): Promise<void> {
  const clean: Record<string, unknown> = {
    brandName: (settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS').slice(0, 100),
    heroHeadline: (settings.heroHeadline || 'Nature, Beauty & Wellness — Beautifully Delivered.').slice(0, 160),
    heroSubtext: (settings.heroSubtext || '').slice(0, 420),
    updatedAt: serverTimestamp(),
  };
  const optionalStrings: (keyof Omit<StoreSettings, 'updatedAt'>)[] = [
    'announcementText',
    'heroImageUrl',
    'aboutTitle',
    'aboutBody',
    'aboutImageUrl',
    'whatsappNumber',
    'contactEmail',
    'contactPhone',
    'businessAddress',
    'businessHours',
    'instagramUrl',
    'facebookUrl',
    'tiktokUrl',
    'shippingPolicy',
    'returnsPolicy',
    'privacyPolicy',
    'termsPolicy',
    'bankTransferInstructions',
    'analyticsConsentText',
  ];
  for (const key of optionalStrings) {
    const val = settings[key];
    if (typeof val === 'string') {
      clean[key] = val.slice(0, 4000);
    }
  }
  if (typeof settings.announcementEnabled === 'boolean') {
    clean.announcementEnabled = settings.announcementEnabled;
  }
  if (settings.categoryImages) {
    clean.categoryImages = {
      herbal_medicine: settings.categoryImages.herbal_medicine || BRAND_IMAGES.herbal_medicine,
      beauty_skincare: settings.categoryImages.beauty_skincare || BRAND_IMAGES.beauty_skincare,
      perfumes_fragrances: settings.categoryImages.perfumes_fragrances || BRAND_IMAGES.perfumes_fragrances,
    };
  }
  try {
    await setDoc(doc(db, 'settings', 'public'), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/public');
  }
}

// ---- Products ----
export async function fetchPublishedProducts(): Promise<Product[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('status', '==', 'published'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function fetchAllProductsAdmin(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    return snap.exists() ? (snap.data() as Product) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `products/${productId}`);
  }
}

function sanitizeProductPayload(
  input: Omit<Product, 'id' | 'slug' | 'totalStock' | 'createdAt' | 'updatedAt'> & { id?: string; slug?: string },
  isCreate: boolean,
): { id: string; data: Record<string, unknown> } {
  const id = input.id && /^[a-zA-Z0-9_\-]+$/.test(input.id) ? input.id : generateDocId('prod');
  const variations: ProductVariation[] = (input.variations || []).slice(0, 20).map((v) => {
    const cleanVar: ProductVariation = {
      id: v.id && /^[a-zA-Z0-9_\-]+$/.test(v.id) ? v.id : generateDocId('var'),
      sizeName: String(v.sizeName || '').trim().slice(0, 60),
      measurement: String(v.measurement || '').trim().slice(0, 60),
      price: Math.max(0, Number(v.price) || 0),
      stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
      sku: String(v.sku || '').trim().slice(0, 60),
    };
    if (typeof v.compareAtPrice === 'number' && v.compareAtPrice > 0) {
      cleanVar.compareAtPrice = v.compareAtPrice;
    }
    if (v.imageUrl && v.imageUrl.trim()) {
      cleanVar.imageUrl = v.imageUrl.trim().slice(0, 600);
    }
    return cleanVar;
  });

  const totalStock =
    variations.length > 0
      ? variations.reduce((sum, v) => sum + v.stock, 0)
      : Math.max(0, Math.floor(Number((input as Product).totalStock) || 0));

  const basePrice =
    variations.length > 0
      ? Math.min(...variations.map((v) => v.price))
      : Math.max(0, Number(input.price) || 0);

  const data: Record<string, unknown> = {
    id,
    name: input.name.trim().slice(0, 180),
    slug: (input.slug ? slugify(input.slug) : slugify(input.name)).slice(0, 180),
    category: input.category,
    description: input.description.trim().slice(0, 5000),
    price: basePrice,
    sku: (input.sku || `SKU-${id.slice(-6).toUpperCase()}`).trim().slice(0, 80),
    status: input.status,
    featured: Boolean(input.featured),
    bestSeller: Boolean(input.bestSeller),
    newArrival: Boolean(input.newArrival),
    specialOffer: Boolean(input.specialOffer),
    isDemo: Boolean(input.isDemo),
    isSuggested: Boolean((input as Product).isSuggested),
    images: (input.images || []).filter(Boolean).slice(0, 10),
    variations,
    totalStock,
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    data.createdAt = serverTimestamp();
  }
  if ((input as Product).reviewStatus) {
    data.reviewStatus = (input as Product).reviewStatus;
  }
  if ((input as Product).researchSource?.trim()) {
    data.researchSource = (input as Product).researchSource!.trim().slice(0, 400);
  }
  if (input.subcategory?.trim()) data.subcategory = input.subcategory.trim().slice(0, 80);
  if (input.brand?.trim()) data.brand = input.brand.trim().slice(0, 100);
  if (input.shortDescription?.trim()) data.shortDescription = input.shortDescription.trim().slice(0, 320);
  if (typeof input.compareAtPrice === 'number' && input.compareAtPrice > 0) {
    data.compareAtPrice = input.compareAtPrice;
  }
  if (input.ingredients?.trim()) data.ingredients = input.ingredients.trim().slice(0, 2000);
  if (input.usageDirections?.trim()) data.usageDirections = input.usageDirections.trim().slice(0, 2000);
  if (input.warnings?.trim()) data.warnings = input.warnings.trim().slice(0, 1500);
  if (input.regulatoryInfo?.trim()) data.regulatoryInfo = input.regulatoryInfo.trim().slice(0, 500);
  if (input.specifications && input.specifications.length > 0) {
    data.specifications = input.specifications
      .filter((s) => s.label.trim() && s.value.trim())
      .slice(0, 12)
      .map((s) => ({ label: s.label.trim().slice(0, 60), value: s.value.trim().slice(0, 160) }));
  }

  return { id, data };
}

export async function createProduct(
  input: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const { id, data } = sanitizeProductPayload(input, true);
  try {
    await setDoc(doc(db, 'products', id), data);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
  }
}

export async function updateProduct(product: Product): Promise<void> {
  const isNewDoc = !product.createdAt;
  const { id, data } = sanitizeProductPayload(product, isNewDoc);
  // Preserve original createdAt for immutable rule enforcement
  if (product.createdAt) {
    data.createdAt = product.createdAt;
  }
  try {
    await setDoc(doc(db, 'products', id), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
  }
}

// Admin-triggered clearly labelled temporary demonstration catalogue
export async function loadDemoCatalogue(): Promise<number> {
  const demoProducts: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>[] = [
    {
      name: '[DEMO] Botanical Herbal Infusion',
      category: 'herbal_medicine',
      subcategory: 'Herbal Liquids',
      brand: 'TJ HERBS Demo',
      shortDescription: 'Temporary demonstration entry showing multi-size herbal bottle variations.',
      description:
        'TEMPORARY DEMONSTRATION ITEM — Replace or remove this product in Admin Dashboard → Products before launching your live catalogue. This listing demonstrates how herbal medicine products display custom bottle sizes, volume measurements, ingredients, directions, and regulatory information fields.',
      price: 0,
      sku: 'DEMO-HRB-001',
      status: 'published',
      featured: true,
      bestSeller: true,
      newArrival: false,
      specialOffer: false,
      isDemo: true,
      images: [BRAND_IMAGES.herbal_medicine, BRAND_IMAGES.about],
      variations: [
        { id: 'demo_s', sizeName: 'Small', measurement: '100ml Bottle', price: 4500, stock: 12, sku: 'DEMO-HRB-001-S' },
        { id: 'demo_m', sizeName: 'Medium', measurement: '250ml Bottle', price: 9500, compareAtPrice: 11000, stock: 8, sku: 'DEMO-HRB-001-M' },
        { id: 'demo_l', sizeName: 'Large', measurement: '500ml Bottle', price: 16500, stock: 5, sku: 'DEMO-HRB-001-L' },
      ],
      totalStock: 25,
      ingredients: 'Placeholder — Enter verified ingredient list in Admin Dashboard.',
      usageDirections: 'Placeholder — Enter verified usage directions and dosage guidance in Admin Dashboard.',
      warnings: 'Placeholder — Enter applicable caution notices before publishing real products.',
      regulatoryInfo: 'Enter official regulatory registration number here when verified.',
      specifications: [
        { label: 'Format', value: 'Liquid Extract (Demo)' },
        { label: 'Packaging', value: 'Amber Glass Bottle' },
      ],
    },
    {
      name: '[DEMO] Botanical Facial Serum',
      category: 'beauty_skincare',
      subcategory: 'Serums',
      brand: 'TJ HERBS Demo',
      shortDescription: 'Temporary demonstration listing for skincare size selection and gallery zoom.',
      description:
        'TEMPORARY DEMONSTRATION ITEM — Replace with TJ HERBS’ real beauty and skincare inventory via the Admin Dashboard. Demonstrates multiple sizes, discount pricing, and skincare ingredient formatting.',
      price: 0,
      sku: 'DEMO-BTY-001',
      status: 'published',
      featured: true,
      bestSeller: true,
      newArrival: true,
      specialOffer: true,
      isDemo: true,
      images: [BRAND_IMAGES.beauty_skincare, BRAND_IMAGES.hero],
      variations: [
        { id: 'demo_30', sizeName: 'Standard', measurement: '30ml Dropper', price: 12000, compareAtPrice: 14500, stock: 15, sku: 'DEMO-BTY-001-30' },
        { id: 'demo_50', sizeName: 'Deluxe', measurement: '50ml Dropper', price: 18500, stock: 6, sku: 'DEMO-BTY-001-50' },
      ],
      totalStock: 21,
      ingredients: 'Placeholder — Enter full INCI ingredient list in Admin Dashboard.',
      usageDirections: 'Placeholder — Enter application directions here.',
      specifications: [
        { label: 'Container', value: 'Frosted Glass Dropper' },
        { label: 'Category', value: 'Daily Skincare (Demo)' },
      ],
    },
    {
      name: '[DEMO] Amber Oud Eau de Parfum',
      category: 'perfumes_fragrances',
      subcategory: 'Unisex Fragrances',
      brand: 'TJ HERBS Demo',
      shortDescription: 'Temporary demonstration fragrance showcasing bottle volume variations.',
      description:
        'TEMPORARY DEMONSTRATION ITEM — Replace with TJ HERBS’ real perfume and fragrance catalogue via Admin Dashboard → Products. Demonstrates bottle volume pricing and fragrance specification rows.',
      price: 0,
      sku: 'DEMO-PRF-001',
      status: 'published',
      featured: true,
      bestSeller: false,
      newArrival: true,
      specialOffer: false,
      isDemo: true,
      images: [BRAND_IMAGES.perfumes_fragrances, BRAND_IMAGES.hero],
      variations: [
        { id: 'demo_p10', sizeName: 'Travel Oil', measurement: '10ml Roll-on', price: 6500, stock: 20, sku: 'DEMO-PRF-001-10' },
        { id: 'demo_p50', sizeName: 'Classic Bottle', measurement: '50ml Spray', price: 24000, stock: 9, sku: 'DEMO-PRF-001-50' },
        { id: 'demo_p100', sizeName: 'Atelier Bottle', measurement: '100ml Spray', price: 39000, compareAtPrice: 44000, stock: 4, sku: 'DEMO-PRF-001-100' },
      ],
      totalStock: 33,
      specifications: [
        { label: 'Concentration', value: 'Eau de Parfum (Demo)' },
        { label: 'Audience', value: 'Unisex' },
      ],
    },
  ];

  const batch = writeBatch(db);
  for (const item of demoProducts) {
    const { id, data } = sanitizeProductPayload(item, true);
    batch.set(doc(db, 'products', id), data);
  }
  try {
    await batch.commit();
    return demoProducts.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }
}

export async function removeAllDemoProducts(): Promise<number> {
  try {
    const q = query(collection(db, 'products'), where('isDemo', '==', true), limit(100));
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'products');
  }
}

export async function approveSuggestedProduct(product: Product): Promise<void> {
  const { id, data } = sanitizeProductPayload(
    {
      ...product,
      status: 'published',
      reviewStatus: 'approved',
      isSuggested: true,
      isDemo: false,
      brand: (product.brand || 'TJ HERBS').replace(/\s*\(Proposed\)\s*/i, '').trim() || 'TJ HERBS',
    },
    true,
  );
  try {
    await setDoc(doc(db, 'products', id), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
  }
}

export async function rejectSuggestedProduct(product: Product): Promise<void> {
  const { id, data } = sanitizeProductPayload(
    {
      ...product,
      status: 'archived',
      reviewStatus: 'rejected',
      isSuggested: true,
      isDemo: false,
    },
    true,
  );
  try {
    await setDoc(doc(db, 'products', id), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
  }
}

export async function approveBatchSuggestions(productsToApprove: Product[]): Promise<number> {
  const batch = writeBatch(db);
  for (const product of productsToApprove) {
    const { id, data } = sanitizeProductPayload(
      {
        ...product,
        status: 'published',
        reviewStatus: 'approved',
        isSuggested: true,
        isDemo: false,
        brand: (product.brand || 'TJ HERBS').replace(/\s*\(Proposed\)\s*/i, '').trim() || 'TJ HERBS',
      },
      true,
    );
    batch.set(doc(db, 'products', id), data);
  }
  try {
    await batch.commit();
    return productsToApprove.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }
}

// ---- Delivery Zones ----
export async function fetchActiveDeliveryZones(): Promise<DeliveryZone[]> {
  try {
    const q = query(collection(db, 'deliveryZones'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DeliveryZone);
  } catch (err) {
    console.warn('Could not fetch delivery zones:', err);
    return [];
  }
}

export async function fetchAllDeliveryZonesAdmin(): Promise<DeliveryZone[]> {
  try {
    const q = query(collection(db, 'deliveryZones'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as DeliveryZone);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'deliveryZones');
  }
}

export async function saveDeliveryZone(zone: Omit<DeliveryZone, 'id' | 'updatedAt'> & { id?: string }): Promise<string> {
  const id = zone.id && /^[a-zA-Z0-9_\-]+$/.test(zone.id) ? zone.id : generateDocId('zone');
  const payload: Record<string, unknown> = {
    id,
    name: zone.name.trim().slice(0, 120),
    type: zone.type,
    states: zone.states.slice(0, 38),
    fee: Math.max(0, Number(zone.fee) || 0),
    active: Boolean(zone.active),
    updatedAt: serverTimestamp(),
  };
  if (typeof zone.freeAbove === 'number' && zone.freeAbove > 0) payload.freeAbove = zone.freeAbove;
  if (zone.estimatedDays?.trim()) payload.estimatedDays = zone.estimatedDays.trim().slice(0, 80);
  if (zone.notes?.trim()) payload.notes = zone.notes.trim().slice(0, 300);
  try {
    await setDoc(doc(db, 'deliveryZones', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `deliveryZones/${id}`);
  }
}

export async function deleteDeliveryZone(zoneId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'deliveryZones', zoneId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `deliveryZones/${zoneId}`);
  }
}

// ---- Coupons ----
export async function lookupCoupon(codeInput: string): Promise<Coupon | null> {
  const code = codeInput.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '');
  if (code.length < 3 || code.length > 32) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) return null;
    const data = snap.data() as Coupon;
    if (!data.active) return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchAllCouponsAdmin(): Promise<Coupon[]> {
  try {
    const q = query(collection(db, 'coupons'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Coupon);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'coupons');
  }
}

export async function saveCoupon(coupon: Omit<Coupon, 'updatedAt'>): Promise<void> {
  const code = coupon.code.trim().toUpperCase().replace(/[^A-Z0-9_\-]/g, '').slice(0, 32);
  const payload: Record<string, unknown> = {
    code,
    type: coupon.type,
    value: Math.max(0, Number(coupon.value) || 0),
    minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
    usageCount: Math.max(0, Math.floor(Number(coupon.usageCount) || 0)),
    active: Boolean(coupon.active),
    updatedAt: serverTimestamp(),
  };
  if (typeof coupon.maxUses === 'number' && coupon.maxUses > 0) payload.maxUses = Math.floor(coupon.maxUses);
  if (coupon.startsAt?.trim()) payload.startsAt = coupon.startsAt.trim().slice(0, 40);
  if (coupon.endsAt?.trim()) payload.endsAt = coupon.endsAt.trim().slice(0, 40);
  if (coupon.description?.trim()) payload.description = coupon.description.trim().slice(0, 240);
  try {
    await setDoc(doc(db, 'coupons', code), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `coupons/${code}`);
  }
}

export async function deleteCoupon(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `coupons/${code}`);
  }
}

// ---- Orders & Tracking ----
export async function createOrderWithTracking(
  orderInput: Omit<Order, 'id' | 'status' | 'paymentStatus' | 'createdAt' | 'updatedAt'>,
  estimatedDelivery?: string,
): Promise<Order> {
  const id = generateDocId('ord');
  const orderNumber = orderInput.orderNumber.toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, 40);

  const orderData: Record<string, unknown> = {
    id,
    orderNumber,
    userId: orderInput.isGuest ? 'guest' : orderInput.userId,
    isGuest: Boolean(orderInput.isGuest),
    customerName: orderInput.customerName.trim().slice(0, 160),
    customerEmail: orderInput.customerEmail.trim().slice(0, 200),
    customerPhone: orderInput.customerPhone.trim().slice(0, 40),
    deliveryAddress: orderInput.deliveryAddress.trim().slice(0, 400),
    deliveryState: orderInput.deliveryState.trim().slice(0, 80),
    deliveryCity: orderInput.deliveryCity.trim().slice(0, 80),
    deliveryZoneName: orderInput.deliveryZoneName.trim().slice(0, 120),
    deliveryType: orderInput.deliveryType,
    items: orderInput.items.slice(0, 50),
    subtotal: Math.max(0, Number(orderInput.subtotal) || 0),
    discountAmount: Math.max(0, Number(orderInput.discountAmount) || 0),
    deliveryFee: Math.max(0, Number(orderInput.deliveryFee) || 0),
    totalAmount: Math.max(0, Number(orderInput.totalAmount) || 0),
    currency: 'NGN',
    status: 'Pending Payment',
    paymentMethod: orderInput.paymentMethod,
    paymentStatus: 'Pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (orderInput.deliveryInstructions?.trim()) {
    orderData.deliveryInstructions = orderInput.deliveryInstructions.trim().slice(0, 500);
  }
  if (orderInput.couponCode?.trim()) {
    orderData.couponCode = orderInput.couponCode.trim().toUpperCase().slice(0, 32);
  }

  const itemCount = orderInput.items.reduce((sum, i) => sum + i.quantity, 0);
  const trackingData: Record<string, unknown> = {
    orderNumber,
    status: 'Pending Payment',
    paymentStatus: 'Pending',
    itemCount: Math.max(1, itemCount),
    totalAmount: Math.max(0, Number(orderInput.totalAmount) || 0),
    deliveryType: orderInput.deliveryType,
    deliveryState: orderInput.deliveryState.trim().slice(0, 80),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (estimatedDelivery?.trim()) {
    trackingData.estimatedDelivery = estimatedDelivery.trim().slice(0, 100);
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', id), orderData);
  batch.set(doc(db, 'orderTracking', orderNumber), trackingData);

  try {
    await batch.commit();
    return {
      ...orderInput,
      id,
      orderNumber,
      status: 'Pending Payment',
      paymentStatus: 'Pending',
      currency: 'NGN',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `orders/${id}`);
  }
}

export async function submitOrderPaymentReference(
  orderId: string,
  reference: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      paymentReference: reference.trim().slice(0, 120),
      paymentStatus: 'Verification Submitted',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function fetchOrderTracking(orderNumberInput: string): Promise<OrderTracking | null> {
  const orderNumber = orderNumberInput.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
  if (orderNumber.length < 6 || orderNumber.length > 40) return null;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', orderNumber));
    return snap.exists() ? (snap.data() as OrderTracking) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `orderTracking/${orderNumber}`);
  }
}

export async function fetchCustomerOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch {
    // Fallback without orderBy if composite index is still building
    try {
      const q2 = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
      const snap2 = await getDocs(q2);
      return snap2.docs.map((d) => d.data() as Order);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    }
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'orders');
  }
}

export async function adminUpdateOrder(
  order: Order,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentReference?: string;
    adminNotes?: string;
  },
): Promise<void> {
  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', order.id);
  const orderPayload: Record<string, unknown> = {
    ...order,
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    updatedAt: serverTimestamp(),
  };
  if (updates.paymentReference !== undefined && updates.paymentReference.trim()) {
    orderPayload.paymentReference = updates.paymentReference.trim().slice(0, 120);
  }
  if (updates.adminNotes !== undefined) {
    orderPayload.adminNotes = updates.adminNotes.trim().slice(0, 1000);
  }
  batch.set(orderRef, orderPayload);

  const trackRef = doc(db, 'orderTracking', order.orderNumber);
  batch.update(trackRef, {
    status: updates.status,
    paymentStatus: updates.paymentStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
  }
}

// ---- User Profiles ----
export async function fetchOrCreateUserProfile(
  uid: string,
  email: string,
  displayName: string,
): Promise<UserProfile> {
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const created: Record<string, unknown> = {
      uid,
      email: email.slice(0, 200),
      displayName: (displayName || email.split('@')[0] || 'Customer').slice(0, 140),
      addresses: [],
      wishlistIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, created);
    return {
      uid,
      email,
      displayName: created.displayName as string,
      addresses: [],
      wishlistIds: [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'addresses' | 'wishlistIds' | 'email'>>,
): Promise<void> {
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) clean.displayName = patch.displayName.trim().slice(0, 140) || 'Customer';
  if (patch.phone !== undefined) clean.phone = patch.phone.trim().slice(0, 40);
  if (patch.email !== undefined) clean.email = patch.email.trim().slice(0, 200);
  if (patch.addresses !== undefined) clean.addresses = patch.addresses.slice(0, 5);
  if (patch.wishlistIds !== undefined) clean.wishlistIds = patch.wishlistIds.slice(0, 50);
  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

// ---- Reviews ----
export async function fetchApprovedReviews(productId?: string): Promise<Review[]> {
  try {
    const constraints = productId
      ? [where('status', '==', 'approved'), where('productId', '==', productId), limit(50)]
      : [where('status', '==', 'approved'), limit(30)];
    const q = query(collection(db, 'reviews'), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch {
    return [];
  }
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  try {
    const q = query(collection(db, 'reviews'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reviews');
  }
}

export async function submitReview(input: {
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<void> {
  const id = generateDocId('rev');
  const payload: Record<string, unknown> = {
    id,
    productId: input.productId,
    userId: input.userId,
    authorName: input.authorName.trim().slice(0, 100),
    rating: Math.min(5, Math.max(1, Math.round(input.rating))),
    comment: input.comment.trim().slice(0, 1500),
    verifiedPurchase: false,
    status: 'pending',
    createdAt: serverTimestamp(),
  };
  if (input.title?.trim()) payload.title = input.title.trim().slice(0, 140);
  try {
    await setDoc(doc(db, 'reviews', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function moderateReview(
  review: Review,
  status: 'approved' | 'rejected' | 'pending',
  verifiedPurchase: boolean,
): Promise<void> {
  try {
    await setDoc(doc(db, 'reviews', review.id), {
      ...review,
      status,
      verifiedPurchase,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${review.id}`);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// ---- Newsletter & Contact Messages ----
export async function subscribeNewsletter(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase().slice(0, 200);
  const id = `sub_${normalized.replace(/[^a-z0-9]/g, '_').slice(0, 80)}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      email: normalized,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `newsletter/${id}`);
  }
}

export async function submitContactMessage(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = generateDocId('msg');
  const payload: Record<string, unknown> = {
    id,
    name: input.name.trim().slice(0, 140),
    email: input.email.trim().slice(0, 200),
    subject: input.subject.trim().slice(0, 160),
    message: input.message.trim().slice(0, 3000),
    status: 'new',
    createdAt: serverTimestamp(),
  };
  if (input.phone?.trim()) payload.phone = input.phone.trim().slice(0, 40);
  try {
    await setDoc(doc(db, 'contactMessages', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessage[]> {
  try {
    const q = query(collection(db, 'contactMessages'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ContactMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactMessageStatus(
  id: string,
  status: 'new' | 'read' | 'replied',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${id}`);
  }
}

export async function fetchNewsletterCountAdmin(): Promise<number> {
  try {
    const snap = await getDocs(query(collection(db, 'newsletter'), limit(200)));
    return snap.size;
  } catch {
    return 0;
  }
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, BOOTSTRAP_ADMIN_EMAIL, googleProvider, testConnection } from '../lib/firebase';
import { SUGGESTED_CATALOGUE } from '../data/suggestedCatalogue';
import { DEFAULT_STORE_SETTINGS } from '../lib/mediaAssets';
import {
  checkAdminMembership,
  fetchActiveDeliveryZones,
  fetchAllProductsAdmin,
  fetchApprovedReviews,
  fetchOrCreateUserProfile,
  fetchPublishedProducts,
  fetchStoreSettings,
  updateUserProfile,
} from '../lib/storeService';
import type {
  AppRoute,
  CartItem,
  DeliveryZone,
  Product,
  ProductCategory,
  ProductVariation,
  Review,
  StoreSettings,
  UserProfile,
} from '../types/store';

interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface PaymentConfig {
  paystackConfigured: boolean;
  mode: 'live' | 'test' | 'unconfigured';
  whatsappDefault: string;
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  settings: StoreSettings;
  refreshSettings: () => Promise<void>;
  products: Product[];
  allProductsAdmin: Product[];
  productsLoading: boolean;
  isUsingSuggestedCatalogue: boolean;
  refreshProducts: () => Promise<void>;
  deliveryZones: DeliveryZone[];
  refreshDeliveryZones: () => Promise<void>;
  approvedReviews: Review[];
  refreshReviews: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variation?: ProductVariation, quantity?: number) => boolean;
  updateCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  quickViewProduct: Product | null;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
  recentlyViewedIds: string[];
  markProductViewed: (productId: string) => void;
  paymentConfig: PaymentConfig;
  toast: (message: string, tone?: 'success' | 'info' | 'error') => void;
  analyticsConsent: 'accepted' | 'declined' | 'pending';
  setAnalyticsConsent: (choice: 'accepted' | 'declined') => void;
  trackEvent: (eventName: string, payload?: Record<string, unknown>) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'tj_herbs_cart_v1';
const WISHLIST_STORAGE_KEY = 'tj_herbs_wishlist_v1';
const CONSENT_STORAGE_KEY = 'tj_herbs_analytics_consent_v1';
const RECENT_STORAGE_KEY = 'tj_herbs_recent_v1';

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  if (path === '/') return { page: 'home' };
  if (path === '/shop') {
    const col = params.get('collection');
    const search = params.get('q') || undefined;
    const collection =
      col === 'featured' || col === 'bestsellers' || col === 'new' || col === 'offers' ? col : undefined;
    return { page: 'shop', category: 'all', collection, search };
  }
  if (path === '/offers') return { page: 'shop', category: 'all', collection: 'offers' };
  if (path === '/category/herbal-medicine') return { page: 'shop', category: 'herbal_medicine' };
  if (path === '/category/beauty-skincare') return { page: 'shop', category: 'beauty_skincare' };
  if (path === '/category/perfumes-fragrances') return { page: 'shop', category: 'perfumes_fragrances' };
  if (path.startsWith('/product/')) {
    return { page: 'product', productId: decodeURIComponent(path.slice('/product/'.length)) };
  }
  if (path === '/cart') return { page: 'cart' };
  if (path === '/checkout') return { page: 'checkout' };
  if (path === '/order-confirmation') {
    return {
      page: 'order-confirmation',
      orderNumber: params.get('order') || '',
      reference: params.get('reference') || params.get('trxref') || undefined,
    };
  }
  if (path === '/track-order') return { page: 'track-order', orderNumber: params.get('order') || undefined };
  if (path === '/account') {
    const tab = params.get('tab');
    return {
      page: 'account',
      tab: tab === 'orders' || tab === 'addresses' || tab === 'wishlist' ? tab : 'profile',
    };
  }
  if (path === '/wishlist') return { page: 'wishlist' };
  if (path === '/about') return { page: 'about' };
  if (path === '/contact') return { page: 'contact' };
  if (path === '/faq') return { page: 'faq' };
  if (path === '/privacy-policy') return { page: 'policy', kind: 'privacy' };
  if (path === '/terms') return { page: 'policy', kind: 'terms' };
  if (path === '/shipping-policy') return { page: 'policy', kind: 'shipping' };
  if (path === '/returns-policy') return { page: 'policy', kind: 'returns' };
  if (path === '/admin') {
    const tab = params.get('tab') as AppRoute extends { page: 'admin'; tab?: infer T } ? T : never;
    return { page: 'admin', tab: tab || 'overview' };
  }
  return { page: 'home' };
}

function routeToUrl(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'shop': {
      if (route.category === 'herbal_medicine') return '/category/herbal-medicine';
      if (route.category === 'beauty_skincare') return '/category/beauty-skincare';
      if (route.category === 'perfumes_fragrances') return '/category/perfumes-fragrances';
      if (route.collection === 'offers') return '/offers';
      const q = new URLSearchParams();
      if (route.collection) q.set('collection', route.collection);
      if (route.search) q.set('q', route.search);
      const qs = q.toString();
      return qs ? `/shop?${qs}` : '/shop';
    }
    case 'product':
      return `/product/${encodeURIComponent(route.productId)}`;
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'order-confirmation': {
      const q = new URLSearchParams();
      if (route.orderNumber) q.set('order', route.orderNumber);
      if (route.reference) q.set('reference', route.reference);
      return `/order-confirmation?${q.toString()}`;
    }
    case 'track-order':
      return route.orderNumber ? `/track-order?order=${encodeURIComponent(route.orderNumber)}` : '/track-order';
    case 'account':
      return route.tab && route.tab !== 'profile' ? `/account?tab=${route.tab}` : '/account';
    case 'wishlist':
      return '/wishlist';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'faq':
      return '/faq';
    case 'policy':
      return route.kind === 'privacy'
        ? '/privacy-policy'
        : route.kind === 'terms'
          ? '/terms'
          : route.kind === 'shipping'
            ? '/shipping-policy'
            : '/returns-policy';
    case 'admin':
      return route.tab && route.tab !== 'overview' ? `/admin?tab=${route.tab}` : '/admin';
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [allProductsAdmin, setAllProductsAdmin] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>({
    paystackConfigured: false,
    mode: 'unconfigured',
    whatsappDefault: '',
  });

  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [analyticsConsent, setConsentState] = useState<'accepted' | 'declined' | 'pending'>(() => {
    try {
      const val = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (val === 'accepted' || val === 'declined') return val;
      return 'pending';
    } catch {
      return 'pending';
    }
  });

  const toast = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'info') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const url = routeToUrl(next);
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePop = () => setRoute(parseRouteFromLocation());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Persist cart & guest wishlist
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(guestWishlist));
    } catch {
      // ignore
    }
  }, [guestWishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // ignore
    }
  }, [recentlyViewedIds]);

  // Dynamic page titles for SEO
  useEffect(() => {
    const brand = (settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS');
    switch (route.page) {
      case 'home':
        document.title = `${brand} — Nature, Beauty & Wellness`;
        break;
      case 'shop':
        document.title = `Shop ${route.category && route.category !== 'all' ? route.category.replace(/_/g, ' ') : 'All'} — ${brand}`;
        break;
      case 'product':
        document.title = `Product Details — ${brand}`;
        break;
      case 'cart':
        document.title = `Shopping Bag — ${brand}`;
        break;
      case 'checkout':
        document.title = `Checkout — ${brand}`;
        break;
      case 'track-order':
        document.title = `Order Tracking — ${brand}`;
        break;
      case 'account':
        document.title = `My Account — ${brand}`;
        break;
      case 'admin':
        document.title = `Admin Dashboard — ${brand}`;
        break;
      case 'about':
        document.title = `About Us — ${brand}`;
        break;
      case 'contact':
        document.title = `Contact Us — ${brand}`;
        break;
      case 'faq':
        document.title = `Frequently Asked Questions — ${brand}`;
        break;
      default:
        document.title = `${brand} — Nature, Beauty & Wellness`;
    }
  }, [route, settings.brandName]);

  // Startup connection check & server payment config
  useEffect(() => {
    testConnection().catch(() => {});
    fetch('/api/payments/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setPaymentConfig({
            paystackConfigured: Boolean(data.paystackConfigured),
            mode: data.mode || 'unconfigured',
            whatsappDefault: data.whatsappDefault || '',
          });
        }
      })
      .catch(() => {});
  }, []);

  const refreshSettings = useCallback(async () => {
    const loaded = await fetchStoreSettings();
    if (loaded) {
      setSettings({ ...DEFAULT_STORE_SETTINGS, ...loaded });
    }
  }, []);

  const refreshDeliveryZones = useCallback(async () => {
    const zones = await fetchActiveDeliveryZones();
    setDeliveryZones(zones);
  }, []);

  const refreshReviews = useCallback(async () => {
    const revs = await fetchApprovedReviews();
    setApprovedReviews(revs);
  }, []);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const pub = await fetchPublishedProducts();
      setFirestoreProducts(pub);
      if (isAdmin) {
        const all = await fetchAllProductsAdmin();
        setAllProductsAdmin(all);
      }
    } catch (err) {
      console.warn('Products load error:', err);
    } finally {
      setProductsLoading(false);
    }
  }, [isAdmin]);

  // Derive storefront catalogue: show live Firestore published items; when empty, show researched proposed catalogue.
  const isUsingSuggestedCatalogue = useMemo(
    () => firestoreProducts.length === 0,
    [firestoreProducts.length],
  );

  const products = useMemo(() => {
    if (firestoreProducts.length > 0) {
      return firestoreProducts;
    }
    const excludedIds = new Set(
      allProductsAdmin
        .filter((p) => p.status !== 'published' || p.reviewStatus === 'rejected')
        .map((p) => p.id),
    );
    return SUGGESTED_CATALOGUE.filter((item) => !excludedIds.has(item.id));
  }, [allProductsAdmin, firestoreProducts]);

  // Initial public storefront reads
  useEffect(() => {
    refreshSettings();
    refreshDeliveryZones();
    refreshReviews();
    refreshProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const emailMatchesBootstrap =
          Boolean(currentUser.emailVerified) && currentUser.email === BOOTSTRAP_ADMIN_EMAIL;
        const memberFlag = currentUser.emailVerified ? await checkAdminMembership(currentUser.uid) : false;
        const adminStatus = emailMatchesBootstrap || memberFlag;
        setIsAdmin(adminStatus);
        try {
          const prof = await fetchOrCreateUserProfile(
            currentUser.uid,
            currentUser.email || '',
            currentUser.displayName || 'Customer',
          );
          setProfile(prof);
        } catch {
          setProfile(null);
        }
        if (adminStatus) {
          try {
            const all = await fetchAllProductsAdmin();
            setAllProductsAdmin(all);
          } catch {
            // ignore
          }
        }
      } else {
        setIsAdmin(false);
        setProfile(null);
        setAllProductsAdmin([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const prof = await fetchOrCreateUserProfile(user.uid, user.email || '', user.displayName || 'Customer');
    setProfile(prof);
  }, [user]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast('Signed in successfully.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      if (!msg.includes('popup-closed-by-user')) {
        toast('Sign-in was interrupted. Please try again.', 'error');
      }
    }
  }, [toast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdmin(false);
    toast('You have been signed out.', 'info');
    if (route.page === 'admin') {
      navigate({ page: 'home' });
    }
  }, [navigate, route.page, toast]);

  const setAnalyticsConsent = useCallback((choice: 'accepted' | 'declined') => {
    setConsentState(choice);
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // ignore
    }
  }, []);

  const trackEvent = useCallback(
    (eventName: string, payload?: Record<string, unknown>) => {
      if (analyticsConsent !== 'accepted') return;
      const win = window as unknown as { dataLayer?: unknown[] };
      if (Array.isArray(win.dataLayer)) {
        win.dataLayer.push({ event: eventName, ...payload });
      }
    },
    [analyticsConsent],
  );

  const addToCart = useCallback(
    (product: Product, variation?: ProductVariation, quantity = 1): boolean => {
      const maxStock = variation ? variation.stock : product.totalStock;
      if (maxStock <= 0) {
        toast('This option is currently out of stock.', 'error');
        return false;
      }
      const key = `${product.id}::${variation?.id || 'base'}`;
      const unitPrice = variation ? variation.price : product.price;
      const imageUrl = variation?.imageUrl || product.images[0] || '';
      const sku = variation?.sku || product.sku;

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          const nextQty = Math.min(maxStock, existing.quantity + quantity);
          return prev.map((i) => (i.key === key ? { ...i, quantity: nextQty, maxStock, unitPrice } : i));
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            productName: product.name,
            category: product.category as ProductCategory,
            imageUrl,
            variationId: variation?.id,
            sizeName: variation?.sizeName,
            measurement: variation?.measurement,
            sku,
            unitPrice,
            quantity: Math.min(maxStock, Math.max(1, quantity)),
            maxStock,
            isDemo: product.isDemo,
          },
        ];
      });
      trackEvent('add_to_cart', {
        product_id: product.id,
        item_name: product.name,
        variant: variation?.sizeName || 'standard',
        price: unitPrice,
        quantity,
      });
      toast(`Added ${product.name}${variation ? ` (${variation.sizeName})` : ''} to bag.`, 'success');
      return true;
    },
    [toast, trackEvent],
  );

  const updateCartQuantity = useCallback((key: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.key !== key);
      return prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.maxStock, quantity) } : i));
    });
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const wishlistIds = useMemo(
    () => (user && profile ? profile.wishlistIds : guestWishlist),
    [guestWishlist, profile, user],
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists ? wishlistIds.filter((id) => id !== productId) : [productId, ...wishlistIds].slice(0, 50);
      if (user && profile) {
        setProfile({ ...profile, wishlistIds: next });
        try {
          await updateUserProfile(user.uid, { wishlistIds: next });
        } catch {
          toast('Unable to update wishlist right now.', 'error');
          return;
        }
      } else {
        setGuestWishlist(next);
      }
      toast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
    },
    [profile, toast, user, wishlistIds],
  );

  const openQuickView = useCallback((product: Product) => {
    setQuickViewProduct(product);
  }, []);

  const closeQuickView = useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  const markProductViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), [cart]);

  const value: StoreContextValue = {
    route,
    navigate,
    authReady,
    user,
    profile,
    isAdmin,
    signInWithGoogle,
    signOutUser,
    refreshProfile,
    settings,
    refreshSettings,
    products,
    allProductsAdmin,
    productsLoading,
    isUsingSuggestedCatalogue,
    refreshProducts,
    deliveryZones,
    refreshDeliveryZones,
    approvedReviews,
    refreshReviews,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    wishlistIds,
    toggleWishlist,
    quickViewProduct,
    openQuickView,
    closeQuickView,
    recentlyViewedIds,
    markProductViewed,
    paymentConfig,
    toast,
    analyticsConsent,
    setAnalyticsConsent,
    trackEvent,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      {/* Subtle transient notifications */}
      <div
        className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4 sm:bottom-6"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-full border px-5 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md transition-all ${
              t.tone === 'error'
                ? 'border-red-400/35 bg-red-950/90 text-[#F5F0E6]'
                : t.tone === 'success'
                  ? 'border-[#D6B97D]/50 bg-[#0C2017]/95 text-[#F5F0E6]'
                  : 'border-white/20 bg-[#0C2017]/95 text-[#F5F0E6]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

import React from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { BrandIntro } from './components/BrandIntro';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { QuickViewModal } from './components/QuickViewModal';
import { StoreProvider, useStore } from './context/StoreContext';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, FaqPage, PolicyPage, WishlistPage } from './pages/InfoPages';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';

function routeKey(route: ReturnType<typeof useStore>['route']): string {
  switch (route.page) {
    case 'shop':
      return `shop-${route.category || 'all'}-${route.collection || ''}-${route.search || ''}`;
    case 'product':
      return `product-${route.productId}`;
    case 'policy':
      return `policy-${route.kind}`;
    case 'account':
      return `account-${route.tab || 'profile'}`;
    default:
      return route.page;
  }
}

const StorefrontRouter: React.FC = () => {
  const { route, quickViewProduct, closeQuickView } = useStore();

  if (route.page === 'admin') {
    return (
      <div className="min-h-screen bg-[#FBF9F4]">
        <AdminDashboardPage initialTab={route.tab} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#07120D] text-[#F5F0E6]">
      <BrandIntro />
      <Header />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={routeKey(route)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {route.page === 'home' && <HomePage />}
            {route.page === 'shop' && (
              <ShopPage
                initialCategory={route.category}
                initialCollection={route.collection}
                initialSearch={route.search}
              />
            )}
            {route.page === 'product' && <ProductDetailPage productId={route.productId} />}
            {route.page === 'cart' && <CartPage />}
            {route.page === 'checkout' && <CheckoutPage />}
            {route.page === 'order-confirmation' && (
              <OrderConfirmationPage orderNumber={route.orderNumber} reference={route.reference} />
            )}
            {route.page === 'track-order' && <OrderTrackingPage initialOrderNumber={route.orderNumber} />}
            {route.page === 'account' && <AccountPage initialTab={route.tab} />}
            {route.page === 'wishlist' && <WishlistPage />}
            {route.page === 'about' && <AboutPage />}
            {route.page === 'contact' && <ContactPage />}
            {route.page === 'faq' && <FaqPage />}
            {route.page === 'policy' && <PolicyPage kind={route.kind} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <CartDrawer />
      <QuickViewModal product={quickViewProduct} onClose={closeQuickView} />
      <FloatingWhatsApp />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <StoreProvider>
          <StorefrontRouter />
        </StoreProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}

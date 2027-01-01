import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Heart, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getProductPriceRange } from '../lib/format';
import { CATEGORY_META } from '../types/store';
import { SmartImage } from './SmartImage';

export const Header: React.FC = () => {
  const { route, navigate, settings, products, cartCount, setCartOpen, wishlistIds, user, isAdmin } = useStore();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopDropdown, setShopDropdown] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownTimer = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const prevOverflow = document.body.style.overflow;
    if (mobileOpen) document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen, searchOpen]);

  const suggestions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (q.length < 1) return products.slice(0, 4);
    return products
      .filter((p) => `${p.name} ${p.subcategory || ''} ${p.category} ${p.sku}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [products, searchTerm]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate({ page: 'shop', category: 'all', search: q || undefined });
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const openShopDropdown = () => {
    if (dropdownTimer.current) window.clearTimeout(dropdownTimer.current);
    setShopDropdown(true);
  };

  const closeShopDropdown = () => {
    dropdownTimer.current = window.setTimeout(() => setShopDropdown(false), 140);
  };

  const showBanner = Boolean(
    settings.announcementEnabled && settings.announcementText && !bannerDismissed && route.page !== 'admin',
  );

  const navGo = (fn: () => void) => {
    fn();
    setMobileOpen(false);
    setShopDropdown(false);
    setSearchOpen(false);
  };

  const isOverlayHero = route.page === 'home' && !scrolled && !searchOpen;

  return (
    <header
      className={`${route.page === 'home' ? 'fixed' : 'sticky'} top-0 left-0 right-0 z-40 w-full transition-all duration-500 ${
        isOverlayHero
          ? 'bg-gradient-to-b from-[#06100B]/82 via-[#06100B]/40 to-transparent'
          : 'border-b border-white/[0.08] bg-[#07120D]/88 shadow-[0_14px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl'
      }`}
    >
      {showBanner && (
        <div className="relative flex min-h-[30px] items-center justify-center border-b border-white/[0.06] bg-[#050C08]/95 px-10 py-1.5 text-center text-[11px] tracking-[0.12em] text-[#D6B97D]">
          <span className="truncate">{settings.announcementText}</span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#F5F0E6]/60 hover:text-[#F5F0E6]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Animated Mobile Hamburger + Minimal Serif Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="relative flex h-10 w-10 flex-col items-center justify-center gap-1.5 text-[#F5F0E6] md:hidden"
          >
            <motion.span
              animate={mobileOpen ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="block h-[1.25px] w-5 origin-center bg-[#F5F0E6]"
            />
            <motion.span
              animate={mobileOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.18 }}
              className="block h-[1.25px] w-5 bg-[#F5F0E6]"
            />
            <motion.span
              animate={mobileOpen ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="block h-[1.25px] w-5 origin-center bg-[#F5F0E6]"
            />
          </button>

          <button
            type="button"
            onClick={() => navGo(() => navigate({ page: 'home' }))}
            className="font-serif text-[21px] font-medium tracking-[0.22em] text-[#F5F0E6] transition-colors hover:text-[#D6B97D] whitespace-nowrap shrink-0 sm:text-2xl"
          >
            TJ HERBS
          </button>
        </div>

        {/* Zone 2: Refined Minimal Desktop Navigation */}
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary navigation">
          <div className="relative" onMouseEnter={openShopDropdown} onMouseLeave={closeShopDropdown}>
            <button
              type="button"
              onClick={() => navGo(() => navigate({ page: 'shop', category: 'all' }))}
              className={`flex items-center gap-1 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                route.page === 'shop' ? 'text-[#D6B97D]' : 'text-[#F5F0E6]/82 hover:text-[#F5F0E6]'
              }`}
            >
              Shop
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${shopDropdown ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {shopDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="botanical-glass absolute left-0 top-full w-64 rounded-lg p-2"
                >
                  {[
                    { label: 'Shop All Products', action: () => navigate({ page: 'shop', category: 'all' }) },
                    { label: 'Herbal Medicine', action: () => navigate({ page: 'shop', category: 'herbal_medicine' }) },
                    { label: 'Beauty & Skincare', action: () => navigate({ page: 'shop', category: 'beauty_skincare' }) },
                    { label: 'Perfumes & Fragrances', action: () => navigate({ page: 'shop', category: 'perfumes_fragrances' }) },
                    { label: 'Featured Collection', action: () => navigate({ page: 'shop', category: 'all', collection: 'featured' }) },
                    { label: 'Best Sellers', action: () => navigate({ page: 'shop', category: 'all', collection: 'bestsellers' }) },
                    { label: 'New Arrivals', action: () => navigate({ page: 'shop', category: 'all', collection: 'new' }) },
                    { label: 'Special Offers', action: () => navigate({ page: 'shop', category: 'all', collection: 'offers' }) },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => navGo(item.action)}
                      className="flex w-full items-center rounded px-3 py-2 text-left text-xs font-medium tracking-wide text-[#F5F0E6]/85 transition-colors hover:bg-white/[0.08] hover:text-[#D6B97D]"
                    >
                      {item.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {[
            { label: 'Herbal', active: route.page === 'shop' && route.category === 'herbal_medicine', action: () => navigate({ page: 'shop', category: 'herbal_medicine' }) },
            { label: 'Beauty', active: route.page === 'shop' && route.category === 'beauty_skincare', action: () => navigate({ page: 'shop', category: 'beauty_skincare' }) },
            { label: 'Perfumes', active: route.page === 'shop' && route.category === 'perfumes_fragrances', action: () => navigate({ page: 'shop', category: 'perfumes_fragrances' }) },
            { label: 'About', active: route.page === 'about', action: () => navigate({ page: 'about' }) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navGo(item.action)}
              className={`group relative py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                item.active ? 'text-[#D6B97D]' : 'text-[#F5F0E6]/82 hover:text-[#F5F0E6]'
              }`}
            >
              {item.label}
              <span
                className={`absolute inset-x-0 bottom-1 h-px origin-left bg-[#D6B97D] transition-transform duration-300 ${
                  item.active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                }`}
                aria-hidden="true"
              />
            </button>
          ))}
        </nav>

        {/* Zone 3: Crisp Minimal Icons + Bag */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search products"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#F5F0E6]/88 transition-colors hover:bg-white/[0.08] hover:text-[#D6B97D]"
          >
            <Search className="h-[17px] w-[17px]" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => navGo(() => navigate({ page: 'wishlist' }))}
            aria-label="Wishlist"
            className="relative hidden h-10 w-10 items-center justify-center rounded-full text-[#F5F0E6]/88 transition-colors hover:bg-white/[0.08] hover:text-[#D6B97D] sm:flex"
          >
            <Heart className="h-[17px] w-[17px]" strokeWidth={1.5} />
            {wishlistIds.length > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D6B97D] px-1 text-[10px] font-semibold text-[#07120D] tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => navGo(() => navigate(isAdmin ? { page: 'admin' } : { page: 'account' }))}
            aria-label={user ? 'My account' : 'Sign in'}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs text-[#F5F0E6]/88 transition-colors hover:bg-white/[0.08] hover:text-[#D6B97D] whitespace-nowrap shrink-0"
          >
            <User className="h-[17px] w-[17px]" strokeWidth={1.5} />
            {isAdmin && <span className="hidden text-[11px] font-medium tracking-wider text-[#D6B97D] lg:inline">ADMIN</span>}
          </button>
          <motion.button
            key={cartCount}
            initial={{ scale: cartCount > 0 ? 1.06 : 1 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2 }}
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping bag"
            className="relative flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/[0.06] px-4 text-[11px] font-medium tracking-[0.12em] uppercase text-[#F5F0E6] backdrop-blur-md transition-colors hover:border-[#D6B97D] hover:bg-[#D6B97D] hover:text-[#07120D] whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden sm:inline">Bag</span>
            <span className="tabular-nums">({cartCount})</span>
          </motion.button>
        </div>
      </div>

      {/* Expandable Dark Glass Search Panel */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-white/[0.08] bg-[#081610]/96 backdrop-blur-xl"
          >
            <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-white/20 pb-2.5">
                <Search className="h-4 w-4 shrink-0 text-[#D6B97D]" />
                <input
                  type="search"
                  autoFocus
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search herbal teas, shea butter, black soap, oud perfumes..."
                  className="w-full bg-transparent text-sm text-[#F5F0E6] placeholder:text-[#9FB0A6]/70 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#F5F0E6] px-5 py-1.5 text-xs font-medium text-[#07120D] transition-colors hover:bg-[#D6B97D] whitespace-nowrap shrink-0"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1 text-[#9FB0A6] hover:text-[#F5F0E6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              {suggestions.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2.5 text-[10px] font-medium tracking-[0.2em] uppercase text-[#9FB0A6]">
                    {searchTerm.trim() ? 'Matching Products' : 'Popular Discoveries'}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {suggestions.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navGo(() => navigate({ page: 'product', productId: p.id }))}
                        className="flex items-center gap-3 border border-white/[0.08] bg-[#0F2119] p-2 text-left transition-colors hover:border-[#D6B97D]/60"
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden bg-[#08150F]">
                          <SmartImage src={p.images[0]} alt={p.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-base font-medium text-[#F5F0E6]">{p.name}</p>
                          <p className="truncate text-xs text-[#9FB0A6]">
                            {CATEGORY_META[p.category].shortLabel} ·{' '}
                            <span className="tabular-nums text-[#D6B97D]">
                              {getProductPriceRange(p).display}
                            </span>
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth Dark Botanical Mobile Drawer — Portaled to body so header backdrop-blur never clips it */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {mobileOpen && (
              <div
                className="fixed inset-0 z-[90] h-[100dvh] w-screen md:hidden"
                role="dialog"
                aria-modal="true"
                aria-label="TJ HERBS menu"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="absolute inset-0 bg-black/72 backdrop-blur-sm"
                  onClick={() => setMobileOpen(false)}
                />
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                  className="relative flex h-[100dvh] w-[86vw] max-w-sm flex-col border-r border-white/[0.1] bg-[#081610] text-[#F5F0E6] shadow-2xl"
                >
                  <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-5 py-4">
                    <span className="font-serif text-xl font-medium tracking-[0.2em]">TJ HERBS</span>
                    <button
                      type="button"
                      onClick={() => setMobileOpen(false)}
                      aria-label="Close navigation menu"
                      className="flex h-10 w-10 items-center justify-center text-[#F5F0E6] hover:text-[#D6B97D]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <form onSubmit={handleSearchSubmit} className="shrink-0 border-b border-white/[0.08] px-5 py-3.5">
                    <div className="flex items-center gap-2 border border-white/15 bg-white/[0.04] px-3 py-2">
                      <Search className="h-4 w-4 shrink-0 text-[#D6B97D]" />
                      <input
                        type="search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search TJ HERBS..."
                        className="w-full bg-transparent text-sm text-[#F5F0E6] placeholder:text-[#9FB0A6]/70 focus:outline-none"
                      />
                    </div>
                  </form>

                  <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-10">
                    <p className="mb-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#D6B97D]">
                      Shop
                    </p>
                    <div className="flex flex-col">
                      {[
                        { label: 'Home', action: () => navigate({ page: 'home' }) },
                        { label: 'Shop All Products', action: () => navigate({ page: 'shop', category: 'all' }) },
                        { label: 'Herbal Medicine', action: () => navigate({ page: 'shop', category: 'herbal_medicine' }) },
                        { label: 'Beauty & Skincare', action: () => navigate({ page: 'shop', category: 'beauty_skincare' }) },
                        { label: 'Perfumes & Fragrances', action: () => navigate({ page: 'shop', category: 'perfumes_fragrances' }) },
                        { label: 'Featured Products', action: () => navigate({ page: 'shop', category: 'all', collection: 'featured' }) },
                        { label: 'Best Sellers', action: () => navigate({ page: 'shop', category: 'all', collection: 'bestsellers' }) },
                        { label: 'New Arrivals', action: () => navigate({ page: 'shop', category: 'all', collection: 'new' }) },
                        { label: 'Special Offers', action: () => navigate({ page: 'shop', category: 'all', collection: 'offers' }) },
                      ].map((link, idx) => (
                        <motion.button
                          key={link.label}
                          type="button"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.03 + idx * 0.02, duration: 0.25 }}
                          onClick={() => navGo(link.action)}
                          className="flex min-h-[44px] items-center border-b border-white/[0.06] text-left font-serif text-lg text-[#F5F0E6] active:text-[#D6B97D]"
                        >
                          {link.label}
                        </motion.button>
                      ))}
                    </div>

                    <p className="mt-6 mb-1.5 text-[10px] font-medium tracking-[0.22em] uppercase text-[#D6B97D]">
                      Account &amp; Information
                    </p>
                    <div className="flex flex-col">
                      {[
                        { label: `Shopping Bag (${cartCount})`, action: () => navigate({ page: 'cart' }) },
                        { label: 'Checkout', action: () => navigate({ page: 'checkout' }) },
                        { label: `Wishlist (${wishlistIds.length})`, action: () => navigate({ page: 'wishlist' }) },
                        { label: 'My Account', action: () => navigate({ page: 'account' }) },
                        { label: 'Order Tracking', action: () => navigate({ page: 'track-order' }) },
                        { label: 'About TJ HERBS', action: () => navigate({ page: 'about' }) },
                        { label: 'Contact Us', action: () => navigate({ page: 'contact' }) },
                        { label: 'Frequently Asked Questions', action: () => navigate({ page: 'faq' }) },
                        { label: 'Shipping & Delivery', action: () => navigate({ page: 'policy', kind: 'shipping' }) },
                        { label: 'Returns & Refunds', action: () => navigate({ page: 'policy', kind: 'returns' }) },
                        { label: 'Privacy Policy', action: () => navigate({ page: 'policy', kind: 'privacy' }) },
                        { label: 'Terms & Conditions', action: () => navigate({ page: 'policy', kind: 'terms' }) },
                        ...(isAdmin ? [{ label: 'Admin Dashboard', action: () => navigate({ page: 'admin' }) }] : []),
                      ].map((link) => (
                        <button
                          key={link.label}
                          type="button"
                          onClick={() => navGo(link.action)}
                          className={`flex min-h-[42px] items-center text-left text-xs tracking-[0.08em] hover:text-[#D6B97D] ${
                            link.label === 'Admin Dashboard' ? 'font-semibold text-[#D6B97D]' : 'text-[#9FB0A6]'
                          }`}
                        >
                          {link.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </header>
  );
};

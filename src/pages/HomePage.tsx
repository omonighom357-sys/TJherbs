import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Star } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { BRAND_IMAGES } from '../lib/mediaAssets';
import { subscribeNewsletter } from '../lib/storeService';
import { CATEGORY_META, type ProductCategory } from '../types/store';

/* Minimal hand-drawn botanical sprig emblem used as a quiet visual signature */
const BotanicalCrest: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M24 42V10" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    <path d="M24 27C16 26 12 19 12 12C19 12 24 18 24 27Z" stroke="currentColor" strokeWidth="1" />
    <path d="M24 23C32 22 36 15 36 8C29 8 24 14 24 23Z" stroke="currentColor" strokeWidth="1" />
    <path d="M24 35C18.5 34.5 16 30 16 25.5C20.5 25.5 24 29 24 35Z" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
    <path d="M24 33C29.5 32.5 32 28 32 23.5C27.5 23.5 24 27 24 33Z" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
  </svg>
);

const POLLEN_SPECKS = [
  { top: '18%', left: '14%', size: 3, dur: '11s', delay: '0s' },
  { top: '34%', left: '72%', size: 2.5, dur: '13s', delay: '1.5s' },
  { top: '66%', left: '24%', size: 2, dur: '9.5s', delay: '0.8s' },
  { top: '76%', left: '84%', size: 3, dur: '12s', delay: '2.2s' },
  { top: '24%', left: '54%', size: 2, dur: '10.5s', delay: '3s' },
  { top: '58%', left: '46%', size: 2.5, dur: '14s', delay: '0.4s' },
];

export const HomePage: React.FC = () => {
  const {
    navigate,
    settings,
    products,
    productsLoading,
    isUsingSuggestedCatalogue,
    approvedReviews,
    isAdmin,
    toast,
  } = useStore();

  const heroRef = useRef<HTMLElement>(null);
  const rawRef = useRef<HTMLElement>(null);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroProgress, [0, 1], ['0%', '18%']);
  const heroBgScale = useTransform(heroProgress, [0, 1], [1.02, 1.12]);
  const vesselY = useTransform(heroProgress, [0, 1], ['0%', '-10%']);

  const { scrollYProgress: rawProgress } = useScroll({
    target: rawRef,
    offset: ['start end', 'end start'],
  });
  const rawImgY = useTransform(rawProgress, [0, 1], ['-6%', '6%']);

  const [heroIdx, setHeroIdx] = useState(0);
  const [collectionFilter, setCollectionFilter] = useState<'all' | ProductCategory>('all');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const heroSlides = useMemo(
    () => [
      { id: 'dew', image: BRAND_IMAGES.hero_dew_foliage, alt: 'Morning dew on lush dark botanical leaves in golden dawn sunlight' },
      { id: 'stone', image: BRAND_IMAGES.editorial_stone_apothecary, alt: 'Mossy river stone with amber dropper bottle in sunlit herb garden' },
      { id: 'leaf', image: BRAND_IMAGES.texture_macro_leaf, alt: 'Close-up of botanical leaf veins illuminated by warm golden light' },
    ],
    [],
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroSlides.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [heroSlides.length]);

  const categories: { key: ProductCategory; image: string }[] = [
    { key: 'herbal_medicine', image: settings.categoryImages?.herbal_medicine || BRAND_IMAGES.herbal_medicine },
    { key: 'beauty_skincare', image: settings.categoryImages?.beauty_skincare || BRAND_IMAGES.beauty_skincare },
    { key: 'perfumes_fragrances', image: settings.categoryImages?.perfumes_fragrances || BRAND_IMAGES.perfumes_fragrances },
  ];

  const filteredCollection = useMemo(() => {
    if (collectionFilter === 'all') return products.slice(0, 8);
    return products.filter((p) => p.category === collectionFilter).slice(0, 8);
  }, [collectionFilter, products]);

  const rawGallery = [
    { img: BRAND_IMAGES.texture_macro_leaf, label: 'Leaves' },
    { img: BRAND_IMAGES.prod_body_oil, label: 'Oils' },
    { img: BRAND_IMAGES.prod_herbal_tea, label: 'Botanicals' },
    { img: BRAND_IMAGES.prod_shea_butter, label: 'Butters' },
  ];

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await subscribeNewsletter(trimmed);
      setNewsletterEmail('');
      toast('Subscribed to TJ HERBS updates.', 'success');
    } catch {
      toast('Unable to subscribe right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const activeHero = heroSlides[heroIdx] || heroSlides[0];
  const heroHeadline =
    settings.heroHeadline || "Nature's Goodness. Beauty's Elegance. The TJ HERBS Experience.";

  return (
    <div className="relative bg-[#06100B] text-[#F5F0E6]">
      {/* Subtle organic botanical paper grain overlay across entire storefront */}
      <div aria-hidden="true" className="botanical-grain pointer-events-none fixed inset-0 z-[5] opacity-[0.045]" />

      {/* 1. Full-Viewport Living Canopy Hero with Parallax + Sunlit Travertine Vessel */}
      <section
        ref={heroRef}
        className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#050C08] px-4 pb-20 pt-24 sm:px-6 lg:px-10"
      >
        <motion.div
          style={{ y: heroBgY, scale: heroBgScale }}
          className="absolute inset-0 will-change-transform"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeHero.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <SmartImage
                src={activeHero.image}
                alt={activeHero.alt}
                loading="eager"
                className="h-full w-full object-cover object-center"
              />
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Sunlit canopy shadow veil — lets living wet emerald leaves glow through */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_72%_20%,rgba(214,185,125,0.14)_0%,rgba(5,14,10,0.42)_45%,rgba(4,11,8,0.82)_100%)]"
        />

        {/* Delicate floating golden pollen motes */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {POLLEN_SPECKS.map((m, i) => (
            <span
              key={i}
              style={
                {
                  top: m.top,
                  left: m.left,
                  width: m.size,
                  height: m.size,
                  '--dur': m.dur,
                  '--delay': m.delay,
                } as React.CSSProperties
              }
              className="animate-pollen absolute rounded-full bg-[#E8CE96]/70 blur-[0.6px]"
            />
          ))}
        </div>

        {/* Frosted Smoked-Emerald Glass Stage */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="botanical-glass relative z-10 grid w-full max-w-6xl items-center gap-10 rounded-[24px] p-7 sm:p-12 lg:grid-cols-12 lg:gap-14 lg:p-14"
        >
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="flex items-center gap-3 text-[#D6B97D]"
            >
              <BotanicalCrest className="h-7 w-7" />
              <span className="h-px w-12 bg-[#D6B97D]/60" />
              <span className="text-[10px] font-medium tracking-[0.28em] uppercase">TJ HERBS</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 font-serif text-[clamp(2.4rem,4.7vw,4.35rem)] font-medium leading-[1.03] tracking-[-0.015em] text-[#F5F0E6]"
            >
              {heroHeadline}
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.32 }}
              className="mt-10 flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                onClick={() => document.getElementById('our-products')?.scrollIntoView({ behavior: 'smooth' })}
                className="flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#F5F0E6] px-8 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#06100B] transition-all duration-300 hover:bg-[#D6B97D] whitespace-nowrap"
              >
                Explore Collection
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'all' })}
                className="flex min-h-[48px] items-center rounded-full border border-white/30 px-8 text-[11px] font-medium tracking-[0.16em] uppercase text-[#F5F0E6] transition-colors hover:border-[#D6B97D] hover:text-[#D6B97D] whitespace-nowrap"
              >
                Shop Now
              </button>
            </motion.div>

            <div className="mt-11 flex items-center gap-3" aria-label="Showcase views">
              {heroSlides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  aria-label={`View background ${idx + 1}`}
                  className={`h-[1.5px] transition-all duration-500 ${
                    idx === heroIdx ? 'w-12 bg-[#D6B97D]' : 'w-4 bg-white/30 hover:bg-white/65'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Museum-grade sunlit travertine vessel with parallax depth */}
          <motion.div
            style={{ y: vesselY }}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.05, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:col-span-5 lg:block will-change-transform"
          >
            <div className="relative overflow-hidden rounded-t-[180px] rounded-b-[14px] border border-[#D6B97D]/30 bg-[#0A1912] p-2 shadow-[0_32px_80px_rgba(0,0,0,0.6)]">
              <div className="aspect-[3/4] w-full overflow-hidden rounded-t-[172px] rounded-b-[8px]">
                <SmartImage
                  src={BRAND_IMAGES.vessel_sunlight_shadow}
                  alt="Unlabelled dark green glass dropper bottle on sunlit travertine stone with botanical leaf shadows"
                  loading="eager"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Quiet vertical scroll indicator hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2"
        >
          <span className="h-10 w-px bg-white/20">
            <span className="animate-scroll-cue block h-full w-full bg-[#D6B97D]" />
          </span>
        </div>
      </section>

      {/* Admin Notice when showing researched proposed catalogue */}
      {isUsingSuggestedCatalogue && isAdmin && (
        <div className="relative z-10 border-y border-[#D6B97D]/25 bg-[#0C1E16]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs text-[#E6E0D3] sm:px-6 lg:px-8">
            <span>
              <strong className="text-[#D6B97D]">Proposed catalogue preview:</strong> Review &amp; approve Nigerian retail prices in Admin.
            </span>
            <button
              type="button"
              onClick={() => navigate({ page: 'admin', tab: 'suggestions' })}
              className="border-b border-[#D6B97D] font-medium text-[#D6B97D] hover:text-[#F5F0E6]"
            >
              Review Queue
            </button>
          </div>
        </div>
      )}

      {/* 2. Pure Visual Raw-Matter Gallery Strip (Zero Hype, Pure Texture) */}
      <section className="relative z-10 border-b border-white/[0.06] bg-[#06100B] py-16 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {rawGallery.map((item, idx) => (
              <Reveal key={item.label} delay={idx * 0.06}>
                <figure className="group flex flex-col">
                  <div className="aspect-[4/5] w-full overflow-hidden border border-white/[0.07] bg-[#0B1C14]">
                    <SmartImage
                      src={item.img}
                      alt={item.label}
                      className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.06]"
                    />
                  </div>
                  <figcaption className="mt-3.5 flex items-center gap-3 text-[10px] tracking-[0.26em] uppercase text-[#9EB0A5]">
                    <span className="h-px w-6 bg-[#D6B97D]/55" />
                    {item.label}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Architectural Arched Apothecary Category Portals */}
      <section className="relative z-10 bg-[radial-gradient(ellipse_at_center,rgba(18,48,34,0.36)_0%,rgba(6,16,11,1)_68%)] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col items-center text-center">
            <BotanicalCrest className="h-8 w-8 text-[#D6B97D]/85" />
            <h2 className="mt-4 font-serif text-4xl font-medium text-[#F5F0E6] sm:text-5xl">
              Three Botanical Houses
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8 lg:gap-12">
            {categories.map(({ key, image }, index) => {
              const meta = CATEGORY_META[key];
              return (
                <Reveal key={key} delay={index * 0.09} className={index === 1 ? 'md:translate-y-8' : ''}>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'shop', category: key })}
                    className="group flex w-full flex-col items-center text-center"
                  >
                    <div className="w-full overflow-hidden rounded-t-[200px] border border-[#D6B97D]/25 bg-[#0B1C14] p-2.5 transition-colors duration-500 group-hover:border-[#D6B97D]/65">
                      <div className="aspect-[3/4] w-full overflow-hidden rounded-t-[192px]">
                        <SmartImage
                          src={image}
                          alt={meta.label}
                          fallbackTitle={meta.label}
                          className="h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-[1.06]"
                        />
                      </div>
                    </div>
                    <h3 className="mt-6 font-serif text-2xl font-medium text-[#F5F0E6] transition-colors group-hover:text-[#D6B97D] sm:text-3xl">
                      {meta.label}
                    </h3>
                    <span className="mt-2.5 inline-flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase text-[#D6B97D]/85">
                      Enter
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Full-Bleed Macro Nature Still-Life Interlude (Zero Heavy Boxes) */}
      <section className="relative z-10 flex min-h-[76vh] items-center overflow-hidden border-y border-white/[0.06] bg-[#050D09]">
        <div className="absolute inset-0">
          <SmartImage
            src={BRAND_IMAGES.editorial_stone_apothecary}
            alt="Unlabelled amber glass bottle and green apothecary jar resting on a sunlit mossy river stone surrounded by wild herbs"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050C08]/88 via-[#050C08]/42 to-transparent" />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <Reveal className="max-w-md">
            <h2 className="font-serif text-4xl font-medium leading-[1.05] text-[#F5F0E6] sm:text-6xl">
              Pure Earth,
              <br />
              Quietly Bottled
            </h2>
            <div className="mt-6 flex items-center gap-3 text-[#D6B97D]" aria-hidden="true">
              <BotanicalCrest className="h-6 w-6" />
              <span className="h-px w-24 bg-[#D6B97D]/60" />
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'about' })}
              className="mt-9 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/35 bg-black/25 px-7 text-[11px] font-medium tracking-[0.18em] uppercase text-[#F5F0E6] backdrop-blur-md transition-colors hover:border-[#D6B97D] hover:bg-[#D6B97D] hover:text-[#06100B]"
            >
              Our Story
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </Reveal>
        </div>
      </section>

      {/* 5. SIDERAL-Inspired Monumental "Our Products" 4-Column Obsidian Grid */}
      <section
        id="our-products"
        className="relative z-10 overflow-hidden bg-[radial-gradient(ellipse_at_top,rgba(20,52,37,0.42)_0%,rgba(6,16,11,1)_58%)] py-24 sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-xl text-center">
            <p className="text-[10px] font-medium tracking-[0.3em] uppercase text-[#D6B97D]">
              THE COLLECTION
            </p>
            <h2 className="mt-3 font-serif text-4xl font-medium text-[#F5F0E6] sm:text-5xl">
              Our Products
            </h2>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'herbal_medicine', label: 'Herbal' },
                  { id: 'beauty_skincare', label: 'Beauty' },
                  { id: 'perfumes_fragrances', label: 'Perfumes' },
                ] as { id: 'all' | ProductCategory; label: string }[]
              ).map((tab) => {
                const active = collectionFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCollectionFilter(tab.id)}
                    className={`min-h-[34px] border px-5 text-[10px] font-medium tracking-[0.22em] uppercase transition-colors duration-200 ${
                      active
                        ? 'border-[#D6B97D] bg-[#D6B97D]/12 text-[#F5F0E6]'
                        : 'border-white/15 bg-transparent text-[#9EB0A5] hover:border-white/45 hover:text-[#F5F0E6]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </Reveal>

          {productsLoading ? (
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse border border-white/[0.08] bg-[#0B1C14]">
                  <div className="aspect-square w-full bg-[#12291F]" />
                  <div className="space-y-3 p-5">
                    <div className="h-2.5 w-16 bg-[#173327]" />
                    <div className="h-5 w-3/4 bg-[#173327]" />
                    <div className="h-8 w-full bg-[#173327]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <motion.div layout className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {filteredCollection.map((product) => (
                  <motion.div
                    layout
                    key={product.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <ProductCard product={product} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}

          <div className="mt-14 text-center">
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: collectionFilter })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 px-8 text-[11px] font-medium tracking-[0.18em] uppercase text-[#F5F0E6] transition-colors hover:border-[#D6B97D] hover:text-[#D6B97D]"
            >
              View All Products
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 6. Tactile Overhead Raw-Ingredients Parallax Plate (Pure Visual Proof) */}
      <section ref={rawRef} className="relative z-10 h-[56vh] min-h-[380px] overflow-hidden border-y border-white/[0.06] bg-[#050C08] sm:h-[68vh]">
        <motion.div style={{ y: rawImgY }} className="absolute -inset-y-12 inset-x-0 will-change-transform">
          <SmartImage
            src={BRAND_IMAGES.ritual_raw_ingredients}
            alt="Overhead flat-lay of raw golden shea butter, crimson hibiscus petals, fresh green lemongrass, whole seed pods, and golden oil droplets on dark wet slate stone"
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06100B] via-transparent to-[#06100B]/55"
        />
        <div className="relative flex h-full items-end justify-center pb-12 sm:pb-16">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[10px] font-medium tracking-[0.3em] uppercase text-[#F5F0E6]/85">
            <span>Shea</span>
            <span className="h-1 w-1 rounded-full bg-[#D6B97D]" />
            <span>Hibiscus</span>
            <span className="h-1 w-1 rounded-full bg-[#D6B97D]" />
            <span>Lemongrass</span>
            <span className="h-1 w-1 rounded-full bg-[#D6B97D]" />
            <span>Botanical Oils</span>
          </div>
        </div>
      </section>

      {/* 7. Quiet Genuine Reviews (shown warmly only when real reviews exist) */}
      {approvedReviews.length > 0 && (
        <section className="relative z-10 bg-[#08150F] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-3">
              {approvedReviews.slice(0, 3).map((review) => (
                <article key={review.id} className="flex flex-col border border-white/[0.08] bg-[#0B1C14] p-7">
                  <div className="flex items-center gap-1 text-[#D6B97D]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3.5 w-3.5"
                        fill={idx < review.rating ? 'currentColor' : 'none'}
                        strokeWidth={1.5}
                      />
                    ))}
                  </div>
                  <p className="mt-4 flex-1 font-serif text-xl leading-snug text-[#F5F0E6]">
                    “{review.comment}”
                  </p>
                  <div className="mt-5 border-t border-white/[0.08] pt-3 text-xs text-[#9EB0A5]">
                    <span className="font-medium text-[#F5F0E6]">{review.authorName}</span>
                    {review.verifiedPurchase && <span className="text-[#D6B97D]"> · Verified</span>}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Serene Botanical Newsletter */}
      <section className="relative z-10 bg-[#06100B] py-24 sm:py-28">
        <Reveal className="mx-auto flex max-w-lg flex-col items-center px-4 text-center sm:px-6">
          <BotanicalCrest className="h-7 w-7 text-[#D6B97D]/80" />
          <h2 className="mt-4 font-serif text-3xl font-medium text-[#F5F0E6] sm:text-4xl">
            Stay Close to Nature
          </h2>
          <form onSubmit={handleNewsletter} className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Email address"
              className="min-h-[46px] flex-1 rounded-full border border-white/20 bg-white/[0.03] px-5 text-sm text-[#F5F0E6] placeholder:text-[#9EB0A5]/65 focus:border-[#D6B97D] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] rounded-full bg-[#F5F0E6] px-8 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#06100B] transition-colors hover:bg-[#D6B97D] disabled:opacity-60 whitespace-nowrap"
            >
              {submitting ? '...' : 'Join'}
            </button>
          </form>
        </Reveal>
      </section>
    </div>
  );
};

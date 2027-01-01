import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';

interface BrandIntroProps {
  onComplete?: () => void;
}

function shouldShowIntro(): boolean {
  try {
    if (window.location.pathname.startsWith('/admin')) return false;
    if (window.location.pathname.startsWith('/order-confirmation')) return false;
    return true;
  } catch {
    return true;
  }
}

export const BrandIntro: React.FC<BrandIntroProps> = ({ onComplete }) => {
  const [visible, setVisible] = useState<boolean>(shouldShowIntro);
  const [playKey, setPlayKey] = useState(0);

  const dismiss = () => {
    setVisible(false);
    onComplete?.();
  };

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && shouldShowIntro()) {
        setPlayKey((k) => k + 1);
        setVisible(true);
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  useEffect(() => {
    if (!visible) {
      onComplete?.();
      return;
    }
    const timer = window.setTimeout(dismiss, 2350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, playKey]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <MotionConfig reducedMotion="never">
      <AnimatePresence>
        {visible && (
          <motion.div
            key={`tj-herbs-intro-${playKey}`}
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col items-center justify-center overflow-hidden bg-[#0E241A] px-6 text-[#FBF9F4]"
            role="dialog"
            aria-label="TJ HERBS introduction"
          >
            {/* Subtle atmospheric radial glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(181,148,87,0.16),transparent_58%)]"
            />

            {/* Delicate botanical hairline emblem */}
            <motion.svg
              width="64"
              height="64"
              viewBox="0 0 64 64"
              fill="none"
              className="relative mb-6 text-[#D6B97D]"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
            >
              <motion.path
                d="M32 54V16"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.path
                d="M32 34C22 33 17 24 17 16C25 16 32 23 32 34Z"
                stroke="currentColor"
                strokeWidth="1.1"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.85, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.path
                d="M32 30C42 29 47 21 47 13C39 13 32 20 32 30Z"
                stroke="currentColor"
                strokeWidth="1.1"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.85, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.circle
                cx="32"
                cy="32"
                r="28"
                stroke="currentColor"
                strokeWidth="0.6"
                strokeOpacity="0.4"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              />
            </motion.svg>

            {/* Official Brand Name */}
            <motion.h1
              initial={{ opacity: 0, y: 18, letterSpacing: '0.26em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.18em' }}
              transition={{ duration: 0.85, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              className="relative font-serif text-4xl font-semibold text-[#FBF9F4] sm:text-6xl"
            >
              TJ HERBS
            </motion.h1>

            {/* Drawing champagne hairline */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-5 h-px w-40 origin-center bg-gradient-to-r from-transparent via-[#D6B97D] to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-5 text-center text-xs tracking-[0.18em] text-[#E8D5A8]/85 sm:text-sm"
            >
              Nature&apos;s Goodness · Beauty&apos;s Elegance
            </motion.p>

            <button
              type="button"
              onClick={dismiss}
              className="absolute bottom-8 right-8 border-b border-[#FBF9F4]/35 pb-0.5 text-xs tracking-wider text-[#FBF9F4]/70 transition-colors hover:border-[#E8D5A8] hover:text-[#E8D5A8]"
            >
              Skip introduction
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
};

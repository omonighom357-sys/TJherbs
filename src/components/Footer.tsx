import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { sanitizeHref } from '../lib/format';
import { subscribeNewsletter } from '../lib/storeService';

export const Footer: React.FC = () => {
  const { navigate, settings, isAdmin, toast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast('Please enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await subscribeNewsletter(trimmed);
      setEmail('');
      toast('Thank you for subscribing to TJ HERBS updates.', 'success');
    } catch {
      toast('Could not save your subscription right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-white/[0.08] bg-[#050D09] text-[#F5F0E6]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="font-serif text-3xl font-medium tracking-[0.2em] text-[#F5F0E6]">
              {(settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS')}
            </span>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9FB0A6]">
              A curated house for herbal wellness, beauty &amp; skincare rituals, and captivating fragrances delivered across Nigeria.
            </p>
            <form onSubmit={handleSubscribe} className="mt-6 max-w-sm">
              <label htmlFor="footer-newsletter" className="block text-[10px] font-medium tracking-[0.18em] uppercase text-[#D6B97D]">
                Private Updates &amp; Arrivals
              </label>
              <div className="mt-2 flex border-b border-white/25 pb-2">
                <input
                  id="footer-newsletter"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent text-sm text-[#F5F0E6] placeholder:text-[#9FB0A6]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Subscribe to newsletter"
                  className="ml-2 flex items-center gap-1 text-xs font-medium tracking-wider uppercase text-[#D6B97D] hover:text-[#F5F0E6] whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {submitting ? 'Saving' : 'Join'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <h3 className="font-sans text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D6B97D]">Shop</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0A6]">
                <li>
                  <button type="button" onClick={() => navigate({ page: 'shop', category: 'all' })} className="hover:text-[#F5F0E6]">
                    Shop All
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'shop', category: 'herbal_medicine' })} className="hover:text-[#F5F0E6]">
                    Herbal Medicine
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'shop', category: 'beauty_skincare' })} className="hover:text-[#F5F0E6]">
                    Beauty &amp; Skincare
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'shop', category: 'perfumes_fragrances' })} className="hover:text-[#F5F0E6]">
                    Perfumes &amp; Fragrances
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'shop', category: 'all', collection: 'offers' })} className="hover:text-[#F5F0E6]">
                    Special Offers
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D6B97D]">Customer Care</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0A6]">
                <li>
                  <button type="button" onClick={() => navigate({ page: 'track-order' })} className="hover:text-[#F5F0E6]">
                    Order Tracking
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'account' })} className="hover:text-[#F5F0E6]">
                    My Account
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'about' })} className="hover:text-[#F5F0E6]">
                    About Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'contact' })} className="hover:text-[#F5F0E6]">
                    Contact Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'faq' })} className="hover:text-[#F5F0E6]">
                    FAQs
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-[11px] font-semibold tracking-[0.18em] uppercase text-[#D6B97D]">Policies</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#9FB0A6]">
                <li>
                  <button type="button" onClick={() => navigate({ page: 'policy', kind: 'shipping' })} className="hover:text-[#F5F0E6]">
                    Shipping &amp; Delivery
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'policy', kind: 'returns' })} className="hover:text-[#F5F0E6]">
                    Returns &amp; Refunds
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'policy', kind: 'privacy' })} className="hover:text-[#F5F0E6]">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'policy', kind: 'terms' })} className="hover:text-[#F5F0E6]">
                    Terms &amp; Conditions
                  </button>
                </li>
                {isAdmin && (
                  <li>
                    <button type="button" onClick={() => navigate({ page: 'admin' })} className="text-[#D6B97D] hover:text-[#F5F0E6]">
                      Admin Dashboard
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-8 text-xs text-[#9FB0A6]/80 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {(settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS')}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            {settings.instagramUrl && (
              <a href={sanitizeHref(settings.instagramUrl)} target="_blank" rel="noopener noreferrer" className="hover:text-[#F5F0E6]">
                Instagram
              </a>
            )}
            {settings.facebookUrl && (
              <a href={sanitizeHref(settings.facebookUrl)} target="_blank" rel="noopener noreferrer" className="hover:text-[#F5F0E6]">
                Facebook
              </a>
            )}
            {settings.tiktokUrl && (
              <a href={sanitizeHref(settings.tiktokUrl)} target="_blank" rel="noopener noreferrer" className="hover:text-[#F5F0E6]">
                TikTok
              </a>
            )}
            <span>Prices in Nigerian Naira (₦)</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

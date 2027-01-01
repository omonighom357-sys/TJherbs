import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, MessageCircle, Phone, Clock } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../lib/format';
import { BRAND_IMAGES, FAQ_ITEMS } from '../lib/mediaAssets';
import { submitContactMessage } from '../lib/storeService';

export const AboutPage: React.FC = () => {
  const { settings, navigate } = useStore();
  return (
    <div className="bg-[#07120D]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6] sm:text-5xl">
              {settings.aboutTitle || 'About TJ HERBS'}
            </h1>
            <div className="mt-6 space-y-4 whitespace-pre-line text-sm leading-relaxed text-[#9FB0A6] sm:text-base">
              {settings.aboutBody}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'all' })}
                className="bg-[#F5F0E6] px-7 py-3 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
              >
                Explore Products
              </button>
              <button
                type="button"
                onClick={() => navigate({ page: 'contact' })}
                className="border border-[#D6B97D] px-7 py-3 text-sm font-medium text-[#F5F0E6] hover:bg-[#10241B]"
              >
                Contact Us
              </button>
            </div>
          </div>
          <div className="aspect-[4/3] overflow-hidden bg-[#10241B] lg:col-span-6">
            <SmartImage
              src={settings.aboutImageUrl || BRAND_IMAGES.editorial_stone_apothecary}
              alt="About TJ HERBS"
              fallbackTitle="TJ HERBS"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { settings, paymentConfig, toast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const waUrl = buildWhatsAppUrl(
    settings.whatsappNumber || paymentConfig.whatsappDefault,
    `Hello ${(settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS')}, I have an enquiry.`,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, phone, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      toast('Your message has been sent to TJ HERBS.', 'success');
    } catch {
      toast('Could not send your message. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#07120D]">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6] sm:text-5xl">Contact Us</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#9FB0A6]">
          Have a question about product sizes, delivery zones, or an existing order? Reach our team directly.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            {settings.contactEmail && (
              <div className="flex items-start gap-3 border-b border-white/[0.09] pb-4">
                <Mail className="mt-0.5 h-5 w-5 text-[#D6B97D]" strokeWidth={1.5} />
                <div>
                  <h2 className="text-xs font-semibold text-[#F5F0E6]">Email</h2>
                  <p className="mt-1 text-sm text-[#9FB0A6]">{settings.contactEmail}</p>
                </div>
              </div>
            )}
            {settings.contactPhone && (
              <div className="flex items-start gap-3 border-b border-white/[0.09] pb-4">
                <Phone className="mt-0.5 h-5 w-5 text-[#D6B97D]" strokeWidth={1.5} />
                <div>
                  <h2 className="text-xs font-semibold text-[#F5F0E6]">Phone</h2>
                  <p className="mt-1 text-sm text-[#9FB0A6]">{settings.contactPhone}</p>
                </div>
              </div>
            )}
            {settings.businessAddress && (
              <div className="flex items-start gap-3 border-b border-white/[0.09] pb-4">
                <MapPin className="mt-0.5 h-5 w-5 text-[#D6B97D]" strokeWidth={1.5} />
                <div>
                  <h2 className="text-xs font-semibold text-[#F5F0E6]">Address</h2>
                  <p className="mt-1 text-sm text-[#9FB0A6]">{settings.businessAddress}</p>
                </div>
              </div>
            )}
            {settings.businessHours && (
              <div className="flex items-start gap-3 border-b border-white/[0.09] pb-4">
                <Clock className="mt-0.5 h-5 w-5 text-[#D6B97D]" strokeWidth={1.5} />
                <div>
                  <h2 className="text-xs font-semibold text-[#F5F0E6]">Business Hours</h2>
                  <p className="mt-1 text-sm text-[#9FB0A6]">{settings.businessHours}</p>
                </div>
              </div>
            )}
            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#F5F0E6] px-6 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
              >
                <MessageCircle className="h-4 w-4 text-[#D6B97D]" />
                Message on WhatsApp
              </a>
            ) : (
              <p className="border border-white/[0.09] bg-[#0B1C14] p-4 text-xs text-[#9FB0A6]">
                Direct contact details and WhatsApp number can be configured in Admin Dashboard → Settings.
              </p>
            )}
          </div>

          <div className="border border-white/[0.09] bg-[#0B1C14] p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">Send a Message</h2>
            {sent ? (
              <div className="mt-6 bg-[#10241B] p-6 text-sm text-[#F5F0E6]">
                Thank you for contacting TJ HERBS. Your enquiry has been saved and our team will respond soon.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Full Name</label>
                    <input
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 min-h-[42px] w-full border border-white/15 px-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 min-h-[42px] w-full border border-white/15 px-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Phone (optional)</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 min-h-[42px] w-full border border-white/15 px-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Subject</label>
                    <input
                      required
                      minLength={2}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="mt-1 min-h-[42px] w-full border border-white/15 px-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9FB0A6]">Message</label>
                  <textarea
                    required
                    minLength={5}
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="mt-1 w-full border border-white/15 p-3 text-sm focus:border-[#D6B97D] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] bg-[#F5F0E6] px-8 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D] disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="bg-[#07120D]">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6] sm:text-5xl">
          Frequently Asked Questions
        </h1>
        <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.09]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-serif text-xl font-semibold text-[#F5F0E6]">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#D6B97D] transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && <p className="pb-5 text-sm leading-relaxed text-[#9FB0A6]">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const PolicyPage: React.FC<{ kind: 'privacy' | 'terms' | 'shipping' | 'returns' }> = ({ kind }) => {
  const { settings } = useStore();
  const map = {
    privacy: { title: 'Privacy Policy', body: settings.privacyPolicy },
    terms: { title: 'Terms & Conditions', body: settings.termsPolicy },
    shipping: { title: 'Shipping & Delivery Policy', body: settings.shippingPolicy },
    returns: { title: 'Returns & Refund Policy', body: settings.returnsPolicy },
  };
  const info = map[kind];
  return (
    <div className="bg-[#07120D]">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6] sm:text-5xl">{info.title}</h1>
        <div className="mt-8 whitespace-pre-line border-t border-white/[0.09] pt-8 text-sm leading-relaxed text-[#9FB0A6] sm:text-base">
          {info.body || 'Policy content will be updated by TJ HERBS.'}
        </div>
      </div>
    </div>
  );
};

export const WishlistPage: React.FC = () => {
  const { products, wishlistIds, navigate } = useStore();
  const saved = products.filter((p) => wishlistIds.includes(p.id));
  return (
    <div className="min-h-[65vh] bg-[#07120D]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-semibold text-[#F5F0E6]">Saved Wishlist</h1>
        <p className="mt-2 text-sm text-[#9FB0A6]">
          Items you have saved to revisit later. Sign in to sync your wishlist across devices.
        </p>

        {saved.length === 0 ? (
          <div className="mt-10 border border-white/[0.09] bg-[#0B1C14] px-6 py-16 text-center">
            <p className="font-serif text-2xl text-[#F5F0E6]">No saved products yet</p>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'all' })}
              className="mt-6 bg-[#F5F0E6] px-6 py-2.5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
            >
              Browse Catalogue
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

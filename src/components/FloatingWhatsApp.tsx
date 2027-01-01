import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl } from '../lib/format';

export const FloatingWhatsApp: React.FC = () => {
  const { settings, paymentConfig, navigate, route, analyticsConsent, setAnalyticsConsent } = useStore();

  const waNumber = settings.whatsappNumber || paymentConfig.whatsappDefault;
  const waUrl = buildWhatsAppUrl(
    waNumber,
    `Hello ${(settings.brandName || 'TJ HERBS').replace(/^TJ Herbs$/i, 'TJ HERBS')}, I would like assistance with an enquiry.`,
  );

  if (route.page === 'admin') return null;

  return (
    <>
      {analyticsConsent === 'pending' && (
        <div className="botanical-glass no-print fixed bottom-4 left-4 right-20 z-30 max-w-md rounded-xl p-4 sm:right-auto">
          <p className="text-xs leading-relaxed text-[#E6E0D3]/85">
            {settings.analyticsConsentText ||
              'We use essential storage for your shopping bag and optional anonymous shopping analytics.'}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAnalyticsConsent('accepted')}
              className="rounded-full bg-[#F5F0E6] px-4 py-1.5 text-[11px] font-semibold text-[#07120D] hover:bg-[#D6B97D]"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => setAnalyticsConsent('declined')}
              className="rounded-full border border-white/25 px-4 py-1.5 text-[11px] font-medium text-[#E6E0D3] hover:border-[#D6B97D] hover:text-[#D6B97D]"
            >
              Essential only
            </button>
          </div>
        </div>
      )}

      {waUrl ? (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with TJ HERBS on WhatsApp"
          className="group no-print fixed bottom-5 right-5 z-30 flex h-11 items-center gap-2 rounded-full border border-[#D6B97D]/45 bg-[#0C2017]/90 px-4 text-xs font-medium text-[#F5F0E6] shadow-xl backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#D6B97D] hover:bg-[#D6B97D] hover:text-[#07120D]"
        >
          <MessageCircle className="h-4 w-4 text-[#D6B97D] group-hover:text-[#07120D]" strokeWidth={1.7} />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => navigate({ page: 'contact' })}
          aria-label="Contact TJ HERBS support"
          className="no-print fixed bottom-5 right-5 z-30 flex h-11 items-center gap-2 rounded-full border border-[#D6B97D]/45 bg-[#0C2017]/90 px-4 text-xs font-medium text-[#F5F0E6] shadow-xl backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[#D6B97D] hover:bg-[#D6B97D] hover:text-[#07120D]"
        >
          <MessageCircle className="h-4 w-4 text-[#D6B97D]" strokeWidth={1.7} />
          <span className="hidden sm:inline">Support</span>
        </button>
      )}
    </>
  );
};

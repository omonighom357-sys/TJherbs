import React, { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { saveStoreSettings } from '../../lib/storeService';
import type { StoreSettings } from '../../types/store';

export const AdminContentSettingsPanel: React.FC<{ mode: 'content' | 'settings' }> = ({ mode }) => {
  const { settings, refreshSettings, paymentConfig, toast } = useStore();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStoreSettings(form);
      await refreshSettings();
      toast('Store settings saved and published.', 'success');
    } catch {
      toast('Could not save settings right now.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 border border-[#E4DDD0] bg-white p-6">
      {mode === 'content' ? (
        <>
          <h3 className="font-serif text-2xl font-semibold text-[#143225]">Homepage &amp; Brand Content</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#143225]">
                <input
                  type="checkbox"
                  checked={Boolean(form.announcementEnabled)}
                  onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
                  className="accent-[#143225]"
                />
                Display Announcement Banner
              </label>
              <input
                value={form.announcementText || ''}
                onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
                className="mt-2 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Hero Headline</label>
              <input
                required
                value={form.heroHeadline}
                onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Hero Supporting Text</label>
              <textarea
                required
                rows={2}
                value={form.heroSubtext}
                onChange={(e) => setForm({ ...form, heroSubtext: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Hero Banner Image URL</label>
              <input
                value={form.heroImageUrl || ''}
                onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Herbal Category Image URL</label>
              <input
                value={form.categoryImages?.herbal_medicine || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    categoryImages: { ...form.categoryImages, herbal_medicine: e.target.value },
                  })
                }
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Beauty Category Image URL</label>
              <input
                value={form.categoryImages?.beauty_skincare || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    categoryImages: { ...form.categoryImages, beauty_skincare: e.target.value },
                  })
                }
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Perfumes Category Image URL</label>
              <input
                value={form.categoryImages?.perfumes_fragrances || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    categoryImages: { ...form.categoryImages, perfumes_fragrances: e.target.value },
                  })
                }
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">About Image URL</label>
              <input
                value={form.aboutImageUrl || ''}
                onChange={(e) => setForm({ ...form, aboutImageUrl: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">About Section Title</label>
              <input
                value={form.aboutTitle || ''}
                onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">About Story Body</label>
              <textarea
                rows={5}
                value={form.aboutBody || ''}
                onChange={(e) => setForm({ ...form, aboutBody: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-3 text-sm"
              />
            </div>
          </div>
        </>
      ) : (
        <>
          <h3 className="font-serif text-2xl font-semibold text-[#143225]">Store Settings, Contact &amp; Policies</h3>
          <div className="border border-[#E4DDD0] bg-[#F3EFE6]/60 p-4 text-xs text-[#143225]">
            <strong>Paystack Gateway Status:</strong>{' '}
            {paymentConfig.paystackConfigured
              ? `Configured (${paymentConfig.mode} mode)`
              : 'Not yet configured — add PAYSTACK_SECRET_KEY in environment secrets to enable live online payments.'}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Brand Name</label>
              <input
                required
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">WhatsApp Number (e.g. 2348012345678)</label>
              <input
                value={form.whatsappNumber || ''}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Contact Email</label>
              <input
                value={form.contactEmail || ''}
                onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Contact Phone</label>
              <input
                value={form.contactPhone || ''}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Business Address</label>
              <input
                value={form.businessAddress || ''}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Instagram URL</label>
              <input
                value={form.instagramUrl || ''}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Facebook URL</label>
              <input
                value={form.facebookUrl || ''}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Bank Transfer Instructions</label>
              <textarea
                rows={2}
                value={form.bankTransferInstructions || ''}
                onChange={(e) => setForm({ ...form, bankTransferInstructions: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Shipping &amp; Delivery Policy</label>
              <textarea
                rows={4}
                value={form.shippingPolicy || ''}
                onChange={(e) => setForm({ ...form, shippingPolicy: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Returns &amp; Refund Policy</label>
              <textarea
                rows={4}
                value={form.returnsPolicy || ''}
                onChange={(e) => setForm({ ...form, returnsPolicy: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Privacy Policy</label>
              <textarea
                rows={4}
                value={form.privacyPolicy || ''}
                onChange={(e) => setForm({ ...form, privacyPolicy: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Terms &amp; Conditions</label>
              <textarea
                rows={4}
                value={form.termsPolicy || ''}
                onChange={(e) => setForm({ ...form, termsPolicy: e.target.value })}
                className="mt-1 w-full border border-[#D8CFC0] p-2.5 text-xs"
              />
            </div>
          </div>
        </>
      )}

      <div className="flex justify-end border-t border-[#E4DDD0] pt-4">
        <button
          type="submit"
          disabled={saving}
          className="bg-[#143225] px-7 py-2.5 text-sm font-medium text-[#FBF9F4] hover:bg-[#1E4735] disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save & Publish'}
        </button>
      </div>
    </form>
  );
};

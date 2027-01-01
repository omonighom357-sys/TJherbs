import React, { useMemo, useState } from 'react';
import { Check, CheckCheck, Edit3, ExternalLink, RotateCcw, X } from 'lucide-react';
import { SmartImage } from '../SmartImage';
import { useStore } from '../../context/StoreContext';
import { SUGGESTED_CATALOGUE } from '../../data/suggestedCatalogue';
import { formatNaira } from '../../lib/format';
import {
  approveBatchSuggestions,
  approveSuggestedProduct,
  rejectSuggestedProduct,
} from '../../lib/storeService';
import { CATEGORY_META, type Product } from '../../types/store';

interface AdminSuggestionsPanelProps {
  existingProducts: Product[];
  onEditSuggestion: (suggestion: Product) => void;
  onChanged: () => Promise<void>;
}

export const AdminSuggestionsPanel: React.FC<AdminSuggestionsPanelProps> = ({
  existingProducts,
  onEditSuggestion,
  onChanged,
}) => {
  const { toast } = useStore();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);

  const items = useMemo(() => {
    const byId = new Map(existingProducts.map((p) => [p.id, p]));
    return SUGGESTED_CATALOGUE.map((sug) => {
      const saved = byId.get(sug.id);
      const effective: Product = saved || sug;
      const status: 'pending_review' | 'approved' | 'rejected' = saved
        ? saved.reviewStatus === 'rejected' || saved.status === 'archived'
          ? 'rejected'
          : 'approved'
        : 'pending_review';
      return { sug, effective, status, isSaved: Boolean(saved) };
    });
  }, [existingProducts]);

  const pendingItems = items.filter((i) => i.status === 'pending_review');
  const approvedCount = items.filter((i) => i.status === 'approved').length;
  const rejectedCount = items.filter((i) => i.status === 'rejected').length;

  const handleApprove = async (product: Product) => {
    setBusyId(product.id);
    try {
      await approveSuggestedProduct(product);
      await onChanged();
      toast(`Approved & published "${product.name}".`, 'success');
    } catch {
      toast('Could not approve product. Please try again.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (product: Product) => {
    setBusyId(product.id);
    try {
      await rejectSuggestedProduct(product);
      await onChanged();
      toast(`Rejected "${product.name}". It will not be published.`, 'info');
    } catch {
      toast('Could not update review status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveAll = async () => {
    if (pendingItems.length === 0) return;
    setBatchBusy(true);
    try {
      const count = await approveBatchSuggestions(pendingItems.map((i) => i.sug));
      await onChanged();
      toast(`Approved & published ${count} researched products.`, 'success');
    } catch {
      toast('Could not batch approve products.', 'error');
    } finally {
      setBatchBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#D8CFC0] bg-white p-5">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#143225]">
            Researched Catalogue Review Queue
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#525C55]">
            Each item below uses a unique, label-free studio image and proposed Nigerian retail pricing benchmarked
            against local market ranges. Verify descriptions, sourcing, ingredients, and prices before final
            publication.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-[#1B1E1B]">
            <span className="text-[#8E7039]">Pending review: {pendingItems.length}</span>
            <span className="text-[#143225]">Approved &amp; live: {approvedCount}</span>
            <span className="text-[#525C55]">Rejected: {rejectedCount}</span>
          </div>
        </div>
        {pendingItems.length > 0 && (
          <button
            type="button"
            disabled={batchBusy}
            onClick={handleApproveAll}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#143225] px-5 text-xs font-semibold text-[#FBF9F4] hover:bg-[#1E4735] disabled:opacity-60"
          >
            <CheckCheck className="h-4 w-4" />
            {batchBusy ? 'Publishing...' : `Approve All Pending (${pendingItems.length})`}
          </button>
        )}
      </div>

      <div className="grid gap-5">
        {items.map(({ effective, status, isSaved }) => {
          const isBusy = busyId === effective.id;
          return (
            <article
              key={effective.id}
              className="grid gap-5 border border-[#E4DDD0] bg-white p-5 md:grid-cols-12 md:items-start"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#F3EFE6] md:col-span-3">
                <SmartImage
                  src={effective.images[0]}
                  alt={effective.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="space-y-3 md:col-span-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#525C55]">
                  <span>{CATEGORY_META[effective.category].label}</span>
                  {effective.subcategory && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{effective.subcategory}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${
                      status === 'approved'
                        ? 'text-[#143225]'
                        : status === 'rejected'
                          ? 'text-red-700'
                          : 'text-[#8E7039]'
                    }`}
                  >
                    {status === 'approved'
                      ? 'Approved & Published'
                      : status === 'rejected'
                        ? 'Rejected'
                        : 'Pending Review'}
                  </span>
                </div>

                <h3 className="font-serif text-2xl font-semibold text-[#143225]">{effective.name}</h3>
                <p className="text-xs leading-relaxed text-[#525C55]">{effective.description}</p>

                {effective.variations.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {effective.variations.map((v) => (
                      <div key={v.id} className="border border-[#E4DDD0] bg-[#FBF9F4] px-3 py-2 text-xs">
                        <p className="font-semibold text-[#1B1E1B]">{v.sizeName}</p>
                        <p className="text-[11px] text-[#525C55]">{v.measurement}</p>
                        <p className="tabular-nums mt-0.5 font-semibold text-[#143225]">
                          {formatNaira(v.price)}
                          {v.compareAtPrice && v.compareAtPrice > v.price && (
                            <span className="ml-1.5 text-[10px] font-normal text-[#525C55] line-through">
                              {formatNaira(v.compareAtPrice)}
                            </span>
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {effective.researchSource && (
                  <p className="flex items-start gap-1.5 border-l-2 border-[#B59457] pl-3 text-[11px] leading-relaxed text-[#525C55]">
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[#8E7039]" />
                    <span>
                      <strong>Price Benchmark:</strong> {effective.researchSource}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 md:col-span-3 md:flex-col">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleApprove(effective)}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 bg-[#143225] px-4 text-xs font-medium text-[#FBF9F4] hover:bg-[#1E4735] disabled:opacity-60"
                >
                  {status === 'approved' ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                  {status === 'approved' ? 'Re-Publish' : 'Approve & Publish'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onEditSuggestion({
                      ...effective,
                      brand: (effective.brand || 'TJ HERBS').replace(/\s*\(Proposed\)\s*/i, '').trim() || 'TJ HERBS',
                    })
                  }
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 border border-[#143225] px-4 text-xs font-medium text-[#143225] hover:bg-[#F3EFE6]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {isSaved ? 'Edit Listing' : 'Edit Before Publishing'}
                </button>
                {status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleReject(effective)}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 border border-[#D8CFC0] px-4 text-xs font-medium text-[#525C55] hover:border-red-700 hover:text-red-700 disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

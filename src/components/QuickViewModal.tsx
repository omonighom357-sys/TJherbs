import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Heart, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatNaira, getDiscountPercent } from '../lib/format';
import { CATEGORY_META, type Product } from '../types/store';
import { SmartImage } from './SmartImage';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { addToCart, setCartOpen, navigate, wishlistIds, toggleWishlist, settings, paymentConfig } = useStore();
  const [selectedVarId, setSelectedVarId] = useState('');
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!product) return;
    const first = product.variations.find((v) => v.stock > 0) || product.variations[0];
    setSelectedVarId(first?.id || '');
    setImgIdx(0);
    setQty(1);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, product]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="quick-view-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-white/[0.12] bg-[#0B1C14] text-[#F5F0E6] shadow-2xl md:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-[#F5F0E6] backdrop-blur-sm transition-colors hover:border-[#D6B97D] hover:text-[#D6B97D]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="bg-[#08150F] md:col-span-6">
              <div className="aspect-square w-full overflow-hidden">
                <SmartImage
                  src={product.images[imgIdx]}
                  alt={product.name}
                  fallbackTitle={product.name}
                  className="h-full w-full object-cover"
                />
              </div>
              {product.images.length > 1 && (
                <div className="flex gap-2 p-3">
                  {product.images.map((img, i) => (
                    <button
                      key={`${img}_${i}`}
                      type="button"
                      onClick={() => setImgIdx(i)}
                      className={`h-14 w-14 overflow-hidden border transition-colors ${
                        i === imgIdx ? 'border-[#D6B97D]' : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <SmartImage src={img} alt={`${product.name} thumbnail ${i + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {(() => {
              const activeVar = product.variations.find((v) => v.id === selectedVarId) || product.variations[0];
              const price = activeVar ? activeVar.price : product.price;
              const compareAt = activeVar ? activeVar.compareAtPrice : product.compareAtPrice;
              const discount = getDiscountPercent(price, compareAt);
              const stock = activeVar ? activeVar.stock : product.totalStock;
              const inWishlist = wishlistIds.includes(product.id);
              const waUrl = buildWhatsAppUrl(
                settings.whatsappNumber || paymentConfig.whatsappDefault,
                `Hello TJ HERBS, I am interested in ${product.name}${
                  activeVar ? ` (${activeVar.sizeName} - ${activeVar.measurement})` : ''
                } listed at ${formatNaira(price)}.`,
              );

              return (
                <div className="flex flex-col p-6 md:col-span-6 md:p-8">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.2em] uppercase text-[#9FB0A6]">
                    <span>{CATEGORY_META[product.category].label}</span>
                    {product.subcategory && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{product.subcategory}</span>
                      </>
                    )}
                    {product.isSuggested && product.reviewStatus === 'pending_review' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D6B97D]">Proposed price</span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-2 font-serif text-3xl font-medium leading-tight text-[#F5F0E6]">
                    {product.name}
                  </h2>

                  <div className="mt-4 flex flex-wrap items-baseline gap-3 border-b border-white/[0.1] pb-4">
                    <span className="tabular-nums text-2xl font-medium text-[#D6B97D]">
                      {formatNaira(price)}
                    </span>
                    {compareAt && compareAt > price && (
                      <>
                        <span className="tabular-nums text-sm text-[#9FB0A6] line-through">
                          {formatNaira(compareAt)}
                        </span>
                        <span className="text-xs font-medium text-[#D6B97D]">Save {discount}%</span>
                      </>
                    )}
                    <span className="ml-auto text-xs text-[#9FB0A6]">
                      {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                    </span>
                  </div>

                  <p className="mt-4 line-clamp-3 text-xs leading-relaxed text-[#9FB0A6]">
                    {product.shortDescription || product.description}
                  </p>

                  {product.variations.length > 0 && (
                    <div className="mt-5">
                      <span className="text-[10px] font-medium tracking-[0.18em] uppercase text-[#D6B97D]">
                        Select Size
                      </span>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {product.variations.map((v) => {
                          const active = activeVar?.id === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => {
                                setSelectedVarId(v.id);
                                setQty(1);
                              }}
                              className={`border px-3 py-2 text-left transition-colors ${
                                active
                                  ? 'border-[#D6B97D] bg-[#D6B97D]/15 text-[#F5F0E6]'
                                  : 'border-white/15 bg-white/[0.02] text-[#9FB0A6] hover:border-white/40 hover:text-[#F5F0E6]'
                              }`}
                            >
                              <div className="text-xs font-medium">{v.sizeName}</div>
                              <div className={`tabular-nums text-[11px] ${active ? 'text-[#D6B97D]' : 'text-[#9FB0A6]/80'}`}>
                                {v.measurement ? `${v.measurement} · ` : ''}
                                {formatNaira(v.price)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex items-center gap-3">
                    <div className="flex items-center border border-white/20 bg-white/[0.03]">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="flex h-11 w-10 items-center justify-center text-[#F5F0E6] hover:bg-white/[0.08]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="tabular-nums w-8 text-center text-sm font-medium">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                        disabled={qty >= stock}
                        className="flex h-11 w-10 items-center justify-center text-[#F5F0E6] hover:bg-white/[0.08] disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={stock <= 0}
                      onClick={() => {
                        const ok = addToCart(product, activeVar, qty);
                        if (ok) {
                          onClose();
                          setCartOpen(true);
                        }
                      }}
                      className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#F5F0E6] px-5 text-xs font-semibold tracking-[0.14em] uppercase text-[#07120D] transition-colors hover:bg-[#D6B97D] disabled:opacity-50"
                    >
                      <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-[#F5F0E6] transition-colors hover:border-[#D6B97D] hover:text-[#D6B97D]"
                    >
                      <Heart className="h-4 w-4" fill={inWishlist ? 'currentColor' : 'none'} strokeWidth={1.6} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate({ page: 'product', productId: product.id });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase text-[#F5F0E6] hover:text-[#D6B97D]"
                    >
                      View Full Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6B97D] hover:text-[#F5F0E6]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp Enquiry
                      </a>
                    )}
                  </div>
                </div>
              );
            })()}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  ZoomIn,
  X,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { Reveal } from '../components/Reveal';
import { SmartImage } from '../components/SmartImage';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppUrl, formatNaira, getDiscountPercent } from '../lib/format';
import { fetchApprovedReviews, fetchProductById, submitReview } from '../lib/storeService';
import { CATEGORY_META, type Product, type Review } from '../types/store';

interface ProductDetailPageProps {
  productId: string;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ productId }) => {
  const {
    products,
    navigate,
    addToCart,
    setCartOpen,
    wishlistIds,
    toggleWishlist,
    settings,
    paymentConfig,
    user,
    signInWithGoogle,
    toast,
    trackEvent,
    recentlyViewedIds,
    markProductViewed,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(
    () => products.find((p) => p.id === productId || p.slug === productId) || null,
  );
  const [loading, setLoading] = useState(!product);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVarId, setSelectedVarId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    const found = products.find((p) => p.id === productId || p.slug === productId);
    if (found) {
      setProduct(found);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchProductById(productId)
      .then((res) => setProduct(res))
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [productId, products]);

  useEffect(() => {
    if (!product) return;
    document.title = `${product.name} — TJ HERBS`;
    markProductViewed(product.id);
    trackEvent('view_item', {
      product_id: product.id,
      item_name: product.name,
      category: product.category,
    });
    if (product.variations.length > 0) {
      const firstAvail = product.variations.find((v) => v.stock > 0) || product.variations[0];
      setSelectedVarId(firstAvail.id);
    } else {
      setSelectedVarId('');
    }
    setSelectedImageIndex(0);
    setQuantity(1);
    fetchApprovedReviews(product.id).then(setReviews);
  }, [markProductViewed, product, trackEvent]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCat = products.filter((p) => p.category === product.category && p.id !== product.id);
    const others = products.filter((p) => p.category !== product.category && p.id !== product.id);
    return [...sameCat, ...others].slice(0, 3);
  }, [product, products]);

  const recentlyViewedProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewedIds
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 3);
  }, [product, products, recentlyViewedIds]);

  const activeVariation = useMemo(
    () => product?.variations.find((v) => v.id === selectedVarId) || product?.variations[0] || undefined,
    [product, selectedVarId],
  );

  // Combine product images + active variation image if distinct
  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list = [...product.images];
    if (activeVariation?.imageUrl && !list.includes(activeVariation.imageUrl)) {
      list.unshift(activeVariation.imageUrl);
    }
    return list;
  }, [activeVariation?.imageUrl, product]);

  useEffect(() => {
    if (activeVariation?.imageUrl) {
      const idx = galleryImages.indexOf(activeVariation.imageUrl);
      if (idx >= 0) setSelectedImageIndex(idx);
    }
  }, [activeVariation?.imageUrl, galleryImages]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="aspect-[4/3] animate-pulse bg-[#163024] lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-4 w-32 animate-pulse bg-[#163024]" />
            <div className="h-10 w-3/4 animate-pulse bg-[#163024]" />
            <div className="h-8 w-40 animate-pulse bg-[#163024]" />
            <div className="h-24 w-full animate-pulse bg-[#163024]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#F5F0E6]">Product not found</h1>
        <p className="mt-3 text-sm text-[#9FB0A6]">
          This item may have been removed or unpublished by the store administrator.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'shop', category: 'all' })}
          className="mt-6 bg-[#F5F0E6] px-6 py-2.5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
        >
          Return to Shop
        </button>
      </div>
    );
  }

  const displayPrice = activeVariation ? activeVariation.price : product.price;
  const compareAt = activeVariation ? activeVariation.compareAtPrice : product.compareAtPrice;
  const discountPct = getDiscountPercent(displayPrice, compareAt);
  const availableStock = activeVariation ? activeVariation.stock : product.totalStock;
  const activeSku = activeVariation?.sku || product.sku;
  const inWishlist = wishlistIds.includes(product.id);

  const waNumber = settings.whatsappNumber || paymentConfig.whatsappDefault;
  const waMessage = `Hello TJ HERBS, I would like to enquire about:\nProduct: ${product.name}${
    activeVariation ? `\nSize: ${activeVariation.sizeName} (${activeVariation.measurement})` : ''
  }\nPrice: ${formatNaira(displayPrice)}\nQuantity: ${quantity}`;
  const waUrl = buildWhatsAppUrl(waNumber, waMessage);

  const handleAddToCart = () => {
    const ok = addToCart(product, activeVariation, quantity);
    if (ok) setCartOpen(true);
  };

  const handleBuyNow = () => {
    const ok = addToCart(product, activeVariation, quantity);
    if (ok) navigate({ page: 'checkout' });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (revComment.trim().length < 5) {
      toast('Please write at least a brief comment.', 'error');
      return;
    }
    setRevSubmitting(true);
    try {
      await submitReview({
        productId: product.id,
        userId: user.uid,
        authorName: user.displayName || user.email?.split('@')[0] || 'Customer',
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      setRevTitle('');
      setRevComment('');
      setRevRating(5);
      toast('Thank you! Your review has been submitted for approval.', 'success');
    } catch {
      toast('Could not submit review right now. Please try again.', 'error');
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <div className="bg-[#07120D]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back Breadcrumb */}
        <div className="mb-6 flex items-center gap-3 text-xs text-[#9FB0A6]">
          <button
            type="button"
            onClick={() => navigate({ page: 'shop', category: product.category })}
            className="inline-flex items-center gap-1.5 font-medium text-[#F5F0E6] hover:text-[#D6B97D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {CATEGORY_META[product.category].label}
          </button>
          <span aria-hidden="true">/</span>
          <span className="truncate">{product.name}</span>
        </div>

        {/* Main PDP Split */}
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left: Gallery */}
          <div className="lg:sticky lg:top-24 lg:col-span-7">
            <div className="group relative aspect-[4/3] w-full overflow-hidden bg-[#10241B]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${product.id}-${selectedImageIndex}`}
                  initial={{ opacity: 0.4, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.4 }}
                  transition={{ duration: 0.28 }}
                  className="h-full w-full"
                >
                  <SmartImage
                    src={galleryImages[selectedImageIndex]}
                    alt={product.name}
                    loading="eager"
                    fallbackTitle={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </motion.div>
              </AnimatePresence>
              {galleryImages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom product image"
                  className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#07120D]/85 text-[#F5F0E6] shadow-sm transition-colors hover:bg-[#D6B97D] hover:text-[#07120D]"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="mt-4 grid grid-cols-5 gap-3">
                {galleryImages.map((img, idx) => (
                  <button
                    key={`${img}_${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`aspect-square overflow-hidden border bg-[#10241B] transition-colors ${
                      idx === selectedImageIndex ? 'border-[#D6B97D]' : 'border-transparent hover:border-[#D6B97D]'
                    }`}
                  >
                    <SmartImage src={img} alt={`${product.name} view ${idx + 1}`} fallbackTitle="View" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9FB0A6]">
              <span>{CATEGORY_META[product.category].label}</span>
              {product.subcategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{product.subcategory}</span>
                </>
              )}
              {product.brand && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{product.brand}</span>
                </>
              )}
              {product.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#D6B97D]">Temporary demo listing</span>
                </>
              )}
              {product.isSuggested && product.reviewStatus === 'pending_review' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#D6B97D]">Proposed market price</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#F5F0E6] sm:text-4xl">
              {product.name}
            </h1>

            {/* Price & Stock */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3 border-b border-white/[0.09] pb-5">
              <span className="tabular-nums text-2xl font-semibold text-[#F5F0E6]">
                {formatNaira(displayPrice)}
              </span>
              {compareAt && compareAt > displayPrice && (
                <>
                  <span className="tabular-nums text-base text-[#9FB0A6] line-through">
                    {formatNaira(compareAt)}
                  </span>
                  <span className="text-xs font-semibold text-[#D6B97D]">Save {discountPct}%</span>
                </>
              )}
              <span className="ml-auto text-xs font-medium text-[#9FB0A6]">
                {availableStock > 0 ? `${availableStock} in stock` : 'Out of stock'}
              </span>
            </div>

            {/* Description */}
            <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-[#9FB0A6]">
              {product.description}
            </p>

            {/* Custom Size / Packaging Variations */}
            {product.variations.length > 0 && (
              <div className="mt-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-wide text-[#F5F0E6]">
                    Select Size / Option
                  </span>
                  {activeVariation?.measurement && (
                    <span className="text-xs text-[#9FB0A6]">{activeVariation.measurement}</span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {product.variations.map((v) => {
                    const selected = activeVariation?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVarId(v.id);
                          setQuantity(1);
                        }}
                        className={`flex flex-col items-start border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? 'border-[#D6B97D] bg-[#D6B97D] text-[#07120D]'
                            : 'border-white/15 bg-[#0B1C14] text-[#F5F0E6] hover:border-[#D6B97D]'
                        } ${v.stock <= 0 ? 'opacity-55' : ''}`}
                      >
                        <span className="text-xs font-semibold">{v.sizeName}</span>
                        <span className={`tabular-nums mt-0.5 text-[11px] ${selected ? 'text-[#D6B97D]' : 'text-[#9FB0A6]'}`}>
                          {formatNaira(v.price)}
                          {v.stock <= 0 ? ' · Sold out' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Primary Actions */}
            <div className="mt-7 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-white/15 bg-[#0B1C14]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-12 w-11 items-center justify-center text-[#F5F0E6] hover:bg-[#10241B]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="tabular-nums w-10 text-center text-sm font-medium">{quantity}</span>
                  <button
                    type="button"
                    disabled={quantity >= availableStock}
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-12 w-11 items-center justify-center text-[#F5F0E6] hover:bg-[#10241B] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={handleAddToCart}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 bg-[#F5F0E6] px-6 text-sm font-medium text-[#07120D] transition-colors hover:bg-[#D6B97D] disabled:cursor-not-allowed disabled:bg-[#1A3126] disabled:text-[#9FB0A6]"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
                  {availableStock > 0 ? 'Add to Bag' : 'Out of Stock'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={handleBuyNow}
                  className="flex min-h-[44px] items-center justify-center border border-[#D6B97D] text-sm font-medium text-[#F5F0E6] transition-colors hover:bg-[#10241B] disabled:opacity-40"
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 border border-white/15 text-sm font-medium text-[#9FB0A6] transition-colors hover:border-[#D6B97D] hover:text-[#F5F0E6]"
                >
                  <Heart className="h-4 w-4" strokeWidth={1.6} fill={inWishlist ? 'currentColor' : 'none'} />
                  {inWishlist ? 'Saved' : 'Wishlist'}
                </button>
              </div>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#D6B97D]/45 bg-[#10241B] text-xs font-medium text-[#F5F0E6] transition-colors hover:border-[#D6B97D]"
                >
                  <MessageCircle className="h-4 w-4 text-[#D6B97D]" strokeWidth={1.6} />
                  Enquire About This Product on WhatsApp
                </a>
              )}
            </div>

            <div className="mt-7 border-t border-white/[0.09] pt-4 text-xs text-[#9FB0A6]">
              <span>SKU: </span>
              <span className="tabular-nums font-medium text-[#F5F0E6]">{activeSku}</span>
            </div>

            {/* Product Information Details (only real entered fields) */}
            {(product.ingredients ||
              product.usageDirections ||
              product.warnings ||
              product.regulatoryInfo ||
              (product.specifications && product.specifications.length > 0)) && (
              <div className="mt-8 divide-y divide-white/[0.08] border-t border-white/[0.09]">
                {product.specifications && product.specifications.length > 0 && (
                  <div className="py-5">
                    <h2 className="font-sans text-xs font-semibold tracking-wider text-[#F5F0E6]">
                      Specifications
                    </h2>
                    <dl className="mt-3 space-y-2 text-sm">
                      {product.specifications.map((spec) => (
                        <div key={`${spec.label}_${spec.value}`} className="flex justify-between gap-4">
                          <dt className="text-[#9FB0A6]">{spec.label}</dt>
                          <dd className="text-right font-medium text-[#F5F0E6]">{spec.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
                {product.ingredients && (
                  <div className="py-5">
                    <h2 className="font-sans text-xs font-semibold tracking-wider text-[#F5F0E6]">
                      Ingredients
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#9FB0A6]">
                      {product.ingredients}
                    </p>
                  </div>
                )}
                {product.usageDirections && (
                  <div className="py-5">
                    <h2 className="font-sans text-xs font-semibold tracking-wider text-[#F5F0E6]">
                      Usage Directions
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#9FB0A6]">
                      {product.usageDirections}
                    </p>
                  </div>
                )}
                {product.warnings && (
                  <div className="py-5">
                    <h2 className="font-sans text-xs font-semibold tracking-wider text-[#D6B97D]">
                      Warnings &amp; Precautions
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#9FB0A6]">
                      {product.warnings}
                    </p>
                  </div>
                )}
                {product.regulatoryInfo && (
                  <div className="py-5">
                    <h2 className="font-sans text-xs font-semibold tracking-wider text-[#F5F0E6]">
                      Regulatory Information
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#9FB0A6]">
                      {product.regulatoryInfo}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="mt-20 border-t border-white/[0.09] pt-14">
          <h2 className="font-serif text-3xl font-semibold text-[#F5F0E6]">Customer Reviews</h2>
          <div className="mt-8 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {reviews.length === 0 ? (
                <p className="border border-white/[0.09] bg-[#0B1C14] p-6 text-sm text-[#9FB0A6]">
                  There are no approved reviews for this product yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <article key={r.id} className="border border-white/[0.09] bg-[#0B1C14] p-6">
                      <div className="flex items-center gap-1 text-[#D6B97D]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-3.5 w-3.5"
                            fill={i < r.rating ? 'currentColor' : 'none'}
                            strokeWidth={1.5}
                          />
                        ))}
                      </div>
                      {r.title && <h3 className="mt-2 font-serif text-xl font-semibold">{r.title}</h3>}
                      <p className="mt-2 text-sm leading-relaxed text-[#9FB0A6]">{r.comment}</p>
                      <div className="mt-3 text-xs text-[#9FB0A6]">
                        <span className="font-medium text-[#F5F0E6]">{r.authorName}</span>
                        {r.verifiedPurchase && <span className="ml-2 text-[#F5F0E6]">· Verified purchase</span>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-white/[0.09] bg-[#0B1C14] p-6 lg:col-span-5">
              <h3 className="font-serif text-2xl font-semibold text-[#F5F0E6]">Write a Review</h3>
              {!user ? (
                <div className="mt-4">
                  <p className="text-sm text-[#9FB0A6]">
                    Please sign in to submit a genuine review. Reviews are moderated before appearing publicly.
                  </p>
                  <button
                    type="button"
                    onClick={signInWithGoogle}
                    className="mt-4 bg-[#F5F0E6] px-5 py-2.5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D]"
                  >
                    Sign In with Google
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Rating</label>
                    <div className="mt-1.5 flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRevRating(star)}
                          className="p-1 text-[#D6B97D]"
                          aria-label={`Rate ${star} stars`}
                        >
                          <Star className="h-5 w-5" fill={star <= revRating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Title (optional)</label>
                    <input
                      type="text"
                      value={revTitle}
                      onChange={(e) => setRevTitle(e.target.value)}
                      maxLength={140}
                      className="mt-1 min-h-[40px] w-full border border-white/15 bg-[#0B1C14] px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#9FB0A6]">Your Review</label>
                    <textarea
                      required
                      rows={4}
                      value={revComment}
                      onChange={(e) => setRevComment(e.target.value)}
                      maxLength={1500}
                      className="mt-1 w-full border border-white/15 bg-[#0B1C14] p-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={revSubmitting}
                    className="w-full bg-[#F5F0E6] py-2.5 text-sm font-medium text-[#07120D] hover:bg-[#D6B97D] disabled:opacity-60"
                  >
                    {revSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-white/[0.09] pt-14">
            <Reveal>
              <h2 className="font-serif text-3xl font-semibold text-[#F5F0E6]">Related Products</h2>
              <p className="mt-1.5 text-sm text-[#9FB0A6]">
                More selections from the TJ HERBS catalogue to pair with your choice.
              </p>
            </Reveal>
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((item, idx) => (
                <Reveal key={item.id} delay={idx * 0.06}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed Products */}
        {recentlyViewedProducts.length > 0 && (
          <section className="mt-16 border-t border-white/[0.09] pt-14">
            <Reveal>
              <h2 className="font-serif text-2xl font-semibold text-[#F5F0E6]">Recently Viewed</h2>
            </Reveal>
            <div className="mt-7 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {recentlyViewedProducts.map((item, idx) => (
                <Reveal key={item.id} delay={idx * 0.06}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Fullscreen Image Zoom Modal */}
      {zoomOpen && galleryImages[selectedImageIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="max-h-[88vh] max-w-4xl overflow-hidden bg-[#07120D]" onClick={(e) => e.stopPropagation()}>
            <SmartImage
              src={galleryImages[selectedImageIndex]}
              alt={product.name}
              className="max-h-[88vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};

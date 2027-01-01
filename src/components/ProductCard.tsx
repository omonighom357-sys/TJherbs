import React, { useState } from 'react';
import { Check, Eye, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getDiscountPercent, getProductPriceRange } from '../lib/format';
import { CATEGORY_META, type Product } from '../types/store';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigate, addToCart, wishlistIds, toggleWishlist, setCartOpen, openQuickView } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  const priceInfo = getProductPriceRange(product);
  const inWishlist = wishlistIds.includes(product.id);
  const inStock = product.totalStock > 0;
  const firstAvailableVar =
    product.variations.find((v) => v.stock > 0) || product.variations[0] || undefined;

  const basePrice = firstAvailableVar ? firstAvailableVar.price : product.price;
  const baseCompare = firstAvailableVar ? firstAvailableVar.compareAtPrice : product.compareAtPrice;
  const maxDiscount = product.variations.length
    ? Math.max(0, ...product.variations.map((v) => getDiscountPercent(v.price, v.compareAtPrice)))
    : getDiscountPercent(basePrice, baseCompare);

  const secondaryImage = product.images[1] && product.images[1] !== product.images[0] ? product.images[1] : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = addToCart(product, firstAvailableVar, 1);
    if (ok) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1200);
      setCartOpen(true);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden border border-white/[0.09] bg-[#0B1C14] transition-all duration-500 ease-out hover:-translate-y-1 hover:border-[#D6B97D]/45 hover:shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      {/* Square un-tinted editorial product frame — lets photography glow against obsidian */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => navigate({ page: 'product', productId: product.id })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate({ page: 'product', productId: product.id });
          }
        }}
        className="relative aspect-square w-full cursor-pointer overflow-hidden bg-[#12261C]"
      >
        <SmartImage
          src={product.images[0]}
          alt={product.name}
          fallbackTitle={product.name}
          className={`h-full w-full object-cover transition-all duration-700 ease-out ${
            secondaryImage ? 'group-hover:scale-[1.03] group-hover:opacity-0' : 'group-hover:scale-[1.05]'
          }`}
        />
        {secondaryImage && (
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100">
            <SmartImage
              src={secondaryImage}
              alt={`${product.name} alternate view`}
              className="h-full w-full scale-[1.03] object-cover transition-transform duration-700 group-hover:scale-100"
            />
          </div>
        )}

        {/* Translucent circular wishlist button (SIDERAL-inspired) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-[#F5F0E6] backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-[#D6B97D] hover:text-[#D6B97D]"
        >
          <Heart className="h-3.5 w-3.5" strokeWidth={1.6} fill={inWishlist ? 'currentColor' : 'none'} />
        </button>

        {/* Quiet frosted Quick View bar on hover */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openQuickView(product);
          }}
          className="absolute inset-x-3 bottom-3 z-10 flex min-h-[34px] translate-y-2 items-center justify-center gap-1.5 border border-white/20 bg-[#07120D]/80 px-3 text-[10px] font-medium tracking-[0.18em] uppercase text-[#F5F0E6] opacity-0 backdrop-blur-md transition-all duration-300 ease-out hover:border-[#D6B97D] hover:text-[#D6B97D] group-hover:translate-y-0 group-hover:opacity-100"
          aria-label={`Quick view ${product.name}`}
        >
          <Eye className="h-3 w-3" strokeWidth={1.6} />
          Quick View
        </button>
      </div>

      {/* Minimal obsidian editorial metadata block */}
      <div className="flex flex-1 flex-col border-t border-white/[0.07] p-5">
        <div className="flex items-center justify-between gap-2 text-[10px] tracking-[0.18em] uppercase text-[#9FB0A6]">
          <span className="truncate">{CATEGORY_META[product.category].shortLabel}</span>
          {maxDiscount > 0 ? (
            <span className="shrink-0 text-[#D6B97D]">-{maxDiscount}%</span>
          ) : product.isSuggested && product.reviewStatus === 'pending_review' ? (
            <span className="shrink-0 text-[#D6B97D]/90">Proposed</span>
          ) : !inStock ? (
            <span className="shrink-0 text-[#9FB0A6]/70">Sold out</span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => navigate({ page: 'product', productId: product.id })}
          className="mt-2 text-left font-serif text-[21px] font-medium leading-snug text-[#F5F0E6] transition-colors hover:text-[#D6B97D]"
        >
          {product.name}
        </button>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#9FB0A6]">
          {product.shortDescription || product.description}
        </p>

        {/* Bottom row: Left price · Right bordered ADD TO BAG (SIDERAL signature) */}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4 mt-5">
          <div className="min-w-0">
            <span className="tabular-nums block text-sm font-medium text-[#F5F0E6]">
              {priceInfo.display}
            </span>
            {product.variations.length > 0 && (
              <span className="block truncate text-[10px] text-[#9FB0A6]/80">
                {product.variations.length} sizes available
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={handleQuickAdd}
            className={`inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 border px-3.5 text-[10px] font-medium tracking-[0.16em] uppercase transition-colors duration-200 whitespace-nowrap ${
              justAdded
                ? 'border-[#D6B97D] bg-[#D6B97D] text-[#07120D]'
                : 'border-white/25 bg-transparent text-[#F5F0E6] hover:border-[#D6B97D] hover:bg-[#D6B97D] hover:text-[#07120D] disabled:cursor-not-allowed disabled:border-white/10 disabled:text-[#9FB0A6]/50'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3 w-3" strokeWidth={2} />
                Added
              </>
            ) : inStock ? (
              'Add to bag'
            ) : (
              'Sold out'
            )}
          </button>
        </div>
      </div>
    </article>
  );
};

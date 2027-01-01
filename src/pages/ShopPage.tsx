import React, { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { getProductPriceRange } from '../lib/format';
import { CATEGORY_META, type ProductCategory } from '../types/store';

interface ShopPageProps {
  initialCategory?: ProductCategory | 'all';
  initialCollection?: 'featured' | 'bestsellers' | 'new' | 'offers';
  initialSearch?: string;
}

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export const ShopPage: React.FC<ShopPageProps> = ({
  initialCategory = 'all',
  initialCollection,
  initialSearch = '',
}) => {
  const { products, productsLoading, navigate, isAdmin } = useStore();
  const [category, setCategory] = useState<ProductCategory | 'all'>(initialCategory);
  const [collection, setCollection] = useState<'featured' | 'bestsellers' | 'new' | 'offers' | 'all'>(
    initialCollection || 'all',
  );
  const [subcategory, setSubcategory] = useState<string>('all');
  const [search, setSearch] = useState(initialSearch);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setCategory(initialCategory);
    setSubcategory('all');
  }, [initialCategory]);

  useEffect(() => {
    setCollection(initialCollection || 'all');
  }, [initialCollection]);

  useEffect(() => {
    setSearch(initialSearch || '');
  }, [initialSearch]);

  const subcategories = useMemo(() => {
    if (category === 'all') return [];
    const fromMeta = CATEGORY_META[category].subcategories;
    const fromProducts = products
      .filter((p) => p.category === category && p.subcategory)
      .map((p) => p.subcategory as string);
    return Array.from(new Set([...fromMeta, ...fromProducts]));
  }, [category, products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priceCap = maxPrice.trim() ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (collection === 'featured' && !p.featured) return false;
      if (collection === 'bestsellers' && !p.bestSeller) return false;
      if (collection === 'new' && !p.newArrival) return false;
      if (collection === 'offers' && !p.specialOffer) return false;
      if (subcategory !== 'all' && (p.subcategory || '').toLowerCase() !== subcategory.toLowerCase()) {
        return false;
      }
      if (inStockOnly && p.totalStock <= 0) return false;
      const range = getProductPriceRange(p);
      if (priceCap !== null && Number.isFinite(priceCap) && range.min > priceCap) return false;
      if (q) {
        const hay = `${p.name} ${p.brand || ''} ${p.subcategory || ''} ${p.description} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'price_asc') return getProductPriceRange(a).min - getProductPriceRange(b).min;
      if (sortBy === 'price_desc') return getProductPriceRange(b).min - getProductPriceRange(a).min;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return 0;
    });
    return sorted;
  }, [category, collection, inStockOnly, maxPrice, products, search, sortBy, subcategory]);

  const heading =
    category !== 'all'
      ? CATEGORY_META[category].label
      : collection === 'featured'
        ? 'Featured Products'
        : collection === 'bestsellers'
          ? 'Best Sellers'
          : collection === 'new'
            ? 'New Arrivals'
            : collection === 'offers'
              ? 'Special Offers'
              : 'Our Products';

  const subheading =
    category !== 'all'
      ? CATEGORY_META[category].description
      : 'Crafted for daily wellness and elegance. Browse herbal preparations, skincare rituals, and fine fragrances.';

  const resetFilters = () => {
    setCategory('all');
    setCollection('all');
    setSubcategory('all');
    setSearch('');
    setInStockOnly(false);
    setMaxPrice('');
    setSortBy('newest');
    navigate({ page: 'shop', category: 'all' });
  };

  return (
    <div className="min-h-[75vh] bg-[radial-gradient(ellipse_at_top,rgba(22,56,40,0.4)_0%,rgba(7,18,13,1)_52%)] text-[#F5F0E6]">
      <div className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <p className="text-[10px] font-medium tracking-[0.28em] uppercase text-[#D6B97D]">
            THE COLLECTION
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium text-[#F5F0E6] sm:text-5xl">{heading}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#9FB0A6]">{subheading}</p>

          {/* Minimal bordered tabs (SIDERAL signature) */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-2.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'herbal_medicine', label: 'Herbal' },
                { id: 'beauty_skincare', label: 'Beauty' },
                { id: 'perfumes_fragrances', label: 'Perfumes' },
              ] as { id: ProductCategory | 'all'; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id);
                  setSubcategory('all');
                  navigate({ page: 'shop', category: tab.id });
                }}
                className={`min-h-[36px] border px-5 text-[10px] font-medium tracking-[0.2em] uppercase transition-colors whitespace-nowrap ${
                  category === tab.id
                    ? 'border-[#D6B97D] bg-[#D6B97D]/10 text-[#F5F0E6]'
                    : 'border-white/15 bg-transparent text-[#9FB0A6] hover:border-white/40 hover:text-[#F5F0E6]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB0A6]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, category, or SKU..."
              className="min-h-[42px] w-full border border-white/15 bg-white/[0.03] pl-10 pr-4 text-sm text-[#F5F0E6] placeholder:text-[#9FB0A6]/60 focus:border-[#D6B97D] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className="flex min-h-[42px] items-center gap-2 border border-white/15 bg-white/[0.03] px-4 text-xs font-medium text-[#F5F0E6] hover:border-[#D6B97D]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#D6B97D]" />
              Filters
            </button>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="min-h-[42px] border border-white/15 bg-[#0B1C14] px-3 text-xs font-medium text-[#F5F0E6] focus:border-[#D6B97D] focus:outline-none"
            >
              <option value="newest">Sort: Newest arrivals</option>
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>

            <span className="tabular-nums text-xs text-[#9FB0A6]">
              {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>

        {/* Expandable Filter Panel */}
        {filtersOpen && (
          <div className="grid gap-5 border-b border-white/[0.08] bg-[#0B1C14] px-5 py-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#D6B97D]">
                Collection
              </label>
              <select
                value={collection}
                onChange={(e) => setCollection(e.target.value as typeof collection)}
                className="mt-1.5 min-h-[40px] w-full border border-white/15 bg-[#07120D] px-3 text-sm text-[#F5F0E6]"
              >
                <option value="all">All Collections</option>
                <option value="featured">Featured Products</option>
                <option value="bestsellers">Best Sellers</option>
                <option value="new">New Arrivals</option>
                <option value="offers">Special Offers</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#D6B97D]">
                Subcategory
              </label>
              <select
                value={subcategory}
                disabled={category === 'all'}
                onChange={(e) => setSubcategory(e.target.value)}
                className="mt-1.5 min-h-[40px] w-full border border-white/15 bg-[#07120D] px-3 text-sm text-[#F5F0E6] disabled:opacity-45"
              >
                <option value="all">{category === 'all' ? 'Select a category first' : 'All subcategories'}</option>
                {subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-[#D6B97D]">
                Maximum Price (₦)
              </label>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="No limit"
                className="mt-1.5 min-h-[40px] w-full border border-white/15 bg-[#07120D] px-3 text-sm text-[#F5F0E6] tabular-nums"
              />
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-sm text-[#F5F0E6]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#D6B97D]"
                />
                In-stock items only
              </label>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex w-fit items-center gap-1 text-xs font-medium text-[#D6B97D] hover:text-[#F5F0E6]"
              >
                <X className="h-3.5 w-3.5" />
                Reset all filters
              </button>
            </div>
          </div>
        )}

        {/* 4-Column Luxury Obsidian Product Grid */}
        {productsLoading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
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
        ) : filtered.length === 0 ? (
          <div className="mt-12 border border-white/[0.09] bg-[#0B1C14] px-6 py-16 text-center">
            <h2 className="font-serif text-2xl font-medium text-[#F5F0E6]">
              {products.length === 0 ? 'No products published yet' : 'No matching products found'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#9FB0A6]">
              {products.length === 0
                ? 'Once TJ HERBS adds products in the Admin Dashboard, they will appear automatically across categories, search, and filters.'
                : 'Try adjusting your search keywords, category, or price filter.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {products.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full bg-[#F5F0E6] px-6 py-2.5 text-xs font-semibold tracking-[0.12em] uppercase text-[#07120D] hover:bg-[#D6B97D]"
                >
                  Clear Filters
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate({ page: 'admin', tab: 'products' })}
                  className="rounded-full border border-white/25 px-6 py-2.5 text-xs font-medium tracking-[0.12em] uppercase text-[#F5F0E6] hover:border-[#D6B97D] hover:text-[#D6B97D]"
                >
                  Open Admin Manager
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

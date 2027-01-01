import React, { useState } from 'react';
import { ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { SmartImage } from '../SmartImage';
import { useStore } from '../../context/StoreContext';
import { compressImageToDataUrl, generateDocId } from '../../lib/format';
import { createProduct, updateProduct, uploadProductMedia } from '../../lib/storeService';
import {
  CATEGORY_META,
  type Product,
  type ProductCategory,
  type ProductSpec,
  type ProductStatus,
  type ProductVariation,
} from '../../types/store';

interface ProductEditorModalProps {
  existing?: Product | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({ existing, onClose, onSaved }) => {
  const { toast } = useStore();
  const [name, setName] = useState(existing?.name || '');
  const [category, setCategory] = useState<ProductCategory>(existing?.category || 'herbal_medicine');
  const [subcategory, setSubcategory] = useState(existing?.subcategory || '');
  const [brand, setBrand] = useState(existing?.brand || '');
  const [sku, setSku] = useState(existing?.sku || '');
  const [status, setStatus] = useState<ProductStatus>(existing?.status || 'published');
  const [shortDescription, setShortDescription] = useState(existing?.shortDescription || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [price, setPrice] = useState(String(existing?.price ?? ''));
  const [compareAtPrice, setCompareAtPrice] = useState(
    existing?.compareAtPrice !== undefined ? String(existing.compareAtPrice) : '',
  );
  const [totalStock, setTotalStock] = useState(String(existing?.totalStock ?? '0'));

  const [featured, setFeatured] = useState(existing?.featured ?? false);
  const [bestSeller, setBestSeller] = useState(existing?.bestSeller ?? false);
  const [newArrival, setNewArrival] = useState(existing?.newArrival ?? true);
  const [specialOffer, setSpecialOffer] = useState(existing?.specialOffer ?? false);
  const [isDemo, setIsDemo] = useState(existing?.isDemo ?? false);

  const [images, setImages] = useState<string[]>(existing?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  const [variations, setVariations] = useState<ProductVariation[]>(existing?.variations || []);
  const [specifications, setSpecifications] = useState<ProductSpec[]>(existing?.specifications || []);

  const [ingredients, setIngredients] = useState(existing?.ingredients || '');
  const [usageDirections, setUsageDirections] = useState(existing?.usageDirections || '');
  const [warnings, setWarnings] = useState(existing?.warnings || '');
  const [regulatoryInfo, setRegulatoryInfo] = useState(existing?.regulatoryInfo || '');
  const [researchSource, setResearchSource] = useState(existing?.researchSource || '');
  const [saving, setSaving] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (images.length + files.length > 10) {
      toast('Maximum of 10 images per product.', 'error');
      return;
    }
    setUploadingImage(true);
    try {
      const added: string[] = [];
      for (const file of files) {
        const { dataUrl, mimeType } = await compressImageToDataUrl(file);
        const ref = await uploadProductMedia(dataUrl, mimeType, name || file.name, existing?.id);
        added.push(ref);
      }
      setImages((prev) => [...prev, ...added].slice(0, 10));
      toast(`Uploaded ${added.length} image${added.length > 1 ? 's' : ''}.`, 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (!url.startsWith('https://') && !url.startsWith('http://') && !url.startsWith('/')) {
      toast('Enter a valid https:// or relative image path.', 'error');
      return;
    }
    if (images.length >= 10) {
      toast('Maximum of 10 images per product.', 'error');
      return;
    }
    setImages((prev) => [...prev, url]);
    setImageUrlInput('');
  };

  const addVariation = () => {
    if (variations.length >= 20) {
      toast('Maximum of 20 variations per product.', 'error');
      return;
    }
    setVariations((prev) => [
      ...prev,
      {
        id: generateDocId('var'),
        sizeName: '',
        measurement: '',
        price: 0,
        stock: 0,
        sku: sku ? `${sku}-${prev.length + 1}` : '',
        imageUrl: '',
      },
    ]);
  };

  const updateVariation = (idx: number, patch: Partial<ProductVariation>) => {
    setVariations((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const addSpec = () => {
    if (specifications.length >= 12) return;
    setSpecifications((prev) => [...prev, { label: '', value: '' }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || description.trim().length < 1) {
      toast('Product name and description are required.', 'error');
      return;
    }
    if (variations.some((v) => !v.sizeName.trim())) {
      toast('Please fill in a size name for every variation row.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payloadBase = {
        name: name.trim(),
        category,
        subcategory: subcategory.trim() || undefined,
        brand: brand.trim() || undefined,
        sku: sku.trim() || `TJH-${Date.now().toString().slice(-5)}`,
        status,
        shortDescription: shortDescription.trim() || undefined,
        description: description.trim(),
        price: Math.max(0, Number(price) || 0),
        compareAtPrice: compareAtPrice.trim() ? Math.max(0, Number(compareAtPrice)) : undefined,
        totalStock: Math.max(0, Math.floor(Number(totalStock) || 0)),
        featured,
        bestSeller,
        newArrival,
        specialOffer,
        isDemo,
        isSuggested: Boolean(existing?.isSuggested),
        reviewStatus: existing?.isSuggested
          ? status === 'archived'
            ? 'rejected'
            : 'approved'
          : existing?.reviewStatus,
        researchSource: researchSource.trim() || undefined,
        images,
        variations,
        ingredients: ingredients.trim() || undefined,
        usageDirections: usageDirections.trim() || undefined,
        warnings: warnings.trim() || undefined,
        regulatoryInfo: regulatoryInfo.trim() || undefined,
        specifications: specifications.filter((s) => s.label.trim() && s.value.trim()),
      };

      if (existing) {
        await updateProduct({ ...existing, ...payloadBase });
        toast(existing.isSuggested ? 'Suggestion reviewed and saved.' : 'Product updated successfully.', 'success');
      } else {
        await createProduct(payloadBase);
        toast('Product created successfully.', 'success');
      }
      await onSaved();
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col bg-[#FBF9F4] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4DDD0] bg-[#143225] px-6 py-4 text-[#FBF9F4]">
          <h2 className="font-serif text-2xl font-semibold">
            {existing ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close editor" className="p-1 hover:text-[#E5CFA0]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
          {/* Core Info */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Product Name *</label>
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
              >
                {Object.entries(CATEGORY_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Subcategory</label>
              <input
                list="subcat-list"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                placeholder="e.g. Serums, Men's Perfumes"
                className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
              />
              <datalist id="subcat-list">
                {CATEGORY_META[category].subcategories.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#143225]">Brand</label>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#143225]">SKU</label>
                <input
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Short Summary</label>
              <input
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                maxLength={320}
                className="mt-1 min-h-[42px] w-full border border-[#D8CFC0] bg-white px-3 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#143225]">Full Description *</label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={5000}
                className="mt-1 w-full border border-[#D8CFC0] bg-white p-3 text-sm"
              />
            </div>
          </div>

          {/* Collection Flags */}
          <div className="flex flex-wrap gap-5 border-y border-[#E4DDD0] py-4 text-xs font-medium text-[#1B1E1B]">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-[#143225]" />
              Featured
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={bestSeller} onChange={(e) => setBestSeller(e.target.checked)} className="accent-[#143225]" />
              Best Seller
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={newArrival} onChange={(e) => setNewArrival(e.target.checked)} className="accent-[#143225]" />
              New Arrival
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={specialOffer} onChange={(e) => setSpecialOffer(e.target.checked)} className="accent-[#143225]" />
              Special Offer
            </label>
            <label className="flex items-center gap-2 text-[#8E7039]">
              <input type="checkbox" checked={isDemo} onChange={(e) => setIsDemo(e.target.checked)} className="accent-[#8E7039]" />
              Mark as Temporary Demo
            </label>
          </div>

          {/* Images */}
          <section>
            <h3 className="font-serif text-xl font-semibold text-[#143225]">Product Images ({images.length}/10)</h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 bg-[#143225] px-4 py-2 text-xs font-medium text-[#FBF9F4] hover:bg-[#1E4735]">
                <Upload className="h-3.5 w-3.5" />
                {uploadingImage ? 'Uploading...' : 'Upload Photos'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploadingImage}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              <div className="flex flex-1 min-w-[240px] gap-2">
                <input
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="min-h-[36px] flex-1 border border-[#D8CFC0] bg-white px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="inline-flex items-center gap-1 border border-[#143225] px-3 text-xs font-medium text-[#143225]"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
                {images.map((img, idx) => (
                  <div key={`${img}_${idx}`} className="group relative aspect-square overflow-hidden border border-[#E4DDD0] bg-white">
                    <SmartImage src={img} alt={`Preview ${idx + 1}`} />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove image"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Base Pricing OR Variations */}
          <section className="space-y-4 border-t border-[#E4DDD0] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#143225]">
                  Custom Size &amp; Packaging Variations
                </h3>
                <p className="text-xs text-[#525C55]">
                  Add custom sizes (e.g. Small 100ml, Medium 250ml, 50ml Bottle) with independent prices and stock.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariation}
                className="inline-flex items-center gap-1.5 border border-[#143225] px-3.5 py-2 text-xs font-medium text-[#143225] hover:bg-[#F3EFE6]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Size Option
              </button>
            </div>

            {variations.length === 0 ? (
              <div className="grid gap-4 bg-[#F3EFE6]/60 p-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#143225]">Price (₦) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#143225]">Compare-at Price (₦)</label>
                  <input
                    type="number"
                    min={0}
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#143225]">Available Stock *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={totalStock}
                    onChange={(e) => setTotalStock(e.target.value)}
                    className="mt-1 min-h-[40px] w-full border border-[#D8CFC0] bg-white px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {variations.map((v, idx) => (
                  <div key={v.id} className="grid gap-2 border border-[#D8CFC0] bg-white p-3 sm:grid-cols-12">
                    <input
                      required
                      placeholder="Size name (e.g. Small)"
                      value={v.sizeName}
                      onChange={(e) => updateVariation(idx, { sizeName: e.target.value })}
                      className="min-h-[38px] border border-[#D8CFC0] px-2.5 text-xs sm:col-span-2"
                    />
                    <input
                      placeholder="Measure (e.g. 250ml)"
                      value={v.measurement}
                      onChange={(e) => updateVariation(idx, { measurement: e.target.value })}
                      className="min-h-[38px] border border-[#D8CFC0] px-2.5 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder="Price (₦)"
                      value={v.price}
                      onChange={(e) => updateVariation(idx, { price: Number(e.target.value) })}
                      className="min-h-[38px] border border-[#D8CFC0] px-2.5 text-xs tabular-nums sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Was (₦)"
                      value={v.compareAtPrice ?? ''}
                      onChange={(e) =>
                        updateVariation(idx, {
                          compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="min-h-[38px] border border-[#D8CFC0] px-2.5 text-xs tabular-nums sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) => updateVariation(idx, { stock: Number(e.target.value) })}
                      className="min-h-[38px] border border-[#D8CFC0] px-2.5 text-xs tabular-nums sm:col-span-1"
                    />
                    <input
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) => updateVariation(idx, { sku: e.target.value })}
                      className="min-h-[38px] border border-[#D8CFC0] px-2.5 text-xs sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => setVariations((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove variation"
                      className="flex items-center justify-center text-[#525C55] hover:text-red-700 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Specifications, Ingredients, Directions, Warnings, Regulatory */}
          <section className="space-y-4 border-t border-[#E4DDD0] pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#143225]">Details &amp; Compliance Fields</h3>
              <button
                type="button"
                onClick={addSpec}
                className="text-xs font-medium text-[#143225] underline"
              >
                + Add specification row
              </button>
            </div>
            {specifications.length > 0 && (
              <div className="space-y-2">
                {specifications.map((spec, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      placeholder="Label"
                      value={spec.label}
                      onChange={(e) =>
                        setSpecifications((prev) => prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)))
                      }
                      className="min-h-[38px] flex-1 border border-[#D8CFC0] bg-white px-3 text-xs"
                    />
                    <input
                      placeholder="Value"
                      value={spec.value}
                      onChange={(e) =>
                        setSpecifications((prev) => prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)))
                      }
                      className="min-h-[38px] flex-1 border border-[#D8CFC0] bg-white px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setSpecifications((prev) => prev.filter((_, i) => i !== idx))}
                      className="px-2 text-[#525C55] hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Ingredients (optional)</label>
                <textarea
                  rows={3}
                  value={ingredients}
                  onChange={(e) => setIngredients(e.target.value)}
                  className="mt-1 w-full border border-[#D8CFC0] bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Usage Directions (optional)</label>
                <textarea
                  rows={3}
                  value={usageDirections}
                  onChange={(e) => setUsageDirections(e.target.value)}
                  className="mt-1 w-full border border-[#D8CFC0] bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Warnings / Precautions</label>
                <textarea
                  rows={2}
                  value={warnings}
                  onChange={(e) => setWarnings(e.target.value)}
                  className="mt-1 w-full border border-[#D8CFC0] bg-white p-2.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#143225]">Regulatory Info (e.g. verified ID)</label>
                <textarea
                  rows={2}
                  value={regulatoryInfo}
                  onChange={(e) => setRegulatoryInfo(e.target.value)}
                  className="mt-1 w-full border border-[#D8CFC0] bg-white p-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#143225]">
                  Price Research Benchmark / Source (internal note)
                </label>
                <input
                  value={researchSource}
                  onChange={(e) => setResearchSource(e.target.value)}
                  placeholder="Optional market pricing reference"
                  className="mt-1 min-h-[38px] w-full border border-[#D8CFC0] bg-white px-3 text-xs"
                />
              </div>
            </div>
          </section>

          <div className="sticky bottom-0 flex justify-end gap-3 border-t border-[#E4DDD0] bg-[#FBF9F4] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="border border-[#D8CFC0] px-5 py-2.5 text-sm font-medium text-[#525C55] hover:border-[#143225]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-[#143225] px-7 py-2.5 text-sm font-medium text-[#FBF9F4] hover:bg-[#1E4735] disabled:opacity-60"
            >
              {saving ? 'Saving...' : existing ? 'Update Product' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

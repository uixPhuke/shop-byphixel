'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { cloudinaryImageUrl } from '@/lib/cloudinary-url';
import { minorToMajorString } from '@/modules/pricing/money';

type EditorMarket = { id: string; code: string; name: string; currency: string };
type EditorPrice = { marketId: string; price: string; compareAtPrice: string };
type EditorVariant = { id?: string; sku: string; title: string; optionValuesText: string; weightGrams: string; prices: EditorPrice[] };
type EditorProduct = {
  id: string;
  title: string;
  slug: string;
  description: string;
  productType: 'apparel' | 'poster' | 'accessory' | 'digital';
  status: 'draft' | 'active' | 'archived';
  seoTitle: string | null;
  seoDescription: string | null;
  categories: string[];
  variants: Array<{
    id: string;
    sku: string;
    title: string;
    optionValues: Record<string, string>;
    weightGrams: number | null;
    prices: Array<{ marketId: string; priceMinor: number; compareAtPriceMinor: number | null }>;
  }>;
  media: Array<{ id: string; publicId: string; altText: string; role: string }>;
};

function emptyVariant(markets: EditorMarket[]): EditorVariant {
  return { sku: '', title: 'Default', optionValuesText: '{}', weightGrams: '', prices: markets.map((market) => ({ marketId: market.id, price: '', compareAtPrice: '' })) };
}

export function ProductEditor({ product, markets }: { product: EditorProduct | null; markets: EditorMarket[] }) {
  const [variants, setVariants] = useState<EditorVariant[]>(product?.variants.map((variant) => ({
    id: variant.id,
    sku: variant.sku,
    title: variant.title,
    optionValuesText: JSON.stringify(variant.optionValues, null, 2),
    weightGrams: variant.weightGrams === null ? '' : String(variant.weightGrams),
    prices: markets.map((market) => {
      const price = variant.prices.find((item) => item.marketId === market.id);
      return { marketId: market.id, price: price ? minorToMajorString(price.priceMinor, market.currency) : '', compareAtPrice: price?.compareAtPriceMinor === null || !price ? '' : minorToMajorString(price.compareAtPriceMinor, market.currency) };
    }),
  })) ?? [emptyVariant(markets)]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [media, setMedia] = useState(product?.media ?? []);

  function updateVariant(index: number, changes: Partial<EditorVariant>) {
    setVariants((current) => current.map((variant, variantIndex) => variantIndex === index ? { ...variant, ...changes } : variant));
  }

  function updatePrice(variantIndex: number, marketId: string, key: 'price' | 'compareAtPrice', value: string) {
    setVariants((current) => current.map((variant, index) => index !== variantIndex ? variant : {
      ...variant,
      prices: variant.prices.map((price) => price.marketId === marketId ? { ...price, [key]: value } : price),
    }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const form = new FormData(event.currentTarget);
    try {
      const normalizedVariants = variants.map((variant) => {
        let optionValues: Record<string, string>;
        try { optionValues = JSON.parse(variant.optionValuesText) as Record<string, string>; } catch { throw new Error(`Options for ${variant.title || variant.sku || 'a variant'} must be valid JSON.`); }
        return {
          ...(variant.id ? { id: variant.id } : {}),
          sku: variant.sku,
          title: variant.title,
          optionValues,
          weightGrams: variant.weightGrams ? Number(variant.weightGrams) : null,
          prices: variant.prices.filter((price) => price.price !== '').map((price) => price),
        };
      });
      const payload = {
        title: String(form.get('title') ?? ''),
        slug: String(form.get('slug') ?? ''),
        description: String(form.get('description') ?? ''),
        productType: String(form.get('productType') ?? 'apparel'),
        status: String(form.get('status') ?? 'draft'),
        seoTitle: String(form.get('seoTitle') ?? ''),
        seoDescription: String(form.get('seoDescription') ?? ''),
        categories: String(form.get('categories') ?? '').split(',').map((name) => name.trim()).filter(Boolean),
        variants: normalizedVariants,
      };
      const response = await fetch(product ? `/api/admin/products/${product.id}` : '/api/admin/products', {
        method: product ? 'PATCH' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string; editorUrl?: string };
      if (!response.ok) throw new Error(result.error ?? 'Product could not be saved.');
      if (!product && result.editorUrl) {
        window.location.assign(result.editorUrl);
        return;
      }
      setNotice('Product saved.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Product could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || !product) return;
    if (!file.type.startsWith('image/') || file.size > 20 * 1024 * 1024) {
      setError('Choose an image file smaller than 20 MB.');
      return;
    }
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const signatureResponse = await fetch(`/api/admin/products/${product.id}/media-signature`, { method: 'POST' });
      const signature = await signatureResponse.json() as { error?: string; cloudName?: string; apiKey?: string; timestamp?: number; folder?: string; publicId?: string; signature?: string };
      if (!signatureResponse.ok || !signature.cloudName || !signature.publicId || !signature.folder || !signature.signature || !signature.apiKey || !signature.timestamp) throw new Error(signature.error ?? 'Image upload is not configured.');
      const uploadData = new FormData();
      uploadData.set('file', file);
      uploadData.set('api_key', signature.apiKey);
      uploadData.set('timestamp', String(signature.timestamp));
      uploadData.set('folder', signature.folder);
      uploadData.set('public_id', signature.publicId);
      uploadData.set('signature', signature.signature);
      const cloudinaryResponse = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(signature.cloudName)}/image/upload`, { method: 'POST', body: uploadData });
      const uploaded = await cloudinaryResponse.json() as { public_id?: string; error?: { message?: string } };
      if (!cloudinaryResponse.ok || !uploaded.public_id) throw new Error(uploaded.error?.message ?? 'Cloudinary upload failed.');
      const altText = window.prompt('Describe this product image for screen readers.', product.title) ?? '';
      if (!altText.trim()) throw new Error('Add alt text before saving the image.');
      const saveResponse = await fetch(`/api/admin/products/${product.id}/media`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ publicId: uploaded.public_id, altText, role: media.length ? 'gallery' : 'hero' }),
      });
      const saved = await saveResponse.json() as { id?: string; publicId?: string; altText?: string; role?: string; error?: string };
      if (!saveResponse.ok || !saved.id || !saved.publicId || !saved.altText || !saved.role) throw new Error(saved.error ?? 'Uploaded image could not be attached to the product.');
      setMedia((current) => [...current, { id: saved.id!, publicId: saved.publicId!, altText: saved.altText!, role: saved.role! }]);
      setNotice('Image uploaded and verified.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      input.value = '';
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-10">
      {error && <p role="alert" className="border border-danger px-4 py-3 text-sm">{error}</p>}
      {notice && <p role="status" className="border border-success px-4 py-3 text-sm">{notice}</p>}
      <section className="grid gap-5 md:grid-cols-2" aria-label="Product details">
        <label className="text-xs text-muted">Product name<input name="title" required maxLength={240} defaultValue={product?.title ?? ''} className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm text-paper" /></label>
        <label className="text-xs text-muted">URL slug<input name="slug" maxLength={180} defaultValue={product?.slug ?? ''} placeholder="generated-from-title" className="mt-2 w-full border border-line bg-surface px-4 py-3 font-mono text-sm text-paper" /></label>
        <label className="text-xs text-muted">Product type<select name="productType" defaultValue={product?.productType ?? 'apparel'} className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm text-paper"><option value="apparel">Apparel</option><option value="poster">Poster / print</option><option value="accessory">Accessory</option><option value="digital">Digital</option></select></label>
        <label className="text-xs text-muted">Status<select name="status" defaultValue={product?.status ?? 'draft'} className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm text-paper"><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label>
        <label className="text-xs text-muted md:col-span-2">Description<textarea name="description" rows={5} maxLength={8000} defaultValue={product?.description ?? ''} className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm leading-6 text-paper" /></label>
        <label className="text-xs text-muted md:col-span-2">Categories, comma separated<input name="categories" defaultValue={product?.categories.join(', ') ?? ''} placeholder="Clothing, Studio objects" className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm text-paper" /></label>
        <label className="text-xs text-muted">SEO title<input name="seoTitle" maxLength={240} defaultValue={product?.seoTitle ?? ''} className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm text-paper" /></label>
        <label className="text-xs text-muted">SEO description<input name="seoDescription" maxLength={320} defaultValue={product?.seoDescription ?? ''} className="mt-2 w-full border border-line bg-surface px-4 py-3 text-sm text-paper" /></label>
      </section>

      <section aria-labelledby="variants-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Market prices</p><h2 id="variants-heading" className="text-xl">Variants</h2></div><button type="button" onClick={() => setVariants((current) => [...current, emptyVariant(markets)])} className="border border-line px-3 py-2 text-xs hover:border-accent hover:text-accent">Add variant</button></div>
        {!markets.length && <p className="mb-4 border border-line px-4 py-3 text-sm text-muted">Create the India market to enter INR prices. Draft market prices remain private until the market is activated.</p>}
        <div className="space-y-5">
          {variants.map((variant, index) => (
            <fieldset key={variant.id ?? index} className="min-w-0 border border-line p-4 md:p-6">
              <legend className="px-2 text-sm">Variant {index + 1}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs text-muted">SKU<input required maxLength={100} value={variant.sku} onChange={(event) => updateVariant(index, { sku: event.target.value })} className="mt-2 w-full border border-line bg-ink px-3 py-3 font-mono text-sm text-paper" /></label>
                <label className="text-xs text-muted">Variant name<input required maxLength={180} value={variant.title} onChange={(event) => updateVariant(index, { title: event.target.value })} className="mt-2 w-full border border-line bg-ink px-3 py-3 text-sm text-paper" /></label>
                <label className="text-xs text-muted">Options as JSON<input value={variant.optionValuesText} onChange={(event) => updateVariant(index, { optionValuesText: event.target.value })} placeholder='{"size":"M","color":"Ink"}' className="mt-2 w-full border border-line bg-ink px-3 py-3 font-mono text-xs text-paper" /></label>
                <label className="text-xs text-muted">Weight in grams<input type="number" min="0" step="1" value={variant.weightGrams} onChange={(event) => updateVariant(index, { weightGrams: event.target.value })} className="mt-2 w-full border border-line bg-ink px-3 py-3 font-mono text-sm text-paper" /></label>
              </div>
              {!!markets.length && <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{markets.map((market) => {
                const price = variant.prices.find((entry) => entry.marketId === market.id);
                const digits = new Intl.NumberFormat('en', { style: 'currency', currency: market.currency }).resolvedOptions().maximumFractionDigits;
                return <div key={market.id} className="border border-line bg-ink p-3"><p className="mb-3 font-mono text-[10px] uppercase text-accent">{market.code} / {market.currency}</p><label className="block text-[10px] text-muted">Price<input type="number" min="0" step={digits === 0 ? '1' : `0.${'0'.repeat(Math.max(0, (digits ?? 2) - 1))}1`} value={price?.price ?? ''} onChange={(event) => updatePrice(index, market.id, 'price', event.target.value)} className="mt-1 w-full border border-line bg-surface px-3 py-2 text-sm text-paper" /></label><label className="mt-3 block text-[10px] text-muted">Compare at<input type="number" min="0" step={digits === 0 ? '1' : `0.${'0'.repeat(Math.max(0, (digits ?? 2) - 1))}1`} value={price?.compareAtPrice ?? ''} onChange={(event) => updatePrice(index, market.id, 'compareAtPrice', event.target.value)} className="mt-1 w-full border border-line bg-surface px-3 py-2 text-sm text-paper" /></label></div>;
              })}</div>}
              {variants.length > 1 && <button type="button" onClick={() => setVariants((current) => current.filter((_, variantIndex) => variantIndex !== index))} className="mt-4 text-xs text-danger underline underline-offset-4">Remove variant</button>}
            </fieldset>
          ))}
        </div>
      </section>

      {product && <section aria-labelledby="media-heading">
        <div className="mb-4"><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Cloudinary</p><h2 id="media-heading" className="text-xl">Product images</h2></div>
        {!!media.length && <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{media.map((item) => {
          const src = cloudinaryImageUrl(item.publicId, 600);
          return src ? <figure key={item.id} className="overflow-hidden border border-line bg-surface"><Image src={src} alt={item.altText} width={600} height={600} className="aspect-square w-full object-cover" /><figcaption className="p-2 font-mono text-[10px] uppercase text-muted">{item.role}</figcaption></figure> : null;
        })}</div>}
        <label className="inline-flex cursor-pointer border border-line px-4 py-3 text-sm hover:border-accent hover:text-accent">{uploading ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" disabled={uploading} onChange={(event) => void uploadImage(event)} className="sr-only" /></label>
        <p className="mt-2 text-xs text-muted">Images are signed on the server, uploaded directly to Cloudinary, and verified before attachment.</p>
      </section>}

      <div className="flex flex-wrap gap-3 border-t border-line pt-5">
        <button disabled={saving || uploading} className="bg-accent px-5 py-3 text-sm font-semibold text-ink disabled:opacity-60">{saving ? 'Saving…' : product ? 'Save product' : 'Create product'}</button>
        <Link href="/admin/products" className="border border-line px-5 py-3 text-sm text-muted hover:text-accent">Cancel</Link>
      </div>
    </form>
  );
}

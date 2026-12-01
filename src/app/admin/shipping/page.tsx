import { ShippingManager } from '@/components/admin/shipping-manager';
import { listShippingAdminData } from '@/modules/admin/operations-repository';

export default async function AdminShippingPage() {
  const data = await listShippingAdminData();
  return <section><div className="mb-8"><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Operations / Markets</p><h1 className="text-3xl md:text-4xl">Shipping, tax & promotions</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Configure country and region shipping rates, estimated tax, free-shipping thresholds, and discount codes. Confirm these values with your tax and fulfilment advisers before activating a market.</p></div><ShippingManager {...data} /></section>;
}

import Link from 'next/link';
import type { Route } from 'next';
import { notFound } from 'next/navigation';
import { getAdminOrder } from '@/modules/admin/operations-repository';
import { formatMoneyMinor } from '@/modules/pricing/money';
import { OrderManager } from '@/components/admin/order-manager';

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();
  const address = order.shippingAddressSnapshot;
  return <section><Link href={'/admin/orders' as Route} className="mb-5 inline-block text-xs text-muted hover:text-accent">← All orders</Link><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Order / {order.marketCodeSnapshot ?? order.currency}</p><h1 className="font-mono text-3xl md:text-4xl">{order.orderNumber}</h1><p className="mt-2 text-sm text-muted">{order.email} · {order.createdAt.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}</p>
    <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]"><div><h2 className="mb-3 text-xl">Items</h2><div className="space-y-2">{order.items.map((item) => <div key={item.id} className="flex justify-between gap-4 border border-line p-4"><div><p className="text-sm">{item.titleSnapshot}</p><p className="mt-1 font-mono text-[10px] text-muted">{item.skuSnapshot} × {item.quantity}</p></div><p className="text-sm">{formatMoneyMinor(item.totalMinor, order.currency)}</p></div>)}</div><div className="mt-4 space-y-2 border-t border-line pt-4 text-xs"><div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatMoneyMinor(order.subtotalMinor, order.currency)}</span></div><div className="flex justify-between"><span className="text-muted">Discount</span><span>−{formatMoneyMinor(order.discountMinor, order.currency)}</span></div><div className="flex justify-between"><span className="text-muted">Shipping</span><span>{formatMoneyMinor(order.shippingMinor, order.currency)}</span></div><div className="flex justify-between"><span className="text-muted">Tax {order.taxInclusive ? '(included)' : ''}</span><span>{formatMoneyMinor(order.taxMinor, order.currency)}</span></div><div className="flex justify-between border-t border-line pt-3 text-sm"><span>Total</span><span>{formatMoneyMinor(order.totalMinor, order.currency)}</span></div></div></div>
      <aside className="space-y-5"><div className="border border-line p-4"><h2 className="mb-3 text-sm">Delivery address</h2><p className="text-xs leading-6 text-muted">{address.name}<br />{address.line1}{address.line2 ? <><br />{address.line2}</> : null}<br />{address.city}, {address.region} {address.postalCode}<br />{address.country}</p></div><div className="border border-line p-4"><p className="text-xs text-muted">Status</p><p className="mt-2 text-sm capitalize">{order.status.replaceAll('_', ' ')} · {order.paymentStatus.replaceAll('_', ' ')}</p>{order.shipment?.trackingNumber && <p className="mt-2 text-xs text-muted">{order.shipment.carrier} · {order.shipment.trackingNumber}</p>}</div></aside></div>
    <OrderManager order={{ id: order.id, status: order.status, paymentStatus: order.paymentStatus, totalMinor: order.totalMinor, currency: order.currency }} />
    {!!order.refunds.length && <div className="mt-8"><h2 className="mb-3 text-lg">Refunds</h2><div className="space-y-2">{order.refunds.map((refund) => <p key={refund.id} className="border border-line px-4 py-3 text-xs">{formatMoneyMinor(refund.amountMinor, refund.currency)} · {refund.status} · {refund.reason}</p>)}</div></div>}
  </section>;
}

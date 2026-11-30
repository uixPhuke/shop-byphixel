import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { discountCodes, inventoryItems, markets, orderEvents, orderItems, orders, payments, productVariants, products, refunds, shippingZones, shipments } from '@/db/schema';

export async function listAdminOrders() {
  if (!process.env.DATABASE_URL) return [];
  return getDb().select({ id: orders.id, orderNumber: orders.orderNumber, email: orders.email, status: orders.status, paymentStatus: orders.paymentStatus, fulfilmentStatus: orders.fulfilmentStatus, totalMinor: orders.totalMinor, currency: orders.currency, createdAt: orders.createdAt })
    .from(orders).orderBy(desc(orders.createdAt)).limit(100);
}

export async function getAdminOrder(id: string) {
  if (!process.env.DATABASE_URL) return null;
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return null;
  const [items, paymentRows, refundRows, eventRows, shipment] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db.select().from(payments).where(eq(payments.orderId, id)),
    db.select().from(refunds).where(eq(refunds.orderId, id)).orderBy(desc(refunds.createdAt)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(desc(orderEvents.createdAt)),
    db.select().from(shipments).where(eq(shipments.orderId, id)).limit(1),
  ]);
  return { ...order, items, payments: paymentRows, refunds: refundRows, events: eventRows, shipment: shipment[0] ?? null };
}

export async function listAdminInventory() {
  if (!process.env.DATABASE_URL) return [];
  return getDb().select({ variantId: productVariants.id, sku: productVariants.sku, variantTitle: productVariants.title, productTitle: products.title, available: inventoryItems.availableQuantity, reserved: inventoryItems.reservedQuantity })
    .from(productVariants).innerJoin(products, eq(products.id, productVariants.productId)).innerJoin(inventoryItems, eq(inventoryItems.variantId, productVariants.id)).orderBy(products.title, productVariants.title).limit(300);
}

export async function listShippingAdminData() {
  if (!process.env.DATABASE_URL) return { markets: [], zones: [], codes: [] };
  const db = getDb();
  const [marketsList, zoneRows, codes] = await Promise.all([
    db.select({ id: markets.id, code: markets.code, name: markets.name, currency: markets.currency, countries: markets.countries }).from(markets).where(eq(markets.status, 'active')).orderBy(markets.name),
    db.select({ id: shippingZones.id, marketName: markets.name, name: shippingZones.name, countries: shippingZones.countries, regionCodes: shippingZones.regionCodes, rateMinor: shippingZones.rateMinor, currency: shippingZones.currency, taxRateBasisPoints: shippingZones.taxRateBasisPoints, taxInclusive: shippingZones.taxInclusive, taxShipping: shippingZones.taxShipping, active: shippingZones.active }).from(shippingZones).innerJoin(markets, eq(markets.id, shippingZones.marketId)).orderBy(markets.name, shippingZones.name),
    db.select({ id: discountCodes.id, code: discountCodes.code, type: discountCodes.type, value: discountCodes.value, currency: discountCodes.currency, active: discountCodes.active, redemptionCount: discountCodes.redemptionCount, maximumRedemptions: discountCodes.maximumRedemptions }).from(discountCodes).orderBy(desc(discountCodes.createdAt)),
  ]);
  return { markets: marketsList, zones: zoneRows, codes };
}

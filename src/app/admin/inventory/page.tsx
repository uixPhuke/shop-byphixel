import { InventoryManager } from '@/components/admin/inventory-manager';
import { listAdminInventory } from '@/modules/admin/operations-repository';

export default async function AdminInventoryPage() {
  const rows = await listAdminInventory();
  return <section><div className="mb-8"><p className="pixel-label mb-2 text-[10px] uppercase text-accent">Operations / Inventory</p><h1 className="text-3xl md:text-4xl">Inventory</h1><p className="mt-2 text-sm text-muted">Stock adjustments are recorded in the movement history and admin audit log.</p></div><InventoryManager rows={rows} /></section>;
}

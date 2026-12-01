import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { requireStaffPage } from '@/modules/admin/access';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaffPage();
  return (
    <main id="main-content" tabIndex={-1} className="admin-workspace min-h-screen bg-ink text-ivory">
      <header className="border-b border-line px-5 py-5 md:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <Link href="/" className="pixel-label text-xs uppercase text-lime">byphixel / commerce</Link>
            <p className="mt-2 text-xs text-muted">Signed in as {staff.email ?? staff.userId}</p>
          </div>
          <nav aria-label="Admin navigation" className="flex flex-wrap gap-2 text-sm">
            <Link href="/admin/products" className="hover:text-lime focus-visible:text-lime">Products</Link>
            <Link href={'/admin/orders' as Route} className="hover:text-lime focus-visible:text-lime">Orders</Link>
            <Link href={'/admin/inventory' as Route} className="hover:text-lime focus-visible:text-lime">Inventory</Link>
            {staff.role === 'admin' && <Link href={'/admin/shipping' as Route} className="hover:text-lime focus-visible:text-lime">Shipping & tax</Link>}
            {staff.role === 'admin' && <Link href="/admin/markets" className="hover:text-lime focus-visible:text-lime">Markets</Link>}
            <Link href="/" className="text-muted hover:text-lime focus-visible:text-lime">Storefront ↗</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-10 md:px-10 md:py-14">{children}</div>
    </main>
  );
}

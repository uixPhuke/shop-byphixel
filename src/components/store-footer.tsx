import Link from 'next/link';

const groups = [
  { label: 'Collection', links: [['Clothing', '/shop?type=apparel'], ['Prints & posters', '/shop?type=poster'], ['Accessories', '/shop?type=accessory']] },
  { label: 'Studio', links: [['About byphixel', '/about'], ['All objects', '/shop']] },
  { label: 'Customer', links: [['Your account', '/account'], ['Shopping bag', '/cart']] },
] as const;

export function StoreFooter() {
  return (
    <footer className="studio-footer">
      <div className="footer-invite">
        <p>Explore<br />the studio.</p>
        <Link href="/shop" className="footer-shop">Shop all objects ↗</Link>
      </div>
      <div className="footer-index">
        <div><Link className="footer-name" href="/">byphixel</Link>
          <p>Independent clothing, prints and objects from the studio.</p></div>
        {groups.map(group => (
          <nav key={group.label} aria-label={`Footer · ${group.label}`}>
            <h2>{group.label}</h2>
            {group.links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
          </nav>
        ))}
      </div>
      <div className="footer-signature" aria-hidden="true" />
      <div className="footer-base"><span>© {new Date().getFullYear()} byphixel studio</span><a href="#main-content">Back to top ↑</a></div>
    </footer>
  );
}

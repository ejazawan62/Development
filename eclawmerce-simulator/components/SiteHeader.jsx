// Header for public pages (Convene, guides, login). Server-safe: no hooks.
export default function SiteHeader({ label, href = '/convene', children = null }) {
  return (
    <header className="top">
      <div className="top-in">
        <a className="brand" href={href} aria-label="eclawmerce home">
          <img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b>{label && <span>{label}</span>}
        </a>
        {children && <nav className="topnav" aria-label="Main">{children}</nav>}
      </div>
    </header>
  );
}

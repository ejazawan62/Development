// Header for public pages (Convene, guides, login). Server-safe: no hooks.
// The logo always goes to "/": the start page for visitors, the simulator for the team.
export default function SiteHeader({ label, href = '/convene', user = null, children = null }) {
  return (
    <header className="top">
      <div className="top-in">
        <a className="brand" href="/" aria-label={user ? 'Back to the simulator' : 'eclawmerce home'}>
          <img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b>{label && <span>{label}</span>}
        </a>
        {(children || user) && (
          <nav className="topnav" aria-label="Main">
            {user ? <><a href="/assessments">Assessments</a><a className="btn-dark" href="/">← Back to simulator</a></> : children}
          </nav>
        )}
      </div>
    </header>
  );
}

// Public start page at "/" for anyone not logged in: the one link for the book QR code, the website, LinkedIn and emails.
// ?src= (book, site, linkedin…) is passed on so Leads and Numbers still show where people came from.
import SiteHeader from './SiteHeader';
import { money } from '@/lib/engine';
import { ASSESSMENT, BRAND, LITE } from '@/lib/packages';

export default function StartPage({ src = '', title }) {
  const q = src ? `?src=${src}` : '';
  const fromBook = src === 'book'; // scanned the QR code in the book: they already have it, so lead with the scorecard
  const cards = [
    {
      key: 'lite', href: `/lite${q}`, cta: 'Score my business',
      h: fromBook ? 'Read the book? Score your business' : 'How AI-ready is your business?',
      p: `Enter your website and get your free AI readiness score in about ${LITE.seconds} seconds. No login.`,
    },
    {
      key: 'book', href: `/book${q}`, cta: 'Get the free book',
      h: `Get ${title}, free`, p: 'The playbook behind the score: which jobs to hand to AI agents, and how to keep humans accountable.',
    },
    {
      key: 'convene', href: '/convene', cta: 'See the offer',
      h: 'Convene members', p: `Claim your ${LITE.pro}: a full AI readiness assessment and strategy session, valued at ${money(ASSESSMENT.value)}.`,
    },
  ];
  const order = fromBook ? ['lite', 'convene', 'book'] : ['lite', 'book', 'convene'];
  return (
    <>
      <SiteHeader>
        <a className="btn-dark" href="/login">Team log in</a>
      </SiteHeader>
      <main className="lp start">
        <section className="hero">
          <p className="eyebrow"><i />{fromBook ? 'Welcome, reader' : 'AI readiness for growing businesses'}</p>
          <h1>{BRAND.taglines[0].split('. ')[0]}. <span className="grad-text">{BRAND.taglines[0].split('. ')[1]}</span></h1>
          <p className="lead">{BRAND.taglines[1]} Start with whichever fits you best.</p>
        </section>
        <section className="startgrid" style={{ paddingTop: 0 }}>
          {order.map((k) => cards.find((c) => c.key === k)).map((c, i) => (
            <a key={c.key} href={c.href} className={'card startcard' + (i === 0 ? ' first' : '')}>
              <div className="ico">{String(i + 1).padStart(2, '0')}</div>
              <h2>{c.h}</h2>
              <p>{c.p}</p>
              <span className={i === 0 ? 'btn go' : 'btn'}>{c.cta} <span aria-hidden="true">→</span></span>
            </a>
          ))}
        </section>
      </main>
    </>
  );
}

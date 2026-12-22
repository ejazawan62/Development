import { getUser } from '@/lib/auth-server';
import BookForm from '@/components/BookForm';
import SiteHeader from '@/components/SiteHeader';
import { cleanSrc } from '@/lib/lite';
import { BOOK, BRAND, LITE, bookPdf, bookTitle } from '@/lib/packages';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => ({
  title: `${bookTitle()}: free download · eclawmerce`,
  description: `Get ${bookTitle()} free. ${BRAND.taglines[0]}`,
});

// Public: the free book. ?src= (e.g. site, linkedin) is kept on the lead so the Leads page shows where they came from.
export default async function BookPage({ searchParams }) {
  const src = cleanSrc((await searchParams)?.src);
  const title = bookTitle();
  return (
    <>
      <SiteHeader user={await getUser()} label="Free book" href="/book">
        <a href="/lite">{LITE.name}</a>
        <a className="btn-dark" href="/login">Log in</a>
      </SiteHeader>
      <main className="lp bookpg">
        <section className="bookhero">
          <div>
            <p className="eyebrow"><i />Free book · instant download</p>
            <h1>{title}</h1>
            <p className="lead">{BRAND.taglines[0]} {BRAND.taglines[1]}</p>
            <ul className="bookpts">{BOOK.points.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <BookForm src={src} hasPdf={!!bookPdf()} />
        </section>
      </main>
    </>
  );
}

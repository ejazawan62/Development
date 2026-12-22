import { getUser } from '@/lib/auth-server';
import SiteHeader from '@/components/SiteHeader';
import { BRAND, assessmentCap } from '@/lib/packages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'How we handle your data · eclawmerce AI assessment' };

export default async function PrivacyAssessmentPage() {
  return (
    <>
      <SiteHeader user={await getUser()} label={`× ${BRAND.partner}`}><a href="/convene">Back to the free assessment</a></SiteHeader>
      <main className="card guide">
        <p className="muted">Free AI assessment for Convene members</p>
        <h2>How we handle your data</h2>
        <p>In plain language, this is what happens to the information you share with us for the assessment.</p>

        <h3>What we collect</h3>
        <ul>
          <li><b>Stage 1 (the form):</b> your name, work email, optional phone number, and what you tell us about your business.</li>
          <li><b>Free Lite Assessment:</b> the website address you scan, your name and email, and when you open your report link, so we know it reached you.</li>
          <li><b>Free book:</b> your name and email, the business name and website if you give them, and when you open your download link.</li>
          <li><b>Stage 2 (optional):</b> if you choose to connect apps, we look at which tools you use, rough volumes (such as emails or invoices per month) and how work moves between them.</li>
        </ul>

        <h3>Read-only, and you stay in control</h3>
        <ul>
          <li>App connections go through a Composio account that <b>you</b> create and own. We never ask for your passwords.</li>
          <li>We ask for read-only access. We do not send, change or delete anything in your apps.</li>
          <li>You can revoke access at any time, in Composio or in the app itself. <a href="/connect">Here is how</a>.</li>
        </ul>

        <h3>How long we keep it</h3>
        <ul>
          <li>We use your information only to prepare your assessment and report.</li>
          <li>We delete it within 30 days, unless you become a client.</li>
          <li>We sign an NDA on request.</li>
        </ul>

        <h3>Healthcare members</h3>
        <p>Please keep patient data out of the assessment. Do not connect systems that hold patient records, and do not include patient details in the form. We only need to understand your workflows, not your patients.</p>

        <h3>Who sees it</h3>
        <p>The eclawmerce and {BRAND.partner} team working on your assessment. We do not sell or share your information with anyone else.</p>

        <p className="muted">The free assessment is open to the first {assessmentCap()} Convene members each quarter. Questions or deletion requests: {BRAND.email}.</p>
      </main>
    </>
  );
}

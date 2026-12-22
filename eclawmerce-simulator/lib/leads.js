// Display helpers for the admin Leads and Numbers pages.
import { LEADS } from './packages';
import { srcLabel } from './lite';

// Where a lead came from, for display and counting.
export const leadSrc = (a) => (a.source === 'convene' ? 'convene' : a.source === 'book' ? 'book-download' : a.contact?.src || 'direct');
export const leadSrcLabel = (a) => (a.source === 'book' && a.contact?.src ? `${srcLabel(leadSrc(a))} · ${srcLabel(a.contact.src)}` : srcLabel(leadSrc(a)));

const who = (email) => String(email || '').split('@')[0] || 'Team';

// One line per activity item, newest first. The lead's creation is always shown, even for leads from before activity was kept.
export function activityLines(a) {
  const lines = (a.activity || []).filter((x) => x.kind !== 'note').map((x) => {
    switch (x.kind) {
      case 'scan': return { at: x.at, text: `Scanned ${x.text || 'their website'}${a.contact?.src ? ` (from ${leadSrcLabel(a)})` : ''}`, dim: true };
      case 'email': return { at: x.at, text: `${a.source === 'book' ? 'Book' : 'Report'} email ${x.text === 'sent' ? 'sent' : 'could not be sent'}` };
      case 'view': return { at: x.at, text: a.source === 'book' ? 'Opened the book' : 'Opened their report' };
      case 'stage': return { at: x.at, text: `${who(x.by)} moved it to ${x.text}` };
      default: return null;
    }
  }).filter(Boolean);
  lines.push({ at: a.createdAt, text: a.source === 'convene' ? `Applied through the Convene page${a.contact?.waitlist ? ' (waiting list)' : ''}`
    : a.source === 'book' ? `Asked for the free book${a.contact?.src ? ` (from ${srcLabel(a.contact.src)})` : ''}` : 'Gave their email and got the full report' });
  return lines.sort((x, y) => new Date(y.at) - new Date(x.at));
}

export const lastActivity = (a) => activityLines(a)[0];

export function ago(at, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(at)) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 14) return d === 1 ? 'yesterday' : `${d} days ago`;
  return new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Start of the chosen range, and of the same-length period before it (for "vs last 30 days").
export function rangeBounds(id, now = new Date()) {
  const r = LEADS.ranges.find((x) => x.id === id) || LEADS.ranges.find((x) => x.id === LEADS.defaultRange);
  if (r.days) {
    const since = new Date(now - r.days * 864e5);
    return { r, since, prev: new Date(now - 2 * r.days * 864e5) };
  }
  if (r.id === 'quarter') {
    const qm = Math.floor(now.getUTCMonth() / 3) * 3;
    return { r, since: new Date(Date.UTC(now.getUTCFullYear(), qm, 1)), prev: null };
  }
  return { r, since: null, prev: null };
}

export const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);

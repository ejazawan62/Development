'use client';

import { useState } from 'react';

// Delete button with a confirmation. After deleting: go to `after` if given, otherwise reload the page.
export default function DeleteAssessment({ id, name, after = '', className = 'btn-danger' }) {
  const [busy, setBusy] = useState(false);
  const del = async () => {
    if (!confirm(`Delete "${name}"?\n\nThis can't be undone, and its client link will stop working.`)) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/assessments/${id}`, { method: 'DELETE' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not delete.');
      if (after) location.href = after; else location.reload();
    } catch (e) {
      alert(e.message);
      setBusy(false);
    }
  };
  return <button type="button" className={className} onClick={del} disabled={busy} aria-label={`Delete ${name}`}>{busy ? 'Deleting…' : 'Delete'}</button>;
}

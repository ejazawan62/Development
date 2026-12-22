// CSV for spreadsheet exports (Excel, Google Sheets). Server-only.
// Cells that start with = + - @ (or a tab / carriage return) get a leading ' so a spreadsheet never runs them as a formula:
// lead details come from public forms.
const cell = (v) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (header, rows) => [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';

// A download response. The BOM makes Excel read accented names correctly.
export function csvResponse(name, header, rows) {
  const day = new Date().toISOString().slice(0, 10);
  return new Response('\uFEFF' + toCsv(header, rows), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${name}-${day}.csv"`,
      'cache-control': 'no-store',
    },
  });
}

export const isoDay = (at) => (at ? new Date(at).toISOString().replace('T', ' ').slice(0, 16) : '');

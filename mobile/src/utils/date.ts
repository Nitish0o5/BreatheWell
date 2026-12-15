// The patient's LOCAL calendar date (YYYY-MM-DD). The server uses its own timezone for "today",
// so writes send this explicitly to avoid wrong-day records for patients in other timezones.
export function localDateString(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

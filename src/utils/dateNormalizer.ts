/**
 * Attempts to parse various date string formats and convert them to strictly DD-MM-YYYY.
 * If the date is invalid or empty, it returns the original string or empty string.
 */
export function normalizeDate(dateStr: string): string {
  if (!dateStr || typeof dateStr !== 'string') return '';
  
  const trimmed = dateStr.trim();
  if (!trimmed) return '';

  // Already DD-MM-YYYY or DD/MM/YYYY
  const ddMmYyyyMatch = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (ddMmYyyyMatch) {
    const [, d, m, y] = ddMmYyyyMatch;
    return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
  }

  // YYYY-MM-DD or YYYY/MM/DD
  const yyyyMmDdMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (yyyyMmDdMatch) {
    const [, y, m, d] = yyyyMmDdMatch;
    return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
  }

  // Attempt JS Date parsing for natural language like "Jan 5 2023"
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const d = parsed.getDate().toString().padStart(2, '0');
    const m = (parsed.getMonth() + 1).toString().padStart(2, '0');
    const y = parsed.getFullYear().toString();
    return `${d}-${m}-${y}`;
  }

  // Return original if we can't figure it out
  return trimmed;
}

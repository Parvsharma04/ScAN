/** "2 kg", "500 g", "6" (pieces show just the number). */
export function formatQuantity(quantity: number, unit: string): string {
  const n = Number.isInteger(quantity) ? String(quantity) : String(Math.round(quantity * 100) / 100);
  return unit === 'pcs' ? n : `${n} ${unit}`;
}

/** "25 min", "1 h 10 min". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

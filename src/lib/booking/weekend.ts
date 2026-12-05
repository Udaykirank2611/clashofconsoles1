/**
 * Weekend rule: Saturday and Sunday carry no festival offers and no happy
 * hours, so every weekend session is priced and counted as a normal one.
 *
 * Client-safe: the booking page and the server both read this, so the prices
 * shown and the prices charged can never disagree.
 */
export const isWeekendDate = (date: string | null | undefined) => {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return false;
  const dow = new Date(`${String(date)}T00:00:00`).getDay();
  return dow === 0 || dow === 6; // 0 = Sunday, 6 = Saturday
};

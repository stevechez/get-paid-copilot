export const DEMO_REFERENCE_DATE = "2026-08-13";

export function isOverdue(dueDate: string): boolean {
  return dueDate < DEMO_REFERENCE_DATE;
}

export function daysOverdue(dueDate: string): number {
  if (!isOverdue(dueDate)) return 0;
  const ms = Date.parse(DEMO_REFERENCE_DATE) - Date.parse(dueDate);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function getMaxSelectableDate(today: string): string {
  const preview = process.env.NEXT_PUBLIC_QT_PREVIEW_UNTIL ?? '';
  return isValidDate(preview) && preview > today ? preview : today;
}

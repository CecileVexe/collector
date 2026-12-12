const priceFormatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export const formatPrice = (cents: number) => priceFormatter.format(cents / 100);

export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));

export function parsePriceToCents(value: string): number {
  return Math.round(Number(value.replace(',', '.')) * 100);
}

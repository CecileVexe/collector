import { formatDate, formatPrice } from '@collector/web-kit';
import type { Offer } from '@/types/offers';

export function OfferRow({ offer, categoryName }: { offer: Offer; categoryName?: string }) {
  return (
    <tr>
      <td>{offer.title}</td>
      <td>{categoryName}</td>
      <td>{formatPrice(offer.price)}</td>
      <td className="muted">{offer.sellerId}</td>
      <td className="muted">{formatDate(offer.createdAt)}</td>
    </tr>
  );
}

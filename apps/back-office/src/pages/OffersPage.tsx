import { EmptyState, ErrorMessage, Loader } from '@collector/web-kit';
import { useCategories } from '@/hooks/useCategories';
import { OfferRow } from '@/components/offers/OfferRow';
import { useOffers } from '@/hooks/useOffers';

export function OffersPage() {
  const offers = useOffers();
  const categories = useCategories();
  const categoryName = (id: string) => categories.data?.find((category) => category.id === id)?.name;

  return (
    <section>
      <h2>Offres</h2>
      <ErrorMessage error={offers.error} />
      {offers.isPending && <Loader />}
      {offers.data?.length === 0 && <EmptyState message="Aucune offre." />}
      {Boolean(offers.data?.length) && (
        <table className="card table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Catégorie</th>
              <th>Prix</th>
              <th>Vendeur</th>
              <th>Publiée le</th>
            </tr>
          </thead>
          <tbody>
            {offers.data?.map((offer) => (
              <OfferRow key={offer.id} offer={offer} categoryName={categoryName(offer.categoryId)} />
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

import { priceChangedV1Schema } from './catalogue.js';

const valid = {
  eventId: '0b8f8c2e-4f4a-4c39-9d43-1f2b0a7f6a11',
  articleId: '6a1c3f0e-2b7d-4f8a-a1e2-3c4d5e6f7a8b',
  sellerId: 'f3c1a2b4-1111-2222-3333-444455556666',
  categoryId: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  oldPrice: 1000,
  newPrice: 2500,
  occurredAt: '2026-11-30T12:00:00.000Z',
};

describe('PriceChanged.v1', () => {
  it('accepte un événement conforme', () => {
    expect(priceChangedV1Schema.parse(valid)).toEqual(valid);
  });

  it('refuse un prix décimal', () => {
    expect(priceChangedV1Schema.safeParse({ ...valid, newPrice: 25.5 }).success).toBe(false);
  });

  it('refuse un événement sans identifiant', () => {
    const { eventId: _ignored, ...withoutId } = valid;
    expect(priceChangedV1Schema.safeParse(withoutId).success).toBe(false);
  });

  it('ignore les champs ajoutés par une version compatible', () => {
    const parsed = priceChangedV1Schema.parse({ ...valid, currency: 'EUR' });
    expect(parsed).toEqual(valid);
  });
});

import { evaluatePriceChange, median } from './fraud-rules.js';

const thresholds = { variationThreshold: 0.5, medianFactor: 3, medianMinArticles: 5, maxChangesPerHour: 3 };
const calmCategory = [1000, 1100, 1200, 900, 1000];

const rules = (oldPrice: number, newPrice: number, categoryPrices = calmCategory, changesInLastHour = 1) =>
  evaluatePriceChange({ oldPrice, newPrice, categoryPrices, changesInLastHour }, thresholds).map((d) => d.rule);

describe('règle VARIATION_BRUTALE (variation > 50 % en un changement)', () => {
  it('déclenche pour une hausse de 60 %', () => {
    expect(rules(1000, 1600)).toContain('VARIATION_BRUTALE');
  });

  it('déclenche pour une baisse de 60 %', () => {
    expect(rules(1000, 400)).toContain('VARIATION_BRUTALE');
  });

  it('ne déclenche pas à exactement 50 %', () => {
    expect(rules(1000, 1500)).not.toContain('VARIATION_BRUTALE');
  });
});

describe('règle PRIX_ANORMAL (nouveau prix > 3 × médiane de la catégorie)', () => {
  it('déclenche au-delà de 3 fois la médiane', () => {
    expect(rules(2900, 3100)).toContain('PRIX_ANORMAL');
  });

  it('ne déclenche pas à exactement 3 fois la médiane', () => {
    expect(rules(2900, 3000)).not.toContain('PRIX_ANORMAL');
  });

  it('est ignorée si la catégorie compte moins de 5 articles', () => {
    expect(rules(2900, 9000, [1000, 1000, 1000, 1000])).not.toContain('PRIX_ANORMAL');
  });
});

describe('règle CHANGEMENTS_REPETES (plus de 3 changements en 1 heure)', () => {
  it('ne déclenche pas au 3e changement', () => {
    expect(rules(1000, 1050, calmCategory, 3)).not.toContain('CHANGEMENTS_REPETES');
  });

  it('déclenche au 4e changement', () => {
    expect(rules(1000, 1050, calmCategory, 4)).toContain('CHANGEMENTS_REPETES');
  });
});

describe('combinaisons', () => {
  it('ne déclenche rien pour un changement ordinaire', () => {
    expect(rules(1000, 1100)).toEqual([]);
  });

  it('peut déclencher plusieurs règles pour un même changement', () => {
    expect(rules(1000, 9000, calmCategory, 4)).toEqual(['VARIATION_BRUTALE', 'PRIX_ANORMAL', 'CHANGEMENTS_REPETES']);
  });

  it('calcule la médiane d’un nombre pair de valeurs', () => {
    expect(median([1, 3, 2, 4])).toBe(2.5);
  });
});

export type FraudRule = 'VARIATION_BRUTALE' | 'PRIX_ANORMAL' | 'CHANGEMENTS_REPETES';

export interface FraudThresholdsInput {
  variationThreshold: number;
  medianFactor: number;
  medianMinArticles: number;
  maxChangesPerHour: number;
}

export interface PriceChangeContext {
  oldPrice: number;
  newPrice: number;
  categoryPrices: number[];
  changesInLastHour: number;
}

export interface Detection {
  rule: FraudRule;
  details: Record<string, number>;
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function evaluatePriceChange(context: PriceChangeContext, thresholds: FraudThresholdsInput): Detection[] {
  const detections: Detection[] = [];

  const variation = Math.abs(context.newPrice - context.oldPrice) / context.oldPrice;
  if (variation > thresholds.variationThreshold) {
    detections.push({
      rule: 'VARIATION_BRUTALE',
      details: { oldPrice: context.oldPrice, newPrice: context.newPrice, variation: round(variation) },
    });
  }

  if (context.categoryPrices.length >= thresholds.medianMinArticles) {
    const categoryMedian = median(context.categoryPrices);
    if (context.newPrice > thresholds.medianFactor * categoryMedian) {
      detections.push({
        rule: 'PRIX_ANORMAL',
        details: { newPrice: context.newPrice, categoryMedian, ratio: round(context.newPrice / categoryMedian) },
      });
    }
  }

  if (context.changesInLastHour > thresholds.maxChangesPerHour) {
    detections.push({
      rule: 'CHANGEMENTS_REPETES',
      details: { changesInLastHour: context.changesInLastHour, maxChangesPerHour: thresholds.maxChangesPerHour },
    });
  }

  return detections;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

import { z } from 'zod';

const price = z.number().int().positive().max(100_000_000);

export const createArticleSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(2000).default(''),
  price,
  categoryId: z.uuid(),
});

export type CreateArticleDto = z.infer<typeof createArticleSchema>;

export const changePriceSchema = z.object({ price });

export type ChangePriceDto = z.infer<typeof changePriceSchema>;

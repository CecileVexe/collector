import type { HttpClient } from '@collector/web-kit';
import type { Offer } from '@/types/offers';

export const offersService = {
  list: (http: HttpClient) => http.get<Offer[]>('/articles'),
};

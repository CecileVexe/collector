import { useQuery } from '@tanstack/react-query';
import { useCatalogueClient } from '@/hooks/useServiceClients';
import { offersService } from '@/services/offers.service';

export function useOffers() {
  const http = useCatalogueClient();
  return useQuery({ queryKey: ['catalogue', 'articles'], queryFn: () => offersService.list(http) });
}

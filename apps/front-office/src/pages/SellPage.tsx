import { useNavigate } from 'react-router';
import { SellForm } from '@/components/catalogue/SellForm';
import { useCategories } from '@/hooks/useCategories';
import { useCreateArticle } from '@/hooks/useCreateArticle';

export function SellPage() {
  const navigate = useNavigate();
  const categories = useCategories();
  const createArticle = useCreateArticle();

  return (
    <section>
      <h2>Mettre un objet en vente</h2>
      <SellForm
        categories={categories.data ?? []}
        isSubmitting={createArticle.isPending}
        error={createArticle.error}
        onSubmit={(input) => createArticle.mutate(input, { onSuccess: () => void navigate('/') })}
      />
    </section>
  );
}

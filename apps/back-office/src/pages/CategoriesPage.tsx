import { ErrorMessage, Loader } from '@collector/web-kit';
import { CategoryForm } from '@/components/categories/CategoryForm';
import { CategoryRow } from '@/components/categories/CategoryRow';
import { useCategories } from '@/hooks/useCategories';

export function CategoriesPage() {
  const categories = useCategories();
  return (
    <section>
      <h2>Catégories</h2>
      <CategoryForm />
      <ErrorMessage error={categories.error} />
      {categories.isPending && <Loader />}
      <ul className="plain-list">
        {categories.data?.map((category) => <CategoryRow key={category.id} category={category} />)}
      </ul>
    </section>
  );
}

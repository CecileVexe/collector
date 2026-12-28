import type { Category } from '@/types/catalogue';

interface CategoryFilterProps {
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
}

export function CategoryFilter({ categories, value, onChange }: CategoryFilterProps) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} aria-label="Catégorie">
      <option value="">Toutes les catégories</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.name}
        </option>
      ))}
    </select>
  );
}

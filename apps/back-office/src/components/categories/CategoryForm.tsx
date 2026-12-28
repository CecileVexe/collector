import { useState, type FormEvent } from 'react';
import { ErrorMessage } from '@collector/web-kit';
import { useCreateCategory } from '@/hooks/useCategories';

export function CategoryForm() {
  const [name, setName] = useState('');
  const createCategory = useCreateCategory();

  function submit(event: FormEvent) {
    event.preventDefault();
    createCategory.mutate(name, { onSuccess: () => setName('') });
  }

  return (
    <form className="inline-form toolbar" onSubmit={submit}>
      <input
        required
        minLength={2}
        aria-label="Nom de la nouvelle catégorie"
        placeholder="Nouvelle catégorie"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <button className="primary" type="submit" disabled={createCategory.isPending}>
        Ajouter
      </button>
      <ErrorMessage error={createCategory.error} />
    </form>
  );
}

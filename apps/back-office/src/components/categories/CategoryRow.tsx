import { useState, type FormEvent } from 'react';
import { ErrorMessage } from '@collector/web-kit';
import { useRenameCategory } from '@/hooks/useCategories';
import type { Category } from '@/types/categories';

export function CategoryRow({ category }: { category: Category }) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const rename = useRenameCategory();

  function submit(event: FormEvent) {
    event.preventDefault();
    rename.mutate({ id: category.id, name }, { onSuccess: () => setIsEditing(false) });
  }

  if (!isEditing) {
    return (
      <li className="card row">
        <span className="grow">{category.name}</span>
        <button onClick={() => setIsEditing(true)}>Renommer</button>
      </li>
    );
  }

  return (
    <li className="card">
      <form className="inline-form" onSubmit={submit}>
        <input required minLength={2} aria-label="Nouveau nom" value={name} onChange={(event) => setName(event.target.value)} />
        <button className="primary" type="submit" disabled={rename.isPending}>
          Enregistrer
        </button>
        <button type="button" onClick={() => setIsEditing(false)}>
          Annuler
        </button>
      </form>
      <ErrorMessage error={rename.error} />
    </li>
  );
}

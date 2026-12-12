import { useState, type FormEvent } from 'react';
import { ErrorMessage, parsePriceToCents } from '@collector/web-kit';
import type { Category, CreateArticleInput } from '@/types/catalogue';

interface SellFormProps {
  categories: Category[];
  isSubmitting: boolean;
  error: unknown;
  onSubmit: (input: CreateArticleInput) => void;
}

export function SellForm({ categories, isSubmitting, error, onSubmit }: SellFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ title, description, price: parsePriceToCents(price), categoryId });
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <label>
        Titre
        <input required minLength={3} value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label>
        Description
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <label>
        Prix (€)
        <input required inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} />
      </label>
      <label>
        Catégorie
        <select required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">Choisir…</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <button className="primary" type="submit" disabled={isSubmitting}>
        Mettre en vente
      </button>
      <ErrorMessage error={error} />
    </form>
  );
}

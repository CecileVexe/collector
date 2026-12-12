import { useState, type FormEvent } from 'react';
import { ErrorMessage, parsePriceToCents } from '@collector/web-kit';
import { useChangePrice } from '@/hooks/useChangePrice';

export function PriceForm({ articleId }: { articleId: string }) {
  const [value, setValue] = useState('');
  const changePrice = useChangePrice();

  function submit(event: FormEvent) {
    event.preventDefault();
    changePrice.mutate({ articleId, price: parsePriceToCents(value) }, { onSuccess: () => setValue('') });
  }

  return (
    <form className="inline-form" onSubmit={submit}>
      <input
        aria-label="Nouveau prix en euros"
        placeholder="Nouveau prix (€)"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <button className="primary" type="submit" disabled={!value || changePrice.isPending}>
        Modifier le prix
      </button>
      <ErrorMessage error={changePrice.error} />
    </form>
  );
}

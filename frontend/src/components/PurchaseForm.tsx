/** Keep purchase input independent of the catalog transport and mutation lifecycle. */
import { useId, type FormEvent } from 'react';
import { Button } from './Button';
import type { IsoDate, Rubles } from '../types';

interface PurchaseFormProps {
  products: readonly { id: number; name: string }[];
  initialDate: IsoDate;
  pending: boolean;
  fieldErrors: Record<string, string>;
  onSave: (values: { product_id: number; date: IsoDate; qty: number; unit_cost: Rubles }) => Promise<void>;
  onCancel: () => void;
}

/** Preserve field values after a rejected backdated receipt so it can be corrected. */
export function PurchaseForm({
  products,
  initialDate,
  pending,
  fieldErrors,
  onSave,
  onCancel,
}: PurchaseFormProps) {
  const prefix = useId();
  function attrs(name: string) {
    return {
      id: prefix + name,
      name,
      required: true,
      'aria-invalid': Boolean(fieldErrors[name]),
      'aria-describedby': fieldErrors[name] ? prefix + name + '-error' : undefined,
    };
  }
  function error(name: string) {
    return fieldErrors[name] ? <small id={prefix + name + '-error'}>{fieldErrors[name]}</small> : null;
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    void onSave({
      product_id: Number(form.get('product_id')),
      date: String(form.get('date')),
      qty: Number(form.get('qty')),
      unit_cost: Number(form.get('unit_cost')),
    });
  }
  return (
    <form onSubmit={submit} aria-label="Добавить поступление" aria-busy={pending}>
      <fieldset disabled={pending}>
        <legend className="visually-hidden">Новая партия</legend>
        <div>
          <label htmlFor={prefix + 'product_id'}>Товар</label>
          <select {...attrs('product_id')} defaultValue="">
            <option disabled value="">
              Выберите товар
            </option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
          {error('product_id')}
        </div>
        <div>
          <label htmlFor={prefix + 'date'}>Дата поступления</label>
          <input {...attrs('date')} type="date" defaultValue={initialDate} />
          {error('date')}
        </div>
        <div>
          <label htmlFor={prefix + 'qty'}>Количество, шт.</label>
          <input {...attrs('qty')} type="number" inputMode="numeric" min="1" step="1" max="1000000" />
          {error('qty')}
        </div>
        <div>
          <label htmlFor={prefix + 'unit_cost'}>Цена за единицу, ₽</label>
          <input
            {...attrs('unit_cost')}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            max="999999999.99"
          />
          {error('unit_cost')}
        </div>
      </fieldset>
      <footer>
        <Button disabled={pending} onClick={onCancel}>
          Отмена
        </Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Сохранение…' : 'Сохранить'}
        </Button>
      </footer>
    </form>
  );
}

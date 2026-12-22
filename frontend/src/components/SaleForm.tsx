/**
 * Sale entry form. Holds only field state; submission, server errors and pending state come
 * from the page (the mutation hook). COGS is not entered: the server derives it by FIFO.
 */
import { useState, type FormEvent } from 'react';
import { isMarketplaceCode, type MarketplaceCode } from '../enums';
import { formatMoney } from '../lib/format';
import { Button } from './Button';
import s from './Form.module.css';
import { InputField, SelectField } from './FormField';

/** Values passed to onSubmit; structurally matches the POST /sales body. */
export interface SaleFormValues {
  product_id: number;
  marketplace_code: MarketplaceCode;
  date: string;
  qty: number;
  unit_price: number;
  commission: number;
  logistics: number;
  ads: number;
}

/** Props of {@link SaleForm}. */
export interface SaleFormProps {
  products: readonly { id: number; name: string; sku: string }[];
  marketplaces: readonly { code: string; name: string }[];
  defaultDate: string;
  pending: boolean;
  /** Form-level server error (already user-facing). */
  error: string | null;
  fieldErrors: Record<string, string>;
  onSubmit: (values: SaleFormValues) => void;
  onCancel: () => void;
}

type Fields = Record<
  'product_id' | 'marketplace_code' | 'date' | 'qty' | 'unit_price' | 'commission' | 'logistics' | 'ads',
  string
>;

const num = (v: string) => (v.trim() === '' ? 0 : Number(v));

function validate(f: Fields): Record<string, string> {
  const e: Record<string, string> = {};
  if (!f.product_id) e.product_id = 'Выберите товар';
  if (!isMarketplaceCode(f.marketplace_code)) e.marketplace_code = 'Выберите площадку';
  if (!f.date) e.date = 'Укажите дату';
  if (!Number.isInteger(num(f.qty)) || num(f.qty) < 1) e.qty = 'Целое число, не меньше 1';
  if (!(num(f.unit_price) > 0)) e.unit_price = 'Цена должна быть больше 0';
  for (const k of ['commission', 'logistics', 'ads'] as const)
    if (num(f[k]) < 0) e[k] = 'Не может быть отрицательной';
  return e;
}

/** Add-sale form. */
export function SaleForm(props: SaleFormProps) {
  const { products, marketplaces, defaultDate, pending, error, fieldErrors, onSubmit, onCancel } = props;
  const [f, setF] = useState<Fields>({
    product_id: String(products[0]?.id ?? ''),
    marketplace_code: marketplaces[0]?.code ?? '',
    date: defaultDate,
    qty: '1',
    unit_price: '',
    commission: '',
    logistics: '',
    ads: '',
  });
  const [local, setLocal] = useState<Record<string, string>>({});
  const err = (k: keyof Fields) => local[k] ?? fieldErrors[k];
  const bind = (k: keyof Fields) => ({
    value: f[k],
    error: err(k),
    onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value })),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = validate(f);
    setLocal(v);
    if (Object.keys(v).length || !isMarketplaceCode(f.marketplace_code)) return;
    onSubmit({
      product_id: Number(f.product_id),
      marketplace_code: f.marketplace_code,
      date: f.date,
      qty: num(f.qty),
      unit_price: num(f.unit_price),
      commission: num(f.commission),
      logistics: num(f.logistics),
      ads: num(f.ads),
    });
  };

  const revenue = num(f.qty) * num(f.unit_price);
  const expenses = num(f.commission) + num(f.logistics) + num(f.ads);
  const productOptions = products.map((p) => ({ value: String(p.id), label: `${p.name} (${p.sku})` }));
  const mpOptions = marketplaces.map((m) => ({ value: m.code, label: m.name }));

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <div className={s.row}>
        <SelectField id="sale-product" label="Товар" options={productOptions} {...bind('product_id')} />
        <SelectField id="sale-mp" label="Площадка" options={mpOptions} {...bind('marketplace_code')} />
      </div>
      <div className={s.row}>
        <InputField id="sale-date" label="Дата" type="date" {...bind('date')} />
        <InputField
          id="sale-qty"
          label="Количество, шт"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          {...bind('qty')}
        />
        <InputField
          id="sale-price"
          label="Цена за шт., ₽"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          {...bind('unit_price')}
        />
      </div>
      <fieldset className={s.fieldset}>
        <legend className={s.legend}>Расходы маркетплейса, ₽</legend>
        <div className={s.row}>
          <InputField
            id="sale-commission"
            label="Комиссия"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            {...bind('commission')}
          />
          <InputField
            id="sale-logistics"
            label="Логистика"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            {...bind('logistics')}
          />
          <InputField
            id="sale-ads"
            label="Реклама"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            {...bind('ads')}
          />
        </div>
      </fieldset>
      <p className={s.hint} aria-live="polite">
        {revenue > 0 &&
          `Выручка ${formatMoney(revenue)}, расходы ${formatMoney(expenses)}. Себестоимость посчитается автоматически по FIFO.`}
      </p>
      {error && Object.keys(fieldErrors).length === 0 && (
        <div className={s.formError} role="alert">
          {error}
        </div>
      )}
      <div className={s.actions}>
        <Button onClick={onCancel}>Отмена</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Сохраняем…' : 'Сохранить продажу'}
        </Button>
      </div>
    </form>
  );
}

/** Labelled form control with an error linked through aria-describedby. */
import type { InputHTMLAttributes, SelectHTMLAttributes } from 'react';
import s from './Form.module.css';

interface BaseProps {
  id: string;
  label: string;
  error?: string;
}

/** Props of {@link InputField}. */
export interface InputFieldProps extends BaseProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {}

/** Props of {@link SelectField}. */
export interface SelectFieldProps extends BaseProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  options: readonly { value: string; label: string }[];
}

function a11y(id: string, error?: string) {
  return { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : undefined };
}

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <span id={`${id}-error`} className={s.fieldError}>
      {error}
    </span>
  );
}

/** Text/number/date input. */
export function InputField({ id, label, error, className, ...rest }: InputFieldProps) {
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={[s.control, error ? s.invalid : '', className].join(' ')}
        {...a11y(id, error)}
        {...rest}
      />
      <FieldError id={id} error={error} />
    </div>
  );
}

/** Select with static options. */
export function SelectField({ id, label, error, options, className, ...rest }: SelectFieldProps) {
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={[s.control, error ? s.invalid : '', className].join(' ')}
        {...a11y(id, error)}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <FieldError id={id} error={error} />
    </div>
  );
}

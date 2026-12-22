/** Button with the app's variants; always a real <button> with a 44px tap target. */
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import ui from './ui.module.css';

/** Props of {@link Button}. */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'danger' | 'icon';
}

/** App button. Defaults to type="button" so it never submits a form by accident. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'default', className, type = 'button', ...rest },
  ref,
) {
  const variantClass = variant === 'default' ? '' : ui[variant];
  return (
    <button
      ref={ref}
      type={type}
      className={[ui.btn, variantClass, className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
});

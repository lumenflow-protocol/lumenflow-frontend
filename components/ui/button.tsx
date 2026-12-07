// Adapted from shadcn/ui's New York button registry for the stream palette.
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

const colors = {
  default: 'bg-violet-600 text-white hover:bg-violet-500',
  outline: 'border border-slate-600 bg-slate-900 text-slate-100 hover:bg-slate-800',
  destructive: 'bg-red-700 text-white hover:bg-red-600',
};

export const Button = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'> & {
  variant?: keyof typeof colors;
}>(function Button({ className = '', type = 'button', variant = 'default', ...props }, ref) {
  return <button ref={ref} type={type} data-slot="button" data-variant={variant}
    className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${colors[variant]} ${className}`}
    {...props} />;
});

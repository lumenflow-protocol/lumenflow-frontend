// Adapted from shadcn/ui's New York input registry.
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export const Input = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<'input'>>(
  function Input({ className = '', ...props }, ref) {
    return <input ref={ref} data-slot="input"
      className={`min-h-11 w-full min-w-0 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-base text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-violet-300 disabled:opacity-50 aria-invalid:border-red-400 ${className}`}
      {...props} />;
  }
);

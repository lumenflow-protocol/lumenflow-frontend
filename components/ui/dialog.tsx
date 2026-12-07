// Adapted from shadcn/ui's New York dialog registry using the existing Radix package.
import * as Primitive from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';

export const Dialog = Primitive.Root;
export const DialogTitle = Primitive.Title;
export const DialogDescription = Primitive.Description;

export function DialogContent(props: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay data-slot="dialog-overlay" className="fixed inset-0 z-50 bg-slate-950/80" />
      <Primitive.Content data-slot="dialog-content"
        className="fixed left-1/2 top-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-2xl border border-slate-600 bg-slate-900 p-5 text-slate-100 shadow-xl sm:p-6"
        {...props} />
    </Primitive.Portal>
  );
}

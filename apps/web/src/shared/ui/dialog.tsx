'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import type { ComponentPropsWithoutRef, HTMLAttributes, Ref } from 'react';

import { backdropFade, dialogSurface } from '@/shared/motion';
import { cn } from '@/shared/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;

export interface DialogOverlayProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Overlay
> {
  ref?: Ref<HTMLDivElement>;
}

export function DialogOverlay({ className, ref, ...props }: DialogOverlayProps) {
  return (
    <DialogPrimitive.Overlay ref={ref} asChild {...props}>
      <motion.div
        variants={backdropFade}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={cn('fixed inset-0 z-50 bg-canvas/80 backdrop-blur-xs', className)}
      />
    </DialogPrimitive.Overlay>
  );
}

export interface DialogContentProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  ref?: Ref<HTMLDivElement>;
  hideCloseButton?: boolean;
}

export function DialogContent({
  className,
  children,
  hideCloseButton = false,
  ref,
  ...props
}: DialogContentProps) {
  const t = useTranslations('common');

  return (
    <DialogPortal>
      <DialogOverlay />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
        <DialogPrimitive.Content ref={ref} asChild {...props}>
          <motion.div
            variants={dialogSurface}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              'pointer-events-auto relative w-full max-w-lg rounded-[10px] border border-border-card bg-surface p-6 text-start text-body focus-visible:outline-none',
              className,
            )}
          >
            {children}
            {!hideCloseButton && (
              <DialogPrimitive.Close
                aria-label={t('close')}
                className="absolute end-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-[50px] text-muted transition-colors duration-150 hover:bg-surface-hover hover:text-heading focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            )}
          </motion.div>
        </DialogPrimitive.Content>
      </div>
    </DialogPortal>
  );
}

export function DialogHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1.5 pe-8 text-start', className)} {...props} />;
}

export function DialogFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  );
}

export interface DialogTitleProps extends ComponentPropsWithoutRef<typeof DialogPrimitive.Title> {
  ref?: Ref<HTMLHeadingElement>;
}

export function DialogTitle({ className, ref, ...props }: DialogTitleProps) {
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn('font-heading text-xl font-semibold text-heading', className)}
      {...props}
    />
  );
}

export interface DialogDescriptionProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Description
> {
  ref?: Ref<HTMLParagraphElement>;
}

export function DialogDescription({ className, ref, ...props }: DialogDescriptionProps) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn('text-sm text-muted', className)}
      {...props}
    />
  );
}

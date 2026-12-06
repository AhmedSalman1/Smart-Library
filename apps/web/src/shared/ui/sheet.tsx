'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useDirection } from '@radix-ui/react-direction';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import type { ComponentPropsWithoutRef, HTMLAttributes, Ref } from 'react';

import { backdropFade, createDrawerSlideInlineEnd } from '@/shared/motion';
import { cn } from '@/shared/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetPortal = DialogPrimitive.Portal;

export interface SheetOverlayProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Overlay
> {
  ref?: Ref<HTMLDivElement>;
}

export function SheetOverlay({ className, ref, ...props }: SheetOverlayProps) {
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

export interface SheetContentProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  ref?: Ref<HTMLDivElement>;
  hideCloseButton?: boolean;
}

export function SheetContent({
  className,
  children,
  hideCloseButton = false,
  ref,
  ...props
}: SheetContentProps) {
  const dir = useDirection();
  const t = useTranslations('common');
  const drawerVariants = createDrawerSlideInlineEnd(dir);

  return (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content ref={ref} asChild {...props}>
        <motion.div
          variants={drawerVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={cn(
            'fixed inset-y-0 end-0 z-50 flex h-full w-full max-w-sm flex-col border-s border-border-card bg-surface p-6 text-start text-body focus-visible:outline-none',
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
    </SheetPortal>
  );
}

export function SheetHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1.5 pe-8 text-start', className)} {...props} />;
}

export function SheetFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('mt-auto flex flex-col gap-2 pt-6', className)} {...props} />;
}

export interface SheetTitleProps extends ComponentPropsWithoutRef<typeof DialogPrimitive.Title> {
  ref?: Ref<HTMLHeadingElement>;
}

export function SheetTitle({ className, ref, ...props }: SheetTitleProps) {
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn('font-heading text-xl font-semibold text-heading', className)}
      {...props}
    />
  );
}

export interface SheetDescriptionProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Description
> {
  ref?: Ref<HTMLParagraphElement>;
}

export function SheetDescription({ className, ref, ...props }: SheetDescriptionProps) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn('text-sm text-muted', className)}
      {...props}
    />
  );
}

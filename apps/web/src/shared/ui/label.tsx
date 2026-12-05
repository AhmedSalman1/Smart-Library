'use client';

import * as LabelPrimitive from '@radix-ui/react-label';
import type { ComponentPropsWithoutRef, Ref } from 'react';

import { cn } from '@/shared/utils';

export interface LabelProps extends ComponentPropsWithoutRef<typeof LabelPrimitive.Root> {
  ref?: Ref<HTMLLabelElement>;
}

export function Label({ className, ref, ...props }: LabelProps) {
  return (
    <LabelPrimitive.Root
      ref={ref}
      className={cn(
        'text-start font-sans text-sm font-medium text-heading peer-disabled:cursor-not-allowed peer-disabled:opacity-45',
        className,
      )}
      {...props}
    />
  );
}

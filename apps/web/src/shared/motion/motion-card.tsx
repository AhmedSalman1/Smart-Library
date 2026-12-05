'use client';

import { motion, type HTMLMotionProps } from 'motion/react';
import type { ReactNode } from 'react';

import { cn } from '@/shared/utils';

import { cardHover } from './presets';

export interface MotionCardProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
}

export function MotionCard({ children, className, ...props }: MotionCardProps) {
  return (
    <motion.div
      {...cardHover}
      className={cn(
        'rounded-[10px] border border-border-card bg-surface transition-colors duration-150 hover:border-border-input',
        className,
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
}

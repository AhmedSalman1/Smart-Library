'use client';

import { motion, type HTMLMotionProps } from 'motion/react';
import type { ReactNode } from 'react';

import { fadeUpSection } from './presets';

export interface RevealSectionProps extends HTMLMotionProps<'section'> {
  children: ReactNode;
}

export function RevealSection({ children, className, ...props }: RevealSectionProps) {
  return (
    <motion.section
      variants={fadeUpSection}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className={className}
      {...props}
    >
      {children}
    </motion.section>
  );
}

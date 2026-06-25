"use client";

import { motion } from "framer-motion";
import type { HTMLAttributes, ReactNode } from "react";

import { useMotionPreference } from "@/components/motion/MotionProvider";
import { cn } from "@/lib/utils/cn";

interface FadeInProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  delay?: number;
  duration?: number;
  y?: number;
}

export function FadeIn({
  children,
  className,
  delay = 0,
  duration = 0.35,
  y = 12,
  ...props
}: FadeInProps) {
  const { reducedMotion } = useMotionPreference();

  if (reducedMotion) {
    return (
      <div className={cn(className)} {...props}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={cn(className)}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

import * as React from "react";
import { cn } from "@/lib/utils";

interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  columns?: 1 | 2 | 3 | 4 | 5 | 6;
  gap?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  children: React.ReactNode;
}

/**
 * A responsive grid component that adapts to different screen sizes
 */
export function Grid({
  columns = 2,
  gap = 'md',
  className,
  children,
  ...props
}: GridProps) {
  // Map gap values to Tailwind classes
  const gapClasses = {
    'none': '',
    'sm': 'gap-2',
    'md': 'gap-4',
    'lg': 'gap-6',
    'xl': 'gap-8',
  };

  // Map columns to Tailwind grid class
  const getColumnsClass = () => {
    // For mobile, we always use 1 column
    let gridClass = 'grid-cols-1';

    // For medium screens and up, we use the specified columns
    if (columns === 1) {
      gridClass += '';
    } else if (columns === 2) {
      gridClass += ' md:grid-cols-2';
    } else if (columns === 3) {
      gridClass += ' md:grid-cols-2 lg:grid-cols-3';
    } else if (columns === 4) {
      gridClass += ' md:grid-cols-2 lg:grid-cols-4';
    } else if (columns === 5) {
      gridClass += ' md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5';
    } else if (columns === 6) {
      gridClass += ' md:grid-cols-3 lg:grid-cols-6';
    }

    return gridClass;
  };

  return (
    <div 
      className={cn(
        "grid w-full", 
        getColumnsClass(),
        gapClasses[gap],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
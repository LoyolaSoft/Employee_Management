import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'destructive' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        className={twMerge(
          clsx(
            'inline-flex items-center justify-center rounded-md text-sm font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
            {
              // Variants
              'bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/10': variant === 'default',
              'bg-secondary text-secondary-foreground hover:bg-secondary/80': variant === 'secondary',
              'border border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground': variant === 'outline',
              'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm': variant === 'destructive',
              'hover:bg-accent hover:text-accent-foreground': variant === 'ghost',
              'text-primary underline-offset-4 hover:underline active:scale-100': variant === 'link',
              
              // Sizes
              'h-10 px-4 py-2': size === 'default',
              'h-9 rounded-md px-3 text-xs': size === 'sm',
              'h-11 rounded-md px-8': size === 'lg',
              'h-10 w-10 p-0': size === 'icon',
            },
            className
          )
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

Button.displayName = 'Button';

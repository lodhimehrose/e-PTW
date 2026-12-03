import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold tracking-[0.01em] ring-offset-background transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:translate-y-0 active:scale-[0.985] disabled:cursor-not-allowed disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-b from-sma-navy-soft to-sma-navy text-white shadow-navy ring-1 ring-inset ring-white/10 hover:-translate-y-px hover:from-[#244677] hover:to-sma-navy-soft hover:shadow-lg dark:from-sma-gold dark:to-[#9c7d30] dark:text-sma-navy-deep dark:shadow-gold",
        secondary:
          "bg-gradient-to-b from-sma-gold-light to-sma-gold text-sma-navy-deep shadow-gold ring-1 ring-inset ring-white/25 hover:-translate-y-px hover:brightness-105",
        outline:
          "border border-input bg-card text-foreground shadow-sm hover:-translate-y-px hover:border-sma-gold/60 hover:bg-accent hover:text-accent-foreground hover:shadow",
        ghost: "text-foreground hover:bg-muted hover:text-foreground",
        destructive:
          "bg-gradient-to-b from-red-500 to-red-600 text-white shadow-[0_8px_20px_-8px_rgba(220,38,38,0.55)] ring-1 ring-inset ring-white/10 hover:-translate-y-px hover:from-red-600 hover:to-red-700",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "h-9 rounded-lg px-3.5 text-[13px]",
        lg: "h-12 rounded-xl px-8 text-base",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };

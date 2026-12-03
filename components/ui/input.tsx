import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        "flex h-11 w-full rounded-xl border border-input bg-white px-3.5 py-2 text-base text-slate-900 shadow-[inset_0_1px_2px_rgba(11,27,51,0.04)] ring-offset-transparent transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-sma-gold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sma-gold/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 md:text-sm",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };

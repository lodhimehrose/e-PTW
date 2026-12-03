import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "flex min-h-[100px] w-full rounded-xl border border-input bg-white px-3.5 py-2.5 text-base text-slate-900 shadow-[inset_0_1px_2px_rgba(11,27,51,0.04)] transition-[border-color,box-shadow] duration-200 placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-sma-gold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sma-gold/20 md:text-sm",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };

"use client";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type FormWizardProps = {
  step: number;
  totalSteps: number;
  stepTitle: string;
  onBack?: () => void;
  onNext?: () => void;
  isLast?: boolean;
  onSubmit?: () => void;
  submitting?: boolean;
  children: React.ReactNode;
};

export function FormWizard({
  step,
  totalSteps,
  stepTitle,
  onBack,
  onNext,
  isLast,
  onSubmit,
  submitting,
  children,
}: FormWizardProps) {
  const progress = Math.round((step / totalSteps) * 100);
  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-sma-gold">Step {step} of {totalSteps}</p>
          <h2 key={stepTitle} className="mt-1 animate-rise text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{stepTitle}</h2>
        </div>
        <Progress value={progress} />
      </div>
      <div className="animate-rise rounded-2xl border border-border/80 bg-white p-4 shadow-md md:p-7">{children}</div>
      <div className={cn("fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-white/90 p-4 shadow-[0_-10px_30px_-20px_rgba(11,27,51,0.5)] backdrop-blur-md md:static md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none")}>
        <div className="mx-auto flex max-w-3xl gap-3">
          {onBack && step > 1 && (
            <Button type="button" variant="outline" className="flex-1" onClick={onBack}>Back</Button>
          )}
          {!isLast && onNext && (
            <Button type="button" className="flex-1" onClick={onNext}>Next</Button>
          )}
          {isLast && onSubmit && (
            <Button type="button" className="flex-1" onClick={onSubmit} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

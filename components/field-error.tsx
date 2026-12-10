export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p data-field-error role="alert" className="mt-1 text-sm font-medium text-red-600">
      {message}
    </p>
  );
}

/** Bring the first visible form error into view, so the person sees what to fix. */
export function scrollToFirstError() {
  if (typeof window === "undefined") return;
  window.setTimeout(() => {
    const first = document.querySelector<HTMLElement>("[data-field-error]");
    first?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, 60);
}

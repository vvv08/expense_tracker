import { cn } from "@/lib/utils";

/** Inline error for a failed action; renders nothing without an error. */
export function ActionError({
  error,
  className,
}: {
  error?: string;
  className?: string;
}) {
  return error ? (
    <p role="alert" className={cn("text-destructive text-xs", className)}>
      {error}
    </p>
  ) : null;
}

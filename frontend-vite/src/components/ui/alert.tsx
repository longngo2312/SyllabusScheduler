import { cn } from "cn";
import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

/** Inline error block for forms and panels. Announced to screen readers when it appears. */
export function Alert({
  title,
  children,
  className,
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 border border-l-4 border-destructive/25 border-l-destructive bg-destructive/5 px-3.5 py-3 text-sm",
        className,
      )}
    >
      <CircleAlert className="mt-0.5 size-4 text-destructive" aria-hidden />
      <div className="flex flex-col gap-0.5">
        <p className="leading-snug font-medium text-foreground">{title}</p>
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}

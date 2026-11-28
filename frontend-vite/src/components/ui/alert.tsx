import { cn } from "cn";
import { CircleAlert } from "lucide-react";
import { motion } from "motion/react";
import { blur, ReducedMotionConfig, transition, useTempoTransition } from "@animate-ui/react/utils/motion";
import type { ReactNode } from "react";

/** Inline error block (RetailAutoParts signal-red). Announced to screen readers; rises in out of a light blur. */
export function Alert({
  title,
  children,
  className,
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  const reveal = useTempoTransition(transition.reveal);
  return (
    <ReducedMotionConfig>
      <motion.div
        role="alert"
        initial={{ opacity: 0, y: -6, filter: blur.surface }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: reveal }}
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 rounded-xl bg-signal-red-bg px-3.5 py-3 text-[14px]",
          className,
        )}
      >
        <CircleAlert className="mt-0.5 size-4 text-signal-red-fg" aria-hidden />
        <div className="flex flex-col gap-0.5">
          <p className="leading-snug font-semibold text-signal-red-fg">{title}</p>
          {children && <div className="text-ink/80">{children}</div>}
        </div>
      </motion.div>
    </ReducedMotionConfig>
  );
}

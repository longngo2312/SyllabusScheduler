import { useToasts } from "@/store/toastStore";
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Toast } from "radix-ui";

/**
 * Radix keeps the live region, the timers (paused on hover/focus), swipe and F8;
 * Motion plays the stack: in from the edge on spring.toast, out on transition.dismiss.
 */
export function Toaster() {
  const { toasts, dismiss } = useToasts();
  const enter = useTempoTransition(spring.toast);
  const leave = useTempoTransition(transition.dismiss);

  return (
    <Toast.Provider swipeDirection="right">
      <ReducedMotionConfig>
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const error = t.variant === "error";
            const Icon = error ? CircleAlert : CircleCheck;
            return (
              <Toast.Root
                key={t.id}
                asChild
                forceMount
                open
                type={error ? "foreground" : "background"}
                duration={error ? 8000 : 4000}
                onOpenChange={(open) => !open && dismiss(t.id)}
              >
                <motion.li
                  layout="position"
                  // "More" level: rises 150% of its height out of blur.surface, from scale.toast.
                  initial={{ opacity: 0, y: "150%", scale: scale.toast, filter: blur.surface }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)", transition: enter }}
                  exit={{ opacity: 0, scale: scale.toast, filter: blur.surface, transition: leave }}
                  transition={enter}
                  style={{ originY: 1 }}
                  // Swipe goes through `translate`, which composes with Motion's transform.
                  className="pointer-events-auto grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 rounded-2xl bg-card py-3.5 pr-3 pl-3.5 shadow-float ring-1 ring-ink/5 data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-[translate] data-[swipe=end]:translate-x-(--radix-toast-swipe-end-x) data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)"
                >
                  <span
                    className={`grid size-8 place-items-center rounded-full ${error ? "bg-signal-red-bg text-signal-red-fg" : "bg-signal-green-bg text-signal-green-fg"}`}
                    aria-hidden
                  >
                    <Icon className="size-[18px]" />
                  </span>
                  <div className="flex flex-col gap-0.5 pt-0.5">
                    <Toast.Title className="text-[14px] leading-tight font-semibold text-ink">
                      {t.title}
                    </Toast.Title>
                    {t.description && (
                      <Toast.Description className="text-[13px] text-ink-2">
                        {t.description}
                      </Toast.Description>
                    )}
                    {t.action && (
                      <Toast.Action
                        altText={t.action.label}
                        onClick={t.action.onClick}
                        className="mt-2 h-7 self-start rounded-full bg-canvas px-3 text-[13px] font-semibold text-ignition transition-colors hover:bg-separator"
                      >
                        {t.action.label}
                      </Toast.Action>
                    )}
                  </div>
                  <Toast.Close
                    aria-label="Dismiss"
                    className="grid size-7 place-items-center rounded-full text-ink-2 transition-colors hover:bg-canvas hover:text-ink"
                  >
                    <X className="size-4" />
                  </Toast.Close>
                </motion.li>
              </Toast.Root>
            );
          })}
        </AnimatePresence>
      </ReducedMotionConfig>
      <Toast.Viewport className="pointer-events-none fixed right-0 bottom-0 z-50 flex w-[400px] max-w-[100vw] flex-col gap-2.5 p-5 outline-none" />
    </Toast.Provider>
  );
}

import * as React from "react"
import { cn } from "cn"
import { Eye, EyeOff } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import {
  blur,
  ReducedMotionConfig,
  scale,
  transition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion"

// RetailAutoParts field: white, rounded-xl, control-line border, ignition focus.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-xl border border-input/60 bg-card px-3 py-1 text-[14px] text-ink transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-ink-2/60 hover:border-input focus-visible:border-ignition focus-visible:ring-3 focus-visible:ring-ignition/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/15",
        className
      )}
      {...props}
    />
  )
}

/** Password field with a show/hide toggle; the eye icons swap through a light blur. */
function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [shown, setShown] = React.useState(false)
  const swap = useTempoTransition(transition.swap)
  const Icon = shown ? EyeOff : Eye
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-10", className)} />
      {/* The button stays mounted (A17: focus survives); only its icon swaps. */}
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-2 transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ignition/30 focus-visible:outline-none"
      >
        <ReducedMotionConfig>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={shown ? "hide" : "show"}
              className="grid place-items-center"
              initial={{ opacity: 0, scale: scale.icon, filter: blur.icon }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: swap }}
              exit={{ opacity: 0, scale: scale.icon, filter: blur.icon, transition: swap }}
            >
              <Icon className="size-[18px]" aria-hidden />
            </motion.span>
          </AnimatePresence>
        </ReducedMotionConfig>
      </button>
    </div>
  )
}

export { Input, PasswordInput }

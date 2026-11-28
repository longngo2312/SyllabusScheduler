import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
// Presses to scale.press (0.97) on spring.press, with its own reduced-motion path.
import { Button as PressButton } from "@animate-ui/react/primitives/buttons/button"

// RetailAutoParts buttons: pills, semibold, color-only hover (the press is the motion).
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:bg-[#3459c9]",
        outline: "border-separator bg-card text-ink hover:bg-canvas",
        secondary: "border-separator bg-canvas text-ink hover:bg-separator",
        ghost: "text-ink-2 hover:bg-ink/5 hover:text-ink",
        destructive: "bg-signal-red-bg text-signal-red-fg hover:bg-[#fbdcd9]",
        link: "text-ignition underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-1.5 px-4 text-[14px]",
        xs: "h-7 gap-1 px-2.5 text-[12px] [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 px-6 text-[16px]",
        icon: "size-9",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof PressButton> &
  VariantProps<typeof buttonVariants>) {
  return (
    <PressButton
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

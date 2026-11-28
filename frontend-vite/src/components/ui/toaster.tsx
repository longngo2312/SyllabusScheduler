import { useToasts } from "@/store/toastStore";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { Toast } from "radix-ui";

/** Renders queued toasts. Radix handles the live region, auto-dismiss (paused on hover/focus), swipe and F8 focus. */
export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <Toast.Provider swipeDirection="right">
      {toasts.map((t) => {
        const error = t.variant === "error";
        const Icon = error ? CircleAlert : CircleCheck;
        return (
          <Toast.Root
            key={t.id}
            type={error ? "foreground" : "background"}
            duration={error ? 8000 : 4000}
            onOpenChange={(open) => !open && dismiss(t.id)}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 border border-l-4 bg-background py-3.5 pr-3 pl-4 shadow-lg data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-right-full data-[state=open]:animate-in data-[state=open]:slide-in-from-right-full data-[swipe=end]:animate-out data-[swipe=end]:slide-out-to-right-full data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) ${error ? "border-l-destructive" : "border-l-primary"}`}
          >
            <Icon className={`mt-0.5 size-[18px] ${error ? "text-destructive" : "text-primary"}`} aria-hidden />
            <div className="flex flex-col gap-0.5">
              <Toast.Title className="font-heading text-base leading-tight font-semibold">
                {t.title}
              </Toast.Title>
              {t.description && (
                <Toast.Description className="text-sm text-muted-foreground">
                  {t.description}
                </Toast.Description>
              )}
              {t.action && (
                <Toast.Action
                  altText={t.action.label}
                  onClick={t.action.onClick}
                  className="mt-2 self-start border px-2.5 py-1 font-heading text-sm font-semibold hover:bg-muted"
                >
                  {t.action.label}
                </Toast.Action>
              )}
            </div>
            <Toast.Close aria-label="Dismiss" className="p-1 text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </Toast.Close>
          </Toast.Root>
        );
      })}
      <Toast.Viewport className="fixed right-0 bottom-0 z-50 flex w-[400px] max-w-[100vw] flex-col gap-2.5 p-5 outline-none" />
    </Toast.Provider>
  );
}

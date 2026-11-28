import { Button } from "@/components/ui/button";
import { Effect } from "@animate-ui/react/primitives/effects/effect";
import { CircleAlert, Compass, LayoutDashboard, RotateCw } from "lucide-react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";

/** Route ErrorBoundary and catch-all 404 page. */
export default function RouteError() {
  const err = useRouteError();
  // No error means we were rendered by the "*" route: an unknown URL.
  const notFound = !err || (isRouteErrorResponse(err) && err.status === 404);
  const detail = err instanceof Error ? err.stack : err ? JSON.stringify(err, null, 2) : "";
  const Icon = notFound ? Compass : CircleAlert;

  return (
    <main className="grid min-h-svh place-items-center bg-canvas bg-dot-grid p-6">
      {/* The card rises in out of a light blur (Effect: fade + 16px slide). */}
      <Effect fade slide={{ offset: 16 }} blur={{ initialBlur: 4 }} className="w-full max-w-lg">
        <div className="surface flex flex-col items-start gap-3 p-8">
          <span
            className={`grid size-11 place-items-center rounded-full ${notFound ? "bg-signal-blue-bg text-signal-blue-fg" : "bg-signal-red-bg text-signal-red-fg"}`}
            aria-hidden
          >
            <Icon className="size-5" />
          </span>
          <span className="section-label">{notFound ? "Error 404" : "Unexpected error"}</span>
          <h1 className="text-[30px]">{notFound ? "Page not found" : "Something went wrong"}</h1>
          <p className="text-[15px] text-ink-2">
            {notFound
              ? "The page you’re looking for doesn’t exist or has moved."
              : "This page hit a problem it couldn’t recover from. Reloading usually fixes it, and your saved data is safe."}
          </p>
          {!notFound && import.meta.env.DEV && detail && (
            <pre className="max-h-48 w-full overflow-auto rounded-xl bg-canvas p-3 font-mono text-xs">{detail}</pre>
          )}
          <div className="flex gap-2 pt-2">
            <Button asChild>
              <Link to="/dashboard">
                <LayoutDashboard /> Go to dashboard
              </Link>
            </Button>
            {!notFound && (
              <Button variant="outline" onClick={() => location.reload()}>
                <RotateCw /> Reload page
              </Button>
            )}
          </div>
        </div>
      </Effect>
    </main>
  );
}

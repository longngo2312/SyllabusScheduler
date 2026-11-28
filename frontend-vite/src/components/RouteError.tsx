import Corners from "@/components/ui/Corners";
import { Button } from "@/components/ui/button";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";

/** Route ErrorBoundary and catch-all 404 page. */
export default function RouteError() {
  const err = useRouteError();
  // No error means we were rendered by the "*" route: an unknown URL.
  const notFound = !err || (isRouteErrorResponse(err) && err.status === 404);
  const detail = err instanceof Error ? err.stack : err ? JSON.stringify(err, null, 2) : "";

  return (
    <main className="grid min-h-svh place-items-center bg-background bg-blueprint-grid p-6">
      <div className="relative flex w-full max-w-lg flex-col items-start gap-3 border bg-background p-8 shadow-md">
        <Corners />
        <span className="text-[11px] tracking-widest text-steel-700 uppercase">
          {notFound ? "Error 404" : "Unexpected error"}
        </span>
        <h1 className="text-4xl">{notFound ? "Page not found" : "Something went wrong"}</h1>
        <p className="text-muted-foreground">
          {notFound
            ? "The page you’re looking for doesn’t exist or has moved."
            : "This page hit a problem it couldn’t recover from. Reloading usually fixes it, and your saved data is safe."}
        </p>
        {!notFound && import.meta.env.DEV && detail && (
          <pre className="max-h-48 w-full overflow-auto bg-secondary p-3 text-xs">{detail}</pre>
        )}
        <div className="flex gap-2 pt-2">
          <Button asChild className="relative h-9 px-4">
            <Link to="/dashboard">
              <Corners />
              Go to dashboard
            </Link>
          </Button>
          {!notFound && (
            <Button variant="outline" className="h-9 px-4" onClick={() => location.reload()}>
              Reload page
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}

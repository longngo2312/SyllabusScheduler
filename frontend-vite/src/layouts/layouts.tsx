import { useLogout } from "@/hooks/auth/useLogout";
import { useAuth } from "@/store/authStore";
import { useData } from "@/store/dataStore";
import { useEffect } from "react";
import { Link, Navigate, NavLink, Outlet } from "react-router";

const NAV = [
  ["Dashboard", "/dashboard"],
  ["Courses", "/dashboard/courses"],
  ["Upload syllabus", "/dashboard/uploaded-syllabus"],
  ["Busy weeks", "/dashboard/busy-week"],
] as const;

export default function MainLayout() {
  const { token, user } = useAuth();
  const { courses, error, load, clearError } = useData();
  const logout = useLogout();

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  // Guard: also fires mid-session when the API answers 401 and clears the token.
  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="grid h-svh grid-cols-[220px_minmax(0,1fr)] bg-background">
      <aside className="flex flex-col gap-0.5 overflow-y-auto border-r px-3.5 py-[22px]">
        <div className="flex items-center gap-[9px] px-2 pb-[22px]">
          <div className="size-5 bg-steel-900" />
          <span className="font-heading text-lg font-semibold">
            Syllabus Scheduler
          </span>
        </div>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(([label, to]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `px-2.5 py-[7px] text-sm ${isActive ? "bg-steel-100 font-medium text-steel-800" : "hover:bg-neutral-100"}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="px-2.5 pt-[22px] pb-2 text-[11px] tracking-widest text-neutral-600 uppercase">
          Courses
        </div>
        {courses.length === 0 && (
          <p className="px-2.5 text-xs text-muted-foreground">No courses yet.</p>
        )}
        {courses.map((c) => (
          <Link
            key={c.id}
            to={`/dashboard/courses?id=${c.id}`}
            className="flex items-center gap-[9px] px-2.5 py-1.5 text-[13px] hover:bg-neutral-100"
          >
            <span className="size-[9px] flex-none" style={{ background: c.color }} />
            {c.code}
          </Link>
        ))}
        <div className="mt-auto flex items-center justify-between gap-2 border-t px-2 pt-3">
          <span className="truncate text-sm font-medium">{user?.username}</span>
          <button
            type="button"
            className="text-xs text-steel-700 hover:text-steel-900"
            onClick={logout}
          >
            Log out
          </button>
        </div>
      </aside>
      <Outlet />
      {error && (
        <div
          role="alert"
          className="fixed right-5 bottom-5 flex max-w-sm items-start gap-3 border border-destructive/40 bg-background px-4 py-3 text-sm text-destructive shadow-md"
        >
          <span className="flex-1">{error}</span>
          <button type="button" aria-label="Dismiss" onClick={clearError}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}

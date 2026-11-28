import { PageTransition } from "@/components/animate-ui/components/page-transition";
import { useLogout } from "@/hooks/auth/useLogout";
import { getMe } from "@/services/api";
import { useAuth } from "@/store/authStore";
import { useData } from "@/store/dataStore";
import { toast } from "@/store/toastStore";
import { Highlight, HighlightItem } from "@animate-ui/react/primitives/effects/highlight";
import {
  blur,
  ReducedMotionConfig,
  scale,
  spring,
  transition,
  useTempoTransition,
} from "@animate-ui/react/utils/motion";
import {
  BarChart3,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router";

// Upload syllabus isn't a nav entry: it's reached from the Dashboard's "Upload syllabus" button.
const NAV: [string, string, LucideIcon][] = [
  ["Dashboard", "/dashboard", CalendarDays],
  ["Courses", "/dashboard/courses", BookOpen],
  ["Busy weeks", "/dashboard/busy-week", BarChart3],
];

// Sidebar column: the full panel, or room for the collapsed pill (16px inset + 48px pill).
const OPEN_WIDTH = 248;
const PILL_WIDTH = 64;
// The sidebar is white like every card, so panel → pill is one surface: only its edge changes,
// a hairline on the right becoming the card lift. Same shadow structure both ways so it interpolates.
const EDGE_SHADOW = "1px 0 0 0 rgba(229,229,234,1), 0 8px 24px 0 rgba(0,0,0,0)"; // --color-separator
const CARD_SHADOW = "0 1px 2px 0 rgba(0,0,0,0.04), 0 8px 24px 0 rgba(0,0,0,0.05)"; // --shadow-card
const COLLAPSE_KEY = "nav-collapsed";

export default function MainLayout() {
  const { token, setAuth } = useAuth();
  const load = useData((s) => s.load);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === "1");
  const collapse = useTempoTransition(transition.collapse);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    if (!token) return;
    load();
    // Confirm the stored session still maps to a user (the dev backend forgets users on restart).
    // 401 is handled inside api(); a network error keeps the session so offline refreshes don't log out.
    getMe()
      .then((u) => setAuth(u, token))
      .catch((e) => {
        if (e.status === 404) {
          useAuth.getState().logout();
          toast.error("Session expired", "Your account wasn’t found. Please sign in again.");
        }
      });
  }, [token, load, setAuth]);

  // Guard: also fires mid-session when the API answers 401 and clears the token.
  if (!token) return <Navigate to="/login" replace />;

  return (
    <ReducedMotionConfig>
      <div className="relative flex h-svh bg-canvas">
        {/* The column resizes on transition.collapse, the page beside it with it (one curve). */}
        <motion.div
          className="flex-none"
          initial={false}
          animate={{ width: collapsed ? PILL_WIDTH : OPEN_WIDTH }}
          transition={collapse}
        />
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
        {/* Route changes: the page zooms in from 0.94 while the old one leaves (view transition). */}
        <PageTransition effect="zoom" className="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,1fr)]">
          <Outlet />
        </PageTransition>
      </div>
    </ReducedMotionConfig>
  );
}

/** A label that fades into blur.icon on the collapse's first half and back on the expand's last half. */
function Label({ show, children, className, enter, leave }: {
  show: boolean;
  children: ReactNode;
  className?: string;
  enter: Transition;
  leave: Transition;
}) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {show && (
        <motion.span
          layout="position"
          initial={{ opacity: 0, filter: blur.icon }}
          animate={{ opacity: 1, filter: "blur(0px)", transition: enter }}
          exit={{ opacity: 0, filter: blur.icon, transition: leave }}
          className={className}
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/**
 * Open: the white panel, a collapse button top right. Collapsed: the panel morphs (layout, on
 * transition.collapse) into a card pill on the left holding the logo, the pages' icons and the
 * courses' colors, each gliding to its place; the collapse button glides into the logo, which
 * becomes the expand button.
 */
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const user = useAuth((s) => s.user);
  const courses = useData((s) => s.courses);
  const logout = useLogout();
  const { pathname, search } = useLocation();
  const active = NAV.find(([, to]) => pathname.replace(/\/$/, "") === to)?.[1] ?? null;
  const activeCourse = pathname.startsWith("/dashboard/courses") ? new URLSearchParams(search).get("id") : null;

  const collapse = useTempoTransition(transition.collapse);
  const labelOut = useTempoTransition(transition.collapseLabel);
  const swap = useTempoTransition(transition.swap);
  const fade = useTempoTransition(transition.fade);
  const reflow = useTempoTransition(spring.reflow);
  const labelIn = { ...labelOut, delay: (collapse.duration ?? 0.28) - (labelOut.duration ?? 0.14) };
  const open = !collapsed;

  // The toggle icon stays visible on the logo while it lands, then gives way to the logo's own icon.
  const [landing, setLanding] = useState(false);
  const toggled = useRef(false);
  const collapseBtn = useRef<HTMLButtonElement>(null);
  const expandBtn = useRef<HTMLButtonElement>(null);
  const toggle = () => {
    toggled.current = true;
    if (!collapsed) setLanding(true);
    onToggle();
  };
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    // A17: focus moves with the motion, to the button that now toggles it back.
    (collapsed ? expandBtn : collapseBtn).current?.focus({ preventScroll: true });
    if (!collapsed) return;
    const t = setTimeout(() => setLanding(false), ((collapse.duration ?? 0.28) + 0.12) * 1000);
    return () => clearTimeout(t);
  }, [collapsed, collapse.duration]);

  const iconSwap = {
    shown: { opacity: 1, scale: 1, filter: "blur(0px)", transition: swap },
    hidden: { opacity: 0, scale: scale.icon, filter: blur.icon, transition: swap },
  };
  // Rows and rails resize with the panel; `layout` on each keeps what they hold from stretching (B9).
  const item = collapsed
    ? "relative grid size-9 place-items-center rounded-full"
    : "relative flex h-9 w-full items-center gap-2.5 rounded-lg px-3";

  return (
    <motion.aside
      id="app-sidebar"
      layout
      initial={false}
      animate={{ borderRadius: collapsed ? 24 : 0, boxShadow: collapsed ? CARD_SHADOW : EDGE_SHADOW }}
      transition={collapse}
      className={`absolute z-30 flex flex-col overflow-hidden bg-card text-ink-2 ${collapsed ? "top-4 left-4 w-12 items-center gap-1 p-1.5" : "top-0 left-0 h-full w-[248px] px-3 py-5"}`}
    >
      {/* Header: the logo; open, the name and the collapse button beside it. */}
      <motion.div layout transition={collapse} className={collapsed ? "" : "mb-6 flex items-center gap-1.5 pl-1"}>
        {collapsed ? (
          <motion.button
            ref={expandBtn}
            layout="position"
            transition={collapse}
            type="button"
            onClick={toggle}
            aria-label="Expand sidebar"
            aria-expanded={false}
            aria-controls="app-sidebar"
            title="Expand sidebar"
            initial={false}
            animate={landing ? "toggle" : "logo"}
            whileHover="toggle"
            whileFocus="toggle"
            className="block rounded-full focus-visible:ring-3 focus-visible:ring-ignition/40 focus-visible:outline-none"
          >
            <motion.span
              layoutId="nav-logo"
              transition={collapse}
              className="relative grid size-9 place-items-center bg-ignition text-white shadow-sm"
              style={{ borderRadius: 18 }}
            >
              <motion.span variants={{ logo: iconSwap.shown, toggle: iconSwap.hidden }} className="grid place-items-center">
                <CalendarCheck2 className="size-[18px]" aria-hidden />
              </motion.span>
              <motion.span
                layoutId="nav-toggle"
                transition={collapse}
                variants={{ logo: iconSwap.hidden, toggle: iconSwap.shown }}
                className="absolute inset-0 grid place-items-center"
              >
                <PanelLeftOpen className="size-[18px]" aria-hidden />
              </motion.span>
            </motion.span>
          </motion.button>
        ) : (
          <>
            <Link to="/dashboard" className="flex min-w-0 flex-1 items-center gap-2">
              <motion.span
                layoutId="nav-logo"
                transition={collapse}
                className="grid size-9 flex-none place-items-center bg-ignition text-white shadow-sm"
                style={{ borderRadius: 12 }}
              >
                <CalendarCheck2 className="size-[18px]" aria-hidden />
              </motion.span>
              <Label show={open} enter={labelIn} leave={labelOut} className="truncate text-[14px] font-semibold tracking-tight text-ink">
                Syllabus Scheduler
              </Label>
            </Link>
            <button
              ref={collapseBtn}
              type="button"
              onClick={toggle}
              aria-label="Collapse sidebar"
              aria-expanded
              aria-controls="app-sidebar"
              title="Collapse sidebar"
              className="grid size-8 flex-none place-items-center rounded-lg text-ink-2 transition-colors hover:bg-canvas hover:text-ink focus-visible:ring-3 focus-visible:ring-ignition/40 focus-visible:outline-none"
            >
              <motion.span layoutId="nav-toggle" transition={collapse} className="grid place-items-center">
                <PanelLeftClose className="size-[18px]" aria-hidden />
              </motion.span>
            </button>
          </>
        )}
      </motion.div>

      <Divider show={collapsed} enter={labelIn} leave={labelOut} />

      {/* Pages: one surface glides to the current page on spring.selection. */}
      <Highlight
        controlledItems
        value={active}
        click={false}
        transition={spring.selection}
        className="inset-0 bg-accent"
        style={{ borderRadius: collapsed ? 18 : 8 }}
      >
        <motion.nav layout transition={collapse} aria-label="Main" className={collapsed ? "" : "w-full"}>
          <ul className="flex flex-col gap-1">
            {NAV.map(([text, to, Icon]) => (
              <HighlightItem key={to} value={to} as={motion.li} layout transition={collapse}>
                <NavLink
                  to={to}
                  end
                  aria-label={collapsed ? text : undefined}
                  title={collapsed ? text : undefined}
                  className={({ isActive }) =>
                    `${item} text-[14px] transition-colors duration-200 ${isActive ? "font-medium text-ignition" : "hover:bg-canvas hover:text-ink"}`
                  }
                >
                  <motion.span layout="position" transition={collapse} className="grid place-items-center">
                    <Icon className="size-[18px]" aria-hidden />
                  </motion.span>
                  <Label show={open} enter={labelIn} leave={labelOut} className="truncate">
                    {text}
                  </Label>
                </NavLink>
              </HighlightItem>
            ))}
          </ul>
        </motion.nav>
      </Highlight>

      <Divider show={collapsed && courses.length > 0} enter={labelIn} leave={labelOut} />

      {/* Courses: open, a list; collapsed, their colors. */}
      <motion.div layout transition={collapse} className={collapsed ? "" : "mt-7 min-h-0 w-full flex-1 overflow-y-auto"}>
        <Label show={open} enter={labelIn} leave={labelOut} className="mb-1.5 block px-3 text-[11px] font-semibold tracking-wider text-ink-2/70 uppercase">
          Courses
        </Label>
        {open && courses.length === 0 && <p className="px-3 text-[13px] text-ink-2/70">No courses yet.</p>}
        <ul className="flex flex-col gap-1" aria-label="Courses">
          {/* Courses added (a confirmed syllabus) rise in; removed ones fade and the rest close the gap. */}
          <AnimatePresence mode="popLayout" initial={false}>
            {courses.map((c) => {
              const openCount = c.deadlines.filter((d) => !d.completed).length;
              const current = c.id === activeCourse;
              return (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0, transition: { ...reflow, opacity: fade } }}
                  exit={{ opacity: 0, scale: 0.96, transition: fade }}
                  transition={collapse}
                >
                  <Link
                    to={`/dashboard/courses?id=${c.id}`}
                    aria-label={collapsed ? `${c.code}, ${openCount} open` : undefined}
                    aria-current={current ? "page" : undefined}
                    title={collapsed ? c.code : undefined}
                    className={`${item} text-[13px] transition-colors duration-200 ${current ? "bg-canvas text-ink" : "hover:bg-canvas hover:text-ink"}`}
                  >
                    <motion.span
                      layout="position"
                      transition={collapse}
                      className={`flex-none rounded-full ${collapsed ? "size-3" : "size-2"} ${current ? "ring-2 ring-offset-2 ring-ignition/30" : ""}`}
                      style={{ background: c.color }}
                    />
                    <Label show={open} enter={labelIn} leave={labelOut} className="flex-1 truncate">
                      {c.code}
                    </Label>
                    <Label show={open && openCount > 0} enter={labelIn} leave={labelOut} className="text-[11px] text-ink-2/70 tabular-nums">
                      {openCount}
                    </Label>
                  </Link>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </motion.div>

      {/* Account: open only. */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            layout="position"
            initial={{ opacity: 0, filter: blur.icon }}
            animate={{ opacity: 1, filter: "blur(0px)", transition: labelIn }}
            exit={{ opacity: 0, filter: blur.icon, transition: labelOut }}
            className="mt-4 flex w-full items-center gap-2.5 border-t border-separator px-2 pt-4"
          >
            <span
              className="grid size-8 flex-none place-items-center rounded-full bg-accent text-[13px] font-semibold text-ignition uppercase"
              aria-hidden
            >
              {user?.username.slice(0, 1)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="truncate text-[13px] font-medium text-ink">{user?.username}</span>
              <span className="truncate text-[11px] text-ink-2">{user?.email}</span>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="grid size-8 place-items-center rounded-lg text-ink-2 transition-colors hover:bg-canvas hover:text-ink focus-visible:ring-3 focus-visible:ring-ignition/40 focus-visible:outline-none"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}

/** The hairline between the pill's groups: fades in as the pill forms. */
function Divider({ show, enter, leave }: { show: boolean; enter: Transition; leave: Transition }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.span
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: enter }}
          exit={{ opacity: 0, transition: leave }}
          className="my-0.5 h-px w-6 flex-none bg-separator"
        />
      )}
    </AnimatePresence>
  );
}

import { PageTransition } from "@/components/animate-ui/components/page-transition";
import ShapeGrid from "@/components/ui/ShapeGrid";
import TechText from "@/components/ui/TechText";
import { useAuth } from "@/store/authStore";
import { Effect, Effects } from "@animate-ui/react/primitives/effects/effect";
import { BarChart3, CalendarCheck2, FileText, Scale } from "lucide-react";
import { Navigate, Outlet } from "react-router";

// Canvas text can't read CSS variables: these mirror --font-heading and --color-ignition.
const HEADING_FONT = '"Inter", system-ui, sans-serif';
const IGNITION = "#3b66dc";

const FEATURES = [
  [FileText, "PDF to calendar in seconds"],
  [Scale, "Grading weights pulled out"],
  [BarChart3, "Busy weeks ranked"],
] as const;

function Auth() {
  const token = useAuth((s) => s.token);
  if (token) return <Navigate to="/dashboard" replace />;
  return (
    <div className="grid min-h-svh overflow-x-clip bg-canvas lg:grid-cols-[minmax(0,1fr)_520px]">
      <div className="relative isolate flex flex-col justify-between gap-10 overflow-hidden px-4 py-8 sm:px-6 lg:px-10 lg:py-14 xl:px-16">
        {/* Desk-calendar sheet, tilted so its left edge recedes. Decorative, so hidden from screen readers. */}
        <div
          aria-hidden
          className="pointer-events-none absolute top-1/2 -right-0.5 -z-10 hidden -translate-y-1/2 lg:block"
          style={{ perspective: 1400 }}
        >
          <div
            className="relative rounded-card border border-separator bg-card p-6 pt-9 shadow-[0_40px_80px_-30px_rgba(15,23,42,0.35)]"
            style={{ transform: "rotateY(-24deg) rotateX(4deg)" }}
          >
            <div className="absolute inset-x-8 -top-3 flex justify-between">
              {Array.from({ length: 22 }, (_, k) => (
                <span key={k} className="h-6 w-1.5 rounded-full bg-control-line/50 ring-1 ring-ink/10" />
              ))}
            </div>
            <div className="mb-4 inline-flex items-baseline gap-2 rounded-full bg-signal-blue-bg px-3.5 py-1 text-signal-blue-fg">
              <span className="text-sm font-semibold">#11</span>
              <span className="text-2xl font-bold tracking-tight">November</span>
              <span className="text-sm font-semibold">2026</span>
            </div>
            <div className="grid w-[504px] grid-cols-7 rounded-xl bg-sidebar py-2 text-center text-[14px] font-medium text-sidebar-ink">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, k) => (
                <span key={day} className={k >= 5 ? "text-[#9db5f0]" : ""}>
                  {day}
                </span>
              ))}
            </div>
            <ShapeGrid
              calendar
              cellSize={72}
              direction="up"
              lineColor="rgba(29, 29, 31, 0.07)"
              hoverColor={IGNITION}
              speed={0.25}
              fade={0}
              // Inline because ShapeGrid.css is unlayered and would beat Tailwind utilities.
              style={{ width: 504, height: 360 }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-ignition text-white shadow-sm">
            <CalendarCheck2 className="size-5" aria-hidden />
          </span>
          <span className="text-[19px] font-semibold tracking-tight">Syllabus Scheduler</span>
        </div>
        <div className="flex max-w-[560px] flex-col gap-5">
          <h1>
            <TechText
              text={"Every syllabus, every\ndeadline, one system."}
              fontFamily={HEADING_FONT}
              fontWeight={700}
              fontSize={64}
              letterSpacing={-0.03}
              align="left"
              accentColor={IGNITION}
              // Cancels TechText's 5% inset; the ratio lets the text scale with the column.
              // No pointer events: the sweep is the only effect, hover and drag stay off.
              style={{
                pointerEvents: "none",
                width: "111.11%",
                height: "auto",
                aspectRatio: "4.2 / 1",
                marginLeft: "-5.56%",
              }}
            />
          </h1>
          <Effect fade slide={{ offset: 16 }} blur={{ initialBlur: 2 }}>
            <p className="max-w-[480px] text-[17px] leading-normal text-ink-2">
              Upload your course PDFs and sync Canvas. Dates, grading weights and policies are pulled
              out for you to review.
            </p>
          </Effect>
        </div>
        {/* "More": the feature pills follow the subtitle, 100ms apart. */}
        <ul className="flex flex-wrap gap-2">
          <Effects asChild fade slide={{ offset: 12 }} blur={{ initialBlur: 4 }} delay={150} holdDelay={100}>
            {FEATURES.map(([Icon, label]) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-full bg-card px-3.5 py-2 text-[14px] font-medium text-ink shadow-card"
              >
                <Icon className="size-4 text-ignition" aria-hidden />
                {label}
              </li>
            ))}
          </Effects>
        </ul>
      </div>
      <main className="flex items-center justify-center border-t border-separator px-4 py-10 sm:px-6 lg:border-t-0 lg:border-l lg:p-12">
        <Effect className="w-full" fade slide={{ offset: 16 }} blur={{ initialBlur: 4 }}>
          <PageTransition className="flex w-full justify-center" effect="zoom">
            <Outlet />
          </PageTransition>
        </Effect>
      </main>
    </div>
  );
}

export default Auth;

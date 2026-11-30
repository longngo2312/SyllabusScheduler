import { CATEGORIES } from "@/@types/models";
import { Checkbox } from "@animate-ui/react/primitives/radix-ui";
import { Check } from "lucide-react";

export const FIELD = "h-9";
export const SELECT =
  "h-9 rounded-xl border border-input/60 bg-card px-2.5 text-[14px] text-ink outline-none transition-[border-color,box-shadow] duration-200 hover:border-input focus-visible:border-ignition focus-visible:ring-3 focus-visible:ring-ignition/20";

/** Category options, keeping an unknown current value (e.g. from extraction) selectable. */
export function CategoryOptions({ current }: { current?: string }) {
  const list: string[] = [...CATEGORIES];
  if (current && !list.includes(current)) list.push(current);
  return list.map((c) => (
    <option key={c} value={c}>
      {c}
    </option>
  ));
}

/** RetailAutoParts signal badge: tinted pill with a dot. */
const TONES = {
  blue: "bg-signal-blue-bg text-signal-blue-fg",
  green: "bg-signal-green-bg text-signal-green-fg",
  amber: "bg-signal-amber-bg text-signal-amber-fg",
  red: "bg-signal-red-bg text-signal-red-fg",
  gray: "bg-canvas text-ink-2",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${TONES[tone]}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {children}
    </span>
  );
}

/** Done toggle: the box fills, then its check draws itself (transition.check). */
export function DoneCheckbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Checkbox.Root
      checked={checked}
      onCheckedChange={(v) => onChange(v === true)}
      aria-label={label}
      className="grid size-[18px] flex-none place-items-center rounded-md border border-input/70 bg-card text-white transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ignition/30 focus-visible:outline-none data-[state=checked]:border-ignition data-[state=checked]:bg-ignition"
    >
      <Checkbox.Indicator>
        <Check className="size-3" strokeWidth={3.5} />
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

export const SOURCE_TONE: Record<string, Tone> = { Syllabus: "blue", Canvas: "amber", Manual: "gray" };

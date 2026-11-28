import { CATEGORIES } from "@/@types/models";

export const FIELD = "h-8 bg-secondary";
export const SELECT =
  "h-8 border border-input bg-secondary px-2 text-sm outline-none focus-visible:border-ring";

/** Category options, keeping an unknown current value (e.g. from Claude) selectable. */
export function CategoryOptions({ current }: { current?: string }) {
  const list: string[] = [...CATEGORIES];
  if (current && !list.includes(current)) list.push(current);
  return list.map((c) => (
    <option key={c} value={c}>
      {c}
    </option>
  ));
}

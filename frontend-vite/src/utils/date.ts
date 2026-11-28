/** Local YYYY-MM-DD (toISOString would shift to UTC). */
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Parse YYYY-MM-DD as local midnight. */
export const parseIso = (s: string) => new Date(`${s}T00:00`);

export const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Sunday of d's week. */
export const weekStart = (d: Date) => addDays(d, -d.getDay());

export const shortDate = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

import { daysMatching, WEEKDAY_NAMES, WEEKDAYS, type Weekday, type WeeklyHours } from "./weekly-hours";

/** What copying one day's hours does to another day, as the C26 and C26b rows say. */
export type CopyEffect = "same" | "replaces" | "turns-on" | "turns-off";
export type CopyTarget = { day: Weekday; effect: CopyEffect };

export function copyTargets(input: { weekly: WeeklyHours; from: Weekday }): CopyTarget[] {
  const matching = new Set(daysMatching(input));
  const source = input.weekly[input.from];
  return WEEKDAYS.filter((day) => day !== input.from).map((day): CopyTarget => {
    if (matching.has(day)) return { day, effect: "same" };
    const target = input.weekly[day];
    if (source.enabled && !target.enabled) return { day, effect: "turns-on" };
    if (!source.enabled && target.enabled) return { day, effect: "turns-off" };
    return { day, effect: "replaces" };
  });
}

const WEEKEND: ReadonlySet<Weekday> = new Set(["sat", "sun"]);
const isWeekend = (day: Weekday) => WEEKEND.has(day);

/**
 * The days ticked when the popover opens: the source's own kind of day (weekdays or weekend) whose hours differ,
 * else any other enabled day whose hours differ. Days that would turn on are left for the creator to pick.
 * This reproduces both drawn states: Monday ticks Tuesday to Friday (C26), and once those match, Tuesday ticks
 * Saturday (C26b).
 */
export function defaultCopySelection(input: { weekly: WeeklyHours; from: Weekday }): Weekday[] {
  const replaceable = copyTargets(input)
    .filter((target) => target.effect === "replaces")
    .map((target) => target.day);
  const sameKind = replaceable.filter((day) => isWeekend(day) === isWeekend(input.from));
  return sameKind.length > 0 ? sameKind : replaceable;
}

const SHORT_NAMES: Record<Weekday, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

/** "Mon, Wed, Thu and Fri". */
export function shortDayList(days: readonly Weekday[]): string {
  const names = days.map((day) => SHORT_NAMES[day]);
  const last = names.at(-1);
  if (last === undefined) return "";
  if (names.length === 1) return last;
  return `${names.slice(0, -1).join(", ")} and ${last}`;
}

/** "Copy to 4 days", or "Copy to Saturday" for one day. */
export function copyButtonLabel(days: readonly Weekday[]): string {
  const [only] = days;
  if (days.length === 0 || only === undefined) return "Copy";
  return days.length === 1 ? `Copy to ${WEEKDAY_NAMES[only]}` : `Copy to ${days.length} days`;
}

export interface BusinessHours {
  startHour: number;
  endHour: number;
  timeZone: "UTC";
}

export const DEFAULT_BUSINESS_HOURS: BusinessHours = {
  startHour: 9,
  endHour: 17,
  timeZone: "UTC",
};

const MINUTES_PER_HOUR = 60;
function isWorkingDay(date: Date): boolean {
  const day = date.getUTCDay();
  return day !== 0 && day !== 6;
}

function atBusinessStart(date: Date, hours: BusinessHours): Date {
  return new Date(Date.UTC(
    date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hours.startHour,
  ));
}

function nextBusinessStart(date: Date, hours: BusinessHours): Date {
  const result = atBusinessStart(date, hours);
  result.setUTCDate(result.getUTCDate() + 1);
  while (!isWorkingDay(result)) result.setUTCDate(result.getUTCDate() + 1);
  return result;
}

export function normaliseBusinessTime(start: Date, hours: BusinessHours): Date {
  if (!Number.isInteger(hours.startHour) || !Number.isInteger(hours.endHour) ||
      hours.startHour < 0 || hours.endHour > 24 || hours.startHour >= hours.endHour) {
    throw new Error("Business hours must be whole hours with a valid start and end");
  }

  if (!isWorkingDay(start)) {
    const result = atBusinessStart(start, hours);
    while (!isWorkingDay(result)) result.setUTCDate(result.getUTCDate() + 1);
    return result;
  }

  const minuteOfDay = start.getUTCHours() * MINUTES_PER_HOUR + start.getUTCMinutes();
  const opensAt = hours.startHour * MINUTES_PER_HOUR;
  const closesAt = hours.endHour * MINUTES_PER_HOUR;
  if (minuteOfDay < opensAt) return atBusinessStart(start, hours);
  if (minuteOfDay >= closesAt) return nextBusinessStart(start, hours);
  return new Date(start);
}

export function addBusinessMinutes(start: Date, minutes: number, hours = DEFAULT_BUSINESS_HOURS): Date {
  if (!Number.isInteger(minutes) || minutes < 0) {
    throw new Error("Business minutes must be a non-negative whole number");
  }

  let current = normaliseBusinessTime(start, hours);
  let remaining = minutes;
  while (remaining > 0) {
    const close = new Date(Date.UTC(
      current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate(), hours.endHour,
    ));
    const available = Math.floor((close.getTime() - current.getTime()) / 60_000);
    if (remaining <= available) return new Date(current.getTime() + remaining * 60_000);
    remaining -= available;
    current = nextBusinessStart(current, hours);
  }
  return current;
}

import { describe, expect, test } from "bun:test";
import { addBusinessMinutes } from "./business-hours";

const utc = (value: string): Date => new Date(`${value}Z`);

describe("addBusinessMinutes", () => {
  test("calculates within a business day and preserves zero durations", () => {
    expect(addBusinessMinutes(utc("2026-08-24T10:00:00"), 90).toISOString()).toBe("2026-08-24T11:30:00.000Z");
    expect(addBusinessMinutes(utc("2026-08-24T10:00:00"), 0).toISOString()).toBe("2026-08-24T10:00:00.000Z");
  });

  test("normalises before opening, after closing, and weekends", () => {
    expect(addBusinessMinutes(utc("2026-08-24T07:00:00"), 30).toISOString()).toBe("2026-08-24T09:30:00.000Z");
    expect(addBusinessMinutes(utc("2026-08-24T18:00:00"), 30).toISOString()).toBe("2026-08-25T09:30:00.000Z");
    expect(addBusinessMinutes(utc("2026-08-22T12:00:00"), 30).toISOString()).toBe("2026-08-24T09:30:00.000Z");
  });

  test("crosses business days and weekends", () => {
    expect(addBusinessMinutes(utc("2026-08-21T16:30:00"), 120).toISOString()).toBe("2026-08-24T10:30:00.000Z");
    expect(addBusinessMinutes(utc("2026-08-24T09:00:00"), 1_440).toISOString()).toBe("2026-08-26T17:00:00.000Z");
  });
});

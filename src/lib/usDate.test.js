import { formatUSDate, formatUSDateTime, formatUSMonthDay } from "./usDate";

// Built from local parts, so the expectations hold in any time zone the test
// runs in (the helpers show the viewer's local day, as the old code did).
const d = new Date(2026, 11, 6, 15, 5); // 6 Dec 2026, 3:05 PM local

describe("formatUSDate", () => {
  it("is MM/DD/YYYY with leading zeros", () => {
    expect(formatUSDate(d)).toBe("12/06/2026");
    expect(formatUSDate(new Date(2027, 0, 9))).toBe("01/09/2027");
  });
  it("takes a Date, an ISO string, a timestamp or a dayjs-like object", () => {
    expect(formatUSDate(d.toISOString())).toBe("12/06/2026");
    expect(formatUSDate(d.getTime())).toBe("12/06/2026");
    expect(formatUSDate({ toDate: () => d })).toBe("12/06/2026");
  });
  it("never shows the computer's own format (day first on an Indian or UK PC)", () => {
    expect(formatUSDate(new Date(2026, 11, 16))).not.toBe("16/12/2026");
    expect(formatUSDate(new Date(2026, 11, 16))).toBe("12/16/2026");
  });
  it("empty or bad input gives the fallback, not 'Invalid Date'", () => {
    expect(formatUSDate(null)).toBe("");
    expect(formatUSDate(undefined)).toBe("");
    expect(formatUSDate("")).toBe("");
    expect(formatUSDate("not a date")).toBe("");
    expect(formatUSDate(null, "—")).toBe("—");
  });
  it("defaults to today", () => {
    const t = new Date();
    const mm = String(t.getMonth() + 1).padStart(2, "0");
    const dd = String(t.getDate()).padStart(2, "0");
    expect(formatUSDate()).toBe(`${mm}/${dd}/${t.getFullYear()}`);
  });
});

describe("formatUSDateTime", () => {
  it("is MM/DD/YYYY h:mm AM/PM", () => {
    expect(formatUSDateTime(d)).toBe("12/06/2026 3:05 PM");
    expect(formatUSDateTime(new Date(2026, 0, 1, 0, 0))).toBe("01/01/2026 12:00 AM");
    expect(formatUSDateTime(new Date(2026, 0, 1, 12, 30))).toBe("01/01/2026 12:30 PM");
  });
  it("bad input gives the fallback", () => {
    expect(formatUSDateTime(null)).toBe("");
    expect(formatUSDateTime("x", "N/A")).toBe("N/A");
  });
});

describe("formatUSMonthDay", () => {
  it("is month first: 'Dec 6', not '06 Dec'", () => {
    expect(formatUSMonthDay(d)).toBe("Dec 6");
    expect(formatUSMonthDay(new Date(2027, 0, 15))).toBe("Jan 15");
  });
  it("bad input gives the fallback", () => {
    expect(formatUSMonthDay(undefined)).toBe("");
  });
});

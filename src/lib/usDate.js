// src/lib/usDate.js
//
// One US date format everywhere in the client portal (v1.51.0; same helper as admin v1.112.0).
//
// Many screens used toLocaleDateString() / toLocaleString() with no locale, so
// the date followed the viewer's computer: 16/12/2026 on an Indian or UK PC,
// 12/16/2026 on a US one. Others used "December 16th, 2026", "16 Dec 2026" or
// "16 Dec". The date pickers already use MM/DD/YYYY, so that is the format.
//
// The day shown is the viewer's local day, exactly as before; only the
// layout changes. Called with no argument: now. Called with an empty or
// unreadable value (null, undefined, "", "not a date"): the fallback
// (default ""), never "Invalid Date".
import dayjs from "dayjs";

const formatter = (pattern) =>
  function format(...args) {
    if (args.length === 0) return dayjs().format(pattern);
    const [value, fallback = ""] = args;
    if (value === null || value === undefined || value === "") return fallback;
    const raw = typeof value.toDate === "function" ? value.toDate() : value;
    const d = dayjs(raw);
    return d.isValid() ? d.format(pattern) : fallback;
  };

/** 12/06/2026 */
export const formatUSDate = formatter("MM/DD/YYYY");

/** 12/06/2026 3:05 PM */
export const formatUSDateTime = formatter("MM/DD/YYYY h:mm A");

/** Dec 6 (compact labels on cards; month first, US order) */
export const formatUSMonthDay = formatter("MMM D");

export default formatUSDate;

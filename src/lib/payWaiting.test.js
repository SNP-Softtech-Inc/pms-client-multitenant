import { startWaiting, readWaiting, clearWaiting, waitOutcome, WAIT_SLOW_AFTER_MS } from "./payWaiting";

const KEY = "inv1,inv2";
const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

describe("remembering that the client went to pay", () => {
  test("start, read back, clear", () => {
    const s = memory();
    startWaiting(KEY, 180, 1000, s);
    expect(readWaiting(KEY, 2000, s)).toEqual({ since: 1000, baseline: 180 });
    clearWaiting(KEY, s);
    expect(readWaiting(KEY, 2000, s)).toBeNull();
  });

  test("other invoices are not affected", () => {
    const s = memory();
    startWaiting(KEY, 180, 1000, s);
    expect(readWaiting("other", 2000, s)).toBeNull();
  });

  test("forgotten after a day, and junk is ignored", () => {
    const s = memory();
    startWaiting(KEY, 180, 0, s);
    expect(readWaiting(KEY, 25 * 3600 * 1000, s)).toBeNull();
    s.setItem("pms-pay-waiting:" + KEY, "{not json");
    expect(readWaiting(KEY, 1, s)).toBeNull();
  });

  test("works without storage (private mode)", () => {
    const broken = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); }, removeItem: () => { throw new Error("x"); } };
    expect(() => startWaiting(KEY, 1, 1, broken)).not.toThrow();
    expect(readWaiting(KEY, 1, broken)).toBeNull();
    expect(() => clearWaiting(KEY, broken)).not.toThrow();
  });
});

describe("what the page shows while waiting", () => {
  const waiting = { since: 0, baseline: 180 };

  test("not waiting", () => {
    expect(waitOutcome({ waiting: null, totalDue: 180, now: 5 })).toBe("idle");
  });

  test("still owed the same: waiting, then slow after 10 minutes", () => {
    expect(waitOutcome({ waiting, totalDue: 180, now: 60000 })).toBe("waiting");
    expect(waitOutcome({ waiting, totalDue: 180, now: WAIT_SLOW_AFTER_MS + 1 })).toBe("slow");
  });

  test("nothing owed: paid", () => {
    expect(waitOutcome({ waiting, totalDue: 0, now: 60000 })).toBe("paid");
  });

  test("less owed than before: received (part payment)", () => {
    expect(waitOutcome({ waiting, totalDue: 80, now: 60000 })).toBe("received");
  });

  test("a cent of rounding is not a payment", () => {
    expect(waitOutcome({ waiting: { since: 0, baseline: 180.004 }, totalDue: 180, now: 1 })).toBe("waiting");
  });
});

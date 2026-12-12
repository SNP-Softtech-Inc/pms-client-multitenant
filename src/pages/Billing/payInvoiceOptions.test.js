// Go-live #7 (Option B): the client pays on the firm's own payment page.
// Render tests are blocked in this repo, so the wiring is checked in the source.
import fs from "fs";
import path from "path";

const liveCode = (rel) =>
  fs
    .readFileSync(path.join(__dirname, rel), "utf8")
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");

const src = liveCode("./PayInvoice.js");

describe("PayInvoice uses the firm's payment links", () => {
  it("loads the firm's enabled payment options", () => {
    expect(src).toContain("invoiceAPI.getPaymentOptions()");
  });

  it("opens only safe https links, in a new tab without access back to the portal", () => {
    expect(src).toContain("isSafePaymentLink(");
    expect(src).toContain('window.open(url, "_blank", "noopener,noreferrer")');
  });

  it("fills the payment page with the total still due and only the invoices still owing, amount still editable", () => {
    expect(src).toContain("prefilledPaymentLink(");
    expect(src).toMatch(/amount:\s*totalDue/);
    expect(src).toMatch(/invoiceNumbers:\s*toPay\.map\(\(row\) => row\.invoicenumber\)/);
    expect(src).not.toMatch(/readOnlyFields/);
  });

  it("says so when the firm has no options", () => {
    expect(src).toContain("Online payment isn't available. Please contact your firm.");
  });
});

// 2026-12-12: the page showed the copy it was opened with, so an invoice
// paid a minute earlier (CPACharge automatic payments) still said Pending
// with the full balance and a Pay button - inviting a second payment.
describe("PayInvoice shows the invoices as they are now", () => {
  it("asks the server for each invoice's current status", () => {
    expect(src).toContain("invoiceAPI.getInvoiceById(id)");
    expect(src).toMatch(/withLatest\(selectedInvoices, latest\)/);
  });

  it("asks again when the client comes back to the tab, and every 20 s while something is owed", () => {
    expect(src).toMatch(/addEventListener\("visibilitychange"/);
    expect(src).toMatch(/addEventListener\("focus"/);
    expect(src).toMatch(/STATUS_POLL_MS = 20000/);
    expect(src).toMatch(/if \(allPaid\) return undefined;/);
    expect(src).toMatch(/removeEventListener\("visibilitychange"/);
    expect(src).toContain("clearInterval(timer)");
  });

  it("balances, total and the payment link use what is still owed", () => {
    expect(src).toContain("balanceDue(row).toFixed(2)");
    expect(src).toMatch(/const totalDue = totalDueOf\(rows\)/);
    expect(src).toMatch(/const toPay = payableRows\(rows\)/);
  });

  it("no payment link opens before the status is known, or when nothing is owed", () => {
    expect(src).toMatch(/if \(!checked \|\| toPay\.length === 0\) return;/);
    expect(src).toMatch(/disabled=\{!checked\}/);
  });

  it("everything paid: says so instead of offering to pay", () => {
    expect(src).toMatch(/allPaid \? \(/);
    expect(src).toContain("Thank you.");
  });

  it("if the server cannot be asked, it still works on the copy it was given", () => {
    expect(src).toMatch(/finally \{[\s\S]*setChecked\(true\)/);
  });
});

// 2026-12-13: after opening the payment page, wait visibly for the payment.
describe("PayInvoice waits for the payment to be confirmed", () => {
  it("remembers what was owed when the payment page opened", () => {
    expect(src).toMatch(/window\.open\(url[\s\S]*startWaiting\(idsKey, totalDue, since\)/);
    expect(src).toContain("readWaiting(idsKey)");
  });

  it("shows a loader instead of the Pay button while waiting", () => {
    expect(src).toMatch(/outcome === "waiting" \? \(/);
    expect(src).toContain("Waiting for your payment to be confirmed…");
    expect(src).toContain('className="animate-spin');
  });

  it("asks every 10 s while waiting", () => {
    expect(src).toMatch(/WAITING_POLL_MS = 10000/);
    expect(src).toMatch(/isWaiting \? WAITING_POLL_MS : STATUS_POLL_MS/);
  });

  it("stops waiting when less is owed, and says so for a part payment", () => {
    expect(src).toMatch(/outcome === "paid" \|\| outcome === "received"/);
    expect(src).toContain("clearWaiting(idsKey)");
    expect(src).toContain("Payment received, thank you.");
  });

  it("after 10 minutes, a calm message with Check again and Show payment options", () => {
    expect(src).toMatch(/outcome === "slow" \? \(/);
    expect(src).toContain("We haven't received confirmation yet.");
    expect(src).toContain("Check again");
    expect(src).toContain("Show payment options");
  });

  it("the client can stop waiting", () => {
    expect(src).toContain("I didn't complete the payment");
    expect(src).toMatch(/onClick=\{stopWaiting\}/);
  });
});

describe("the old browser-side payment is gone", () => {
  it.each([
    ["the AffiniPay API", /api\.affinipay\.com|api\.8am\.com/],
    ["a secret key", /secretKey|Basic \$\{/],
    ["bank details", /routing_?number|account_?number/i],
    ["the AffiniPay test bank numbers", /000000013|1100000005/],
    ["the client marking invoices paid", /updateInvoice|invoiceStatus:\s*"Paid"/],
  ])("contains no %s", (_, pattern) => {
    expect(src).not.toMatch(pattern);
  });
});

it("no file in the client portal calls a payment gateway from the browser", () => {
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return walk(p);
      return /\.(js|jsx)$/.test(e.name) && !e.name.endsWith(".test.js") ? [p] : [];
    });
  const offenders = walk(path.join(__dirname, "../.."))
    .filter((f) => /api\.affinipay\.com|api\.8am\.com|api\.stripe\.com/.test(fs.readFileSync(f, "utf8")))
    .map((f) => path.relative(path.join(__dirname, "../.."), f));
  expect(offenders).toEqual([]);
});

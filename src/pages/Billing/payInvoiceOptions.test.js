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

  it("fills the payment page with the total due and the invoice numbers, amount still editable", () => {
    expect(src).toContain("prefilledPaymentLink(");
    expect(src).toMatch(/amount:\s*totalDue/);
    expect(src).toMatch(/invoiceNumbers:\s*selectedInvoices\.map\(\(row\) => row\.invoicenumber\)/);
    expect(src).not.toMatch(/readOnlyFields/);
  });

  it("says so when the firm has no options", () => {
    expect(src).toContain("Online payment isn't available. Please contact your firm.");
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

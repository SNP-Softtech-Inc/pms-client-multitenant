import { prefilledPaymentLink, formatPrefillAmount } from "./paymentOptions";

const PAGE = "https://secure.cpacharge.com/pages/snp-firm/operating?utm_medium=copy_link";
const params = (url) => Object.fromEntries(new URL(url).searchParams.entries());

describe("prefilledPaymentLink (CPACharge / LawPay / AffiniPay pages)", () => {
  it("fills the amount and invoice number, keeps what the link already had, locks nothing", () => {
    const url = prefilledPaymentLink(PAGE, { amount: 150, invoiceNumbers: ["INV-1042"] });
    expect(url.startsWith("https://secure.cpacharge.com/pages/snp-firm/operating?")).toBe(true);
    expect(params(url)).toEqual({ utm_medium: "copy_link", amount: "150", Invoice: "INV-1042" });
    expect(url).not.toMatch(/readOnlyFields/);
  });

  it("several invoices: their total and their numbers", () => {
    const url = prefilledPaymentLink(PAGE, { amount: 250.5, invoiceNumbers: ["INV-1", "INV-2"] });
    expect(params(url)).toMatchObject({ amount: "250.50", Invoice: "INV-1, INV-2" });
  });

  it("encodes the values", () => {
    const url = prefilledPaymentLink(PAGE, { amount: 10, invoiceNumbers: ["A&B #1"] });
    expect(params(url).Invoice).toBe("A&B #1");
    expect(url).not.toMatch(/A&B/);
  });

  it("works for LawPay and AffiniPay pages too", () => {
    for (const host of ["secure.lawpay.com", "secure.affinipay.com"]) {
      expect(params(prefilledPaymentLink(`https://${host}/pages/x/y`, { amount: 5, invoiceNumbers: ["I-1"] }))).toEqual({
        amount: "5",
        Invoice: "I-1",
      });
    }
  });

  it("leaves any other payment link exactly as the firm saved it", () => {
    const other = "https://pay.example.com/firm?ref=abc";
    expect(prefilledPaymentLink(other, { amount: 150, invoiceNumbers: ["INV-1"] })).toBe(other);
    expect(prefilledPaymentLink("https://evil-cpacharge.com/pages/x", { amount: 1, invoiceNumbers: [] })).toBe(
      "https://evil-cpacharge.com/pages/x",
    );
  });

  it("adds nothing it doesn't have: no amount when nothing is due, no invoice when there is none", () => {
    expect(prefilledPaymentLink(PAGE, { amount: 0, invoiceNumbers: [] })).toBe(PAGE);
    expect(params(prefilledPaymentLink(PAGE, { amount: 0, invoiceNumbers: ["INV-9"] }))).toEqual({
      utm_medium: "copy_link",
      Invoice: "INV-9",
    });
    expect(params(prefilledPaymentLink(PAGE, { amount: 20, invoiceNumbers: ["", null] }))).toEqual({
      utm_medium: "copy_link",
      amount: "20",
    });
  });

  it("the invoice's own amount replaces one already in the saved link", () => {
    const url = prefilledPaymentLink(`${PAGE}&amount=999`, { amount: 150, invoiceNumbers: ["INV-1"] });
    expect(new URL(url).searchParams.getAll("amount")).toEqual(["150"]);
  });

  it("returns an unusable link unchanged", () => {
    expect(prefilledPaymentLink("not a url", { amount: 1, invoiceNumbers: ["I"] })).toBe("not a url");
  });
});

describe("formatPrefillAmount", () => {
  it("whole dollars without cents, otherwise two decimals; nothing for zero or bad input", () => {
    expect(formatPrefillAmount(150)).toBe("150");
    expect(formatPrefillAmount(150.5)).toBe("150.50");
    expect(formatPrefillAmount(0.1 + 0.2)).toBe("0.30");
    expect(formatPrefillAmount(0)).toBe("");
    expect(formatPrefillAmount(-5)).toBe("");
    expect(formatPrefillAmount("abc")).toBe("");
  });
});

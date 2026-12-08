import { paymentLinkError, isSafePaymentLink, paymentOptionErrors, hasErrors } from "./paymentOptions";

describe("payment link rules (same as the server)", () => {
  it("accepts a full https link", () => {
    expect(paymentLinkError("https://secure.affinipay.com/pay/abc123")).toBe("");
    expect(paymentLinkError("  https://paypal.me/firm  ")).toBe("");
  });

  it.each([
    ["", /required/],
    ["http://secure.affinipay.com/pay", /https/],
    ["javascript:alert(1)", /https/],
    ["data:text/html,hi", /https/],
    ["secure.affinipay.com/pay", /full web address/],
    ["https://localhost/pay", /public/],
    ["https://user:pass@pay.example.com/x", /username or password/],
    [`https://pay.example.com/${"x".repeat(2000)}`, /2000/],
  ])("rejects %p", (url, message) => {
    expect(paymentLinkError(url)).toMatch(message);
    expect(isSafePaymentLink(url)).toBe(false);
  });
});

describe("whole form", () => {
  it("is fine with a good label, link and optional note", () => {
    const e = paymentOptionErrors({ label: "Pay by card", url: "https://pay.example.com/x", note: "" });
    expect(hasErrors(e)).toBe(false);
  });

  it("flags each bad field", () => {
    const e = paymentOptionErrors({ label: "x", url: "http://x.example.com", note: "n".repeat(201) });
    expect(e.label).toMatch(/2 to 60/);
    expect(e.url).toMatch(/https/);
    expect(e.note).toMatch(/200/);
    expect(hasErrors(e)).toBe(true);
  });
});

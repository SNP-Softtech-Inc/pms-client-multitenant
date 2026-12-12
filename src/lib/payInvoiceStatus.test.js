import { balanceDue, isPaid, withLatest, payableRows, totalDueOf } from "./payInvoiceStatus";

const row = (over = {}) => ({
  _id: "a",
  invoicenumber: 142,
  invoiceStatus: "Pending",
  balanceDueAmount: 100,
  paidAmount: 0,
  summary: { total: 100 },
  ...over,
});

describe("balanceDue", () => {
  it("a paid invoice owes nothing, whatever an old balance says", () => {
    expect(balanceDue(row({ invoiceStatus: "Paid", balanceDueAmount: 100 }))).toBe(0);
    expect(balanceDue(row({ invoiceStatus: "paid" }))).toBe(0);
  });

  it("partly paid: what is left", () => {
    expect(balanceDue(row({ invoiceStatus: "Partially Paid", balanceDueAmount: 60, paidAmount: 40 }))).toBe(60);
  });

  it("no stored balance: total minus paid", () => {
    expect(balanceDue(row({ balanceDueAmount: undefined, paidAmount: 25 }))).toBe(75);
  });

  it("never negative, and 0 for nonsense", () => {
    expect(balanceDue(row({ balanceDueAmount: -5 }))).toBe(0);
    expect(balanceDue(row({ balanceDueAmount: "abc", summary: {} }))).toBe(0);
    expect(balanceDue(null)).toBe(0);
  });
});

it("isPaid", () => {
  expect(isPaid(row({ invoiceStatus: "Paid" }))).toBe(true);
  expect(isPaid(row({ invoiceStatus: "Partially Paid" }))).toBe(false);
});

describe("withLatest", () => {
  it("takes the server's current status and amounts, keeps the rest", () => {
    const [r] = withLatest([row({ note: "kept" })], {
      a: { _id: "a", invoiceStatus: "Paid", balanceDueAmount: 0, paidAmount: 100, summary: { total: 100 } },
    });
    expect(r).toMatchObject({ invoiceStatus: "Paid", balanceDueAmount: 0, paidAmount: 100, note: "kept", invoicenumber: 142 });
  });

  it("an invoice the server did not return stays as it was", () => {
    const old = row();
    expect(withLatest([old], {})[0]).toBe(old);
    expect(withLatest(null, {})).toEqual([]);
  });
});

describe("what is still to pay", () => {
  const rows = [
    row({ _id: "a", invoicenumber: 1, invoiceStatus: "Paid", balanceDueAmount: 0 }),
    row({ _id: "b", invoicenumber: 2, invoiceStatus: "Partially Paid", balanceDueAmount: 60.1 }),
    row({ _id: "c", invoicenumber: 3, balanceDueAmount: 0.2 }),
  ];

  it("only invoices with a balance", () => {
    expect(payableRows(rows).map((r) => r.invoicenumber)).toEqual([2, 3]);
  });

  it("totals in cents", () => {
    expect(totalDueOf(rows)).toBe(60.3);
    expect(totalDueOf([])).toBe(0);
  });
});

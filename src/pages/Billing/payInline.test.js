// PMS-38: paying for a locked document from Home happens in the dialog and
// opens the document afterwards - as Documents has done since v1.6.0.
// Render tests are blocked in this repo, so the wiring is checked in the source.
import fs from "fs";
import path from "path";

const liveCode = (rel) =>
  fs
    .readFileSync(path.join(__dirname, rel), "utf8")
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");

const surfaces = {
  "Home: pending approvals": "../../components/Home Components/PendingApprovals.js",
  "Home: signing panel": "../../components/Home Components/DocuSealMultiSigner.js",
  Documents: "../../docs-management/DocsFolderTree.js",
};

describe.each(Object.entries(surfaces))("%s", (_, rel) => {
  const src = liveCode(rel);

  it("embeds the payment form with an onPaid callback", () => {
    expect(src).toMatch(/import PayInvoice from "[./]+\/pages\/Billing\/PayInvoice"/);
    expect(src).toContain("onPaid={handlePaidInline}");
  });

  it("no longer sends the client to the separate pay page", () => {
    expect(src).not.toContain('navigate("/payinvoice"');
  });
});

it("Home's pending approvals loads what the payment form needs", () => {
  const src = liveCode(surfaces["Home: pending approvals"]);
  expect(src).toContain("balanceDueAmount:");
  expect(src).toContain("paidAmount:");
});

it("after paying, Home's pending approvals opens the document it was locking", () => {
  const src = liveCode(surfaces["Home: pending approvals"]);
  const paid = src.slice(src.indexOf("const handlePaidInline"));
  expect(paid).toMatch(/setSelectedDoc\(paidDoc\)[\s\S]*setOpenViewer\(true\)/);
});

it("after paying, Home's signing panel opens the document it was locking", () => {
  const src = liveCode(surfaces["Home: signing panel"]);
  const paid = src.slice(src.indexOf("const handlePaidInline"));
  expect(paid).toMatch(/openDocument\(paidFile\.path, paidFile\.name\)/);
});

// v1.23.0: QA found PMS-38 still failing on Home. The two surfaces fixed in
// v1.22.0 are not where Home shows a locked document's invoice - Pending
// Approvals is not rendered at all, and the signing panel lists only
// documents awaiting a signature or approval. Home → Billing is.
describe("Home: billing list", () => {
  const src = liveCode("../../components/Home Components/BillingList.js");

  it("checks which documents the invoice locks before choosing where to pay", () => {
    expect(src).toContain('import { documentsLockedBy } from "../../lib/lockedDocs"');
    expect(src).toMatch(/clientListFoldersAndFiles\(accountId\)[\s\S]*documentsLockedBy\(/);
  });

  it("pays in a dialog when that unlocks a document, and opens it afterwards", () => {
    expect(src).toContain("onPaid={handlePaidInline}");
    const paid = src.slice(src.indexOf("const handlePaidInline"));
    expect(paid).toMatch(/openPaidDocument\(unlocks\[0\]\)/);
  });

  it("keeps the pay page for an invoice that locks nothing, or if the check fails", () => {
    const pay = src.slice(src.indexOf("const handlePayInvoice"), src.indexOf("const closePayDialog"));
    expect(pay).toMatch(/if \(unlocks\.length\)/);
    expect(pay).toMatch(/goToPayPage\(invoice\)/);
    expect(src).toContain('navigate("/payinvoice"');
  });
});

describe("Cancel in an embedded payment form", () => {
  it("PayInvoice calls onCancel instead of going back a page when given one", () => {
    const src = liveCode("./PayInvoice.js");
    expect(src).toContain("onCancel ? onCancel() : window.history.back()");
  });

  it.each([...Object.entries(surfaces), ["Home: billing list", "../../components/Home Components/BillingList.js"]])(
    "%s passes onCancel",
    (_, rel) => {
      expect(liveCode(rel)).toMatch(/<PayInvoice[\s\S]*?onCancel=\{/);
    }
  );
});

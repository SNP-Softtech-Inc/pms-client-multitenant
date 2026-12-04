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

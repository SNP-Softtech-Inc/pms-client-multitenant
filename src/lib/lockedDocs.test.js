// PMS-38 (v1.23.0): Home → Billing finds the documents an invoice is locking,
// so paying it there can open the document, as Documents does.
import { documentsLockedBy } from "./lockedDocs";

const file = (name, invoiceLock, extra = {}) => ({
  type: "file",
  name,
  path: `acc1/Tax/${name}`,
  meta: { invoiceLock },
  ...extra,
});

const tree = [
  {
    type: "folder",
    name: "Tax",
    path: "acc1/Tax",
    meta: { invoiceLock: ["inv1"] }, // a folder lock is not a document
    children: [
      file("return.pdf", ["inv1"]),
      file("shared.pdf", ["inv1", "inv2"]),
      file("other.pdf", ["inv2"]),
      file("open.pdf", []),
      { type: "folder", name: "Deep", path: "acc1/Tax/Deep", children: [file("deep.xlsx", ["inv1"])] },
    ],
  },
];

describe("documentsLockedBy", () => {
  it("lists the documents this invoice alone locks - paying it unlocks them", () => {
    const { unlocks } = documentsLockedBy(tree, "inv1");
    expect(unlocks.map((d) => d.name)).toEqual(["return.pdf", "deep.xlsx"]);
    expect(unlocks[0]).toEqual({ name: "return.pdf", path: "acc1/Tax/return.pdf" });
  });

  it("keeps a document also locked by another invoice apart - it stays locked", () => {
    const { stillLocked } = documentsLockedBy(tree, "inv1");
    expect(stillLocked.map((d) => d.name)).toEqual(["shared.pdf"]);
  });

  it("ignores folders and documents the invoice does not lock", () => {
    const { unlocks, stillLocked } = documentsLockedBy(tree, "inv2");
    expect(unlocks.map((d) => d.name)).toEqual(["other.pdf"]);
    expect(stillLocked.map((d) => d.name)).toEqual(["shared.pdf"]);
  });

  it("compares ids as strings (ObjectIds or strings in the lock list)", () => {
    const t = [file("a.pdf", [{ toString: () => "inv9" }])];
    expect(documentsLockedBy(t, { toString: () => "inv9" }).unlocks).toHaveLength(1);
  });

  it("is empty for no tree, no id, or a file without meta", () => {
    expect(documentsLockedBy(undefined, "inv1")).toEqual({ unlocks: [], stillLocked: [] });
    expect(documentsLockedBy(tree, "")).toEqual({ unlocks: [], stillLocked: [] });
    expect(documentsLockedBy([{ type: "file", name: "x", path: "x" }], "inv1").unlocks).toEqual([]);
  });
});

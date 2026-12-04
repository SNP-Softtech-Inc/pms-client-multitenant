// Files the browser lists but will not read (v1.20.0) - see fileReadCheck.js.
//
// Helper tests plus a source check of the folder-upload drawers: render tests
// are blocked in this repo (decisions.md, 2026-10-24).
import fs from "fs";
import path from "path";
import {
  describeFileReadError,
  findUnreadableFiles,
  isFileReadError,
  unreadableMessage,
} from "./fileReadCheck";

const named = (name) => Object.assign(new Error(`${name} from the browser`), { name });

// A stand-in for File: slice() returns something whose arrayBuffer() either
// resolves or rejects with the given error, as Chrome's Blob does.
const fakeFile = (failWith = null, { onRead } = {}) => ({
  slice: () => ({
    arrayBuffer: async () => {
      if (onRead) await onRead();
      if (failWith) throw failWith;
      return new ArrayBuffer(1);
    },
  }),
});

const item = (relativePath, failWith, opts) => ({ relativePath, file: fakeFile(failWith, opts) });

describe("describeFileReadError", () => {
  it("explains a SecurityError as a .zip or protected-folder problem, with the fix", () => {
    const { title, description } = describeFileReadError(named("SecurityError"));
    expect(title).toMatch(/blocked/i);
    expect(description).toMatch(/\.zip/);
    expect(description).toMatch(/Extract All/);
    expect(description).toMatch(/Desktop or Documents/);
  });

  it("treats NotAllowedError like SecurityError", () => {
    expect(describeFileReadError(named("NotAllowedError"))).toEqual(
      describeFileReadError(named("SecurityError")),
    );
  });

  it("explains NotReadableError as a file in use, downloading or changed", () => {
    const { description } = describeFileReadError(named("NotReadableError"));
    expect(description).toMatch(/open in another program/);
    expect(description).toMatch(/changed after you chose/);
  });

  it("explains NotFoundError as moved or deleted", () => {
    expect(describeFileReadError(named("NotFoundError")).description).toMatch(/moved, renamed or deleted/);
  });

  it("still gives the .zip advice for anything else, including no error at all", () => {
    expect(describeFileReadError(named("EncodingError")).description).toMatch(/Extract All/);
    expect(describeFileReadError(undefined).title).toBeTruthy();
  });

  it("never shows the browser's own wording", () => {
    const { title, description } = describeFileReadError(named("SecurityError"));
    expect(`${title} ${description}`).not.toMatch(/FileSystemFileHandle|getFile|user agent/);
  });
});

describe("isFileReadError", () => {
  it("recognises the browser's file read errors and nothing else", () => {
    ["SecurityError", "NotAllowedError", "NotReadableError", "NotFoundError", "EncodingError"].forEach(
      (name) => expect(isFileReadError(named(name))).toBe(true),
    );
    expect(isFileReadError(new TypeError("x"))).toBe(false);
    expect(isFileReadError(undefined)).toBe(false);
  });
});

describe("findUnreadableFiles", () => {
  it("returns only the files that fail to read, sorted by path, with their error", async () => {
    const blocked = named("SecurityError");
    const result = await findUnreadableFiles([
      item("Tax/b.pdf", blocked),
      item("Tax/ok.pdf"),
      item("Tax/a.pdf", blocked),
    ]);
    expect(result.map((r) => r.path)).toEqual(["Tax/a.pdf", "Tax/b.pdf"]);
    expect(result[0].error).toBe(blocked);
  });

  it("returns nothing when every file reads", async () => {
    expect(await findUnreadableFiles([item("A/1.txt"), item("A/2.txt")])).toEqual([]);
    expect(await findUnreadableFiles([])).toEqual([]);
  });

  it("reads only the first byte of each file", async () => {
    const calls = [];
    const file = { slice: (...args) => { calls.push(args); return { arrayBuffer: async () => new ArrayBuffer(1) }; } };
    await findUnreadableFiles([{ relativePath: "A/big.bin", file }]);
    expect(calls).toEqual([[0, 1]]);
  });

  it("counts a file whose slice() throws as unreadable", async () => {
    const file = { slice: () => { throw named("NotFoundError"); } };
    const result = await findUnreadableFiles([{ relativePath: "A/gone.pdf", file }]);
    expect(result.map((r) => r.error.name)).toEqual(["NotFoundError"]);
  });

  it("falls back to FileReader where Blob has no arrayBuffer()", async () => {
    const blob = new Blob(["x"]);
    const file = { slice: () => Object.assign(blob.slice(0, 1), { arrayBuffer: undefined }) };
    expect(await findUnreadableFiles([{ relativePath: "A/x.txt", file }])).toEqual([]);
  });

  it("never reads more than `concurrency` files at once", async () => {
    let active = 0;
    let peak = 0;
    const onRead = async () => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 1));
      active -= 1;
    };
    const items = Array.from({ length: 20 }, (_, i) => item(`A/${i}.txt`, null, { onRead }));
    await findUnreadableFiles(items, { concurrency: 3 });
    expect(peak).toBe(3);
  });

  it("takes custom accessors for the path and the file", async () => {
    const result = await findUnreadableFiles(
      [{ webkitRelativePath: "B/x.pdf", ...fakeFile(named("SecurityError")) }],
      { pathOf: (f) => f.webkitRelativePath, fileOf: (f) => f },
    );
    expect(result.map((r) => r.path)).toEqual(["B/x.pdf"]);
  });
});

describe("unreadableMessage", () => {
  const blocked = named("SecurityError");

  it("names up to three files and counts the rest", () => {
    const list = ["A/1", "A/2", "A/3", "A/4", "A/5"].map((p) => ({ path: p, error: blocked }));
    const { title, description } = unreadableMessage(list);
    expect(title).toBe(describeFileReadError(blocked).title);
    expect(description).toMatch(/^5 files could not be read: A\/1, A\/2, A\/3 and 2 more\./);
    expect(description).toMatch(/Extract All/);
  });

  it("uses the singular for one file", () => {
    expect(unreadableMessage([{ path: "A/1.pdf", error: blocked }]).description).toMatch(
      /^1 file could not be read: A\/1\.pdf\./,
    );
  });
});

// ---------------------------------------------------------------- wiring
const SRC = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(SRC, rel), "utf8");

// The live component: these files also carry commented-out copies of
// themselves above it.
const liveCode = (source) =>
  source
    .split(/\r?\n/)
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");

describe("the Documents folder-upload drawer handles files the browser will not read", () => {
  const DRAWER = "docs-management/drawers/FolderUploadDrawer.js";
  const code = () => liveCode(read(DRAWER));

  it("checks a picked or dropped folder before staging it", () => {
    expect(code()).toMatch(/from "\.\.\/\.\.\/lib\/fileReadCheck"/);
    expect(code()).toMatch(/await findUnreadableFiles\(/);
    expect(code()).toMatch(/unreadableMessage\(/);
  });

  it("turns a read failure while zipping into a warning", () => {
    expect(code()).toMatch(/isFileReadError\(/);
    // generateAsync sits inside a try whose catch looks at read errors.
    expect(code()).toMatch(/try\s*\{[\s\S]*?generateAsync[\s\S]*?\}\s*catch\s*\(\w+\)\s*\{[\s\S]*?isFileReadError/);
  });

  it("reports a failed drop instead of leaving it in the console", () => {
    expect(code()).toMatch(/useDropzone\(\{[\s\S]*?onError:\s*\w+/);
  });

  it("shows the warning in the drawer, not only in a toast", () => {
    expect(code()).toMatch(/readWarning\s*&&/);
    expect(code()).toMatch(/role="alert"/);
  });
});

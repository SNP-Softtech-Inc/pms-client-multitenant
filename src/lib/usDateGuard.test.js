// Guard for v1.51.0 (one US date format, as admin v1.112.0): fails if a screen goes back to a
// date that follows the viewer's computer (toLocaleDateString() with no
// locale, toLocaleString() on a Date, [] or "default" locale) or to a non-US
// layout (en-GB, date-fns "PPP", "DD MMM", "MMMM D, YYYY").
// Use formatUSDate / formatUSDateTime / formatUSMonthDay from ./usDate.
// Commented-out lines (files keep commented copies of themselves) are ignored.
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..");

const RULES = [
  [/\.toLocaleDateString\(\s*\)/, "toLocaleDateString() with no locale"],
  [/new Date\([^)]*\)\.toLocaleString\(\s*\)/, "toLocaleString() on a Date"],
  [/\b(date|msgDate)\.toLocaleString\(\s*\)/, "toLocaleString() on a Date"],
  [/toLocale(Date|Time)?String\(\s*(\[\]|"default"|'default'|undefined)/, "system locale ([] / \"default\" / undefined)"],
  [/toLocale(Date)?String\(\s*["']en-GB["']/, "en-GB (day first)"],
  [/["']PPP["']/, "date-fns PPP (December 16th, 2026)"],
  [/\.format\(\s*["']DD MMM["']\s*\)/, "DD MMM (day first)"],
  [/\.format\(\s*["']MMMM D, YYYY["']\s*\)/, "MMMM D, YYYY"],
];

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|jsx)$/.test(e.name) && !/\.test\.js$/.test(e.name)) out.push(p);
  }
  return out;
};

const isCommented = (line) => /^\s*(\/\/|\*|\/\*|\{\s*\/\*)/.test(line);

it("no screen shows a date in the computer's format or a non-US layout", () => {
  const hits = [];
  for (const file of walk(SRC)) {


    fs.readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (isCommented(line)) return;
        for (const [re, why] of RULES) {
          if (re.test(line)) hits.push(`${path.relative(SRC, file)}:${i + 1}  ${why}`);
        }
      });
  }
  expect(hits).toEqual([]);
});

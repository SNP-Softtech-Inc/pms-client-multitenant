// Sign-in screens: the SNP logo (v1.52.0).
//
// Asked 2026-12-17: the logo on the login page was too small and sat on a
// white tile. It is now the logo alone - the image is transparent and its
// blue and orange read on the navy panel - trimmed of the empty margin the
// old file carried, and shown larger.
import fs from "fs";
import path from "path";
import { render, screen } from "@testing-library/react";

import AuthShell, { BrandMark } from "./AuthShell";

const heightPx = (className) => {
  const sizes = { 9: 36, 10: 40, 12: 48, 14: 56, 16: 64, 20: 80, 24: 96, 28: 112 };
  return Math.max(...className.split(/\s+/).map((c) => /^(?:\w+:)?h-(\d+)$/.exec(c)).filter(Boolean).map((m) => sizes[m[1]] || 0));
};

describe("BrandMark", () => {
  test("the logo alone: no white tile around it", () => {
    const { container } = render(<BrandMark />);
    const img = screen.getByRole("img", { name: "SNP Tax & Financials" });

    expect(container.innerHTML).not.toMatch(/bg-white/);
    expect(img.parentElement.className).not.toMatch(/bg-white|ring-|shadow|rounded/);
  });

  test("bigger than before (was 36px tall, mostly empty margin)", () => {
    render(<BrandMark />);
    const img = screen.getByRole("img", { name: "SNP Tax & Financials" });

    expect(heightPx(img.className)).toBeGreaterThanOrEqual(64);
    expect(img.className).toMatch(/\bw-auto\b/);
  });

  test("uses the trimmed, transparent logo file", () => {
    render(<BrandMark />);
    expect(screen.getByRole("img", { name: "SNP Tax & Financials" }).getAttribute("src")).toMatch(/snplogo-trimmed/);

    const png = fs.readFileSync(path.join(__dirname, "../Images/snplogo-trimmed.png"));
    expect(png.slice(1, 4).toString()).toBe("PNG");
    // Colour type 6 = RGBA: the background is transparent.
    expect(png[25]).toBe(6);
  });

  test("shown on both the desktop panel and the phone bar", () => {
    render(<AuthShell>form</AuthShell>);
    expect(screen.getAllByRole("img", { name: "SNP Tax & Financials" })).toHaveLength(2);
  });
});

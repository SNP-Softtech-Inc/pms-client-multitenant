// Where toasts appear: top right, just under the 64px top bar, so they never
// cover the account menu (v1.48.0; sonner's default was bottom right).
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { toast } from "sonner";
import { Toaster } from "./sonner";

window.matchMedia =
  window.matchMedia ||
  (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));

test("toasts show at the top right, below the top bar", async () => {
  render(<Toaster />);
  act(() => {
    toast.error("Error loading signature request.");
  });
  expect(await screen.findByText("Error loading signature request.")).toBeInTheDocument();
  // eslint-disable-next-line testing-library/no-node-access
  const list = document.querySelector("[data-sonner-toaster]");
  expect(list).toHaveAttribute("data-y-position", "top");
  expect(list).toHaveAttribute("data-x-position", "right");
  expect(list.style.getPropertyValue("--offset-top")).toBe("76px");
});

import { render, screen, fireEvent, act } from "@testing-library/react";
import { AppearanceProvider, useAppearance, APPEARANCE_STORAGE_KEY } from "./AppearanceContext";

function Probe() {
  const a = useAppearance();
  return (
    <div>
      <span data-testid="resolved">{a.resolvedTheme}</span>
      <button onClick={() => a.setTheme(a.resolvedTheme === "dark" ? "light" : "dark")}>toggle</button>
      <button onClick={() => a.setTheme("purple")}>bad</button>
    </div>
  );
}

const root = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  root.classList.remove("dark");
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
});

test("defaults to light and leaves <html> without the dark class", () => {
  render(<AppearanceProvider><Probe /></AppearanceProvider>);
  expect(screen.getByTestId("resolved").textContent).toBe("light");
  expect(root.classList.contains("dark")).toBe(false);
});

test("toggling switches <html> to dark and saves the choice", () => {
  render(<AppearanceProvider><Probe /></AppearanceProvider>);
  fireEvent.click(screen.getByText("toggle"));
  expect(screen.getByTestId("resolved").textContent).toBe("dark");
  expect(root.classList.contains("dark")).toBe(true);
  expect(JSON.parse(localStorage.getItem(APPEARANCE_STORAGE_KEY))).toEqual({ theme: "dark" });
  fireEvent.click(screen.getByText("toggle"));
  expect(root.classList.contains("dark")).toBe(false);
});

test("a saved dark choice is applied on start", () => {
  localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: "dark" }));
  render(<AppearanceProvider><Probe /></AppearanceProvider>);
  expect(root.classList.contains("dark")).toBe(true);
});

test("ignores unknown or corrupt saved values", () => {
  localStorage.setItem(APPEARANCE_STORAGE_KEY, "{not json");
  render(<AppearanceProvider><Probe /></AppearanceProvider>);
  expect(screen.getByTestId("resolved").textContent).toBe("light");
  act(() => { fireEvent.click(screen.getByText("bad")); });
  expect(screen.getByTestId("resolved").textContent).toBe("light");
});

test("system follows the device setting", () => {
  window.matchMedia = jest.fn().mockReturnValue({
    matches: true,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify({ theme: "system" }));
  render(<AppearanceProvider><Probe /></AppearanceProvider>);
  expect(screen.getByTestId("resolved").textContent).toBe("dark");
});

import { markInkForDarkMode } from "./darkSafeHtml";

const parse = (html) => {
  const box = document.createElement("div");
  box.innerHTML = markInkForDarkMode(html);
  return box;
};

describe("markInkForDarkMode", () => {
  it("marks near-black inline text colours in every format", () => {
    const box = parse(
      '<p style="color: rgb(0, 0, 0)">a</p><span style="color:#212529">b</span>' +
        '<span style="color: black">c</span><span style="color:#333">d</span>'
    );
    box.querySelectorAll("p, span").forEach((el) =>
      expect(el.getAttribute("data-ink")).toBe("dark")
    );
  });

  it("leaves bright or coloured text alone", () => {
    const box = parse(
      '<span style="color: rgb(255, 0, 0)">red</span><span style="color: rgb(230, 0, 0)">editor red</span><span style="color:#ffffff">w</span><span>plain</span>'
    );
    box.querySelectorAll("span").forEach((el) =>
      expect(el.hasAttribute("data-ink")).toBe(false)
    );
  });

  it("marks white or very light highlight backgrounds", () => {
    const box = parse(
      '<span style="background-color: rgb(255, 255, 255)">a</span><span style="background-color:#000">b</span>'
    );
    const [light, dark] = box.querySelectorAll("span");
    expect(light.getAttribute("data-ink-bg")).toBe("light");
    expect(dark.hasAttribute("data-ink-bg")).toBe(false);
  });

  it("keeps the text and the rest of the markup unchanged", () => {
    const html = '<p><strong>Terms</strong> of <em>contract</em></p>';
    expect(markInkForDarkMode(html)).toBe(html);
  });

  it("never runs handlers in the HTML while marking it", () => {
    window.__inkRan = false;
    markInkForDarkMode('<img src="x" onerror="window.__inkRan = true" style="color:#000">');
    expect(window.__inkRan).toBe(false);
  });

  it("copes with empty input", () => {
    expect(markInkForDarkMode("")).toBe("");
    expect(markInkForDarkMode(undefined)).toBe("");
  });
});

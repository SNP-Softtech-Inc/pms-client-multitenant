// Rich text written in the firm's editor (proposal intro and terms) carries
// inline colours, usually black or near-black. On the dark theme those vanish
// against the dark background. markInkForDarkMode tags only the too-dark text
// colours (data-ink="dark") and too-light highlight backgrounds
// (data-ink-bg="light"); index.css overrides them under .dark. Light mode and
// deliberate bright colours (red, blue, ...) look exactly as written.

const NAMED = {
  black: [0, 0, 0],
  white: [255, 255, 255],
  navy: [0, 0, 128],
  darkblue: [0, 0, 139],
  maroon: [128, 0, 0],
  darkslategray: [47, 79, 79],
  darkslategrey: [47, 79, 79],
  dimgray: [105, 105, 105],
  dimgrey: [105, 105, 105],
};

const DARK_TEXT = 0.1; // relative luminance below this is unreadable on dark (editor red 0.17 stays)
const LIGHT_BG = 0.7; // highlight backgrounds above this glare on dark

export function parseColor(value) {
  const v = String(value || "").trim().toLowerCase();
  if (!v || v === "inherit" || v === "transparent" || v === "currentcolor") return null;
  if (NAMED[v]) return NAMED[v];
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let hex = m[1];
    if (hex.length === 3 || hex.length === 4) hex = hex.slice(0, 3).replace(/./g, "$&$&");
    if (hex.length !== 6 && hex.length !== 8) return null;
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return null; // fully transparent
    return [m[1], m[2], m[3]].map(Number);
  }
  return null;
}

export function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function markInkForDarkMode(html) {
  if (!html) return "";
  if (typeof DOMParser === "undefined" || !/style\s*=/i.test(html)) return html;

  // DOMParser gives an inert document: no scripts run, no images load, no
  // onerror handlers fire (a detached <div>.innerHTML would load images).
  const box = new DOMParser().parseFromString(html, "text/html").body;
  let changed = false;

  box.querySelectorAll("[style]").forEach((el) => {
    const text = parseColor(el.style.color);
    if (text && luminance(text) < DARK_TEXT) {
      el.setAttribute("data-ink", "dark");
      changed = true;
    }
    const bg = parseColor(el.style.backgroundColor);
    if (bg && luminance(bg) > LIGHT_BG) {
      el.setAttribute("data-ink-bg", "light");
      changed = true;
    }
  });

  return changed ? box.innerHTML : html;
}

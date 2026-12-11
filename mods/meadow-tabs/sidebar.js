import { checking, layout, layoutOptions, run, setShared, shared, window } from "herdr";
import { pixel } from "./pixel.js";

export const SIDEBAR = { id: "sidebar" };
export const DEFAULT_SIDEBAR_WIDTH = 268; // Smooth, and the layout file's
export const PIXEL_SIDEBAR_WIDTH = 300;
const styleNow = () => (pixel() ? "pixel" : "smooth");
export const defaultWidth = (style = styleNow()) => style === "pixel" ? PIXEL_SIDEBAR_WIDTH : DEFAULT_SIDEBAR_WIDTH;
export const expanded = width => typeof width === "number" && width >= 160;
export const railWidth = (style = styleNow()) => window()?.platform === "macos" ? 76 : style === "pixel" ? 60 : 44;
export const sidebarMode = () => layoutOptions().sidebar_button === "hide" ? "hide" : "rail";
export const sidebarWidthKey = (name = shared("layout")) => JSON.stringify(["sidebar.width", name]);
export const sidebarStyleKey = (name = shared("layout")) => JSON.stringify(["sidebar.style", name]);
export const resizeSidebar = px => run("layout.resize", { ...SIDEBAR, px });
// A hidden sidebar leaves the sheet at the window's edge, so a margin takes its place.
// Both changes go out together: one resize for the terminals, not two.
const MARGIN = { id: "sheet-left-margin" };
export const hideSidebar = () => { run("layout.hide", SIDEBAR); run("layout.show", MARGIN); };
export const showSidebar = () => { run("layout.show", SIDEBAR); run("layout.hide", MARGIN); };

export function rememberWidth(root, sidebar) {
  if (!sidebar || (!sidebar.hidden && expanded(sidebar.size?.px))) return;
  const key = sidebarWidthKey();
  if (expanded(shared(key))) return;
  const source = root?.cloned_from?.name;
  const inherited = [
    sidebar.size?.px,
    source ? shared(sidebarWidthKey(source)) : null,
    shared("sidebar.width"),
  ].find(expanded);
  if (inherited !== undefined) setShared(key, inherited);
}

// After a Style switch, a sidebar still at the old style's own width (its default or its rail)
// takes the new style's; a width the person chose stays. The style last applied is kept per
// layout; none yet means Smooth, the layout file's width.
export function syncStyle(sidebar) {
  if (checking()) return;
  const style = styleNow();
  const key = sidebarStyleKey();
  const last = shared(key) === "pixel" ? "pixel" : "smooth";
  if (last === style) return;
  setShared(key, style);
  const remembered = sidebarWidthKey();
  if (shared(remembered) === defaultWidth(last)) setShared(remembered, defaultWidth(style));
  // A hidden sidebar is resized too (layout.resize works on it), so it reopens at the new width.
  if (!sidebar) return;
  const width = sidebar.size?.px ?? DEFAULT_SIDEBAR_WIDTH;
  if (width === defaultWidth(last)) resizeSidebar(defaultWidth(style));
  else if (width === railWidth(last)) resizeSidebar(railWidth(style));
}

export function findNode(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function toggleSidebar() {
  const root = layout();
  const sidebar = findNode(root, SIDEBAR.id);
  if (!sidebar) return;
  const width = sidebar.size?.px ?? defaultWidth();
  if (sidebar.hidden || !expanded(width)) {
    rememberWidth(root, sidebar);
    const remembered = shared(sidebarWidthKey());
    resizeSidebar(expanded(width) ? width : expanded(remembered) ? remembered : defaultWidth());
    if (sidebar.hidden) showSidebar();
    return;
  }
  setShared(sidebarWidthKey(), width);
  if (sidebarMode() === "hide") hideSidebar();
  else resizeSidebar(railWidth());
}
